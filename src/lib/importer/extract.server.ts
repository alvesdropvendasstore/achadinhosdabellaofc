// Server-only scraping + AI enrichment pipeline for the Smart Product Importer.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { detectMarketplace, MARKETPLACES, type ImportedProduct, type MarketplaceId } from "./types";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export type RawScrape = {
  finalUrl: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  oldPrice: number;
  /** null = não encontrado na origem (nunca gravamos 0 como se fosse real). */
  rating: number | null;
  reviews: number | null;
  brand: string;
  seller: string;
  availability: string;
  text: string;
  /** ID da publicação do marketplace, quando identificável no HTML. */
  marketplaceItemId?: string;
  /** ID do produto de catálogo do Mercado Livre, quando disponível. */
  catalogProductId?: string;
  /** URL canônica declarada na página (usada para detectar a loja). */
  canonicalUrl: string;
  /** og:site_name / nome da loja declarado na página. */
  siteName: string;
  /** De onde cada campo veio: api | feed | metadata | opengraph | jsonld | html. */
  sources: FieldSources;
};

export type FieldSource = "api" | "feed" | "metadata" | "opengraph" | "jsonld" | "html" | "ai";
export type FieldSources = Partial<Record<string, FieldSource>>;

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function meta(html: string, prop: string): string {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  const alt = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i",
  );
  const m = html.match(re) ?? html.match(alt);
  return m ? decodeEntities(m[1]).trim() : "";
}

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v !== "string") return 0;
  const cleaned = v.replace(/[^\d.,]/g, "");
  if (!cleaned) return 0;
  // pt-BR: 1.234,56 — en: 1,234.56
  const normalized =
    cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(/,/g, "");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

type JsonLdNode = Record<string, unknown>;

function collectJsonLd(html: string): JsonLdNode[] {
  const out: JsonLdNode[] = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const push = (n: unknown) => {
        if (!n || typeof n !== "object") return;
        const node = n as JsonLdNode;
        out.push(node);
        const graph = node["@graph"];
        if (Array.isArray(graph)) graph.forEach(push);
      };
      Array.isArray(parsed) ? parsed.forEach(push) : push(parsed);
    } catch {
      /* malformed json-ld */
    }
  }
  return out;
}

function findProductNode(nodes: JsonLdNode[]): JsonLdNode | null {
  return (
    nodes.find((n) => {
      const t = n["@type"];
      const types = Array.isArray(t) ? t : [t];
      return types.some((x) => typeof x === "string" && x.toLowerCase() === "product");
    }) ?? null
  );
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function absolutize(src: string, base: string): string | null {
  try {
    const u = new URL(src, base);
    if (!/^https?:$/.test(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function looksLikeProductImage(u: string): boolean {
  if (!/\.(jpe?g|png|webp|avif)(\?|$)/i.test(u)) return false;
  if (/(sprite|logo|icon|pixel|placeholder|banner|avatar|flag)/i.test(u)) return false;
  return true;
}

/** Parses a number but returns null when the value is absent/unparseable. */
function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = num(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function firstMatch(html: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * Rating fallback chain (JSON-LD is handled by the caller):
 * embedded product metadata → microdata → marketplace-specific markup.
 */
function ratingFromHtml(html: string): number | null {
  const raw = firstMatch(html, [
    /"ratingValue"\s*:\s*"?([\d.,]+)"?/i,
    /<meta[^>]+itemprop=["']ratingValue["'][^>]*content=["']([\d.,]+)["']/i,
    /itemprop=["']ratingValue["'][^>]*>\s*([\d.,]+)/i,
    /"rating_star"\s*:\s*([\d.]+)/i, // Shopee
    /"average"\s*:\s*"?([\d.,]+)"?/i, // Mercado Livre
    /"reviewRating"\s*:\s*"?([\d.,]+)"?/i,
    /class="a-icon-alt"[^>]*>\s*([\d.,]+)\s*de\s*5/i, // Amazon pt-BR
    /([\d.,]+)\s*(?:out of|de)\s*5\s*(?:stars|estrelas)/i,
  ]);
  const n = raw === null ? null : num(raw);
  if (n === null || !Number.isFinite(n) || n <= 0 || n > 5) return null;
  return Math.round(n * 10) / 10;
}

/** Review-count fallback chain, mirroring the rating chain. */
function reviewsFromHtml(html: string): number | null {
  const raw = firstMatch(html, [
    /"reviewCount"\s*:\s*"?([\d.,]+)"?/i,
    /"ratingCount"\s*:\s*"?([\d.,]+)"?/i,
    /<meta[^>]+itemprop=["'](?:reviewCount|ratingCount)["'][^>]*content=["']([\d.,]+)["']/i,
    /"review_count"\s*:\s*([\d]+)/i, // Shopee
    /"total"\s*:\s*([\d]+)\s*,\s*"rating_levels"/i,
    /([\d.,]+)\s*(?:avalia[çc][õo]es|opini[õo]es|classifica[çc][õo]es|ratings|reviews)/i,
  ]);
  const n = raw === null ? null : num(raw);
  if (n === null || !Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

export async function scrapeUrl(url: string): Promise<RawScrape> {
  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "pt-BR,pt;q=0.9,en;q=0.8",
    },
  });
  if (!res.ok) throw new Error(`A loja respondeu ${res.status}. O link pode exigir login ou estar bloqueando robôs.`);
  const html = await res.text();
  const finalUrl = res.url || url;

  const sources: FieldSources = {};

  const nodes = collectJsonLd(html);
  const product = findProductNode(nodes) ?? {};
  const offersRaw = product["offers"];
  const offer = (Array.isArray(offersRaw) ? offersRaw[0] : offersRaw) as JsonLdNode | undefined;
  const agg = product["aggregateRating"] as JsonLdNode | undefined;
  const brandNode = product["brand"];
  const brand =
    typeof brandNode === "string"
      ? brandNode
      : brandNode && typeof brandNode === "object"
        ? String((brandNode as JsonLdNode)["name"] ?? "")
        : "";
  if (brand) sources.brand = "jsonld";

  const images = new Set<string>();
  const pushImg = (raw: unknown, from: FieldSource) => {
    if (typeof raw !== "string") return;
    const abs = absolutize(raw, finalUrl);
    if (abs && looksLikeProductImage(abs)) {
      if (!images.has(abs) && !sources.images) sources.images = from;
      images.add(abs);
    }
  };
  const jsonImages = product["image"];
  if (Array.isArray(jsonImages)) jsonImages.forEach((i) => pushImg(i, "jsonld"));
  else pushImg(jsonImages, "jsonld");
  pushImg(meta(html, "og:image"), "opengraph");

  // Generic scan of large images inside the markup (works for most marketplaces).
  const imgRe = /<img[^>]+(?:data-src|data-zoom-image|src)=["']([^"']+)["']/gi;
  let im: RegExpExecArray | null;
  while ((im = imgRe.exec(html)) && images.size < 12) pushImg(im[1], "html");

  // Price: JSON-LD → product metadata → Open Graph.
  const priceJson = numOrNull(offer?.["price"] ?? offer?.["lowPrice"]);
  const priceMeta = numOrNull(meta(html, "product:price:amount") || meta(html, "og:price:amount"));
  const priceHtml = numOrNull(firstMatch(html, [/"(?:salePrice|price|current_price)"\s*:\s*"?([\d.,]+)"?/i]));
  const price = priceJson ?? priceMeta ?? priceHtml ?? 0;
  if (price) sources.price = priceJson ? "jsonld" : priceMeta ? "metadata" : "html";

  const oldJson = numOrNull(offer?.["highPrice"]);
  const oldMeta = numOrNull(meta(html, "product:original_price:amount"));
  const oldHtml = numOrNull(
    firstMatch(html, [/"(?:listPrice|originalPrice|original_price|price_before_discount)"\s*:\s*"?([\d.,]+)"?/i]),
  );
  const oldPrice = oldJson ?? oldMeta ?? oldHtml ?? 0;
  if (oldPrice) sources.old_price = oldJson ? "jsonld" : oldMeta ? "metadata" : "html";

  // Rating / reviews: JSON-LD first, then metadata/HTML parsers. Never zero.
  const ratingJson = numOrNull(agg?.["ratingValue"]);
  const ratingHtml = ratingFromHtml(html);
  const rating = ratingJson !== null && ratingJson <= 5 ? Math.round(ratingJson * 10) / 10 : ratingHtml;
  if (rating !== null) sources.rating = ratingJson !== null ? "jsonld" : "html";

  const reviewsJson = numOrNull(agg?.["reviewCount"] ?? agg?.["ratingCount"]);
  const reviewsHtml = reviewsFromHtml(html);
  const reviews = reviewsJson !== null ? Math.round(reviewsJson) : reviewsHtml;
  if (reviews !== null) sources.reviews = reviewsJson !== null ? "jsonld" : "html";

  const availabilityRaw = String(offer?.["availability"] ?? "");
  const availability = availabilityRaw
    ? /InStock/i.test(availabilityRaw)
      ? "Em estoque"
      : "Indisponível"
    : /(fora de estoque|indispon[ií]vel|out of stock|esgotado)/i.test(html)
      ? "Indisponível"
      : "";
  if (availability) sources.availability = availabilityRaw ? "jsonld" : "html";

  const sellerNode = offer?.["seller"];
  const seller =
    sellerNode && typeof sellerNode === "object" ? String((sellerNode as JsonLdNode)["name"] ?? "") : "";
  if (seller) sources.seller = "jsonld";

  const bodyText = stripTags(html).slice(0, 6000);

  // Store detection hints: canonical link + site name, both survive affiliate redirects.
  const canonicalRaw =
    html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1] ??
    meta(html, "og:url");
  const canonicalUrl = canonicalRaw ? (absolutize(canonicalRaw, finalUrl) ?? "") : "";
  const itemIdRaw = firstMatch(html, [
    /"(?:item_id|itemId|ITEM_ID)"\s*:\s*"(MLB-?\d{6,})"/i,
    /"id"\s*:\s*"(MLB-?\d{6,})"\s*,\s*"(?:site_id|title|price)"/i,
  ]);
  const urlItemId = !/\/p\//i.test(new URL(finalUrl).pathname)
    ? finalUrl.match(/\/(MLB-?\d{6,})(?:[/?#]|$)/i)?.[1] ?? null
    : null;
  const marketplaceItemId = (itemIdRaw ?? urlItemId)?.replace("-", "").toUpperCase();
  const catalogProductId = firstMatch(html, [
    /"(?:catalog_product_id|catalogProductId)"\s*:\s*"(MLB-?\d{6,})"/i,
  ])?.replace("-", "").toUpperCase();
  const siteName = meta(html, "og:site_name") || meta(html, "application-name");

  const jsonTitle = String(product["name"] ?? "");
  const ogTitle = meta(html, "og:title");
  const title =
    jsonTitle || ogTitle || decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  if (title) sources.title = jsonTitle ? "jsonld" : ogTitle ? "opengraph" : "html";

  const jsonDesc = String(product["description"] ?? "");
  const ogDesc = meta(html, "og:description");
  const description = jsonDesc || ogDesc || meta(html, "description");
  if (description) sources.description = jsonDesc ? "jsonld" : ogDesc ? "opengraph" : "metadata";

  return {
    finalUrl,
    title,
    description,
    images: [...images],
    price,
    oldPrice,
    rating,
    reviews,
    brand,
    seller,
    availability,
    text: bodyText,
    canonicalUrl,
    marketplaceItemId,
    catalogProductId,
    siteName,
    sources,
  };
}


// ---------------- Mercado Livre official reviews API ----------------

/**
 * Retrieves the exact public rating and review total for a Mercado Livre
 * listing. The official endpoint requires a valid OAuth access token.
 * Returns null on missing credentials, unsupported/catalog-only URLs, or
 * temporary API errors so the HTML parser can remain the fallback.
 */
export async function fetchMercadoLivreReviews(
  raw: RawScrape,
  accessToken?: string | null,
): Promise<{ rating: number | null; reviews: number | null } | null> {
  const itemId =
    raw.marketplaceItemId ??
    (!/\/p\//i.test(new URL(raw.finalUrl).pathname)
      ? raw.finalUrl.match(/\/(MLB-?\d{6,})(?:[/?#]|$)/i)?.[1]?.replace("-", "").toUpperCase()
      : null);
  if (!itemId || !/^MLB\d{6,}$/.test(itemId) || !accessToken?.trim()) return null;

  try {
    const endpoint = new URL(`https://api.mercadolibre.com/reviews/item/${itemId}`);
    if (raw.catalogProductId) endpoint.searchParams.set("catalog_product_id", raw.catalogProductId);
    const response = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;

    const payload = (await response.json()) as {
      rating_average?: unknown;
      stars?: unknown;
      paging?: { total?: unknown; total_pageable?: unknown };
    };
    const ratingValue = Number(payload.rating_average ?? payload.stars);
    const reviewValue = Number(payload.paging?.total);
    const rating =
      Number.isFinite(ratingValue) && ratingValue > 0 && ratingValue <= 5
        ? Math.round(ratingValue * 10) / 10
        : null;
    const reviews =
      Number.isFinite(reviewValue) && reviewValue > 0 ? Math.round(reviewValue) : null;

    if (rating !== null) raw.sources.rating = "api";
    if (reviews !== null) raw.sources.reviews = "api";
    return rating !== null || reviews !== null ? { rating, reviews } : null;
  } catch {
    return null;
  }
}
\n// ---------------- AI enrichment ----------------

type AiResult = {
  name: string;
  short_description: string;
  description: string;
  features: string[];
  tags: string[];
  badges: string[];
  category_slug: string | null;
  brand: string;
  seo_title: string;
  seo_description: string;
  price?: number;
  old_price?: number;
  rating?: number;
  reviews?: number;
};

export async function enrichWithAi(params: {
  raw: RawScrape;
  marketplace: MarketplaceId;
  categories: { slug: string; name: string }[];
}): Promise<AiResult | null> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) return null;

  const { raw, marketplace, categories } = params;
  const prompt = `Você é um especialista em marketing de afiliados brasileiro.
A partir dos dados brutos abaixo de um produto da loja ${MARKETPLACES[marketplace].name}, gere conteúdo ORIGINAL em português do Brasil.

REGRAS:
- Nunca copie blocos de texto do marketplace: reescreva tudo.
- "description" deve ser curta, em bullets começando com "• ", máximo 6 linhas, focada em conversão.
- "short_description" máximo 120 caracteres.
- "tags": 4 a 8 palavras-chave minúsculas sem acento.
- "badges": escolha de 0 a 3 entre: "Mais vendido", "Oferta limitada", "Loja oficial", "Nota alta", "Oferta relâmpago".
- "category_slug": escolha exatamente um destes slugs existentes (ou null se nenhum servir): ${categories.map((c) => `${c.slug} (${c.name})`).join(", ") || "nenhuma"}.
- Se os preços/nota vierem vazios e você conseguir inferir do texto, preencha; caso contrário use 0.

DADOS BRUTOS:
Título: ${raw.title}
Marca: ${raw.brand}
Preço: ${raw.price}
Preço antigo: ${raw.oldPrice}
Nota: ${raw.rating} (${raw.reviews} avaliações)
Descrição: ${raw.description.slice(0, 1200)}
Página: ${raw.text.slice(0, 3000)}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: "google/gemini-3.6-flash",
      messages: [{ role: "user", content: prompt }],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "produto",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              name: { type: "string" },
              short_description: { type: "string" },
              description: { type: "string" },
              features: { type: "array", items: { type: "string" } },
              tags: { type: "array", items: { type: "string" } },
              badges: { type: "array", items: { type: "string" } },
              category_slug: { type: ["string", "null"] },
              brand: { type: "string" },
              seo_title: { type: "string" },
              seo_description: { type: "string" },
              price: { type: "number" },
              old_price: { type: "number" },
              rating: { type: "number" },
              reviews: { type: "number" },
            },
            required: [
              "name",
              "short_description",
              "description",
              "features",
              "tags",
              "badges",
              "category_slug",
              "brand",
              "seo_title",
              "seo_description",
              "price",
              "old_price",
              "rating",
              "reviews",
            ],
          },
        },
      },
    }),
  });

  if (res.status === 429) throw new Error("Limite de uso da IA atingido. Tente novamente em instantes.");
  if (res.status === 402) throw new Error("Créditos de IA esgotados. Adicione créditos para continuar importando.");
  if (!res.ok) return null;

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content;
  if (!content) return null;
  try {
    return JSON.parse(content) as AiResult;
  } catch {
    return null;
  }
}

// ---------------- images ----------------

export async function importImages(urls: string[], limit = 5): Promise<string[]> {
  const out: string[] = [];
  for (const url of urls.slice(0, limit)) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, referer: url } });
      if (!res.ok) continue;
      const type = res.headers.get("content-type") ?? "image/jpeg";
      if (!type.startsWith("image/")) continue;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength < 4000) continue; // skip tiny/placeholder images
      const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
      const path = `importados/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabaseAdmin.storage
        .from("products")
        .upload(path, bytes, { contentType: type, cacheControl: "31536000", upsert: false });
      if (error) continue;
      const { data } = await supabaseAdmin.storage
        .from("products")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (data?.signedUrl) out.push(data.signedUrl);
    } catch {
      /* skip broken image */
    }
  }
  return out;
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 70) || `produto-${Date.now().toString(36)}`
  );
}

export { detectMarketplace };
export type { ImportedProduct };
