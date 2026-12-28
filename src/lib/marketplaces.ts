// Modular marketplace registry.
//
// Adding a new marketplace requires ONLY a new entry below (name, slug, colors,
// site URL and host matcher). Every consumer — the partner cards, the
// /loja/$slug pages, the statistics and the importer detection — reads from
// this registry, so no other file has to change.

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { discountPct, fetchSourcedProducts, type SourcedProduct } from "./db";

export type MarketplaceDef = {
  /** Matches products.marketplace (importer provider id). */
  id: string;
  /** URL slug used by /loja/$slug. */
  slug: string;
  name: string;
  /** Brand background + foreground used by the premium cards. */
  bg: string;
  fg: string;
  /** Glow/accent color used on hover. */
  accent: string;
  site: string;
  hosts: RegExp;
  /** Extra store slugs (from the stores table) that map to this marketplace. */
  aliases?: string[];
};

export const MARKETPLACE_REGISTRY: MarketplaceDef[] = [
  {
    id: "mercado-livre",
    slug: "mercado-livre",
    name: "Mercado Livre",
    bg: "#FFE600",
    fg: "#2D3277",
    accent: "#FFE600",
    site: "https://www.mercadolivre.com.br",
    hosts: /(^|\.)(mercadolivre\.com(\.br)?|mercadolibre\.com(\.[a-z]+)?|mlb\.la|meli\.li)$/i,
    aliases: ["mercadolivre", "meli"],
  },
  {
    id: "shopee",
    slug: "shopee",
    name: "Shopee",
    bg: "#EE4D2D",
    fg: "#FFFFFF",
    accent: "#EE4D2D",
    site: "https://shopee.com.br",
    hosts: /(^|\.)(shopee\.[a-z.]+|shp\.ee)$/i,
  },
  {
    id: "amazon",
    slug: "amazon",
    name: "Amazon",
    bg: "#FFFFFF",
    fg: "#131921",
    accent: "#FF9900",
    site: "https://www.amazon.com.br",
    hosts: /(^|\.)(amazon\.[a-z.]+|amzn\.to|amzn\.com)$/i,
  },
  {
    id: "magazine-luiza",
    slug: "magazine-luiza",
    name: "Magazine Luiza",
    bg: "#0086FF",
    fg: "#FFFFFF",
    accent: "#0086FF",
    site: "https://www.magazineluiza.com.br",
    hosts: /(^|\.)(magazineluiza\.com\.br|magazinevoce\.com\.br|magalu\.com)$/i,
    aliases: ["magalu"],
  },
  {
    id: "aliexpress",
    slug: "aliexpress",
    name: "AliExpress",
    bg: "#E62E04",
    fg: "#FFFFFF",
    accent: "#E62E04",
    site: "https://pt.aliexpress.com",
    hosts: /(^|\.)(aliexpress\.[a-z.]+)$/i,
  },
  {
    id: "temu",
    slug: "temu",
    name: "Temu",
    bg: "#FB7701",
    fg: "#FFFFFF",
    accent: "#FB7701",
    site: "https://www.temu.com",
    hosts: /(^|\.)(temu\.com)$/i,
  },
  {
    id: "shein",
    slug: "shein",
    name: "SHEIN",
    bg: "#000000",
    fg: "#FFFFFF",
    accent: "#FFFFFF",
    site: "https://br.shein.com",
    hosts: /(^|\.)(shein\.com(\.br)?)$/i,
  },
  {
    id: "casas-bahia",
    slug: "casas-bahia",
    name: "Casas Bahia",
    bg: "#0033A0",
    fg: "#FFFFFF",
    accent: "#0033A0",
    site: "https://www.casasbahia.com.br",
    hosts: /(^|\.)(casasbahia\.com\.br)$/i,
  },
  {
    id: "kabum",
    slug: "kabum",
    name: "KaBuM!",
    bg: "#FF6500",
    fg: "#FFFFFF",
    accent: "#FF6500",
    site: "https://www.kabum.com.br",
    hosts: /(^|\.)(kabum\.com\.br)$/i,
  },
  {
    id: "americanas",
    slug: "americanas",
    name: "Americanas",
    bg: "#E60014",
    fg: "#FFFFFF",
    accent: "#E60014",
    site: "https://www.americanas.com.br",
    hosts: /(^|\.)(americanas\.com\.br)$/i,
  },
];

const norm = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Finds a marketplace by id, slug, alias or display name (case/accent-insensitive). */
export function getMarketplace(key: string | null | undefined): MarketplaceDef | null {
  if (!key) return null;
  const k = norm(key);
  return (
    MARKETPLACE_REGISTRY.find(
      (m) => m.id === k || m.slug === k || norm(m.name) === k || (m.aliases ?? []).includes(k),
    ) ?? null
  );
}

function marketplaceFromUrl(url: string | null | undefined): MarketplaceDef | null {
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    return MARKETPLACE_REGISTRY.find((m) => m.hosts.test(host)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Automatic detection used everywhere a product needs a marketplace:
 * explicit column -> store slug/name -> affiliate/source URL host.
 */
export function detectMarketplace(p: {
  marketplace?: string | null;
  store_slug?: string | null;
  store_name?: string | null;
  affiliate_url?: string | null;
}): MarketplaceDef | null {
  return (
    getMarketplace(p.marketplace) ??
    getMarketplace(p.store_slug) ??
    getMarketplace(p.store_name) ??
    marketplaceFromUrl(p.affiliate_url)
  );
}

export type MarketplaceStats = {
  count: number;
  avgDiscount: number;
  coupons: number;
  featured: number;
  lastUpdate: number | null;
};

const EMPTY_STATS: MarketplaceStats = { count: 0, avgDiscount: 0, coupons: 0, featured: 0, lastUpdate: null };

export function computeStats(products: SourcedProduct[]): MarketplaceStats {
  if (products.length === 0) return EMPTY_STATS;
  const discounts = products.map((p) => discountPct(p.price, p.old_price)).filter((d) => d > 0);
  return {
    count: products.length,
    avgDiscount: discounts.length ? Math.round(discounts.reduce((a, b) => a + b, 0) / discounts.length) : 0,
    coupons: products.filter((p) => !!p.coupon).length,
    featured: products.filter((p) => p.is_featured).length,
    lastUpdate: products.reduce(
      (max, p) => Math.max(max, new Date(p.updated_at || p.created_at).getTime()),
      0,
    ),
  };
}

export function useSourcedProducts() {
  return useQuery({ queryKey: ["sourced-products"], queryFn: fetchSourcedProducts, staleTime: 60_000 });
}

/** Live per-marketplace statistics, keyed by marketplace slug. */
export function useMarketplaceStats() {
  const { data: products = [], isLoading } = useSourcedProducts();
  const stats = useMemo(() => {
    const groups = new Map<string, SourcedProduct[]>();
    for (const p of products) {
      const m = detectMarketplace(p);
      if (!m) continue;
      const list = groups.get(m.slug);
      if (list) list.push(p);
      else groups.set(m.slug, [p]);
    }
    const out = new Map<string, MarketplaceStats>();
    groups.forEach((list, slug) => out.set(slug, computeStats(list)));
    return out;
  }, [products]);

  return { stats, isLoading, statsFor: (slug: string) => stats.get(slug) ?? EMPTY_STATS };
}

/** Products of a single marketplace, resolved from the shared cached query. */
export function useMarketplaceProducts(slug: string) {
  const { data: products = [], isLoading } = useSourcedProducts();
  const items = useMemo(
    () => products.filter((p) => detectMarketplace(p)?.slug === slug),
    [products, slug],
  );
  return { items, stats: useMemo(() => computeStats(items), [items]), isLoading };
}

export const formatCount = (n: number) => n.toLocaleString("pt-BR");

/** "há 12 minutos" style relative label in pt-BR. */
export function relativeTime(ts: number | null, now = Date.now()): string {
  if (!ts) return "—";
  const min = Math.floor(Math.max(0, now - ts) / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} ${min === 1 ? "minuto" : "minutos"}`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}
