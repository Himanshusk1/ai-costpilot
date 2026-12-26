-- Meterline SaaS Upgrade Migration — Accounts, Workspaces, Subscriptions,
-- Verified Payments, CSV Usage Imports, Budget Alerts & Report Ownership.
-- Run AFTER supabase/migrations/0001_init.sql.

CREATE TABLE IF NOT EXISTS public.saas_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workspaces (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_client_workspace BOOLEAN NOT NULL DEFAULT FALSE,
  client_name TEXT,
  hide_internal_notes BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_workspaces_owner ON public.workspaces(owner_user_id);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL DEFAULT 'free' CHECK (plan_id IN ('free', 'starter', 'pro', 'agency')),
  provider TEXT NOT NULL DEFAULT 'none' CHECK (provider IN ('none', 'razorpay', 'stripe')),
  provider_subscription_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'cancelled', 'expired')),
  current_period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'stripe')),
  provider_payment_id TEXT UNIQUE NOT NULL,
  plan_id TEXT NOT NULL CHECK (plan_id IN ('free', 'starter', 'pro', 'agency')),
  amount NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('verified', 'failed', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payment_records(user_id);

CREATE TABLE IF NOT EXISTS public.usage_imports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_hash TEXT NOT NULL,
  detected_format TEXT NOT NULL,
  row_count INTEGER NOT NULL DEFAULT 0,
  total_cost_usd NUMERIC(14, 4) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_imports_dedup
  ON public.usage_imports(user_id, file_hash);

CREATE TABLE IF NOT EXISTS public.usage_records (
  id TEXT PRIMARY KEY,
  import_id TEXT NOT NULL REFERENCES public.usage_imports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  requests NUMERIC(16, 0) NOT NULL DEFAULT 0,
  input_tokens NUMERIC(16, 0) NOT NULL DEFAULT 0,
  output_tokens NUMERIC(16, 0) NOT NULL DEFAULT 0,
  cost_usd NUMERIC(14, 4) NOT NULL DEFAULT 0,
  row_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_usage_records_user_date
  ON public.usage_records(user_id, usage_date);

CREATE TABLE IF NOT EXISTS public.budget_alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  monthly_budget_usd NUMERIC(14, 2) NOT NULL,
  thresholds INTEGER[] NOT NULL DEFAULT ARRAY[50, 75, 90, 100],
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.budget_alert_events (
  id TEXT PRIMARY KEY,
  alert_id TEXT NOT NULL REFERENCES public.budget_alerts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.saas_users(id) ON DELETE CASCADE,
  threshold_pct INTEGER NOT NULL,
  spend_usd NUMERIC(14, 2) NOT NULL,
  budget_usd NUMERIC(14, 2) NOT NULL,
  month_key TEXT NOT NULL,
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Extend reports table for ownership, workspace attribution, revocation & white-label
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS owner_user_id TEXT REFERENCES public.saas_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS workspace_id TEXT REFERENCES public.workspaces(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS is_white_label BOOLEAN NOT NULL DEFAULT FALSE;

-- ── Strict Row Level Security (Deny-all for anon/authenticated) ──────────────
-- All access runs through authenticated Next.js server-side API routes using
-- the service role key with explicit owner_user_id scoping.

ALTER TABLE public.saas_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_alert_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Deny direct access to saas_users" ON public.saas_users FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to workspaces" ON public.workspaces FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to subscriptions" ON public.subscriptions FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to payment_records" ON public.payment_records FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to usage_imports" ON public.usage_imports FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to usage_records" ON public.usage_records FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to budget_alerts" ON public.budget_alerts FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Deny direct access to budget_alert_events" ON public.budget_alert_events FOR ALL USING (false) WITH CHECK (false);
