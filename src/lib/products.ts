// Re-export shared types & helpers from the new db module.
// Old static data has been replaced by Supabase-backed fetchers in "@/lib/db".
export {
  formatBRL,
  discountPct,
  fetchCategories,
  fetchStores,
  fetchProducts,
  fetchProductBySlug,
  fetchBanners,
  fetchCoupons,
  fetchSiteSettings,
  trackAffiliateClick,
} from "./db";
export type { Product, Category, Store, Banner, Coupon, SiteSettings } from "./db";
