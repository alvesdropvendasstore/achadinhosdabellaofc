// Data layer for the /vip landing page.
// Read-only: it never writes and never touches the existing helpers, so the
// rest of the site keeps working exactly as before.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { discountPct } from "@/lib/db";

export type VipProduct = {
  id: string;
  slug: string;
  name: string;
  image_url: string;
  price: number;
  old_price: number;
  discount: number;
  store_name: string;
  store_slug: string | null;
  store_logo: string | null;
  category_name: string | null;
  affiliate_url: string;
  clicks: number;
  is_featured: boolean;
  is_trending: boolean;
  is_new: boolean;
  is_hot: boolean;
  is_bestseller: boolean;
  created_at: string;
  published_at: string | null;
};

type Row = {
  id: string; slug: string; name: string; image_url: string | null;
  price: number | string; old_price: number | string | null;
  affiliate_url: string; clicks_count: number | null;
  is_featured: boolean; is_trending: boolean; is_new: boolean; is_hot: boolean; is_bestseller: boolean;
  created_at: string; published_at: string | null;
  categories: { name: string } | null;
  stores: { slug: string; name: string; logo_url: string | null } | null;
};

const SELECT =
  "id,slug,name,image_url,price,old_price,affiliate_url,clicks_count,is_featured,is_trending,is_new,is_hot,is_bestseller,created_at,published_at,categories(name),stores(slug,name,logo_url)";

function map(r: Row): VipProduct {
  const price = Number(r.price) || 0;
  const old = Number(r.old_price ?? 0) || 0;
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    image_url: r.image_url ?? "",
    price,
    old_price: old,
    discount: discountPct(price, old),
    store_name: r.stores?.name ?? "Loja parceira",
    store_slug: r.stores?.slug ?? null,
    store_logo: r.stores?.logo_url ?? null,
    category_name: r.categories?.name ?? null,
    affiliate_url: r.affiliate_url,
    clicks: r.clicks_count ?? 0,
    is_featured: r.is_featured,
    is_trending: r.is_trending,
    is_new: r.is_new,
    is_hot: r.is_hot,
    is_bestseller: r.is_bestseller,
    created_at: r.created_at,
    published_at: r.published_at,
  };
}

export async function fetchVipProducts(): Promise<VipProduct[]> {
  const { data, error } = await supabase
    .from("products")
    .select(SELECT)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(120);
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(map);
}

export async function fetchVipStats() {
  const counts = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("categories").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("stores").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("coupons").select("id", { count: "exact", head: true }).eq("active", true),
  ]);
  return {
    products: counts[0].count ?? 0,
    categories: counts[1].count ?? 0,
    stores: counts[2].count ?? 0,
    coupons: counts[3].count ?? 0,
  };
}

/** Timestamp a product actually went live. */
export const liveAt = (p: VipProduct) => new Date(p.published_at ?? p.created_at).getTime();

const DAY = 24 * 60 * 60 * 1000;

/** Relative freshness label in pt-BR ("há 5 minutos", "Adicionado hoje"). */
export function freshnessLabel(p: VipProduct, now = Date.now()): string {
  const diff = Math.max(0, now - liveAt(p));
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Publicado agora mesmo";
  if (min < 60) return `Atualizado há ${min} ${min === 1 ? "minuto" : "minutos"}`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `Adicionado hoje · há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Publicado ontem";
  if (days < 7) return `Publicado há ${days} dias`;
  return "Publicado recentemente";
}

export const isNewArrival = (p: VipProduct, now = Date.now()) => now - liveAt(p) <= DAY;

/**
 * Section selectors. Everything derives from live CMS data — adding, editing
 * or removing a product in the admin updates these automatically.
 */
export function buildSections(products: VipProduct[], now = Date.now()) {
  const byDate = [...products].sort((a, b) => liveAt(b) - liveAt(a));
  const newArrivals = byDate.filter((p) => isNewArrival(p, now));
  const featured = products.filter((p) => p.is_featured);
  const clicked = [...products].filter((p) => p.clicks > 0).sort((a, b) => b.clicks - a.clicks);

  return {
    latest: byDate.slice(0, 16),
    newArrivals: newArrivals.slice(0, 16),
    featured: featured.slice(0, 16),
    discounts: [...products].filter((p) => p.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, 16),
    // Analytics first; falls back to editorial curation when there are no clicks yet.
    trending: (clicked.length ? clicked : products.filter((p) => p.is_trending || p.is_hot || p.is_featured)).slice(0, 16),
    trendingFromAnalytics: clicked.length > 0,
    newArrivalsCount: newArrivals.length,
  };
}

export function useVipProducts() {
  return useQuery({ queryKey: ["vip-products"], queryFn: fetchVipProducts, staleTime: 60_000 });
}

export function useVipStats() {
  return useQuery({ queryKey: ["vip-stats"], queryFn: fetchVipStats, staleTime: 300_000 });
}

/* ---------------- CMS-driven selection ---------------- */

/**
 * Resolves the products a CMS carousel should display.
 * `manual` keeps the exact order chosen by the administrator.
 */
export function selectForSource(
  source: string,
  products: VipProduct[],
  count: number,
  manualIds: string[] = [],
  now = Date.now(),
): VipProduct[] {
  const limit = Math.max(1, count || 12);
  const byDate = [...products].sort((a, b) => liveAt(b) - liveAt(a));

  switch (source) {
    case "manual": {
      const map = new Map(products.map((p) => [p.id, p]));
      return manualIds.map((id) => map.get(id)).filter(Boolean).slice(0, limit) as VipProduct[];
    }
    case "featured":
      return products.filter((p) => p.is_featured).slice(0, limit);
    case "new_arrivals":
      return byDate.filter((p) => isNewArrival(p, now)).slice(0, limit);
    case "discounts":
      return [...products].filter((p) => p.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, limit);
    case "most_viewed": {
      const clicked = [...products].filter((p) => p.clicks > 0).sort((a, b) => b.clicks - a.clicks);
      return (clicked.length ? clicked : products.filter((p) => p.is_trending || p.is_hot || p.is_featured)).slice(0, limit);
    }
    case "bestsellers": {
      const best = products.filter((p) => p.is_bestseller);
      return (best.length ? best : [...products].sort((a, b) => b.clicks - a.clicks)).slice(0, limit);
    }
    case "latest":
    default:
      return byDate.slice(0, limit);
  }
}

export async function fetchVipProductsByIds(ids: string[]): Promise<VipProduct[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase.from("products").select(SELECT).in("id", ids);
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(map);
}

export function useVipProductsByIds(ids: string[]) {
  return useQuery({
    queryKey: ["vip-products-by-id", [...ids].sort().join(",")],
    queryFn: () => fetchVipProductsByIds(ids),
    enabled: ids.length > 0,
    staleTime: 60_000,
  });
}
