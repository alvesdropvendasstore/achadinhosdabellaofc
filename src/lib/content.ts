import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BRAND_NAME } from "@/lib/settings";

/* ---------------- Types ---------------- */

export type GeneralContent = {
  site_name: string;
  site_slogan: string;
  home_title: string;
  home_subtitle: string;
  footer_description: string;
  copyright: string;
  contact_email: string;
  contact_phone: string;
  whatsapp: string;
};

export type HeroContent = {
  badge: string;
  title: string;
  subtitle: string;
  primary_text: string;
  primary_url: string;
  secondary_text: string;
  secondary_url: string;
};

export type NewsletterContent = {
  title: string;
  subtitle: string;
  placeholder: string;
  button_text: string;
  success_message: string;
  error_message: string;
};

export type FooterLink = {
  id: string;
  title: string;
  url: string;
  new_tab: boolean;
  visible: boolean;
};

export type FooterContent = {
  columns: { id: string; title: string; links: FooterLink[] }[];
};

export type Partner = {
  id: string;
  name: string;
  logo_url: string | null;
  affiliate_url: string;
  order: number;
  enabled: boolean;
};

export type SocialLinks = {
  instagram: { url: string; enabled: boolean };
  tiktok: { url: string; enabled: boolean };
  facebook: { url: string; enabled: boolean };
  youtube: { url: string; enabled: boolean };
  telegram: { url: string; enabled: boolean };
  whatsapp: { url: string; enabled: boolean };
  threads: { url: string; enabled: boolean };
  linkedin: { url: string; enabled: boolean };
  twitter: { url: string; enabled: boolean };
};

export type SeoContent = {
  meta_title: string;
  meta_description: string;
  keywords: string;
  author: string;
  canonical_url: string;
  robots: string;
  og_title: string;
  og_description: string;
  twitter_title: string;
  twitter_description: string;
};

export type MobileLayoutContent = {
  hero_height_vh: number;
  hero_title_size: number;
  hero_subtitle_size: number;
  hero_alignment: "left" | "center" | "right";
  hero_padding: number;
  hero_spacing: number;
  categories_count: number;
  show_view_all_categories: boolean;
  initial_products: number;
};

/* Responsive CMS — desktop vs mobile presentation, shared content */

export type HeroViewport = {
  image_url: string | null;
  badge: string;
  title: string;
  subtitle: string;
  primary_text: string;
  primary_url: string;
  secondary_text: string;
  secondary_url: string;
  height_vh: number;
  padding_px: number;
  title_px: number;
  subtitle_px: number;
  alignment: "left" | "center" | "right";
};
export type HeroResponsive = { desktop: HeroViewport; mobile: HeroViewport };

export type NewsletterBg = { desktop_url: string | null; mobile_url: string | null };

export type SectionId = "hero" | "categories" | "hot" | "trending" | "new" | "newsletter";
export type LayoutSection = { id: SectionId; visible: boolean };
export type LayoutContent = {
  desktop: { sections: LayoutSection[] };
  mobile: { sections: LayoutSection[] };
};

export type CategoriesViewport = {
  count: number;
  card_size: "sm" | "md" | "lg";
  gap_px: number;
  show_view_all: boolean;
};
export type CategoriesResponsive = { desktop: CategoriesViewport; mobile: CategoriesViewport };

export type FiltersViewport = { show_category: boolean; show_store: boolean; show_price: boolean };
export type FiltersResponsive = { desktop: FiltersViewport; mobile: FiltersViewport };

export type TypographyViewport = { base_px: number; spacing_px: number };
export type TypographyContent = { desktop: TypographyViewport; mobile: TypographyViewport };

/* ---------------- Defaults ---------------- */

export const defaultGeneral: GeneralContent = {
  site_name: BRAND_NAME,
  site_slogan: "Os melhores achados da internet",
  home_title: "Até 70% OFF nos maiores achados",
  home_subtitle: "Descontos reais, garimpados a cada hora nas melhores lojas do Brasil.",
  footer_description:
    "As melhores ofertas da internet, garimpadas todo dia para você economizar de verdade.",
  copyright:
    "© {year} Achados da Bella. Alguns links são de afiliados — ao comprar, você apoia o projeto sem pagar nada a mais.",
  contact_email: "",
  contact_phone: "",
  whatsapp: "",
};

export const defaultHero: HeroContent = {
  badge: "Ofertas do dia",
  title: "Até 70% OFF nos maiores achados",
  subtitle: "Descontos reais, garimpados a cada hora nas melhores lojas do Brasil.",
  primary_text: "Ver ofertas quentes",
  primary_url: "/ofertas",
  secondary_text: "",
  secondary_url: "",
};

export const defaultNewsletter: NewsletterContent = {
  title: "Nunca mais perca uma promoção.",
  subtitle: "Assine nossa newsletter e receba os melhores achados no seu e-mail toda semana.",
  placeholder: "seu@email.com",
  button_text: "Quero economizar",
  success_message: "Inscrição realizada com sucesso!",
  error_message: "Não foi possível concluir. Tente novamente.",
};

export const defaultFooter: FooterContent = {
  columns: [
    {
      id: "explorar",
      title: "Explorar",
      links: [
        { id: "l1", title: "Todas as ofertas", url: "/ofertas", new_tab: false, visible: true },
        { id: "l2", title: "Categorias", url: "/categorias", new_tab: false, visible: true },
        { id: "l3", title: "Cupons", url: "/cupons", new_tab: false, visible: true },
        { id: "l4", title: "Favoritos", url: "/favoritos", new_tab: false, visible: true },
      ],
    },
  ],
};

export const defaultPartners: Partner[] = [
  { id: "amazon", name: "Amazon", logo_url: null, affiliate_url: "https://www.amazon.com.br", order: 1, enabled: true },
  { id: "mercadolivre", name: "Mercado Livre", logo_url: null, affiliate_url: "https://www.mercadolivre.com.br", order: 2, enabled: true },
  { id: "shopee", name: "Shopee", logo_url: null, affiliate_url: "https://shopee.com.br", order: 3, enabled: true },
];

export const defaultSocial: SocialLinks = {
  instagram: { url: "", enabled: false },
  tiktok: { url: "", enabled: false },
  facebook: { url: "", enabled: false },
  youtube: { url: "", enabled: false },
  telegram: { url: "", enabled: false },
  whatsapp: { url: "", enabled: false },
  threads: { url: "", enabled: false },
  linkedin: { url: "", enabled: false },
  twitter: { url: "", enabled: false },
};

export const defaultSeo: SeoContent = {
  meta_title: "[NOME DA MARCA] | Ofertas, Cupons e Descontos no Brasil",
  meta_description:
    "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil. Economize em eletrônicos, casa, moda, beleza, games e muito mais",
  keywords: "ofertas, cupons, descontos, achados, promoções",
  author: BRAND_NAME,
  canonical_url: "",
  robots: "index,follow",
  og_title: "[NOME DA MARCA] | Ofertas, Cupons e Descontos no Brasil",
  og_description:
    "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil.",
  twitter_title: BRAND_NAME,
  twitter_description:
    "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil.",
};

export const defaultMobileLayout: MobileLayoutContent = {
  hero_height_vh: 42,
  hero_title_size: 22,
  hero_subtitle_size: 13,
  hero_alignment: "left",
  hero_padding: 16,
  hero_spacing: 8,
  categories_count: 4,
  show_view_all_categories: true,
  initial_products: 6,
};

const heroViewportDesktop: HeroViewport = {
  image_url: null,
  badge: defaultHero.badge,
  title: defaultHero.title,
  subtitle: defaultHero.subtitle,
  primary_text: defaultHero.primary_text,
  primary_url: defaultHero.primary_url,
  secondary_text: defaultHero.secondary_text,
  secondary_url: defaultHero.secondary_url,
  height_vh: 62,
  padding_px: 48,
  title_px: 56,
  subtitle_px: 18,
  alignment: "left",
};
const heroViewportMobile: HeroViewport = {
  ...heroViewportDesktop,
  height_vh: 42,
  padding_px: 16,
  title_px: 24,
  subtitle_px: 14,
  alignment: "left",
};
export const defaultHeroResponsive: HeroResponsive = {
  desktop: heroViewportDesktop,
  mobile: heroViewportMobile,
};

export const defaultNewsletterBg: NewsletterBg = { desktop_url: null, mobile_url: null };

const defaultSections: LayoutSection[] = [
  { id: "hero", visible: true },
  { id: "categories", visible: true },
  { id: "hot", visible: true },
  { id: "trending", visible: true },
  { id: "new", visible: true },
  { id: "newsletter", visible: true },
];
const defaultSectionsMobile: LayoutSection[] = [
  { id: "hero", visible: true },
  { id: "categories", visible: true },
  { id: "hot", visible: true },
  { id: "new", visible: true },
  { id: "trending", visible: true },
  { id: "newsletter", visible: true },
];
export const defaultLayout: LayoutContent = {
  desktop: { sections: defaultSections },
  mobile: { sections: defaultSectionsMobile },
};

export const defaultCategoriesResponsive: CategoriesResponsive = {
  desktop: { count: 10, card_size: "md", gap_px: 12, show_view_all: true },
  mobile: { count: 4, card_size: "sm", gap_px: 8, show_view_all: true },
};

export const defaultFiltersResponsive: FiltersResponsive = {
  desktop: { show_category: true, show_store: true, show_price: true },
  mobile: { show_category: true, show_store: true, show_price: true },
};

export const defaultTypography: TypographyContent = {
  desktop: { base_px: 16, spacing_px: 16 },
  mobile: { base_px: 15, spacing_px: 12 },
};

export type AuthContent = {
  logo_url: string | null;
  brand_name: string;
  signin_title: string;
  signin_subtitle: string;
  signup_title: string;
  signup_subtitle: string;
  google_button_text: string;
  email_placeholder: string;
  password_placeholder: string;
  signin_button_text: string;
  signup_button_text: string;
  switch_to_signup_text: string;
  switch_to_signin_text: string;
  divider_text: string;
};

export const defaultAuth: AuthContent = {
  logo_url: null,
  brand_name: BRAND_NAME,
  signin_title: "Entrar",
  signin_subtitle: "Acesse sua conta para salvar favoritos e receber ofertas.",
  signup_title: "Criar conta",
  signup_subtitle: "Crie sua conta em segundos e comece a economizar.",
  google_button_text: "Continuar com Google",
  email_placeholder: "voce@email.com",
  password_placeholder: "••••••••",
  signin_button_text: "Entrar",
  signup_button_text: "Criar conta",
  switch_to_signup_text: "Não tem conta? Criar agora",
  switch_to_signin_text: "Já tem conta? Entrar",
  divider_text: "ou",
};

/* ---------------- Registry ---------------- */

export const CONTENT_DEFAULTS = {
  geral: defaultGeneral,
  hero: defaultHero,
  newsletter: defaultNewsletter,
  footer: defaultFooter,
  parceiros: defaultPartners,
  sociais: defaultSocial,
  seo: defaultSeo,
  mobile: defaultMobileLayout,
  hero_v: defaultHeroResponsive,
  newsletter_bg: defaultNewsletterBg,
  layout: defaultLayout,
  categories_v: defaultCategoriesResponsive,
  filters_v: defaultFiltersResponsive,
  typography: defaultTypography,
  auth: defaultAuth,
} as const;


export type ContentKey = keyof typeof CONTENT_DEFAULTS;
export type ContentValue<K extends ContentKey> = (typeof CONTENT_DEFAULTS)[K];

/* ---------------- Fetch / Save ---------------- */

async function fetchContent<K extends ContentKey>(key: K): Promise<ContentValue<K>> {
  const { data } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  const fallback = CONTENT_DEFAULTS[key] as ContentValue<K>;
  if (!data?.value) return fallback;
  // shallow merge so newly added fields still get defaults
  if (Array.isArray(fallback)) return (data.value as ContentValue<K>) ?? fallback;
  const merged = { ...(fallback as object), ...(data.value as object) } as Record<string, unknown>;
  // Keep legacy CMS values aligned with the official brand without touching URLs or slugs.
  const normalizeBrand = (value: unknown): unknown => {
    if (typeof value === "string") {
      return value
        .replace(/\\[NOME DA MARCA\\]/gi, BRAND_NAME)
        .replace(/Achadinhos\\s+da\\s+Bella/gi, BRAND_NAME)
        .replace(/Clube dos Achados/gi, BRAND_NAME)
        .replace(/ACHADOS DA BELLA/gi, BRAND_NAME);
    }
    if (Array.isArray(value)) return value.map(normalizeBrand);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, normalizeBrand(v)]));
    return value;
  };
  return normalizeBrand(merged) as ContentValue<K>;
}

export function useContent<K extends ContentKey>(key: K) {
  return useQuery({
    queryKey: ["content", key],
    queryFn: () => fetchContent(key),
    staleTime: 60_000,
  });
}

export async function saveContent<K extends ContentKey>(key: K, value: ContentValue<K>) {
  const { error } = await supabase
    .from("settings")
    .upsert([{ key, value }], { onConflict: "key" });
  if (error) throw error;
}

export function useSaveContent() {
  const qc = useQueryClient();
  return async <K extends ContentKey>(key: K, value: ContentValue<K>) => {
    try {
      await saveContent(key, value);
      qc.invalidateQueries({ queryKey: ["content", key] });
      toast.success("Alterações salvas");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    }
  };
}
