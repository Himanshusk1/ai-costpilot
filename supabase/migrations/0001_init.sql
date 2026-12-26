-- Meterline LLM Cost Optimizer — Supabase PostgreSQL Schema & RLS Policies
-- Apply this migration in the Supabase SQL Editor or via `supabase db push`.

CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  current_monthly_spend NUMERIC(14, 4) NOT NULL DEFAULT 0,
  optimized_monthly_spend NUMERIC(14, 4) NOT NULL DEFAULT 0,
  monthly_savings NUMERIC(14, 4) NOT NULL DEFAULT 0,
  savings_pct NUMERIC(6, 2) NOT NULL DEFAULT 0,
  include_committed_capacity BOOLEAN NOT NULL DEFAULT TRUE,
  result_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workload_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id TEXT NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  requests_per_month NUMERIC(16, 0) NOT NULL DEFAULT 0,
  avg_input_tokens NUMERIC(12, 0) NOT NULL DEFAULT 0,
  avg_output_tokens NUMERIC(12, 0) NOT NULL DEFAULT 0,
  task_type TEXT NOT NULL,
  quality_requirement TEXT NOT NULL,
  repeated_prefix_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  batch_eligible_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  smart_routing_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workload_lines_report_id
  ON public.workload_lines(report_id);

-- Private lead capture table (never readable by anon/public clients)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id TEXT NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  company_name TEXT,
  job_role TEXT,
  monthly_spend_band TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_report_id ON public.leads(report_id);
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email);

-- Price-drop notification subscriptions (private table)
CREATE TABLE IF NOT EXISTS public.price_alert_subscriptions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  provider TEXT,
  model_id TEXT,
  target_savings_pct NUMERIC(5, 2) NOT NULL DEFAULT 20,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_alerts_email
  ON public.price_alert_subscriptions(email);

-- ── Row Level Security (RLS) ────────────────────────────────────────────────
-- All mutations and reads run through Next.js server-side API routes using
-- the service role key. Direct client-side access to PII tables is strictly blocked.

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workload_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alert_subscriptions ENABLE ROW LEVEL SECURITY;

-- Public read access is allowed ONLY for non-PII report snapshots and workload lines.
CREATE POLICY "Allow public read of reports"
  ON public.reports FOR SELECT
  USING (true);

CREATE POLICY "Allow public read of workload_lines"
  ON public.workload_lines FOR SELECT
  USING (true);

-- Explicit deny-all for anon/authenticated on private PII tables (service role bypasses RLS)
CREATE POLICY "Deny direct access to leads"
  ON public.leads FOR ALL
  USING (false)
  WITH CHECK (false);

CREATE POLICY "Deny direct access to price_alert_subscriptions"
  ON public.price_alert_subscriptions FOR ALL
  USING (false)
  WITH CHECK (false);
