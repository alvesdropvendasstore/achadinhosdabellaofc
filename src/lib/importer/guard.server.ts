// Normalizes the untrusted payload coming from the admin review screen.
import type { SavePayload } from "./pipeline.server";
import {
  IMPORT_METHODS,
  normalizeSyncFields,
  detectMarketplace,
  type ImportMethod,
  type MarketplaceId,
} from "./types";

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.trim() : fallback);
const numv = (v: unknown) => {
  const n = typeof v === "number" ? v : Number.parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
/** Keeps "não informado" as null instead of coercing to a fake 0. */
const nullableNum = (v: unknown, max?: number): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number.parseFloat(String(v));
  if (!Number.isFinite(n) || n <= 0) return null;
  return max ? Math.min(max, n) : n;
};
const bool = (v: unknown) => v === true;
const arr = (v: unknown, max = 20) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, max) : [];

const FREQUENCIES = ["manual", "hourly", "6h", "daily", "weekly"];

export function SavePayloadGuard(data: Record<string, unknown>): SavePayload {
  const affiliate_url = str(data.affiliate_url);
  if (!/^https?:\/\//i.test(affiliate_url)) throw new Error("Link de afiliado inválido.");
  const name = str(data.name).slice(0, 200);
  if (!name) throw new Error("O nome do produto é obrigatório.");

  const marketplace = (str(data.marketplace) || detectMarketplace(affiliate_url)) as MarketplaceId;
  const price = numv(data.price);
  const old_price = numv(data.old_price);
  const frequency = str(data.sync_frequency, "manual");

  return {
    summary: [],
    name,
    allow_duplicate: bool(data.allow_duplicate),
    slug: str(data.slug),
    short_description: str(data.short_description).slice(0, 300),
    description: str(data.description).slice(0, 4000),
    image_url: str(data.image_url),
    gallery: arr(data.gallery, 10),
    price,
    old_price: old_price > price ? old_price : 0,
    discount_pct: 0,
    rating: nullableNum(data.rating, 5),
    reviews: nullableNum(data.reviews) === null ? null : Math.round(nullableNum(data.reviews) as number),
    brand: str(data.brand).slice(0, 120),
    seller: str(data.seller).slice(0, 120),
    availability: str(data.availability).slice(0, 60),
    tags: arr(data.tags, 15),
    badges: arr(data.badges, 6),
    features: arr(data.features, 15),
    seo_title: str(data.seo_title).slice(0, 200),
    seo_description: str(data.seo_description).slice(0, 300),
    category_slug: null,
    category_id: str(data.category_id) || null,
    store_id: str(data.store_id) || null,
    store_name: str(data.store_name),
    marketplace,
    affiliate_url,
    source_url: str(data.source_url) || affiliate_url,
    coupon: str(data.coupon) || null,
    status: str(data.status) === "draft" ? "draft" : "published",
    auto_sync: bool(data.auto_sync),
    sync_frequency: FREQUENCIES.includes(frequency) ? frequency : "manual",
    sync_fields: normalizeSyncFields(data.sync_fields),
    import_method: (str(data.import_method) in IMPORT_METHODS
      ? (str(data.import_method) as ImportMethod)
      : "web") as ImportMethod,
    is_featured: bool(data.is_featured),
    is_hot: bool(data.is_hot),
    is_new: bool(data.is_new),
    is_bestseller: bool(data.is_bestseller),
    is_trending: bool(data.is_trending),
  };
}

/** Normalizes the marketplace integration form payload. */
export function IntegrationPatchGuard(data: Record<string, unknown>) {
  const marketplace = str(data.marketplace) as MarketplaceId;
  if (!marketplace) throw new Error("Marketplace inválido.");
  const rawCreds = (data.credentials ?? {}) as Record<string, unknown>;
  const credentials: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawCreds).slice(0, 20)) {
    if (typeof v === "string") credentials[k.slice(0, 60)] = v.trim().slice(0, 4000);
  }
  const webhook = str(data.webhook_url);
  if (webhook && !/^https:\/\//i.test(webhook)) throw new Error("A URL de webhook deve começar com https://");
  return {
    marketplace,
    enabled: bool(data.enabled),
    webhook_url: webhook || null,
    credentials,
  };
}
