import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";
import { isAdminEmail } from "./auth";
import type { ParsedUsageRow } from "./csv-import";
import { resolveEffectivePlan, type PlanId } from "./plans";
import type { PortfolioOptimizationResult, WorkloadLine } from "./types";

let cachedSupabase: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  if (!cachedSupabase) {
    cachedSupabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedSupabase;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: "user" | "admin";
  createdAt: string;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  planId: PlanId;
  provider: "razorpay" | "stripe" | "none";
  providerSubscriptionId?: string | null;
  status: "active" | "trialing" | "past_due" | "cancelled" | "expired";
  currentPeriodEnd?: string | null;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  provider: "razorpay" | "stripe";
  providerPaymentId: string;
  planId: PlanId;
  amount: number;
  currency: string;
  status: "verified" | "failed" | "refunded";
  createdAt: string;
}

export interface WorkspaceRecord {
  id: string;
  ownerUserId: string;
  name: string;
  isClientWorkspace: boolean;
  clientName?: string | null;
  hideInternalNotes: boolean;
  createdAt: string;
}

export interface UsageImportRecord {
  id: string;
  userId: string;
  workspaceId: string;
  fileName: string;
  fileHash: string;
  detectedFormat: string;
  rowCount: number;
  totalCostUsd: number;
  createdAt: string;
}

export interface UsageRowRecord extends ParsedUsageRow {
  id: string;
  importId: string;
  userId: string;
  workspaceId: string;
}

export interface BudgetAlertRecord {
  id: string;
  userId: string;
  workspaceId: string;
  name: string;
  monthlyBudgetUsd: number;
  thresholds: number[];
  enabled: boolean;
  createdAt: string;
}

export interface BudgetAlertEventRecord {
  id: string;
  alertId: string;
  userId: string;
  thresholdPct: number;
  spendUsd: number;
  budgetUsd: number;
  monthKey: string;
  triggeredAt: string;
}

export interface OwnedReportMeta {
  id: string;
  title: string;
  ownerUserId?: string;
  workspaceId?: string;
  isPublic: boolean;
  isWhiteLabel: boolean;
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  savingsPct: number;
  createdAt: string;
  workloads: WorkloadLine[];
  result: PortfolioOptimizationResult;
}

interface ResetTokenRecord {
  tokenHash: string;
  userId: string;
  expiresAt: string;
}

interface SaasMemoryDB {
  users: Map<string, UserRecord>;
  usersByEmail: Map<string, string>;
  subscriptions: Map<string, SubscriptionRecord>;
  payments: PaymentRecord[];
  workspaces: Map<string, WorkspaceRecord>;
  imports: Map<string, UsageImportRecord>;
  usageRows: UsageRowRecord[];
  budgetAlerts: Map<string, BudgetAlertRecord>;
  alertEvents: BudgetAlertEventRecord[];
  resetTokens: Map<string, ResetTokenRecord>;
  systemErrors: Array<{ at: string; route: string; message: string }>;
  ownedReports: Map<string, OwnedReportMeta>;
}

const g = globalThis as unknown as { __meterlineSaasDb?: SaasMemoryDB };

function getMem(): SaasMemoryDB {
  if (!g.__meterlineSaasDb) {
    g.__meterlineSaasDb = {
      users: new Map(),
      usersByEmail: new Map(),
      subscriptions: new Map(),
      payments: [],
      workspaces: new Map(),
      imports: new Map(),
      usageRows: [],
      budgetAlerts: new Map(),
      alertEvents: [],
      resetTokens: new Map(),
      systemErrors: [],
      ownedReports: new Map(),
    };
  }
  return g.__meterlineSaasDb;
}

export function isSupabaseActive(): boolean {
  return Boolean(getSupabaseAdmin());
}

export function logSystemError(route: string, message: string): void {
  const mem = getMem();
  mem.systemErrors.unshift({
    at: new Date().toISOString(),
    route,
    message: message.slice(0, 200),
  });
  if (mem.systemErrors.length > 50) mem.systemErrors.pop();
}

// ── Users & Auth ─────────────────────────────────────────────────────────────

export async function createUserAccount(input: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<{ user: UserRecord; defaultWorkspace: WorkspaceRecord }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const id = `usr_${nanoid(12)}`;
  const now = new Date().toISOString();
  const role: "user" | "admin" = isAdminEmail(normalizedEmail) ? "admin" : "user";

  const user: UserRecord = {
    id,
    email: normalizedEmail,
    name: input.name.trim().slice(0, 120) || normalizedEmail.split("@")[0],
    passwordHash: input.passwordHash,
    role,
    createdAt: now,
  };

  const defaultWorkspace: WorkspaceRecord = {
    id: `ws_${nanoid(10)}`,
    ownerUserId: id,
    name: "Default Workspace",
    isClientWorkspace: false,
    clientName: null,
    hideInternalNotes: false,
    createdAt: now,
  };

  const sub: SubscriptionRecord = {
    id: `sub_${nanoid(10)}`,
    userId: id,
    planId: "free",
    provider: "none",
    status: "active",
    currentPeriodEnd: null,
    updatedAt: now,
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from("saas_users").insert({
      id: user.id,
      email: user.email,
      name: user.name,
      password_hash: user.passwordHash,
      role: user.role,
      created_at: now,
    });
    if (error) throw new Error(error.message);
    await supabase.from("workspaces").insert({
      id: defaultWorkspace.id,
      owner_user_id: id,
      name: defaultWorkspace.name,
      is_client_workspace: false,
      hide_internal_notes: false,
      created_at: now,
    });
    await supabase.from("subscriptions").insert({
      id: sub.id,
      user_id: id,
      plan_id: "free",
      provider: "none",
      status: "active",
      updated_at: now,
    });
    return { user, defaultWorkspace };
  }

  const mem = getMem();
  mem.users.set(id, user);
  mem.usersByEmail.set(normalizedEmail, id);
  mem.workspaces.set(defaultWorkspace.id, defaultWorkspace);
  mem.subscriptions.set(id, sub);
  return { user, defaultWorkspace };
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("saas_users")
      .select("*")
      .eq("email", normalized)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      name: data.name,
      passwordHash: data.password_hash,
      role: data.role,
      createdAt: data.created_at,
    };
  }
  const mem = getMem();
  const id = mem.usersByEmail.get(normalized);
  return id ? mem.users.get(id) ?? null : null;
}

export async function findUserById(userId: string): Promise<UserRecord | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("saas_users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      name: data.name,
      passwordHash: data.password_hash,
      role: data.role,
      createdAt: data.created_at,
    };
  }
  return getMem().users.get(userId) ?? null;
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("saas_users")
      .update({ password_hash: passwordHash })
      .eq("id", userId);
    return;
  }
  const u = getMem().users.get(userId);
  if (u) u.passwordHash = passwordHash;
}

export async function savePasswordResetToken(input: ResetTokenRecord): Promise<void> {
  getMem().resetTokens.set(input.tokenHash, input);
}

export async function consumePasswordResetToken(tokenHash: string): Promise<string | null> {
  const mem = getMem();
  const record = mem.resetTokens.get(tokenHash);
  if (!record) return null;
  mem.resetTokens.delete(tokenHash);
  if (new Date(record.expiresAt).getTime() < Date.now()) return null;
  return record.userId;
}

export async function deleteUserAccountAndData(userId: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("saas_users").delete().eq("id", userId);
    return;
  }
  const mem = getMem();
  const user = mem.users.get(userId);
  if (user) mem.usersByEmail.delete(user.email);
  mem.users.delete(userId);
  mem.subscriptions.delete(userId);
  mem.payments = mem.payments.filter((p) => p.userId !== userId);
  for (const [id, ws] of mem.workspaces.entries()) {
    if (ws.ownerUserId === userId) mem.workspaces.delete(id);
  }
  for (const [id, imp] of mem.imports.entries()) {
    if (imp.userId === userId) mem.imports.delete(id);
  }
  mem.usageRows = mem.usageRows.filter((r) => r.userId !== userId);
  for (const [id, a] of mem.budgetAlerts.entries()) {
    if (a.userId === userId) mem.budgetAlerts.delete(id);
  }
  mem.alertEvents = mem.alertEvents.filter((e) => e.userId !== userId);
  for (const [id, r] of mem.ownedReports.entries()) {
    if (r.ownerUserId === userId) mem.ownedReports.delete(id);
  }
}

// ── Subscriptions & Verified Payments ────────────────────────────────────────

export async function getUserSubscription(userId: string): Promise<{
  record: SubscriptionRecord;
  effectivePlan: PlanId;
}> {
  const supabase = getSupabaseAdmin();
  let rec: SubscriptionRecord | null = null;

  if (supabase) {
    const { data } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) {
      rec = {
        id: data.id,
        userId: data.user_id,
        planId: data.plan_id,
        provider: data.provider,
        providerSubscriptionId: data.provider_subscription_id,
        status: data.status,
        currentPeriodEnd: data.current_period_end,
        updatedAt: data.updated_at,
      };
    }
  } else {
    rec = getMem().subscriptions.get(userId) ?? null;
  }

  if (!rec) {
    rec = {
      id: `sub_default_${userId}`,
      userId,
      planId: "free",
      provider: "none",
      status: "active",
      currentPeriodEnd: null,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    record: rec,
    effectivePlan: resolveEffectivePlan({
      planId: rec.planId,
      status: rec.status,
      currentPeriodEnd: rec.currentPeriodEnd,
    }),
  };
}

export async function applyVerifiedSubscriptionUpdate(input: {
  userId: string;
  planId: PlanId;
  provider: "razorpay" | "stripe";
  status: SubscriptionRecord["status"];
  providerSubscriptionId?: string;
  currentPeriodEnd?: string | null;
  payment?: {
    providerPaymentId: string;
    amount: number;
    currency: string;
    status: "verified" | "failed" | "refunded";
  };
}): Promise<SubscriptionRecord> {
  const now = new Date().toISOString();
  const updated: SubscriptionRecord = {
    id: `sub_${input.userId}`,
    userId: input.userId,
    planId: input.planId,
    provider: input.provider,
    providerSubscriptionId: input.providerSubscriptionId ?? null,
    status: input.status,
    currentPeriodEnd: input.currentPeriodEnd ?? null,
    updatedAt: now,
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("subscriptions").upsert(
      {
        id: updated.id,
        user_id: updated.userId,
        plan_id: updated.planId,
        provider: updated.provider,
        provider_subscription_id: updated.providerSubscriptionId,
        status: updated.status,
        current_period_end: updated.currentPeriodEnd,
        updated_at: now,
      },
      { onConflict: "user_id" }
    );
    if (input.payment) {
      await supabase.from("payment_records").insert({
        id: `pay_${nanoid(12)}`,
        user_id: input.userId,
        provider: input.provider,
        provider_payment_id: input.payment.providerPaymentId,
        plan_id: input.planId,
        amount: input.payment.amount,
        currency: input.payment.currency,
        status: input.payment.status,
        created_at: now,
      });
    }
    return updated;
  }

  const mem = getMem();
  mem.subscriptions.set(input.userId, updated);
  if (input.payment) {
    mem.payments.unshift({
      id: `pay_${nanoid(12)}`,
      userId: input.userId,
      provider: input.provider,
      providerPaymentId: input.payment.providerPaymentId,
      planId: input.planId,
      amount: input.payment.amount,
      currency: input.payment.currency,
      status: input.payment.status,
      createdAt: now,
    });
  }
  return updated;
}

export async function listUserPayments(userId: string): Promise<PaymentRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("payment_records")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      provider: row.provider,
      providerPaymentId: row.provider_payment_id,
      planId: row.plan_id,
      amount: Number(row.amount),
      currency: row.currency,
      status: row.status,
      createdAt: row.created_at,
    }));
  }
  return getMem().payments.filter((p) => p.userId === userId);
}

// ── Workspaces (Personal + Agency Client Workspaces) ─────────────────────────

export async function listWorkspaces(userId: string): Promise<WorkspaceRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("workspaces")
      .select("*")
      .eq("owner_user_id", userId)
      .order("created_at", { ascending: true });
    return (data ?? []).map((row) => ({
      id: row.id,
      ownerUserId: row.owner_user_id,
      name: row.name,
      isClientWorkspace: Boolean(row.is_client_workspace),
      clientName: row.client_name,
      hideInternalNotes: Boolean(row.hide_internal_notes),
      createdAt: row.created_at,
    }));
  }
  return Array.from(getMem().workspaces.values()).filter(
    (w) => w.ownerUserId === userId
  );
}

export async function createWorkspace(input: {
  ownerUserId: string;
  name: string;
  isClientWorkspace?: boolean;
  clientName?: string;
  hideInternalNotes?: boolean;
}): Promise<WorkspaceRecord> {
  const rec: WorkspaceRecord = {
    id: `ws_${nanoid(10)}`,
    ownerUserId: input.ownerUserId,
    name: input.name.trim().slice(0, 100),
    isClientWorkspace: Boolean(input.isClientWorkspace),
    clientName: input.clientName?.trim().slice(0, 100) || null,
    hideInternalNotes: Boolean(input.hideInternalNotes),
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("workspaces").insert({
      id: rec.id,
      owner_user_id: rec.ownerUserId,
      name: rec.name,
      is_client_workspace: rec.isClientWorkspace,
      client_name: rec.clientName,
      hide_internal_notes: rec.hideInternalNotes,
      created_at: rec.createdAt,
    });
    return rec;
  }

  getMem().workspaces.set(rec.id, rec);
  return rec;
}

export async function deleteWorkspace(userId: string, workspaceId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("workspaces")
      .delete()
      .eq("id", workspaceId)
      .eq("owner_user_id", userId)
      .select("id");
    return Boolean(data && data.length > 0);
  }
  const mem = getMem();
  const ws = mem.workspaces.get(workspaceId);
  if (!ws || ws.ownerUserId !== userId) return false;
  mem.workspaces.delete(workspaceId);
  return true;
}

// ── CSV Usage Imports & Records ──────────────────────────────────────────────

export async function listUserImports(userId: string): Promise<UsageImportRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("usage_imports")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: r.id,
      userId: r.user_id,
      workspaceId: r.workspace_id,
      fileName: r.file_name,
      fileHash: r.file_hash,
      detectedFormat: r.detected_format,
      rowCount: Number(r.row_count),
      totalCostUsd: Number(r.total_cost_usd),
      createdAt: r.created_at,
    }));
  }
  return Array.from(getMem().imports.values())
    .filter((i) => i.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function hasDuplicateImportHash(
  userId: string,
  fileHash: string
): Promise<boolean> {
  const imports = await listUserImports(userId);
  return imports.some((i) => i.fileHash === fileHash);
}

export async function saveUsageImport(input: {
  userId: string;
  workspaceId: string;
  fileName: string;
  fileHash: string;
  detectedFormat: string;
  rows: ParsedUsageRow[];
}): Promise<UsageImportRecord> {
  const totalCostUsd = Number(
    input.rows.reduce((sum, r) => sum + r.costUsd, 0).toFixed(4)
  );
  const record: UsageImportRecord = {
    id: `imp_${nanoid(10)}`,
    userId: input.userId,
    workspaceId: input.workspaceId,
    fileName: input.fileName.slice(0, 140),
    fileHash: input.fileHash,
    detectedFormat: input.detectedFormat,
    rowCount: input.rows.length,
    totalCostUsd,
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("usage_imports").insert({
      id: record.id,
      user_id: record.userId,
      workspace_id: record.workspaceId,
      file_name: record.fileName,
      file_hash: record.fileHash,
      detected_format: record.detectedFormat,
      row_count: record.rowCount,
      total_cost_usd: record.totalCostUsd,
      created_at: record.createdAt,
    });
    if (input.rows.length > 0) {
      await supabase.from("usage_records").insert(
        input.rows.map((r) => ({
          id: `ur_${nanoid(12)}`,
          import_id: record.id,
          user_id: input.userId,
          workspace_id: input.workspaceId,
          usage_date: r.date,
          provider: r.provider,
          model: r.model,
          requests: r.requests,
          input_tokens: r.inputTokens,
          output_tokens: r.outputTokens,
          cost_usd: r.costUsd,
          row_hash: r.rowHash,
        }))
      );
    }
    return record;
  }

  const mem = getMem();
  mem.imports.set(record.id, record);
  for (const r of input.rows) {
    mem.usageRows.push({
      ...r,
      id: `ur_${nanoid(12)}`,
      importId: record.id,
      userId: input.userId,
      workspaceId: input.workspaceId,
    });
  }
  return record;
}

export async function listUserUsageRows(
  userId: string,
  workspaceId?: string
): Promise<UsageRowRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    let q = supabase.from("usage_records").select("*").eq("user_id", userId);
    if (workspaceId) q = q.eq("workspace_id", workspaceId);
    const { data } = await q.order("usage_date", { ascending: true });
    return (data ?? []).map((r, i) => ({
      id: r.id,
      importId: r.import_id,
      userId: r.user_id,
      workspaceId: r.workspace_id,
      rowIndex: i + 1,
      date: String(r.usage_date).slice(0, 10),
      provider: r.provider,
      model: r.model,
      requests: Number(r.requests),
      inputTokens: Number(r.input_tokens),
      outputTokens: Number(r.output_tokens),
      costUsd: Number(r.cost_usd),
      rowHash: r.row_hash,
    }));
  }
  return getMem().usageRows.filter(
    (r) => r.userId === userId && (!workspaceId || r.workspaceId === workspaceId)
  );
}

// ── Budget Alerts ────────────────────────────────────────────────────────────

export async function listBudgetAlerts(userId: string): Promise<BudgetAlertRecord[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("budget_alerts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((a) => ({
      id: a.id,
      userId: a.user_id,
      workspaceId: a.workspace_id,
      name: a.name,
      monthlyBudgetUsd: Number(a.monthly_budget_usd),
      thresholds: a.thresholds ?? [50, 75, 90, 100],
      enabled: Boolean(a.enabled),
      createdAt: a.created_at,
    }));
  }
  return Array.from(getMem().budgetAlerts.values()).filter(
    (a) => a.userId === userId
  );
}

export async function createBudgetAlert(input: {
  userId: string;
  workspaceId: string;
  name: string;
  monthlyBudgetUsd: number;
  thresholds: number[];
}): Promise<BudgetAlertRecord> {
  const rec: BudgetAlertRecord = {
    id: `ba_${nanoid(10)}`,
    userId: input.userId,
    workspaceId: input.workspaceId,
    name: input.name.trim().slice(0, 100),
    monthlyBudgetUsd: input.monthlyBudgetUsd,
    thresholds: input.thresholds,
    enabled: true,
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("budget_alerts").insert({
      id: rec.id,
      user_id: rec.userId,
      workspace_id: rec.workspaceId,
      name: rec.name,
      monthly_budget_usd: rec.monthlyBudgetUsd,
      thresholds: rec.thresholds,
      enabled: true,
      created_at: rec.createdAt,
    });
    return rec;
  }

  getMem().budgetAlerts.set(rec.id, rec);
  return rec;
}

export async function toggleBudgetAlert(
  userId: string,
  alertId: string,
  enabled: boolean
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("budget_alerts")
      .update({ enabled })
      .eq("id", alertId)
      .eq("user_id", userId)
      .select("id");
    return Boolean(data && data.length > 0);
  }
  const existing = getMem().budgetAlerts.get(alertId);
  if (!existing || existing.userId !== userId) return false;
  existing.enabled = enabled;
  return true;
}

export async function deleteBudgetAlert(userId: string, alertId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("budget_alerts")
      .delete()
      .eq("id", alertId)
      .eq("user_id", userId)
      .select("id");
    return Boolean(data && data.length > 0);
  }
  const existing = getMem().budgetAlerts.get(alertId);
  if (!existing || existing.userId !== userId) return false;
  getMem().budgetAlerts.delete(alertId);
  return true;
}

export async function listAlertEvents(userId: string): Promise<BudgetAlertEventRecord[]> {
  return getMem().alertEvents.filter((e) => e.userId === userId);
}

export async function evaluateBudgetAlertsForUser(userId: string): Promise<BudgetAlertEventRecord[]> {
  const alerts = await listBudgetAlerts(userId);
  const rows = await listUserUsageRows(userId);
  const monthKey = new Date().toISOString().slice(0, 7);
  const mem = getMem();
  const newlyTriggered: BudgetAlertEventRecord[] = [];

  for (const alert of alerts) {
    if (!alert.enabled || alert.monthlyBudgetUsd <= 0) continue;
    const spendUsd = rows
      .filter((r) => r.workspaceId === alert.workspaceId && r.date.startsWith(monthKey))
      .reduce((sum, r) => sum + r.costUsd, 0);
    const pct = (spendUsd / alert.monthlyBudgetUsd) * 100;

    for (const threshold of alert.thresholds) {
      if (pct >= threshold) {
        const alreadySent = mem.alertEvents.some(
          (e) =>
            e.alertId === alert.id &&
            e.monthKey === monthKey &&
            e.thresholdPct === threshold
        );
        if (!alreadySent) {
          const evt: BudgetAlertEventRecord = {
            id: `bae_${nanoid(10)}`,
            alertId: alert.id,
            userId,
            thresholdPct: threshold,
            spendUsd: Number(spendUsd.toFixed(2)),
            budgetUsd: alert.monthlyBudgetUsd,
            monthKey,
            triggeredAt: new Date().toISOString(),
          };
          mem.alertEvents.unshift(evt);
          newlyTriggered.push(evt);
        }
      }
    }
  }
  return newlyTriggered;
}

// ── Owned Report History (for Accounts & Agency) ─────────────────────────────

export function registerOwnedReport(meta: OwnedReportMeta): void {
  getMem().ownedReports.set(meta.id, meta);
}

export function listOwnedReports(userId: string): OwnedReportMeta[] {
  return Array.from(getMem().ownedReports.values())
    .filter((r) => r.ownerUserId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOwnedReportMeta(reportId: string): OwnedReportMeta | null {
  return getMem().ownedReports.get(reportId) ?? null;
}

export function updateReportVisibility(
  userId: string,
  reportId: string,
  patch: { isPublic?: boolean; isWhiteLabel?: boolean }
): OwnedReportMeta | null {
  const existing = getMem().ownedReports.get(reportId);
  if (!existing || existing.ownerUserId !== userId) return null;
  if (typeof patch.isPublic === "boolean") existing.isPublic = patch.isPublic;
  if (typeof patch.isWhiteLabel === "boolean") existing.isWhiteLabel = patch.isWhiteLabel;
  return existing;
}

// ── Admin Overview (Server-Side Enforced) ────────────────────────────────────

export async function getAdminOverview() {
  const mem = getMem();
  const users = Array.from(mem.users.values());
  const planCounts: Record<PlanId, number> = {
    free: 0,
    starter: 0,
    pro: 0,
    agency: 0,
  };
  let activePaid = 0;

  for (const u of users) {
    const sub = mem.subscriptions.get(u.id);
    const eff = sub
      ? resolveEffectivePlan({
          planId: sub.planId,
          status: sub.status,
          currentPeriodEnd: sub.currentPeriodEnd,
        })
      : "free";
    planCounts[eff] += 1;
    if (eff !== "free") activePaid += 1;
  }

  const verifiedRevenueInr = mem.payments
    .filter((p) => p.status === "verified" && p.currency === "INR")
    .reduce((s, p) => s + p.amount, 0);
  const verifiedRevenueUsd = mem.payments
    .filter((p) => p.status === "verified" && p.currency === "USD")
    .reduce((s, p) => s + p.amount, 0);

  return {
    totalUsers: users.length,
    activePaidSubscriptions: activePaid,
    planBreakdown: planCounts,
    verifiedRevenueInr,
    verifiedRevenueUsd,
    recentRegistrations: users
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        createdAt: u.createdAt,
      })),
    totalCsvImports: mem.imports.size,
    totalOwnedReports: mem.ownedReports.size,
    totalWorkspaces: mem.workspaces.size,
    recentErrors: mem.systemErrors.slice(0, 15),
    persistenceMode: isSupabaseActive() ? "supabase" : "memory",
  };
}
