import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { Hero } from "@/components/Hero";
import { CategoryGrid } from "@/components/CategoryGrid";
import { ProductGrid } from "@/components/ProductGrid";
import { VipPromoCard } from "@/components/VipPromo";
import { fetchProducts } from "@/lib/db";
import { useContent, type NewsletterContent, type SectionId } from "@/lib/content";
import { useViewport } from "@/lib/viewport";
import { supabase } from "@/integrations/supabase/client";
import { Flame, TrendingUp, Sparkles, Loader2 } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const viewport = useViewport();
  const isMobile = viewport === "mobile";
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
  });
  const { data: newsletter } = useContent("newsletter");
  const { data: newsletterBg } = useContent("newsletter_bg");
  const { data: mobile } = useContent("mobile");
  const { data: layout } = useContent("layout");
  const mobileInitial = mobile?.initial_products ?? 6;

  const hot = useMemo(() => products.filter((p) => p.is_hot), [products]);
  const trending = useMemo(() => products.filter((p) => p.is_trending).slice(0, isMobile ? mobileInitial : 4), [products, isMobile, mobileInitial]);
  const newest = useMemo(() => [...products].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, isMobile ? mobileInitial : 8), [products, isMobile, mobileInitial]);
  const hotSlice = hot.slice(0, isMobile ? mobileInitial : 8);

  const sections = layout?.[viewport]?.sections ?? [
    { id: "hero", visible: true },
    { id: "categories", visible: true },
    { id: "hot", visible: true },
    { id: "trending", visible: true },
    { id: "new", visible: true },
    { id: "newsletter", visible: true },
  ];

  const renderSection = (id: SectionId) => {
    switch (id) {
      case "hero":
        return (
          <div key="hero">
            <Hero />
          </div>
        );
      case "categories":
        return <CategoryGrid key="categories" />;
      case "hot":
        return (
          <div key="hot">
          <Section icon={<Flame className="h-5 w-5" />} title="Ofertas Quentes" subtitle="Descontos absurdos, aproveite antes que acabem" to="/ofertas" params={{ filter: "hot" }}>
            {isLoading ? <SkeletonGrid /> : <ProductGrid items={hotSlice} />}
          </Section>
          <VipPromoCard />
          </div>
        );
      case "trending":
        return (
          <Section key="trending" icon={<TrendingUp className="h-5 w-5" />} title="Em Alta" subtitle="Os produtos mais buscados agora" to="/ofertas" params={{ filter: "trending" }}>
            {isLoading ? <SkeletonGrid /> : <ProductGrid items={trending} />}
          </Section>
        );
      case "new":
        return (
          <Section key="new" icon={<Sparkles className="h-5 w-5" />} title="Novidades" subtitle="Acabaram de chegar ao clube" to="/ofertas" params={{ filter: "new" }}>
            {isLoading ? <SkeletonGrid /> : <ProductGrid items={newest} />}
          </Section>
        );
      case "newsletter":
        return (
          <NewsletterSection
            key="newsletter"
            newsletter={newsletter}
            bgUrl={isMobile ? newsletterBg?.mobile_url : newsletterBg?.desktop_url}
          />
        );
      default:
        return null;
    }
  };

  return <>{sections.filter((s) => s.visible).map((s) => renderSection(s.id))}</>;
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-card" />
      ))}
    </div>
  );
}

function Section({ icon, title, subtitle, to, params, children }: {
  icon: React.ReactNode; title: string; subtitle: string; to: string; params?: Record<string, string>; children: React.ReactNode;
}) {
  return (
    <section className="container-page mt-8 sm:mt-16">
      <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-primary">
            {icon}
            <h2 className="truncate text-xl font-black sm:text-3xl">{title}</h2>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
        </div>
        <Link to={to} search={params as never} className="shrink-0 rounded-full border border-border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider hover:border-primary hover:text-primary sm:px-4 sm:py-2 sm:text-xs">
          Ver todos
        </Link>
      </div>
      {children}
    </section>
  );
}

function NewsletterSection({ newsletter, bgUrl }: { newsletter: NewsletterContent | undefined; bgUrl: string | null | undefined }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)) {
      toast.error("Digite um e-mail válido.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("newsletter_subscribers").insert({
      email: value,
      status: "active",
      source_page: typeof window !== "undefined" ? window.location.pathname : null,
    });
    setLoading(false);
    if (error) {
      if (error.code === "23505") {
        toast.error("Este e-mail já está inscrito.");
      } else {
        toast.error(newsletter?.error_message ?? "Não foi possível inscrever. Tente novamente.");
      }
      return;
    }
    toast.success(newsletter?.success_message ?? "Inscrito com sucesso!");
    setEmail("");
  };

  return (
    <section className="container-page mt-20">
      <div
        className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-secondary via-card to-card bg-cover bg-center p-8 shadow-sm sm:p-12"
        style={bgUrl ? { backgroundImage: `linear-gradient(to bottom right, rgba(0,0,0,0.55), rgba(0,0,0,0.75)), url("${bgUrl}")` } : undefined}
      >
        <div className="max-w-xl">
          <h3 className="text-2xl font-black sm:text-4xl">{newsletter?.title ?? "Newsletter"}</h3>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">{newsletter?.subtitle ?? ""}</p>
          <form onSubmit={onSubmit} className="mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={newsletter?.placeholder ?? "seu@email.com"}
              className="min-w-0 flex-1 rounded-full border border-primary/20 bg-card px-5 py-3 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-glow hover:brightness-110 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {newsletter?.button_text ?? "Assinar"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
