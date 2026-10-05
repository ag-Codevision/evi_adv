import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const password = 'Omeg@256489@256489';
const encodedPass = encodeURIComponent(password);
const projectRef = 'mrxvubobgujdzdyunsvp';

const candidates = [
  `postgresql://postgres.${projectRef}:${encodedPass}@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres:${encodedPass}@db.${projectRef}.supabase.co:5432/postgres`,
  `postgresql://postgres.${projectRef}:${encodedPass}@aws-0-sa-east-1.pooler.supabase.com:65432/postgres?connect_timeout=10`
];

const sql = `
-- Tabela para Telemetria e Analytics em Tempo Real do Painel EVI
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL DEFAULT 'pageview',
    event_name TEXT,
    page_path TEXT NOT NULL DEFAULT '/',
    referrer TEXT,
    device_type TEXT DEFAULT 'desktop',
    session_id TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON public.analytics_events (event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_page ON public.analytics_events (page_path);

-- Habilitar RLS
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Qualquer visitante pode registrar evento" ON public.analytics_events;
CREATE POLICY "Qualquer visitante pode registrar evento" 
    ON public.analytics_events FOR INSERT 
    WITH CHECK (true);

DROP POLICY IF EXISTS "Admins podem visualizar analiticos" ON public.analytics_events;
CREATE POLICY "Admins podem visualizar analiticos" 
    ON public.analytics_events FOR SELECT 
    USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
`;

async function run() {
  const { Client } = pg;
  for (let i = 0; i < candidates.length; i++) {
    const url = candidates[i];
    console.log(`[Tentativa ${i + 1}] Conectando...`);
    const client = new Client({
      connectionString: url,
      connectionTimeoutMillis: 8000,
      ssl: { rejectUnauthorized: false }
    });

    try {
      await client.connect();
      console.log(' Conectado com sucesso!');
      await client.query(sql);
      console.log(' Tabela public.analytics_events configurada com sucesso no Supabase!');
      await client.end();
      return true;
    } catch (err) {
      console.log(`❌ Erro tentativa ${i + 1}: ${err.message}`);
      try { await client.end(); } catch {}
    }
  }
  return false;
}

run().then(res => process.exit(res ? 0 : 1));
