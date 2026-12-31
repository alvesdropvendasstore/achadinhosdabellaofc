// Orchestration for the Smart Product Importer (server only).
// The pipeline depends only on the provider abstraction, never on a specific
// marketplace: adding a store requires no change in this file.

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  DEFAULT_SYNC_FIELDS,
  IMPORT_METHODS,
  MARKETPLACES,
  normalizeSyncFields,
  type ImportedProduct,
  type ImportMethod,
  type ImportOutcome,
  type SyncFieldRules,
  type FieldOrigin,
  type ImportSummaryItem,
  detectMarketplaceFromHints,
} from "./types";
import { enrichWithAi, fetchMercadoLivreReviews, importImages, slugify } from "./extract.server";
import { ProviderMethodUnavailable, type ProviderProduct } from "./providers/base.server";
import { methodChain, providerForUrl, getProvider, resolveMethod } from "./providers/registry.server";
import { runtimeForMarketplace } from "./providers/integrations.server";

type RpcCapable = {
  rpc: (fn: never, args: never) => PromiseLike<{ data: unknown }>;
};

export async function assertStaff(supabase: RpcCapable, userId: string) {
  const { data } = await (supabase.rpc as unknown as (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown }>)("is_staff", { _user_id: userId });
  if (data !== true) throw new Error("Acesso restrito: apenas administradores podem importar produtos.");
}

async function ensureStore(marketplaceName: string, slug: string): Promise<string | null> {
  const { data: existing } = await supabaseAdmin.from("stores").select("id").eq("slug", slug).maybeSingle();
  if (existing?.id) return existing.id;
  const { data } = await supabaseAdmin
    .from("stores")
    .insert({ slug, name: marketplaceName, active: true })
    .select("id")
    .maybeSingle();
  return data?.id ?? null;
}

async function logImport(entry: {
  url: string;
  marketplace: string;
  method: ImportMethod;
  status: string;
  error?: string | null;
  title?: string | null;
  product_id?: string | null;
  duration_ms: number;
  userId: string;
}) {
  await supabaseAdmin.from("product_imports").insert({
    url: entry.url,
    marketplace: entry.marketplace,
    method: entry.method,
    status: entry.status,
    error: entry.error ?? null,
    title: entry.title ?? null,
    product_id: entry.product_id ?? null,
    duration_ms: entry.duration_ms,
    finished_at: new Date().toISOString(),
    created_by: entry.userId,
  });
}

/** Reads the product using the best available source, falling back automatically. */
async function readWithFallback(
  url: string,
  chain: ImportMethod[],
  provider: ReturnType<typeof providerForUrl>,
  runtime: Awaited<ReturnType<typeof runtimeForMarketplace>>,
): Promise<{ raw: ProviderProduct; method: ImportMethod; notes: string[] }> {
  const notes: string[] = [];
  let lastError: Error | null = null;

  for (const method of chain) {
    if (method === "manual") {
      return { raw: { ...(await provider.fetchProduct(url, "manual", runtime)) }, method, notes };
    }
    try {
      const raw = await provider.fetchProduct(url, method, runtime);
      if (!raw.title) throw new Error("Nenhum dado de produto encontrado nesta fonte.");
      return { raw, method, notes };
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      notes.push(
        e instanceof ProviderMethodUnavailable
          ? `${IMPORT_METHODS[method].label}: indisponível.`
          : `${IMPORT_METHODS[method].label}: ${lastError.message}`,
      );
    }
  }
  throw lastError ?? new Error("Nenhum método de importação disponível.");
}

export async function runImport(url: string, userId: string): Promise<ImportOutcome> {
  const started = Date.now();
  const provider = providerForUrl(url);
  const marketplace = provider.id;
  const info = MARKETPLACES[marketplace];

  try {
    new URL(url);
  } catch {
    const error = "Link inválido.";
    await logImport({ url, marketplace, method: "manual", status: "failed", error, duration_ms: 0, userId });
    return { ok: false, url, marketplace, method: "manual", duration_ms: 0, error, manual_fallback: false };
  }

  const runtime = await runtimeForMarketplace(marketplace);
  const chain = methodChain(provider, runtime);
  let usedMethod: ImportMethod = chain[0] ?? "web";

  try {
    const { raw, method } = await readWithFallback(url, chain, provider, runtime);
    usedMethod = method;

    // Re-detect the store after redirects: short affiliate links (meli.la, amzn.to,
    // shope.ee) only reveal the real marketplace on the final/canonical URL.
    const resolvedMarketplace = detectMarketplaceFromHints({
      url,
      finalUrl: raw.finalUrl,
      canonicalUrl: raw.canonicalUrl,
      siteName: raw.siteName,
    });
    const finalMarketplace = resolvedMarketplace !== "outro" ? resolvedMarketplace : marketplace;
    const finalInfo = MARKETPLACES[finalMarketplace];

    const { data: cats } = await supabaseAdmin
      .from("categories")
      .select("id,slug,name")
      .eq("active", true)
      .order("sort_order");
    const categories = (cats ?? []) as { id: string; slug: string; name: string }[];

    const ai = await enrichWithAi({
      raw,
      marketplace,
      categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    });

    const gallery = await importImages(provider.fetchImages(raw), 5);
    const prices = provider.fetchPrice(raw);
    const pageReviews = provider.fetchReviews(raw);
    const officialReviews =
      finalMarketplace === "mercado-livre"
        ? await fetchMercadoLivreReviews(raw, runtime.credentials?.access_token)
        : null;
    const reviewsData = {
      rating: officialReviews?.rating ?? pageReviews.rating,
      reviews: officialReviews?.reviews ?? pageReviews.reviews,
    };
    const price = prices.price || ai?.price || 0;
    const oldPrice = Math.max(prices.oldPrice || ai?.old_price || 0, 0);
    const category = categories.find((c) => c.slug === ai?.category_slug) ?? null;

    const name = (ai?.name || raw.title || "Novo produto").slice(0, 160);

    // Rating/reviews stay null when the marketplace didn't expose them.
    const ratingRaw = reviewsData.rating;
    const rating = ratingRaw === null ? null : Number(Math.min(5, ratingRaw).toFixed(1));
    const reviewsRaw = reviewsData.reviews;
    const reviews = reviewsRaw === null ? null : Math.round(reviewsRaw);

    const badges = ai?.badges ?? [];
    if (rating !== null && rating >= 4.5 && (reviews ?? 0) > 50 && !badges.includes("Nota alta"))
      badges.push("Nota alta");

    const storeId = finalMarketplace === "outro" ? null : await ensureStore(finalInfo.name, finalInfo.id);
    const canonical = provider.canonicalize(raw.finalUrl || url);

    const image_url = gallery[0] ?? raw.images[0] ?? "";
    const short_description = (ai?.short_description ?? raw.description).slice(0, 160);
    const description = ai?.description ?? "";
    const brand = ai?.brand || raw.brand;
    const availability = provider.fetchAvailability(raw);
    const src = raw.sources ?? {};
    const origin = (key: string, aiFallback = false): FieldOrigin =>
      (src[key] as FieldOrigin | undefined) ?? (aiFallback ? "ai" : "none");

    const money = (v: number) =>
      v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const summary: ImportSummaryItem[] = [
      { key: "title", label: "Título", found: !!name, origin: origin("title", !!ai?.name), value: name },
      {
        key: "description",
        label: "Descrição",
        found: !!(description || short_description),
        origin: origin("description", !!ai?.description),
        value: description ? `${description.length} caracteres` : short_description,
      },
      {
        key: "images",
        label: "Imagens",
        found: gallery.length > 0,
        origin: origin("images"),
        value: gallery.length ? `${gallery.length} imagem(ns)` : "—",
      },
      { key: "price", label: "Preço", found: price > 0, origin: origin("price"), value: price > 0 ? money(price) : "—" },
      {
        key: "old_price",
        label: "Preço original",
        found: oldPrice > price,
        origin: origin("old_price"),
        value: oldPrice > price ? money(oldPrice) : "—",
      },
      {
        key: "rating",
        label: "Avaliação",
        found: rating !== null,
        origin: rating === null ? "none" : origin("rating", true),
        value: rating === null ? "Avaliação não disponível na origem." : `${rating.toFixed(1)} / 5`,
      },
      {
        key: "reviews",
        label: "Nº de avaliações",
        found: reviews !== null,
        origin: reviews === null ? "none" : origin("reviews", true),
        value: reviews === null ? "Número de avaliações não disponível na origem." : `${reviews}`,
      },
      { key: "brand", label: "Marca", found: !!brand, origin: origin("brand", !!ai?.brand), value: brand || "—" },
      { key: "seller", label: "Vendedor", found: !!raw.seller, origin: origin("seller"), value: raw.seller || "—" },
      {
        key: "availability",
        label: "Disponibilidade",
        found: !!availability,
        origin: origin("availability"),
        value: availability || "—",
      },
      {
        key: "store",
        label: "Loja detectada",
        found: finalMarketplace !== "outro",
        origin: finalMarketplace === "outro" ? "none" : resolvedMarketplace !== "outro" ? "html" : "metadata",
        value: finalInfo.name,
      },
    ];

    const product: ImportedProduct = {
      name,
      short_description,
      description,
      image_url,
      gallery: gallery.slice(1),
      price,
      old_price: oldPrice > price ? oldPrice : 0,
      discount_pct: oldPrice > price && oldPrice > 0 ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0,
      rating,
      reviews,
      brand,
      seller: raw.seller,
      availability,
      tags: ai?.tags ?? [],
      badges,
      features: ai?.features ?? [],
      seo_title: ai?.seo_title || name,
      seo_description: ai?.seo_description || (ai?.short_description ?? ""),
      category_slug: category?.slug ?? null,
      category_id: category?.id ?? null,
      store_id: storeId,
      store_name: finalInfo.name,
      marketplace: finalMarketplace,
      affiliate_url: url,
      source_url: canonical,
      slug: slugify(name),
      import_method: method,
      summary,
    };

    const { data: dup } = await supabaseAdmin
      .from("products")
      .select("id,slug,name")
      .or(`affiliate_url.eq.${url},source_url.eq.${canonical}`)
      .limit(1)
      .maybeSingle();

    return {
      ok: true,
      product,
      method,
      duration_ms: Date.now() - started,
      duplicate: dup ? (dup as { id: string; slug: string; name: string }) : null,
    };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Falha desconhecida ao importar.";
    const duration_ms = Date.now() - started;
    await logImport({ url, marketplace, method: usedMethod, status: "failed", error, duration_ms, userId });
    return { ok: false, url, marketplace, method: usedMethod, duration_ms, error, manual_fallback: true };
  }
}

export type SavePayload = ImportedProduct & {
  status: "published" | "draft";
  coupon: string | null;
  auto_sync: boolean;
  sync_frequency: string;
  sync_fields: SyncFieldRules;
  allow_duplicate: boolean;
  is_featured: boolean;
  is_hot: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  is_trending: boolean;
};

export async function saveImported(p: SavePayload, userId: string) {
  if (!p.name || !p.affiliate_url) throw new Error("Produto incompleto: nome e link de afiliado são obrigatórios.");

  // A save request may reach the database even if the browser times out before
  // receiving its response. Treat a repeated request as success, unless the
  // admin explicitly chose "Criar cópia" for a detected duplicate.
  if (!p.allow_duplicate) {
    const { data: byAffiliate, error: affiliateLookupError } = await supabaseAdmin
      .from("products")
      .select("id,slug,name")
      .eq("affiliate_url", p.affiliate_url)
      .maybeSingle();
    if (affiliateLookupError) throw new Error(`Não foi possível verificar se o produto já existe: ${affiliateLookupError.message}`);
    let existing = byAffiliate;
    if (!existing && p.source_url) {
      const { data: bySource, error: sourceLookupError } = await supabaseAdmin
        .from("products")
        .select("id,slug,name")
        .eq("source_url", p.source_url)
        .maybeSingle();
      if (sourceLookupError) throw new Error(`Não foi possível verificar o link de origem: ${sourceLookupError.message}`);
      existing = bySource;
    }
    if (existing) return existing;
  }

  let slug = slugify(p.slug || p.name);
  const { data: clash } = await supabaseAdmin.from("products").select("id").eq("slug", slug).maybeSingle();
  if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  // Automatic sync stays off until an official API/feed is connected.
  const runtime = await runtimeForMarketplace(p.marketplace);
  const resolved = resolveMethod(getProvider(p.marketplace), runtime);
  const autoSyncAllowed = resolved === "api" || resolved === "feed";

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      slug,
      name: p.name,
      short_description: p.short_description || null,
      description: p.description || null,
      image_url: p.image_url || null,
      gallery: p.gallery,
      price: p.price,
      old_price: p.old_price || null,
      category_id: p.category_id,
      store_id: p.store_id,
      affiliate_url: p.affiliate_url,
      source_url: p.source_url,
      marketplace: p.marketplace,
      brand: p.brand || null,
      seller: p.seller || null,
      availability: p.availability || null,
      badges: p.badges,
      coupon: p.coupon,
      rating: p.rating,
      reviews: p.reviews,
      features: p.features,
      tags: p.tags,
      seo_title: p.seo_title || null,
      seo_description: p.seo_description || null,
      status: p.status,
      auto_sync: p.auto_sync && autoSyncAllowed,
      sync_frequency: p.sync_frequency,
      sync_fields: normalizeSyncFields(p.sync_fields),
      last_synced_at: new Date().toISOString(),
      is_featured: p.is_featured,
      is_hot: p.is_hot,
      is_new: p.is_new,
      is_bestseller: p.is_bestseller,
      is_trending: p.is_trending,
    })
    .select("id,slug,name")
    .single();
  if (error) throw new Error(error.message);

  await logImport({
    url: p.affiliate_url,
    marketplace: p.marketplace,
    method: p.import_method,
    status: "success",
    title: p.name,
    product_id: data.id,
    duration_ms: 0,
    userId,
  });

  return data;
}

// ---------------------------------------------------------------------------
// Sync engine — smart update rules
// ---------------------------------------------------------------------------

/**
 * Refreshes a product from its source. Only fields explicitly allowed by the
 * product's sync rules are written: custom title, description, SEO, category
 * and badges are never overwritten unless the admin turns them on.
 */
export async function syncOne(productId: string) {
  const { data: row } = await supabaseAdmin
    .from("products")
    .select("id,name,affiliate_url,source_url,marketplace,price,old_price,sync_fields")
    .eq("id", productId)
    .maybeSingle();
  if (!row) throw new Error("Produto não encontrado.");

  const rules = normalizeSyncFields(row.sync_fields ?? DEFAULT_SYNC_FIELDS);
  const url = row.source_url || row.affiliate_url;
  const provider = providerForUrl(url);
  const runtime = await runtimeForMarketplace(provider.id);
  const chain = methodChain(provider, runtime).filter((m) => m !== "manual");
  const { raw, method } = await readWithFallback(url, chain, provider, runtime);

  const prices = provider.fetchPrice(raw);
  const reviews = provider.fetchReviews(raw);
  const price = prices.price || Number(row.price);

  const patch: {
    last_synced_at: string;
    price?: number;
    old_price?: number;
    rating?: number;
    reviews?: number;
    availability?: string;
    name?: string;
    short_description?: string;
    image_url?: string;
    gallery?: string[];
    status?: string;
  } = { last_synced_at: new Date().toISOString() };
  if (rules.price && prices.price) patch.price = prices.price;
  if (rules.discount && prices.oldPrice > price) patch.old_price = prices.oldPrice;
  if (rules.rating && reviews.rating) patch.rating = reviews.rating;
  if (rules.rating && reviews.reviews) patch.reviews = reviews.reviews;
  if (rules.availability) patch.availability = provider.fetchAvailability(raw);
  if (rules.title && raw.title) patch.name = raw.title.slice(0, 160);
  if (rules.description && raw.description) patch.short_description = raw.description.slice(0, 160);
  if (rules.images) {
    const gallery = await importImages(provider.fetchImages(raw), 5);
    if (gallery.length) {
      patch.image_url = gallery[0];
      patch.gallery = gallery.slice(1);
    }
  }
  if (rules.status && raw.availability) {
    patch.status = /indispon/i.test(raw.availability) ? "draft" : "published";
  }

  const { error } = await supabaseAdmin.from("products").update(patch).eq("id", productId);
  if (error) throw new Error(error.message);

  return {
    method,
    price: rules.price ? price : Number(row.price),
    rating: reviews.rating,
    reviews: reviews.reviews,
    availability: provider.fetchAvailability(raw),
    updated: Object.keys(patch).filter((k) => k !== "last_synced_at"),
  };
}

/** Runs the scheduled sync for every product due for the given frequency. */
export async function runScheduledSync(frequency: string) {
  const { data } = await supabaseAdmin
    .from("products")
    .select("id")
    .eq("auto_sync", true)
    .eq("sync_frequency", frequency)
    .limit(50);

  const results: { id: string; ok: boolean; error?: string }[] = [];
  for (const row of (data ?? []) as { id: string }[]) {
    try {
      await syncOne(row.id);
      results.push({ id: row.id, ok: true });
    } catch (e) {
      results.push({ id: row.id, ok: false, error: e instanceof Error ? e.message : "erro" });
    }
  }
  return { frequency, processed: results.length, results };
}
