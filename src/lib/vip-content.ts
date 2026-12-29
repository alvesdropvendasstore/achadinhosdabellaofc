// CMS model for the /vip landing page.
// The defaults below reproduce EXACTLY the design that is live today, so the
// page looks identical until an administrator changes something.

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowUpRight,
  BadgeCheck,
  BadgePercent,
  CalendarClock,
  Crown,
  Flame,
  Gift,
  Heart,
  Link2,
  MessageCircle,
  PiggyBank,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
  ThumbsUp,
  Timer,
  TrendingUp,
  Truck,
  Zap,
  type LucideIcon,
} from "lucide-react";

/* ---------------- Icon registry ---------------- */

export const VIP_ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  star: Star,
  flame: Flame,
  zap: Zap,
  gift: Gift,
  tag: Tag,
  percent: BadgePercent,
  store: Store,
  shield: ShieldCheck,
  check: BadgeCheck,
  clock: CalendarClock,
  timer: Timer,
  trending: TrendingUp,
  piggy: PiggyBank,
  link: Link2,
  crown: Crown,
  heart: Heart,
  rocket: Rocket,
  truck: Truck,
  thumbs: ThumbsUp,
  message: MessageCircle,
  send: Send,
  arrow: ArrowUpRight,
};

export const VIP_ICON_KEYS = Object.keys(VIP_ICONS);

export const vipIcon = (key: string | undefined): LucideIcon =>
  (key && VIP_ICONS[key]) || Sparkles;

/* ---------------- Types ---------------- */

export type VipDataSource =
  | "featured"
  | "latest"
  | "new_arrivals"
  | "discounts"
  | "most_viewed"
  | "bestsellers"
  | "manual";

export const VIP_SOURCES: { value: VipDataSource; label: string }[] = [
  { value: "featured", label: "Produtos em destaque" },
  { value: "latest", label: "Últimos produtos" },
  { value: "new_arrivals", label: "Chegaram agora (24h)" },
  { value: "discounts", label: "Maiores descontos" },
  { value: "most_viewed", label: "Mais vistos (cliques)" },
  { value: "bestsellers", label: "Mais vendidos" },
  { value: "manual", label: "Seleção manual" },
];

export type VipCarousel = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  source: VipDataSource;
  product_ids: string[];
  count: number;
  autoplay: boolean;
  speed: number;
  loop: boolean;
  reverse: boolean;
  show_price: boolean;
  show_discount: boolean;
  show_store: boolean;
  show_freshness: boolean;
  visible: boolean;
};

export type VipBenefit = { id: string; icon: string; title: string; text: string };
export type VipFaq = { id: string; q: string; a: string };
export type VipTrust = { id: string; icon: string; label: string };
export type VipStep = { id: string; title: string; text: string };

export type VipStatItem = { id: string; label: string; value: number };

export type VipPartner = {
  id: string;
  name: string;
  logo_url: string | null;
  url: string;
  /** Registry id/slug (mercado-livre, shopee, amazon, ...) — powers /loja/$slug + stats. */
  marketplace?: string;
  enabled?: boolean;
  featured?: boolean;
  featured_label?: string;
  description?: string;
  color?: string;
  hover_color?: string;
  show_stats?: boolean;
  show_badges?: boolean;
};

export type VipPageContent = {
  enabled: boolean;
  hero: {
    visible: boolean;
    logo_url: string | null;
    instagram: string;
    instagram_url: string;
    visible_badge?: boolean;
    badge: string;
    title: string;
    title_highlight: string;
    subtitle: string;
    primary_text: string;
    primary_url: string;
    secondary_text: string;
    secondary_url: string;
    image_url: string | null;
    trust: VipTrust[];
  };
  partners: {
    visible: boolean;
    title: string;
    items: VipPartner[];
  };
  midcta: {
    visible: boolean;
    heading: string;
    subtitle: string;
    button_text: string;
    button_url: string;
  };
  urgency: {
    visible: boolean;
    heading: string;
    spots_total: number;
    spots_taken: number;
    countdown_seconds: number;
    remaining_text: string;
    note: string;
    button_text: string;
    button_url: string;
  };
  sticky: {
    enabled: boolean;
    text: string;
  };
  stats: {
    visible: boolean;
    auto: boolean;
    items: VipStatItem[];
  };
  carousels: VipCarousel[];

  benefits: {
    visible: boolean;
    title: string;
    subtitle: string;
    items: VipBenefit[];
  };
  steps: {
    visible: boolean;
    title: string;
    subtitle: string;
    items: VipStep[];
  };
  promo: {
    visible: boolean;
    title: string;
    description: string;
    button_text: string;
    button_url: string;
  };
  faq: {
    visible: boolean;
    title: string;
    items: VipFaq[];
  };
  cta: {
    visible: boolean;
    badge: string;
    heading: string;
    description: string;
    button_text: string;
    button_url: string;
    note: string;
  };
  whatsapp: {
    enabled: boolean;
    phone: string;
    url: string;
    icon: string;
    position: "bottom-right" | "bottom-left";
    color: string;
    show_back_to_top: boolean;
  };
  seo: {
    meta_title: string;
    meta_description: string;
    keywords: string;
    og_image: string | null;
    canonical_url: string;
  };
  theme: {
    primary: string;
    secondary: string;
    accent: string;
    button_bg: string;
    button_text: string;
    background: string;
    card: string;
  };
};

/* ---------------- Defaults (mirror of the current live design) ---------------- */

const SITE_URL = "https://clubedosachadosvip.lovable.app";

export const defaultVipContent: VipPageContent = {
  enabled: true,
  hero: {
    visible: true,
    logo_url: null,
    instagram: "@clubedosachados",
    instagram_url: "https://instagram.com/clubedosachados",
    badge: "Grupo VIP • Ofertas ao vivo todos os dias",
    title: "Economize com as melhores ofertas da Amazon, Mercado Livre e Shopee",
    title_highlight: "todos os dias",
    subtitle:
      "Receba promoções verificadas, cupons exclusivos e ofertas relâmpago direto no WhatsApp antes da maioria das pessoas.",
    primary_text: "Entrar no Grupo VIP",
    primary_url: "",
    secondary_text: "",
    secondary_url: "/",
    image_url: null,
    trust: [
      { id: "t1", icon: "check", label: "Grátis para entrar" },
      { id: "t2", icon: "shield", label: "Sem spam" },
      { id: "t3", icon: "arrow", label: "Saia quando quiser" },
    ],
  },
  partners: {
    visible: true,
    title: "Lojas parceiras",
    items: [
      {
        id: "p1",
        name: "Mercado Livre",
        logo_url: null,
        url: "",
        marketplace: "mercado-livre",
        enabled: true,
        featured: true,
        featured_label: "🏆 Mais acessado",
        description: "Frete rápido e ofertas relâmpago todos os dias.",
        show_stats: true,
        show_badges: true,
      },
      {
        id: "p2",
        name: "Shopee",
        logo_url: null,
        url: "",
        marketplace: "shopee",
        enabled: true,
        description: "Cupons agressivos e preços imbatíveis.",
        show_stats: true,
        show_badges: true,
      },
      {
        id: "p3",
        name: "Amazon",
        logo_url: null,
        url: "",
        marketplace: "amazon",
        enabled: true,
        description: "Marcas oficiais com entrega garantida.",
        show_stats: true,
        show_badges: true,
      },
    ],
  },
  midcta: {
    visible: true,
    heading: "Milhares de pessoas já recebem ofertas exclusivas todos os dias.",
    subtitle: "Não perca as melhores oportunidades de hoje.",
    button_text: "Entrar no Grupo VIP",
    button_url: "",
  },
  urgency: {
    visible: true,
    heading: "Acesso VIP limitado hoje",
    spots_total: 25,
    spots_taken: 18,
    countdown_seconds: 299,
    remaining_text: "Restam {n} vagas hoje",
    note: "O link de convite pode ficar indisponível a qualquer momento.",
    button_text: "Entrar no Grupo VIP agora",
    button_url: "",
  },
  sticky: {
    enabled: true,
    text: "Entrar no Grupo VIP",
  },

  stats: {
    visible: true,
    auto: true,
    items: [
      { id: "products", label: "Produtos disponíveis", value: 0 },
      { id: "today", label: "Ofertas publicadas hoje", value: 0 },
      { id: "categories", label: "Categorias", value: 0 },
      { id: "stores", label: "Lojas parceiras", value: 0 },
    ],
  },
  carousels: [
    {
      id: "novidades",
      title: "Ofertas enviadas agora para os membros VIP",
      subtitle: "Publicadas nas últimas 24 horas.",
      icon: "sparkles",
      source: "new_arrivals",
      product_ids: [],
      count: 16,
      autoplay: true,
      speed: 40,
      loop: true,
      reverse: false,
      show_price: true,
      show_discount: true,
      show_store: true,
      show_freshness: true,
      visible: true,
    },
    {
      id: "ultimos",
      title: "Achados compartilhados recentemente no grupo",
      subtitle: "As ofertas mais recentes da [NOME DA MARCA].",
      icon: "clock",
      source: "latest",
      product_ids: [],
      count: 16,
      autoplay: true,
      speed: 52,
      loop: true,
      reverse: true,
      show_price: true,
      show_discount: true,
      show_store: true,
      show_freshness: false,
      visible: true,
    },
    {
      id: "descontos",
      title: "Maiores economias disponíveis hoje",
      subtitle: "Do maior para o menor desconto.",
      icon: "percent",
      source: "discounts",
      product_ids: [],
      count: 16,
      autoplay: true,
      speed: 46,
      loop: true,
      reverse: false,
      show_price: true,
      show_discount: true,
      show_store: true,
      show_freshness: false,
      visible: true,
    },
    {
      id: "destaques",
      title: "Ofertas favoritas da comunidade",
      subtitle: "Seleção especial da equipe da [NOME DA MARCA].",
      icon: "star",
      source: "featured",
      product_ids: [],
      count: 16,
      autoplay: true,
      speed: 58,
      loop: true,
      reverse: true,
      show_price: true,
      show_discount: true,
      show_store: true,
      show_freshness: false,
      visible: true,
    },
    {
      id: "bombando",
      title: "Ofertas que estão saindo rápido",
      subtitle: "Os achados em alta no momento.",
      icon: "trending",
      source: "most_viewed",
      product_ids: [],
      count: 16,
      autoplay: true,
      speed: 44,
      loop: true,
      reverse: false,
      show_price: true,
      show_discount: true,
      show_store: true,
      show_freshness: false,
      visible: true,
    },
  ],
  benefits: {
    visible: true,
    title: "Por que entrar no Grupo VIP",
    subtitle: "Tudo que você precisa para economizar sem perder tempo procurando.",
    items: [
      { id: "b1", icon: "piggy", title: "Economize dinheiro", text: "Receba as melhores ofertas antes de todo mundo." },
      { id: "b2", icon: "check", title: "Ofertas verificadas", text: "Somente promoções reais de lojas confiáveis." },
      { id: "b3", icon: "zap", title: "Avisos rápidos", text: "Receba as promoções na hora, direto no WhatsApp." },
    ],
  },
  steps: {
    visible: true,
    title: "Como funciona",
    subtitle: "Três passos e pronto — leva menos de um minuto.",
    items: [
      { id: "s1", title: "Entre no Grupo VIP", text: "Clique no botão e entre gratuitamente." },
      { id: "s2", title: "Receba ofertas diárias", text: "Todos os dias você recebe descontos, cupons e ofertas exclusivas." },
      { id: "s3", title: "Compre e economize", text: "Clique nos links e compre com segurança economizando de verdade." },
    ],
  },

  promo: {
    visible: true,
    title: "Explore centenas de ofertas",
    description: "Navegue por produtos organizados por categoria, com atualizações todos os dias.",
    button_text: "Explorar o site",
    button_url: "/ofertas",
  },
  faq: {
    visible: true,
    title: "Perguntas frequentes",
    items: [
      {
        id: "f1",
        q: "Como funciona o Grupo VIP?",
        a: "Nossa equipe garimpa ofertas todos os dias nos maiores marketplaces do Brasil e envia as melhores diretamente no WhatsApp. Você só recebe: ninguém mais consegue enviar mensagens no grupo.",
      },
      { id: "f2", q: "É realmente gratuito?", a: "Sim, 100% gratuito. Não cobramos nada para participar e você nunca precisa informar dados de pagamento." },
      { id: "f3", q: "Com que frequência as ofertas são publicadas?", a: "Todos os dias. Publicamos assim que encontramos um desconto real e verificado — normalmente várias vezes ao dia." },
      { id: "f4", q: "Posso sair quando quiser?", a: "Claro. Basta sair do grupo pelo próprio WhatsApp, a qualquer momento, sem burocracia." },
      { id: "f5", q: "Os links são oficiais?", a: "Sim. Todos os links levam diretamente às lojas oficiais. Alguns são links de afiliado: você não paga nada a mais e ajuda a manter o projeto." },
    ],
  },
  cta: {
    visible: true,
    badge: "Vagas abertas",
    heading: "Entre hoje no Grupo VIP",
    description: "Receba as ofertas do dia direto no seu WhatsApp.",
    button_text: "Entrar no grupo agora",
    button_url: "",
    note: "Grátis · Sem spam · Saia quando quiser",
  },
  whatsapp: {
    enabled: true,
    phone: "",
    url: "",
    icon: "message",
    position: "bottom-right",
    color: "",
    show_back_to_top: true,
  },
  seo: {
    meta_title: "Grupo VIP no WhatsApp | [NOME DA MARCA]",
    meta_description:
      "Entre no Grupo VIP da [NOME DA MARCA] no WhatsApp e receba todos os dias ofertas selecionadas dos maiores marketplaces do Brasil. Grátis e sem spam.",
    keywords: "grupo vip, ofertas whatsapp, promoções, cupons, achados",
    og_image: null,
    canonical_url: `${SITE_URL}/vip`,
  },
  theme: {
    primary: "",
    secondary: "",
    accent: "",
    button_bg: "",
    button_text: "",
    background: "",
    card: "",
  },
};

/* ---------------- Deep merge with defaults ---------------- */

type Plain = Record<string, unknown>;

function merge<T>(base: T, patch: unknown): T {
  if (patch === null || patch === undefined) return base;
  if (Array.isArray(base)) return (Array.isArray(patch) ? patch : base) as T;
  if (typeof base === "object" && typeof patch === "object") {
    const out: Plain = { ...(base as unknown as Plain) };
    for (const [k, v] of Object.entries(patch as Plain)) {
      out[k] = k in out ? merge((base as unknown as Plain)[k], v) : v;
    }
    return out as unknown as T;
  }
  return (patch as T) ?? base;
}

export const normalizeVip = (raw: unknown): VipPageContent =>
  merge(defaultVipContent, raw);

/* ---------------- Storage keys ---------------- */

export const VIP_PUBLISHED_KEY = "vip_page";
export const VIP_DRAFT_KEY = "vip_page_draft";
export const VIP_VERSIONS_KEY = "vip_page_versions";

export type VipVersion = { id: string; at: string; label: string; data: VipPageContent };

async function readSetting(key: string): Promise<unknown> {
  const { data } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  return data?.value ?? null;
}

async function writeSetting(key: string, value: unknown) {
  const { error } = await supabase
    .from("settings")
    .upsert([{ key, value: value as never }], { onConflict: "key" });
  if (error) throw error;
}

export async function fetchVipContent(draft = false): Promise<VipPageContent> {
  if (draft) {
    const d = await readSetting(VIP_DRAFT_KEY);
    if (d) return normalizeVip(d);
  }
  return normalizeVip(await readSetting(VIP_PUBLISHED_KEY));
}

export async function fetchVipVersions(): Promise<VipVersion[]> {
  const raw = await readSetting(VIP_VERSIONS_KEY);
  return Array.isArray(raw) ? (raw as VipVersion[]) : [];
}

export async function saveVipDraft(content: VipPageContent) {
  await writeSetting(VIP_DRAFT_KEY, content);
}

export async function publishVipContent(content: VipPageContent) {
  // Snapshot whatever is currently published before overwriting it.
  const current = await readSetting(VIP_PUBLISHED_KEY);
  if (current) {
    const versions = await fetchVipVersions();
    const entry: VipVersion = {
      id: `${Date.now()}`,
      at: new Date().toISOString(),
      label: new Date().toLocaleString("pt-BR"),
      data: normalizeVip(current),
    };
    await writeSetting(VIP_VERSIONS_KEY, [entry, ...versions].slice(0, 15));
  }
  await writeSetting(VIP_PUBLISHED_KEY, content);
  await writeSetting(VIP_DRAFT_KEY, content);
}

/* ---------------- Hooks ---------------- */

export function useVipContent(draft = false) {
  return useQuery({
    queryKey: ["vip-content", draft ? "draft" : "published"],
    queryFn: () => fetchVipContent(draft),
    staleTime: draft ? 0 : 60_000,
  });
}

export function useVipVersions() {
  return useQuery({ queryKey: ["vip-versions"], queryFn: fetchVipVersions, staleTime: 0 });
}

export function useInvalidateVip() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["vip-content"] });
    qc.invalidateQueries({ queryKey: ["vip-versions"] });
  };
}

/* ---------------- Theme variables ---------------- */

export function vipThemeVars(theme: VipPageContent["theme"]): React.CSSProperties {
  const vars: Record<string, string> = {};
  if (theme.primary) vars["--primary"] = theme.primary;
  if (theme.secondary) vars["--secondary"] = theme.secondary;
  if (theme.accent) vars["--accent"] = theme.accent;
  if (theme.background) vars["--background"] = theme.background;
  if (theme.card) vars["--card"] = theme.card;
  if (theme.button_bg) vars["--vip-btn-bg"] = theme.button_bg;
  if (theme.button_text) vars["--vip-btn-fg"] = theme.button_text;
  return vars as React.CSSProperties;
}
