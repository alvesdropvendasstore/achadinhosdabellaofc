// Secure credential store for marketplace integrations (server only).
// The marketplace_integrations table has no client grants: credentials can
// only be read here, and are never returned to the browser in clear text.

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { IntegrationSummary, MarketplaceId } from "../types";
import type { ProviderRuntime } from "./base.server";
import { describeProviders, getProvider, resolveMethod, statusFor } from "./registry.server";

type IntegrationRow = {
  marketplace: string;
  enabled: boolean;
  status: string;
  credentials: Record<string, string> | null;
  webhook_url: string | null;
  last_checked_at: string | null;
  last_error: string | null;
};

export async function loadIntegrations(): Promise<Map<MarketplaceId, IntegrationRow>> {
  const { data } = await supabaseAdmin
    .from("marketplace_integrations")
    .select("marketplace,enabled,status,credentials,webhook_url,last_checked_at,last_error");
  const map = new Map<MarketplaceId, IntegrationRow>();
  for (const row of (data ?? []) as IntegrationRow[]) map.set(row.marketplace as MarketplaceId, row);
  return map;
}

export function runtimeFor(row: IntegrationRow | undefined): ProviderRuntime {
  if (!row || !row.enabled) return { credentials: null, webhookUrl: null };
  return { credentials: row.credentials ?? {}, webhookUrl: row.webhook_url };
}

export async function runtimeForMarketplace(id: MarketplaceId): Promise<ProviderRuntime> {
  const { data } = await supabaseAdmin
    .from("marketplace_integrations")
    .select("marketplace,enabled,status,credentials,webhook_url,last_checked_at,last_error")
    .eq("marketplace", id)
    .maybeSingle();
  return runtimeFor((data as IntegrationRow | null) ?? undefined);
}

function mask(value: string): string {
  const v = value.trim();
  if (!v) return "";
  return v.length <= 4 ? "••••" : `••••${v.slice(-4)}`;
}

/** Client-safe view of every provider + its integration state. */
export async function listIntegrations(): Promise<{
  providers: ReturnType<typeof describeProviders>;
  integrations: IntegrationSummary[];
}> {
  const rows = await loadIntegrations();
  const providers = describeProviders();

  const integrations = providers.map((desc) => {
    const row = rows.get(desc.id);
    const provider = getProvider(desc.id);
    const runtime = runtimeFor(row);
    const enabled = row?.enabled ?? false;
    const filled: Record<string, string> = {};
    for (const field of desc.credentialFields) {
      const raw = row?.credentials?.[field.key] ?? "";
      if (raw) filled[field.key] = field.secret ? mask(raw) : raw;
    }
    return {
      marketplace: desc.id,
      enabled,
      status: statusFor(provider, runtime, enabled),
      activeMethod: enabled ? resolveMethod(provider, runtime) : "web",
      webhook_url: row?.webhook_url ?? null,
      last_checked_at: row?.last_checked_at ?? null,
      last_error: row?.last_error ?? null,
      filled,
    } satisfies IntegrationSummary;
  });

  return { providers, integrations };
}

export type IntegrationPatch = {
  marketplace: MarketplaceId;
  enabled?: boolean;
  webhook_url?: string | null;
  /** Only keys present are written. Empty string clears a credential. */
  credentials?: Record<string, string>;
};

export async function saveIntegration(patch: IntegrationPatch): Promise<IntegrationSummary> {
  const provider = getProvider(patch.marketplace);
  const allowed = new Set(provider.credentialFields.map((f) => f.key));

  const { data: existing } = await supabaseAdmin
    .from("marketplace_integrations")
    .select("credentials")
    .eq("marketplace", patch.marketplace)
    .maybeSingle();

  const credentials: Record<string, string> = {
    ...(((existing?.credentials as Record<string, string> | null) ?? {}) as Record<string, string>),
  };
  for (const [key, value] of Object.entries(patch.credentials ?? {})) {
    if (!allowed.has(key)) continue; // never store unknown fields
    const v = String(value ?? "").trim();
    if (v) credentials[key] = v.slice(0, 4000);
    else delete credentials[key];
  }

  const enabled = patch.enabled ?? false;
  const runtime: ProviderRuntime = enabled ? { credentials, webhookUrl: patch.webhook_url ?? null } : { credentials: null, webhookUrl: null };
  const status = statusFor(provider, runtime, enabled);

  const { error } = await supabaseAdmin.from("marketplace_integrations").upsert(
    {
      marketplace: patch.marketplace,
      enabled,
      status,
      credentials,
      webhook_url: patch.webhook_url ?? null,
      last_checked_at: new Date().toISOString(),
      last_error: status === "connected" ? null : undefined,
    },
    { onConflict: "marketplace" },
  );
  if (error) throw new Error(error.message);

  const { integrations } = await listIntegrations();
  return integrations.find((i) => i.marketplace === patch.marketplace)!;
}

/**
 * Connection test. Official API adapters are not implemented yet, so a
 * provider with complete credentials reports "ready" and the importer keeps
 * using the best currently available method.
 */
export async function testIntegration(id: MarketplaceId): Promise<{ status: string; message: string }> {
  const provider = getProvider(id);
  const runtime = await runtimeForMarketplace(id);
  const method = resolveMethod(provider, runtime);

  if (method === "api")
    return { status: "connected", message: `Credenciais completas. ${provider.name} usará a API oficial assim que o adaptador for ativado.` };
  if (method === "feed")
    return { status: "connected", message: `Feed configurado para ${provider.name}.` };
  if (!runtime.credentials)
    return { status: "disconnected", message: `Integração desativada — ${provider.name} usa o método alternativo de importação.` };
  return {
    status: "fallback",
    message: `Credenciais incompletas. ${provider.name} continuará importando pelo método alternativo.`,
  };
}
