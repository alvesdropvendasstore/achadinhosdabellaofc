// Provider contract for the modular Product Import Architecture (server only).
//
// Every marketplace is an independent module implementing MarketplaceProvider.
// Adding a new store = create a new module + register it. No existing code changes.
//
// SOLID notes:
// - Single responsibility: a provider only knows how to READ one marketplace.
//   Persistence, AI enrichment and image storage live in the pipeline.
// - Open/closed: new marketplaces extend BaseProvider instead of editing it.
// - Liskov: every provider is interchangeable behind this interface.
// - Interface segregation: optional API/feed hooks are opt-in per provider.
// - Dependency inversion: the pipeline depends on this abstraction only.

import {
  MARKETPLACES,
  type CredentialField,
  type ImportMethod,
  type MarketplaceId,
} from "../types";
import { scrapeUrl, type RawScrape } from "../extract.server";

/** Credentials resolved from the marketplace_integrations table (server only). */
export type ProviderCredentials = Record<string, string>;

export type ProviderRuntime = {
  /** null when the marketplace has no configured/enabled integration. */
  credentials: ProviderCredentials | null;
  webhookUrl: string | null;
};

/** Normalized read result — identical shape for API, feed and web sources. */
export type ProviderProduct = RawScrape;

export const EMPTY_PRODUCT: ProviderProduct = {
  finalUrl: "",
  title: "",
  description: "",
  images: [],
  price: 0,
  oldPrice: 0,
  rating: null,
  reviews: null,
  brand: "",
  seller: "",
  availability: "",
  text: "",
  canonicalUrl: "",
  siteName: "",
  sources: {},
};

export interface MarketplaceProvider {
  readonly id: MarketplaceId;
  readonly name: string;
  /** Methods this module implements, most preferred first. */
  readonly supportedMethods: ImportMethod[];
  readonly credentialFields: CredentialField[];
  readonly supportsWebhook: boolean;
  readonly hint: string;

  /** True when this provider handles the given URL. */
  detect(url: string): boolean;
  /** Strips affiliate noise/redirect wrappers so duplicates are detectable. */
  canonicalize(url: string): string;

  /** True when stored credentials are complete enough to call the official API. */
  hasApiCredentials(runtime: ProviderRuntime): boolean;
  /** True when a structured product feed is configured. */
  hasFeed(runtime: ProviderRuntime): boolean;

  fetchProduct(url: string, method: ImportMethod, runtime: ProviderRuntime): Promise<ProviderProduct>;
  fetchImages(product: ProviderProduct): string[];
  fetchPrice(product: ProviderProduct): { price: number; oldPrice: number };
  /** null when the source has no rating/review data — never fabricate zeros. */
  fetchReviews(product: ProviderProduct): { rating: number | null; reviews: number | null };
  fetchAvailability(product: ProviderProduct): string;
  /** Provider-specific cleanup applied after the raw read. */
  normalize(product: ProviderProduct): ProviderProduct;
}

/**
 * Default implementation: web import (public page reading) + manual fallback.
 * Marketplaces override `apiFetchProduct`/`feedFetchProduct` once official
 * credentials exist — nothing else in the system has to change.
 */
export abstract class BaseProvider implements MarketplaceProvider {
  abstract readonly id: MarketplaceId;
  readonly hosts: RegExp = /$^/;
  readonly credentialFields: CredentialField[] = [];
  readonly supportsWebhook: boolean = false;
  readonly hint: string = "Importação pela leitura da página pública.";

  get name(): string {
    return MARKETPLACES[this.id].name;
  }

  /** Web + manual are always available; API/feed are added by subclasses. */
  get supportedMethods(): ImportMethod[] {
    const extra: ImportMethod[] = [];
    if (this.implementsApi) extra.push("api");
    if (this.implementsFeed) extra.push("feed");
    return [...extra, "web", "manual"];
  }

  protected readonly implementsApi: boolean = false;
  protected readonly implementsFeed: boolean = false;

  detect(url: string): boolean {
    try {
      return this.hosts.test(new URL(url).hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  canonicalize(url: string): string {
    try {
      const u = new URL(url);
      for (const k of [...u.searchParams.keys()]) {
        if (/^(utm_|ref|tag|aff|source|pd_rd|psc|th|linkCode|creative)/i.test(k)) u.searchParams.delete(k);
      }
      u.hash = "";
      return u.toString();
    } catch {
      return url;
    }
  }

  hasApiCredentials(runtime: ProviderRuntime): boolean {
    if (!this.implementsApi) return false;
    const creds = runtime.credentials;
    if (!creds) return false;
    return this.credentialFields
      .filter((f) => f.secret)
      .every((f) => Boolean(creds[f.key]?.trim()));
  }

  hasFeed(runtime: ProviderRuntime): boolean {
    return this.implementsFeed && Boolean(runtime.credentials?.feed_url?.trim());
  }

  async fetchProduct(url: string, method: ImportMethod, runtime: ProviderRuntime): Promise<ProviderProduct> {
    if (method === "api") return this.normalize(await this.apiFetchProduct(url, runtime));
    if (method === "feed") return this.normalize(await this.feedFetchProduct(url, runtime));
    if (method === "manual") return { ...EMPTY_PRODUCT, finalUrl: url };
    return this.normalize(await this.webFetchProduct(url));
  }

  /** Web import: public page reading, works for every marketplace today. */
  protected async webFetchProduct(url: string): Promise<ProviderProduct> {
    return scrapeUrl(url);
  }

  /**
   * Official API adapter. Subclasses override this once credentials are
   * available; the base implementation signals "not implemented" so the
   * resolver transparently falls back to the next method.
   */
  protected async apiFetchProduct(_url: string, _runtime: ProviderRuntime): Promise<ProviderProduct> {
    throw new ProviderMethodUnavailable(`A API oficial da ${this.name} ainda não está disponível.`);
  }

  /** Structured feed adapter (CSV/XML/JSON catalog). */
  protected async feedFetchProduct(_url: string, _runtime: ProviderRuntime): Promise<ProviderProduct> {
    throw new ProviderMethodUnavailable(`Nenhum feed de produtos configurado para ${this.name}.`);
  }

  fetchImages(product: ProviderProduct): string[] {
    return product.images;
  }

  fetchPrice(product: ProviderProduct): { price: number; oldPrice: number } {
    return { price: product.price, oldPrice: product.oldPrice };
  }

  fetchReviews(product: ProviderProduct): { rating: number | null; reviews: number | null } {
    return { rating: product.rating, reviews: product.reviews };
  }

  fetchAvailability(product: ProviderProduct): string {
    return product.availability || "Em estoque";
  }

  normalize(product: ProviderProduct): ProviderProduct {
    const title = product.title.replace(/\s+/g, " ").trim();
    const price = product.price > 0 ? product.price : 0;
    const oldPrice = product.oldPrice > price ? product.oldPrice : 0;
    const rating =
      product.rating === null || !Number.isFinite(product.rating) || product.rating <= 0
        ? null
        : Math.min(5, Math.round(product.rating * 10) / 10);
    const reviews =
      product.reviews === null || !Number.isFinite(product.reviews) || product.reviews <= 0
        ? null
        : Math.round(product.reviews);
    return {
      ...product,
      title,
      description: product.description.replace(/\s+/g, " ").trim(),
      price,
      oldPrice,
      rating,
      reviews,
      images: [...new Set(product.images)].slice(0, 12),
    };
  }
}

/** Thrown by a provider when a method is not usable — triggers fallback. */
export class ProviderMethodUnavailable extends Error {}

/** Standard OAuth-ish credential set reused by most affiliate programs. */
export const OAUTH_FIELDS: CredentialField[] = [
  { key: "api_key", label: "API Key", secret: true },
  { key: "client_id", label: "Client ID", secret: false },
  { key: "client_secret", label: "Client Secret", secret: true },
  { key: "access_token", label: "Access Token", secret: true },
  { key: "refresh_token", label: "Refresh Token", secret: true },
];

export const FEED_FIELD: CredentialField = { key: "feed_url", label: "URL do feed de produtos", secret: false };
