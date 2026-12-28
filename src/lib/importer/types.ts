// Client-safe shared types for the Smart Product Importer.
// This file must never import server-only modules: it is consumed by admin UI too.

export type MarketplaceId =
  | "amazon"
  | "mercado-livre"
  | "shopee"
  | "aliexpress"
  | "magazine-luiza"
  | "casas-bahia"
  | "kabum"
  | "americanas"
  | "temu"
  | "shein"
  | "outro";

export type MarketplaceInfo = {
  id: MarketplaceId;
  name: string;
  color: string; // tailwind classes for the badge
  emoji: string;
};

export const MARKETPLACES: Record<MarketplaceId, MarketplaceInfo> = {
  amazon: { id: "amazon", name: "Amazon", color: "bg-orange-500 text-white", emoji: "📦" },
  "mercado-livre": { id: "mercado-livre", name: "Mercado Livre", color: "bg-yellow-400 text-black", emoji: "🛒" },
  shopee: { id: "shopee", name: "Shopee", color: "bg-orange-600 text-white", emoji: "🧡" },
  aliexpress: { id: "aliexpress", name: "AliExpress", color: "bg-red-600 text-white", emoji: "🌏" },
  "magazine-luiza": { id: "magazine-luiza", name: "Magazine Luiza", color: "bg-blue-600 text-white", emoji: "💙" },
  "casas-bahia": { id: "casas-bahia", name: "Casas Bahia", color: "bg-blue-700 text-white", emoji: "🏠" },
  kabum: { id: "kabum", name: "KaBuM!", color: "bg-orange-500 text-white", emoji: "🎮" },
  americanas: { id: "americanas", name: "Americanas", color: "bg-red-500 text-white", emoji: "🇺🇸" },
  temu: { id: "temu", name: "Temu", color: "bg-orange-500 text-white", emoji: "🟠" },
  shein: { id: "shein", name: "SHEIN", color: "bg-neutral-800 text-white", emoji: "👗" },
  outro: { id: "outro", name: "Outra loja", color: "bg-muted text-foreground", emoji: "🔗" },
};

/** Detects the marketplace of an affiliate URL. Add new hosts here to support new stores. */
export const MARKETPLACE_MATCHERS: { id: MarketplaceId; hosts: RegExp }[] = [
  { id: "amazon", hosts: /(^|\.)(amazon\.[a-z.]+|amzn\.to|amzn\.com|amzn\.eu)$/i },
  { id: "mercado-livre", hosts: /(^|\.)(mercadolivre\.com(\.br)?|mercadolibre\.com(\.[a-z]+)?|mlb\.la|meli\.li|meli\.la|mercadolivre\.com\.br)$/i },
  { id: "shopee", hosts: /(^|\.)(shopee\.[a-z.]+|shp\.ee|shope\.ee|s\.shopee\.[a-z.]+)$/i },
  { id: "aliexpress", hosts: /(^|\.)(aliexpress\.[a-z.]+|s\.click\.aliexpress\.com)$/i },
  { id: "magazine-luiza", hosts: /(^|\.)(magazineluiza\.com\.br|magazinevoce\.com\.br|magalu\.com)$/i },
  { id: "casas-bahia", hosts: /(^|\.)(casasbahia\.com\.br)$/i },
  { id: "kabum", hosts: /(^|\.)(kabum\.com\.br)$/i },
  { id: "americanas", hosts: /(^|\.)(americanas\.com\.br)$/i },
  { id: "temu", hosts: /(^|\.)(temu\.com)$/i },
  { id: "shein", hosts: /(^|\.)(shein\.com(\.br)?)$/i },
];

export function detectMarketplace(url: string): MarketplaceId {
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const m of MARKETPLACE_MATCHERS) if (m.hosts.test(host)) return m.id;
  } catch {
    /* invalid URL */
  }
  return "outro";
}

/**
 * Store detection that never relies on the affiliate URL alone.
 * Priority: original URL → final URL after redirects → canonical URL → site name/meta text.
 */
export function detectMarketplaceFromHints(hints: {
  url?: string;
  finalUrl?: string;
  canonicalUrl?: string;
  siteName?: string;
}): MarketplaceId {
  for (const candidate of [hints.finalUrl, hints.canonicalUrl, hints.url]) {
    if (!candidate) continue;
    const id = detectMarketplace(candidate);
    if (id !== "outro") return id;
  }
  const name = (hints.siteName ?? "").toLowerCase();
  if (name) {
    for (const info of Object.values(MARKETPLACES)) {
      if (info.id === "outro") continue;
      if (name.includes(info.name.toLowerCase().replace("!", ""))) return info.id;
    }
    if (/mercado\s*(livre|libre)/.test(name)) return "mercado-livre";
  }
  return "outro";
}

// ---------------------------------------------------------------------------
// Import methods — the importer always picks the best available source.
// ---------------------------------------------------------------------------

export type ImportMethod = "api" | "feed" | "web" | "manual";

export const IMPORT_METHODS: Record<ImportMethod, { label: string; short: string; tone: string }> = {
  api: { label: "API oficial", short: "API", tone: "bg-success/20 text-success" },
  feed: { label: "Feed de produtos", short: "Feed", tone: "bg-sky-500/20 text-sky-400" },
  web: { label: "Leitura da página (método alternativo)", short: "Web", tone: "bg-primary/20 text-primary" },
  manual: { label: "Preenchimento manual", short: "Manual", tone: "bg-muted text-muted-foreground" },
};

/** Priority order used by the resolver: first supported + configured wins. */
export const METHOD_PRIORITY: ImportMethod[] = ["api", "feed", "web", "manual"];

export type IntegrationStatus = "connected" | "fallback" | "disconnected";

export const STATUS_INDICATOR: Record<IntegrationStatus, { label: string; dot: string; text: string }> = {
  connected: { label: "Conectado", dot: "bg-success", text: "text-success" },
  fallback: { label: "Importação alternativa", dot: "bg-primary", text: "text-primary" },
  disconnected: { label: "Não configurado", dot: "bg-muted-foreground", text: "text-muted-foreground" },
};

export type CredentialField = {
  key: string;
  label: string;
  /** Secret values are stored write-only: the UI only ever sees a masked hint. */
  secret: boolean;
};

/** Client-safe description of a provider module, produced by the server registry. */
export type ProviderDescriptor = {
  id: MarketplaceId;
  name: string;
  emoji: string;
  color: string;
  /** Methods the module implements, in priority order. */
  supportedMethods: ImportMethod[];
  credentialFields: CredentialField[];
  supportsWebhook: boolean;
  /** Docs hint shown on the integration card. */
  hint: string;
};

/** Client-safe integration state (never contains secret values). */
export type IntegrationSummary = {
  marketplace: MarketplaceId;
  enabled: boolean;
  status: IntegrationStatus;
  activeMethod: ImportMethod;
  webhook_url: string | null;
  last_checked_at: string | null;
  last_error: string | null;
  /** key -> masked hint ("••••1234") for credentials already stored. */
  filled: Record<string, string>;
};

// ---------------------------------------------------------------------------
// Smart update rules
// ---------------------------------------------------------------------------

export type SyncFieldKey =
  | "price"
  | "rating"
  | "availability"
  | "discount"
  | "images"
  | "status"
  | "title"
  | "description"
  | "seo"
  | "category"
  | "badges";

export const SYNC_FIELDS: { key: SyncFieldKey; label: string; protected: boolean }[] = [
  { key: "price", label: "Preço", protected: false },
  { key: "discount", label: "Desconto", protected: false },
  { key: "rating", label: "Nota e avaliações", protected: false },
  { key: "availability", label: "Disponibilidade", protected: false },
  { key: "images", label: "Imagens", protected: false },
  { key: "status", label: "Status do produto", protected: false },
  { key: "title", label: "Título personalizado", protected: true },
  { key: "description", label: "Descrição personalizada", protected: true },
  { key: "seo", label: "Campos de SEO", protected: true },
  { key: "category", label: "Categoria", protected: true },
  { key: "badges", label: "Selos e destaques", protected: true },
];

export type SyncFieldRules = Record<SyncFieldKey, boolean>;

export const DEFAULT_SYNC_FIELDS: SyncFieldRules = {
  price: true,
  rating: true,
  availability: true,
  discount: true,
  images: false,
  status: false,
  title: false,
  description: false,
  seo: false,
  category: false,
  badges: false,
};

export function normalizeSyncFields(value: unknown): SyncFieldRules {
  const src = (value ?? {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SYNC_FIELDS };
  for (const f of SYNC_FIELDS) if (typeof src[f.key] === "boolean") out[f.key] = src[f.key] as boolean;
  return out;
}

export const SYNC_FREQUENCIES: { value: string; label: string }[] = [
  { value: "hourly", label: "A cada hora" },
  { value: "6h", label: "A cada 6 horas" },
  { value: "daily", label: "Diariamente" },
  { value: "weekly", label: "Semanalmente" },
  { value: "manual", label: "Somente manual" },
];

// ---------------------------------------------------------------------------
// Import payloads
// ---------------------------------------------------------------------------

/** Where a given field's value came from — powers the import summary. */
export type FieldOrigin = "api" | "feed" | "metadata" | "opengraph" | "jsonld" | "html" | "ai" | "none";

export const FIELD_ORIGIN_LABEL: Record<FieldOrigin, string> = {
  api: "API oficial",
  feed: "Feed de produtos",
  metadata: "Metadados do produto",
  opengraph: "Open Graph",
  jsonld: "JSON-LD",
  html: "Leitura da página",
  ai: "Complementado por IA",
  none: "Não encontrado",
};

export type ImportSummaryItem = {
  key: string;
  label: string;
  found: boolean;
  origin: FieldOrigin;
  /** Human-readable value shown in the summary ("R$ 199,90", "4.8", "5 imagens"). */
  value: string;
};

export type ImportedProduct = {
  name: string;
  short_description: string;
  description: string;
  image_url: string;
  gallery: string[];
  price: number;
  old_price: number;
  discount_pct: number;
  /** null = a origem não informou nota. Nunca gravamos 0. */
  rating: number | null;
  /** null = a origem não informou número de avaliações. */
  reviews: number | null;
  brand: string;
  seller: string;
  availability: string;
  tags: string[];
  badges: string[];
  features: string[];
  seo_title: string;
  seo_description: string;
  category_slug: string | null;
  category_id: string | null;
  store_id: string | null;
  store_name: string;
  marketplace: MarketplaceId;
  affiliate_url: string;
  source_url: string;
  slug: string;
  /** How this product was read. */
  import_method: ImportMethod;
  /** Per-field detection report shown right after the import. */
  summary: ImportSummaryItem[];
};

export type ImportOutcome =
  | {
      ok: true;
      product: ImportedProduct;
      method: ImportMethod;
      duration_ms: number;
      duplicate: null | { id: string; slug: string; name: string };
    }
  | {
      ok: false;
      url: string;
      marketplace: MarketplaceId;
      method: ImportMethod;
      duration_ms: number;
      error: string;
      /** true when the admin can still finish the product by hand. */
      manual_fallback: boolean;
    };
