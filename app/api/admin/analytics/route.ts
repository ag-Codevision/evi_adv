import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const supabaseUser = createClient();
    const {
      data: { user },
    } = await supabaseUser.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '7d'; // 'today', '7d', '30d'

    const now = new Date();
    let startDate = new Date();
    if (period === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === '30d') {
      startDate.setDate(now.getDate() - 30);
    } else {
      // 7d padrão
      startDate.setDate(now.getDate() - 7);
    }

    const adminClient = createAdminClient();

    // 1. Busca eventos do período selecionado
    const { data: events, error } = await adminClient
      .from('analytics_events')
      .select('*')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Admin Analytics Error]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const allEvents = events || [];

    // 2. Visitantes nos últimos 30 minutos (Tempo Real ao vivo)
    const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const activeInLast30m = allEvents.filter(
      (e) => e.created_at >= thirtyMinAgo && e.event_type === 'pageview'
    ).length;

    // 3. Contadores principais
    const pageviews = allEvents.filter((e) => e.event_type === 'pageview').length;
    const whatsappClicks = allEvents.filter(
      (e) => e.event_name === 'conversion_whatsapp_click' || e.event_type === 'whatsapp_click'
    ).length;
    const formSubmits = allEvents.filter(
      (e) => e.event_name === 'conversion_contact_form_submit' || e.event_type === 'contact_submit'
    ).length;
    const phoneClicks = allEvents.filter((e) => e.event_name === 'click_phone_number').length;

    // 4. Páginas mais acessadas
    const pageCountMap: Record<string, number> = {};
    allEvents
      .filter((e) => e.event_type === 'pageview')
      .forEach((e) => {
        const cleanPath = e.page_path.split('?')[0] || '/';
        pageCountMap[cleanPath] = (pageCountMap[cleanPath] || 0) + 1;
      });

    const topPages = Object.entries(pageCountMap)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // 5. Divisão de Dispositivos (Mobile / Desktop / Tablet)
    const deviceMap: Record<string, number> = { mobile: 0, desktop: 0, tablet: 0 };
    allEvents.forEach((e) => {
      const dev = (e.device_type || 'desktop').toLowerCase();
      if (dev in deviceMap) deviceMap[dev]++;
      else deviceMap.desktop++;
    });

    // 6. Fontes de tráfego (Referrers)
    const sourceMap: Record<string, number> = {
      'Google Orgânico': 0,
      'Acesso Direto': 0,
      'WhatsApp': 0,
      'Instagram / Redes': 0,
      'Outros': 0,
    };

    allEvents.forEach((e) => {
      const ref = (e.referrer || '').toLowerCase();
      if (!ref) {
        sourceMap['Acesso Direto']++;
      } else if (ref.includes('google')) {
        sourceMap['Google Orgânico']++;
      } else if (ref.includes('whatsapp') || ref.includes('wa.me')) {
        sourceMap['WhatsApp']++;
      } else if (ref.includes('instagram') || ref.includes('facebook') || ref.includes('linkedin')) {
        sourceMap['Instagram / Redes']++;
      } else {
        sourceMap['Outros']++;
      }
    });

    // 7. Gráfico de linha do período (dia a dia)
    const days = period === 'today' ? 24 : period === '30d' ? 30 : 7;
    const dailyChart: { label: string; pageviews: number; conversions: number }[] = [];

    if (period === 'today') {
      // Agrupa por horas do dia de hoje (00h até hora atual)
      const currentHour = now.getHours();
      for (let h = 0; h <= currentHour; h++) {
        const hourLabel = `${String(h).padStart(2, '0')}:00`;
        const countPv = allEvents.filter((e) => {
          const d = new Date(e.created_at);
          return d.getHours() === h && e.event_type === 'pageview';
        }).length;
        const countConv = allEvents.filter((e) => {
          const d = new Date(e.created_at);
          return d.getHours() === h && (e.event_type === 'conversion' || e.event_name?.startsWith('conversion_'));
        }).length;

        dailyChart.push({ label: hourLabel, pageviews: countPv, conversions: countConv });
      }
    } else {
      // Agrupa por dias
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dayStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

        const countPv = allEvents.filter((e) => {
          const evDate = new Date(e.created_at);
          return (
            evDate.getDate() === d.getDate() &&
            evDate.getMonth() === d.getMonth() &&
            e.event_type === 'pageview'
          );
        }).length;

        const countConv = allEvents.filter((e) => {
          const evDate = new Date(e.created_at);
          return (
            evDate.getDate() === d.getDate() &&
            evDate.getMonth() === d.getMonth() &&
            (e.event_type === 'conversion' || e.event_name?.startsWith('conversion_'))
          );
        }).length;

        dailyChart.push({ label: dayStr, pageviews: countPv, conversions: countConv });
      }
    }

    // 8. Últimos eventos em tempo real para o feed
    const recentEvents = allEvents.slice(0, 8).map((e) => ({
      id: e.id,
      type: e.event_type,
      name: e.event_name,
      page: e.page_path,
      device: e.device_type,
      time: e.created_at,
    }));

    const rawGaId = process.env.NEXT_PUBLIC_GA_ID || '';
    const gaConfigured = Boolean(rawGaId && rawGaId.trim().length > 3);
    const maskedGaId = gaConfigured
      ? rawGaId.substring(0, 4) + '••••••••'
      : null;

    return NextResponse.json({
      period,
      summary: {
        pageviews,
        activeInLast30m,
        whatsappClicks,
        formSubmits,
        phoneClicks,
        conversionRate: pageviews > 0 ? (((whatsappClicks + formSubmits) / pageviews) * 100).toFixed(1) : '0.0',
      },
      topPages,
      deviceBreakdown: deviceMap,
      trafficSources: sourceMap,
      dailyChart,
      recentEvents,
      gaStatus: {
        configured: gaConfigured,
        measurementId: maskedGaId,
      },
    });
  } catch (err: any) {
    console.error('[Admin Analytics Route Exception]', err);
    return NextResponse.json({ error: err.message || 'Erro interno' }, { status: 500 });
  }
}
