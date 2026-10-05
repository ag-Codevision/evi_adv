'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Users,
  Eye,
  MessageCircle,
  Mail,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  TrendingUp,
  Globe,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

interface AnalyticsData {
  period: string;
  summary: {
    pageviews: number;
    activeInLast30m: number;
    whatsappClicks: number;
    formSubmits: number;
    phoneClicks: number;
    conversionRate: string;
  };
  topPages: { path: string; count: number }[];
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };
  trafficSources: Record<string, number>;
  dailyChart: { label: string; pageviews: number; conversions: number }[];
  recentEvents: {
    id: string;
    type: string;
    name: string | null;
    page: string;
    device: string;
    time: string;
  }[];
  gaStatus: {
    configured: boolean;
    measurementId: string | null;
  };
}

export default function AdminAnalyticsDashboard() {
  const [period, setPeriod] = useState<'today' | '7d' | '30d'>('7d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/analytics?period=${period}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Falha ao carregar analytics', err);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Atualização automática a cada 20 segundos se autoRefresh estiver ligado
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchData();
    }, 20000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchData]);

  if (loading && !data) {
    return (
      <div className="bg-[#111e33]/70 border border-slate-800 rounded-2xl p-8 flex items-center justify-center gap-3 text-slate-400">
        <RefreshCw className="w-5 h-5 animate-spin text-sky-400" />
        <span>Carregando métricas de acesso em tempo real...</span>
      </div>
    );
  }

  const summary = data?.summary || {
    pageviews: 0,
    activeInLast30m: 0,
    whatsappClicks: 0,
    formSubmits: 0,
    phoneClicks: 0,
    conversionRate: '0.0',
  };

  const maxChartValue = Math.max(
    ...(data?.dailyChart.map((d) => d.pageviews) || [1]),
    1
  );

  const totalDevices =
    (data?.deviceBreakdown.mobile || 0) +
    (data?.deviceBreakdown.desktop || 0) +
    (data?.deviceBreakdown.tablet || 0) || 1;

  const totalSources = Object.values(data?.trafficSources || {}).reduce(
    (a, b) => a + b,
    0
  ) || 1;

  return (
    <div className="bg-[#101b2e] border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-8">
      {/* Top Header do Dashboard */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest">
              Telemetria & Acessos em Tempo Real
            </span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-sky-400" />
            Painel de Audiência & Conversões
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Acompanhe a quantidade de acessos, fontes de tráfego e geração de leads do escritório.
          </p>
        </div>

        {/* Controles de Período e Auto-Refresh */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Seletor de Período */}
          <div className="flex bg-[#0a111d] p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                period === 'today'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Hoje
            </button>
            <button
              onClick={() => setPeriod('7d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                period === '7d'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              7 Dias
            </button>
            <button
              onClick={() => setPeriod('30d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                period === '30d'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              30 Dias
            </button>
          </div>

          {/* Botão de Atualizar Manualmente */}
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a111d] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition-colors"
            title="Atualizar dados agora"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-sky-400 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Status da Conexão com Google Analytics */}
      <div
        className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
          data?.gaStatus.configured
            ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
            : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {data?.gaStatus.configured ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <div>
            <span className="font-semibold block">
              {data?.gaStatus.configured
                ? `Google Analytics 4 Ativo (${data.gaStatus.measurementId})`
                : 'Google Analytics 4: Aguardando ID de Medição no .env'}
            </span>
            <span className="text-[11px] opacity-80">
              {data?.gaStatus.configured
                ? 'Os acessos estão sendo transmitidos tanto para a conta Google do cliente quanto para este painel.'
                : 'A telemetria nativa do site já está capturando todos os acessos e cliques normalmente. Assim que você colar o ID no .env, o GA4 conectará automaticamente.'}
            </span>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700 text-[10px] font-mono text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Ao Vivo: 20s
          </span>
        </div>
      </div>

      {/* Grid de 4 KPIs Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Visitantes Ao Vivo */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Usuários Ativos Agora</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold text-white">
              {summary.activeInLast30m}
            </span>
            <span className="text-[11px] text-emerald-400 font-medium">ao vivo</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Navegando nos últimos 30 min
          </span>
        </div>

        {/* KPI 2: Visualizações de Páginas */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Visualizações de Páginas</span>
            <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Eye className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold text-white">
              {summary.pageviews}
            </span>
            <span className="text-[11px] text-sky-400 font-medium">pageviews</span>
          </div>
          <span className="text-[11px] text-slate-400">
            No período selecionado
          </span>
        </div>

        {/* KPI 3: Conversões WhatsApp */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Cliques no WhatsApp</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <MessageCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold text-white">
              {summary.whatsappClicks}
            </span>
            <span className="text-[11px] text-emerald-400 font-medium">conversas</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Leads gerados para o escritório
          </span>
        </div>

        {/* KPI 4: Taxa de Conversão */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">Taxa de Conversão</span>
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-3xl font-bold text-white">
              {summary.conversionRate}%
            </span>
            <span className="text-[11px] text-amber-400 font-medium">de interesse</span>
          </div>
          <span className="text-[11px] text-slate-400">
            WhatsApp + Formulários de contato
          </span>
        </div>
      </div>

      {/* Gráfico Visual do Período */}
      <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Curva de Acessos & Conversões
            </h3>
            <span className="text-xs text-slate-400">
              {period === 'today'
                ? 'Volume de acessos por hora hoje'
                : `Acessos diários nos últimos ${period === '7d' ? '7' : '30'} dias`}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-3 h-3 rounded-sm bg-sky-500" />
              Pageviews
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-3 h-3 rounded-sm bg-emerald-500" />
              Conversões (WhatsApp)
            </span>
          </div>
        </div>

        {/* Barras do Gráfico */}
        <div className="pt-6">
          {(!data?.dailyChart || data.dailyChart.length === 0) ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-500">
              Nenhum dado registrado neste período ainda.
            </div>
          ) : (
            <div className="flex items-end gap-2 h-44 border-b border-slate-800 pb-2 px-1">
              {data.dailyChart.map((d, idx) => {
                const pvHeight = Math.max((d.pageviews / maxChartValue) * 100, 4);
                const convHeight = Math.max((d.conversions / maxChartValue) * 100, 2);

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group relative"
                  >
                    {/* Tooltip ao passar o mouse */}
                    <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 border border-slate-700 text-white text-[10px] px-2 py-1 rounded shadow-lg pointer-events-none z-20 whitespace-nowrap">
                      <strong>{d.label}</strong>: {d.pageviews} visualizações | {d.conversions} conversões
                    </div>

                    <div className="w-full max-w-[28px] flex items-end justify-center gap-0.5 h-full">
                      {/* Barra de Pageviews */}
                      <div
                        style={{ height: `${pvHeight}%` }}
                        className="w-full bg-gradient-to-t from-sky-600 to-sky-400 rounded-t-sm transition-all hover:brightness-110"
                      />
                      {/* Barra de Conversões */}
                      {d.conversions > 0 && (
                        <div
                          style={{ height: `${convHeight}%` }}
                          className="w-2 bg-emerald-400 rounded-t-sm transition-all"
                        />
                      )}
                    </div>

                    <span className="text-[10px] text-slate-400 truncate max-w-full">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Grid de 3 Colunas: Páginas mais Acessadas, Origens de Tráfego e Dispositivos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1: Páginas Mais Visitadas */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-sky-400" />
              Páginas Mais Acessadas
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Top Rotas</span>
          </div>

          <div className="space-y-3 pt-1">
            {(!data?.topPages || data.topPages.length === 0) ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Aguardando primeiros acessos.
              </p>
            ) : (
              data.topPages.map((page, idx) => {
                const percent = Math.round(
                  (page.count / (summary.pageviews || 1)) * 100
                );
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-mono truncate max-w-[170px]" title={page.path}>
                        {page.path === '/' ? 'Home (Início)' : page.path}
                      </span>
                      <span className="text-slate-400 text-[11px] font-semibold">
                        {page.count} ({percent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-sky-500 h-full rounded-full transition-all"
                        style={{ width: `${Math.max(percent, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna 2: De Onde Vêm os Visitantes (Origens) */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              Origens do Tráfego
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Canais</span>
          </div>

          <div className="space-y-3 pt-1">
            {Object.entries(data?.trafficSources || {}).map(([source, count], idx) => {
              const percent = Math.round((count / totalSources) * 100);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 truncate">{source}</span>
                    <span className="text-slate-400 text-[11px] font-semibold">
                      {count} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all"
                      style={{ width: `${Math.max(percent, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Coluna 3: Dispositivos & Eventos Recentes */}
        <div className="bg-[#0b1322] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              Dispositivos
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Mobile x Desktop</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="bg-[#101b2e] border border-slate-800 p-2.5 rounded-lg">
              <Smartphone className="w-4 h-4 mx-auto text-sky-400 mb-1" />
              <div className="text-xs font-bold text-white">
                {Math.round(((data?.deviceBreakdown.mobile || 0) / totalDevices) * 100)}%
              </div>
              <span className="text-[9px] text-slate-400 uppercase">Celular</span>
            </div>

            <div className="bg-[#101b2e] border border-slate-800 p-2.5 rounded-lg">
              <Monitor className="w-4 h-4 mx-auto text-indigo-400 mb-1" />
              <div className="text-xs font-bold text-white">
                {Math.round(((data?.deviceBreakdown.desktop || 0) / totalDevices) * 100)}%
              </div>
              <span className="text-[9px] text-slate-400 uppercase">Computador</span>
            </div>

            <div className="bg-[#101b2e] border border-slate-800 p-2.5 rounded-lg">
              <Tablet className="w-4 h-4 mx-auto text-amber-400 mb-1" />
              <div className="text-xs font-bold text-white">
                {Math.round(((data?.deviceBreakdown.tablet || 0) / totalDevices) * 100)}%
              </div>
              <span className="text-[9px] text-slate-400 uppercase">Tablet</span>
            </div>
          </div>

          {/* Últimos Eventos Registrados */}
          <div className="pt-2 border-t border-slate-800/80">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Últimas Atividades Registradas
            </span>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {(!data?.recentEvents || data.recentEvents.length === 0) ? (
                <p className="text-[11px] text-slate-500">Sem atividades recentes.</p>
              ) : (
                data.recentEvents.slice(0, 4).map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between text-[11px] bg-[#101b2e]/60 px-2 py-1.5 rounded border border-slate-800/60"
                  >
                    <div className="flex items-center gap-1.5 truncate max-w-[160px]">
                      {evt.type === 'pageview' ? (
                        <Eye className="w-3 h-3 text-sky-400 shrink-0" />
                      ) : (
                        <MessageCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                      )}
                      <span className="text-slate-300 font-mono truncate">
                        {evt.page}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {new Date(evt.time).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
