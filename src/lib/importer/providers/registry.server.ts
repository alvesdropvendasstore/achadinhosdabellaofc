// Provider registry + import-method resolver (server only).
import {
  METHOD_PRIORITY,
  MARKETPLACES,
  type ImportMethod,
  type IntegrationStatus,
  type MarketplaceId,
  type ProviderDescriptor,
} from "../types";
import { GENERIC_PROVIDER, PROVIDER_MODULES } from "./marketplaces.server";
import type { MarketplaceProvider, ProviderRuntime } from "./base.server";

export const PROVIDERS: MarketplaceProvider[] = PROVIDER_MODULES;

export function getProvider(id: MarketplaceId): MarketplaceProvider {
  return PROVIDERS.find((p) => p.id === id) ?? GENERIC_PROVIDER;
}

export function providerForUrl(url: string): MarketplaceProvider {
  return PROVIDERS.find((p) => p.detect(url)) ?? GENERIC_PROVIDER;
}

export function describeProviders(): ProviderDescriptor[] {
  return PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    emoji: MARKETPLACES[p.id].emoji,
    color: MARKETPLACES[p.id].color,
    supportedMethods: p.supportedMethods,
    credentialFields: p.credentialFields,
    supportsWebhook: p.supportsWebhook,
    hint: p.hint,
  }));
}

/**
 * Picks the best available source for a provider, in priority order:
 * official API -> structured feed -> web import -> manual.
 * The administrator never has to choose.
 */
export function resolveMethod(provider: MarketplaceProvider, runtime: ProviderRuntime): ImportMethod {
  for (const method of METHOD_PRIORITY) {
    if (!provider.supportedMethods.includes(method)) continue;
    if (method === "api" && !provider.hasApiCredentials(runtime)) continue;
    if (method === "feed" && !provider.hasFeed(runtime)) continue;
    return method;
  }
  return "manual";
}

/** Ordered list of methods to attempt, so a failing source falls back automatically. */
export function methodChain(provider: MarketplaceProvider, runtime: ProviderRuntime): ImportMethod[] {
  const best = resolveMethod(provider, runtime);
  const from = METHOD_PRIORITY.indexOf(best);
  return METHOD_PRIORITY.slice(from).filter((m) => provider.supportedMethods.includes(m));
}

export function statusFor(provider: MarketplaceProvider, runtime: ProviderRuntime, enabled: boolean): IntegrationStatus {
  if (!enabled) return "disconnected";
  const method = resolveMethod(provider, runtime);
  if (method === "api" || method === "feed") return "connected";
  return "fallback";
}
