import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const {
      event_type = 'pageview',
      event_name = null,
      page_path = '/',
      referrer = '',
      device_type = 'desktop',
      session_id = null,
      metadata = {},
    } = payload;

    // Ignora eventos gerados dentro do painel administrativo para não poluir as métricas do cliente
    if (page_path.startsWith('/admin')) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const supabase = createAdminClient();

    const { error } = await supabase.from('analytics_events').insert({
      event_type,
      event_name,
      page_path,
      referrer,
      device_type,
      session_id,
      metadata,
    });

    if (error) {
      console.error('[Analytics Track Error]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Error' }, { status: 500 });
  }
}
