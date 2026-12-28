import { supabase } from "@/integrations/supabase/client";

export type Category = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  description: string | null;
  image_url: string | null;
  active: boolean;
  sort_order: number;
};

export type Store = {
  id: string;
  slug: string;
  name: string;
  brand_color: string | null;
  logo_url: string | null;
  active: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  image_url: string;
  gallery: string[];
  price: number;
  old_price: number;
  category_id: string | null;
  store_id: string | null;
  category_slug: string | null;
  category_name: string | null;
  store_slug: string | null;
  store_name: string;
  affiliate_url: string;
  button_text: string;
  coupon: string | null;
  rating: number;
  reviews: number;
  features: string[];
  specs: Record<string, string>;
  pros: string[];
  cons: string[];
  tags: string[];
  is_featured: boolean;
  is_trending: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  is_hot: boolean;
  seo_title: string | null;
  seo_description: string | null;
  status: string;
  created_at: string;
};

export type BannerDevice = "desktop" | "mobile";
export type Banner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string | null;
  mobile_image_url: string | null;
  button_text: string | null;
  button_link: string | null;
  priority: number;
  active: boolean;
  device: BannerDevice;
  focal_x: number;
  focal_y: number;
  zoom: number;
};


export type Coupon = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  discount_text: string | null;
  affiliate_url: string | null;
  store_id: string | null;
  active: boolean;
  store?: { slug: string; name: string } | null;
};

export type SiteSettings = {
  name: string;
  slogan: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
};

// ---------- helpers ----------
export const formatBRL = (v: number) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const discountPct = (price: number, old: number) =>
  old > 0 ? Math.round(((old - price) / old) * 100) : 0;

type ProductRow = {
  id: string; slug: string; name: string; short_description: string | null; description: string | null;
  image_url: string | null; gallery: unknown; price: number | string; old_price: number | string | null;
  category_id: string | null; store_id: string | null; affiliate_url: string; button_text: string | null;
  coupon: string | null; rating: number | string | null; reviews: number | null;
  features: unknown; specs: unknown; pros: unknown; cons: unknown; tags: unknown;
  is_featured: boolean; is_trending: boolean; is_bestseller: boolean; is_new: boolean; is_hot: boolean;
  seo_title: string | null; seo_description: string | null; status: string; created_at: string;
  categories: { slug: string; name: string } | null;
  stores: { slug: string; name: string } | null;
};

function mapProduct(r: ProductRow): Product {
  const tags: string[] = [];
  if (r.is_hot) tags.push("hot");
  if (r.is_trending) tags.push("trending");
  if (r.is_bestseller) tags.push("bestseller");
  if (r.is_new) tags.push("new");
  if (r.is_featured) tags.push("featured");
  const extraTags = Array.isArray(r.tags) ? (r.tags as string[]) : [];
  extraTags.forEach((t) => { if (!tags.includes(t)) tags.push(t); });

  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    short_description: r.short_description,
    description: r.description,
    image_url: r.image_url ?? "",
    gallery: Array.isArray(r.gallery) ? (r.gallery as string[]) : [],
    price: Number(r.price),
    old_price: Number(r.old_price ?? r.price),
    category_id: r.category_id,
    store_id: r.store_id,
    category_slug: r.categories?.slug ?? null,
    category_name: r.categories?.name ?? null,
    store_slug: r.stores?.slug ?? null,
    store_name: r.stores?.name ?? "Loja",
    affiliate_url: r.affiliate_url,
    button_text: r.button_text ?? "Ver Oferta",
    coupon: r.coupon,
    rating: Number(r.rating ?? 0),
    reviews: r.reviews ?? 0,
    features: Array.isArray(r.features) ? (r.features as string[]) : [],
    specs: (r.specs && typeof r.specs === "object" ? r.specs : {}) as Record<string, string>,
    pros: Array.isArray(r.pros) ? (r.pros as string[]) : [],
    cons: Array.isArray(r.cons) ? (r.cons as string[]) : [],
    tags,
    is_featured: r.is_featured, is_trending: r.is_trending, is_bestseller: r.is_bestseller,
    is_new: r.is_new, is_hot: r.is_hot,
    seo_title: r.seo_title, seo_description: r.seo_description,
    status: r.status, created_at: r.created_at,
  };
}

const PRODUCT_SELECT =
  "id,slug,name,short_description,description,image_url,gallery,price,old_price,category_id,store_id,affiliate_url,button_text,coupon,rating,reviews,features,specs,pros,cons,tags,is_featured,is_trending,is_bestseller,is_new,is_hot,seo_title,seo_description,status,created_at,categories(slug,name),stores(slug,name)";

// ---------- fetchers ----------
export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from("categories").select("*").eq("active", true).order("sort_order");
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function fetchStores(): Promise<Store[]> {
  const { data, error } = await supabase.from("stores").select("*").eq("active", true).order("sort_order");
  if (error) throw error;
  return (data ?? []) as Store[];
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as ProductRow[]).map(mapProduct);
}

/** Product plus its import source metadata (marketplace, clicks, last sync). */
export type SourcedProduct = Product & {
  marketplace: string | null;
  clicks: number;
  updated_at: string;
};

export async function fetchSourcedProducts(): Promise<SourcedProduct[]> {
  const { data, error } = await supabase
    .from("products")
    .select(`${PRODUCT_SELECT},marketplace,clicks_count,updated_at`)
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as unknown as (ProductRow & {
    marketplace: string | null;
    clicks_count: number | null;
    updated_at: string;
  })[];
  return rows.map((r) => ({
    ...mapProduct(r),
    marketplace: r.marketplace ?? null,
    clicks: r.clicks_count ?? 0,
    updated_at: r.updated_at,
  }));
}


export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? mapProduct(data as unknown as ProductRow) : null;
}

export async function fetchBanners(device?: BannerDevice): Promise<Banner[]> {
  let q = supabase.from("banners").select("*").eq("active", true);
  if (device) q = q.eq("device", device);
  const { data, error } = await q.order("priority", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Banner[];
}


export async function fetchCoupons(): Promise<Coupon[]> {
  const { data, error } = await supabase
    .from("coupons")
    .select("*, store:stores(slug,name)")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Coupon[];
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const { data } = await supabase.from("settings").select("value").eq("key", "site").maybeSingle();
  const v = (data?.value ?? {}) as Partial<SiteSettings>;
  return {
    name: v.name ?? "Clube dos Achados",
    slogan: v.slogan ?? "Os melhores achados da internet",
    logo_url: v.logo_url ?? null,
    favicon_url: v.favicon_url ?? null,
    primary_color: v.primary_color ?? "#FFC107",
    secondary_color: v.secondary_color ?? "#0A0A0A",
  };
}

export async function trackAffiliateClick(productId: string, storeId: string | null) {
  try {
    await supabase.from("affiliate_clicks").insert({
      product_id: productId,
      store_id: storeId,
      referrer: typeof document !== "undefined" ? document.referrer : null,
      ua: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  } catch {
    // ignore
  }
}
