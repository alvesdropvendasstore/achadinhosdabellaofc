import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Instagram } from "lucide-react";
import { ParticlesBackground } from "@/components/vip/ParticlesBackground";
import { Reveal } from "@/components/vip/Reveal";
import { VipSection } from "@/components/vip/VipSection";
import { PartnerStores } from "@/components/vip/PartnerStores";
import { TrustStrip } from "@/components/vip/TrustStrip";
import { UrgencyBlock } from "@/components/vip/UrgencyBlock";
import { StickyCta } from "@/components/vip/StickyCta";
import { WhatsAppButton } from "@/components/vip/WhatsAppButton";
import { selectForSource, useVipProducts, useVipStats, isNewArrival } from "@/lib/vip";
import { useContent } from "@/lib/content";
import { useSiteSettings } from "@/lib/settings";
import {
  useVipContent,
  vipIcon,
  vipThemeVars,
  defaultVipContent,
  type VipPageContent,
} from "@/lib/vip-content";

const SITE_URL = "https://clubedosachadosvip.lovable.app";
const PAGE_URL = `${SITE_URL}/vip`;
const TITLE = defaultVipContent.seo.meta_title;
const DESCRIPTION = defaultVipContent.seo.meta_description;

export const Route = createFileRoute("/vip")({
  component: VipLanding,
  validateSearch: (search: Record<string, unknown>) => ({
    preview: search.preview === "draft" ? ("draft" as const) : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
});

/** Keeps <head> in sync with the CMS values once they arrive on the client. */
function useCmsHead(c: VipPageContent) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const { seo, faq } = c;
    if (seo.meta_title) document.title = seo.meta_title;

    const set = (selector: string, attr: "name" | "property", key: string, value: string) => {
      if (!value) return;
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", value);
    };
    set('meta[name="description"]', "name", "description", seo.meta_description);
    set('meta[name="keywords"]', "name", "keywords", seo.keywords);
    set('meta[property="og:title"]', "property", "og:title", seo.meta_title);
    set('meta[property="og:description"]', "property", "og:description", seo.meta_description);
    if (seo.og_image) {
      set('meta[property="og:image"]', "property", "og:image", seo.og_image);
      set('meta[name="twitter:image"]', "name", "twitter:image", seo.og_image);
    }
    if (seo.canonical_url) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = seo.canonical_url;
    }

    const id = "vip-faq-jsonld";
    document.getElementById(id)?.remove();
    if (faq.visible && faq.items.length) {
      const script = document.createElement("script");
      script.id = id;
      script.type = "application/ld+json";
      script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.items.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      });
      document.head.appendChild(script);
    }
  }, [c]);
}

function VipLanding() {
  const { preview } = Route.useSearch();
  const navigate = useNavigate();
  const { data: cms } = useVipContent(preview === "draft");
  const c = cms ?? defaultVipContent;

  // Keep the draft preview available to administrators even while the public page is disabled.
  useEffect(() => {
    if (preview !== "draft" && cms && !cms.enabled) {
      navigate({ to: "/", replace: true });
    }
  }, [cms, navigate, preview]);

  if (preview !== "draft" && cms && !cms.enabled) return null;

  const { data: products = [], isLoading } = useVipProducts();
  const { data: stats } = useVipStats();
  const { data: general } = useContent("geral");
  const { data: social } = useContent("sociais");
  const { data: site } = useSiteSettings();

  useCmsHead(c);

  // Recomputed every minute so the freshness labels stay honest.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const todayCount = useMemo(
    () => products.filter((p) => isNewArrival(p, now)).length,
    [products, now],
  );

  const groupUrl =
    c.whatsapp.url ||
    (c.whatsapp.phone ? `https://wa.me/${c.whatsapp.phone.replace(/\D/g, "")}` : "") ||
    (social?.whatsapp.enabled ? social.whatsapp.url : "") ||
    general?.whatsapp ||
    social?.whatsapp.url ||
    "https://chat.whatsapp.com/";

  const heroPrimaryUrl = c.hero.primary_url || groupUrl;
  const logoUrl = c.hero.logo_url || site?.logo_url || null;

  const autoStats = [
    stats?.products ?? 0,
    todayCount,
    stats?.categories ?? 0,
    stats?.stores ?? 0,
  ];
  const statItems = c.stats.items.map((s, i) => ({
    ...s,
    value: c.stats.auto ? (autoStats[i] ?? s.value) : s.value,
  }));

  // Products are social proof: the first carousel comes right after the pitch,
  // the remaining ones live below the mid-page CTA.
  const visibleCarousels = c.carousels.filter((car) => car.visible);
  const renderCarousel = (car: (typeof visibleCarousels)[number]) => {
    const items = selectForSource(car.source, products, car.count, car.product_ids, now);
    return (
      <VipSection
        key={car.id}
        id={car.id}
        icon={vipIcon(car.icon)}
        title={car.title}
        subtitle={car.subtitle}
        badge={car.source === "new_arrivals" && todayCount > 0 ? `${todayCount} hoje` : undefined}
        products={items}
        loading={isLoading}
        speed={car.speed}
        reverse={car.reverse}
        autoplay={car.autoplay}
        loop={car.loop}
        showFreshness={car.show_freshness}
        showPrice={car.show_price}
        showDiscount={car.show_discount}
        showStore={car.show_store}
      />
    );
  };

  return (
    <div className="relative bg-background pb-24 sm:pb-0" style={vipThemeVars(c.theme)}>
      {/* ---------------- Hero ---------------- */}
      {c.hero.visible && (
        <section className="relative overflow-hidden border-b border-border" aria-labelledby="vip-hero-title">
          {c.hero.image_url ? (
            <>
              <img
                src={c.hero.image_url}
                alt=""
                aria-hidden
                width={1920}
                height={1080}
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-background/75 via-background/65 to-background" />
            </>
          ) : (
            <ParticlesBackground />
          )}

          <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:py-28 lg:max-w-4xl lg:py-36">
            {logoUrl && (
              <Reveal>
                <img
                  src={logoUrl}
                  alt="Clube dos Achados"
                  width={220}
                  height={80}
                  className="h-14 w-auto object-contain sm:h-20"
                />
              </Reveal>
            )}

            {c.hero.instagram && (
              <Reveal delay={60}>
                <a
                  href={c.hero.instagram_url || "#"}
                  target={c.hero.instagram_url ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition hover:text-primary"
                >
                  <Instagram className="h-4 w-4" aria-hidden />
                  {c.hero.instagram}
                </a>
              </Reveal>
            )}

            {c.hero.badge && (
              <Reveal delay={110}>
                <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-whatsapp/40 bg-whatsapp/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-whatsapp sm:text-xs">
                  <span className="relative grid h-2 w-2 place-items-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-whatsapp/70 motion-reduce:animate-none" />
                    <span className="h-2 w-2 rounded-full bg-whatsapp" />
                  </span>
                  {c.hero.badge}
                </span>
              </Reveal>
            )}

            <Reveal delay={170}>
              <h1
                id="vip-hero-title"
                className="mt-7 text-3xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl"
              >
                {c.hero.title}{" "}
                {c.hero.title_highlight && (
                  <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                    {c.hero.title_highlight}
                  </span>
                )}
              </h1>
            </Reveal>

            <Reveal delay={230}>
              <p className="mt-6 max-w-2xl whitespace-pre-line text-base leading-relaxed text-muted-foreground sm:text-lg lg:text-xl">
                {c.hero.subtitle}
              </p>
            </Reveal>

            <Reveal delay={300} className="mt-10 w-full">
              <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                {c.hero.primary_text && (
                  <WhatsAppButton href={heroPrimaryUrl} size="xl">
                    {c.hero.primary_text}
                  </WhatsAppButton>
                )}
                {c.hero.secondary_text && (
                  <a
                    href={c.hero.secondary_url || "/"}
                    className="inline-flex min-h-12 items-center justify-center rounded-2xl px-6 text-sm font-bold text-muted-foreground transition hover:text-primary"
                  >
                    {c.hero.secondary_text}
                  </a>
                )}
              </div>
            </Reveal>

            {c.hero.trust.length > 0 && (
              <Reveal delay={370} className="mt-6 w-full">
                <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                  {c.hero.trust.map((t) => {
                    const Icon = vipIcon(t.icon);
                    return (
                      <li key={t.id} className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground sm:text-sm">
                        <Icon className="h-4 w-4 text-whatsapp" aria-hidden />
                        {t.label}
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            )}

            {c.partners.visible && (
              <Reveal delay={430} className="mt-9 w-full">
                <TrustStrip data={c.partners} />
              </Reveal>
            )}

          </div>
        </section>
      )}

      {/* ---------------- Partner stores ---------------- */}
      <PartnerStores data={c.partners} />

      {/* ---------------- Benefits ---------------- */}
      {c.benefits.visible && (
        <section aria-labelledby="vip-beneficios" className="py-18 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 id="vip-beneficios" className="text-2xl font-black tracking-tight sm:text-4xl">
                {c.benefits.title}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">{c.benefits.subtitle}</p>
            </Reveal>

            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {c.benefits.items.map((b, i) => {
                const Icon = vipIcon(b.icon);
                return (
                  <Reveal as="li" key={b.id} delay={i * 80}>
                    <div className="group h-full rounded-3xl border border-border/70 bg-card p-7 shadow-card transition duration-300 hover:-translate-y-2 hover:border-primary/40 hover:shadow-glow sm:p-8">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary transition duration-300 group-hover:scale-110">
                        <Icon className="h-6 w-6" aria-hidden />
                      </span>
                      <h3 className="mt-6 text-lg font-black">{b.title}</h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* ---------------- How it works ---------------- */}
      {c.steps.visible && (
        <section aria-labelledby="vip-como-funciona" className="border-y border-border bg-card/30 py-18 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 id="vip-como-funciona" className="text-2xl font-black tracking-tight sm:text-4xl">
                {c.steps.title}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">{c.steps.subtitle}</p>
            </Reveal>

            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {c.steps.items.map((step, i) => (
                <Reveal as="li" key={step.id} delay={i * 100} className="relative">
                  <div className="h-full rounded-3xl border border-border/70 bg-background p-7 shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-primary/40 sm:p-8">
                    <span className="grid h-11 w-11 place-items-center rounded-full border border-primary/40 bg-primary/10 text-base font-black text-primary">
                      {i + 1}
                    </span>
                    <h3 className="mt-6 text-lg font-black">{step.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                  </div>
                  {i < c.steps.items.length - 1 && (
                    <ArrowDown
                      aria-hidden
                      className="mx-auto mt-4 h-5 w-5 text-primary/50 lg:absolute lg:-right-5 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 lg:-rotate-90"
                    />
                  )}
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ---------------- Urgency CTA card ---------------- */}
      <UrgencyBlock data={c.urgency} url={groupUrl} />

      {/* ---------------- First carousel (social proof) ---------------- */}
      {visibleCarousels.slice(0, 1).map(renderCarousel)}

      {/* ---------------- Remaining carousels, with a clean CTA every 2 sections ---------------- */}
      {visibleCarousels.slice(1).map((car, i, arr) => (
        <div key={car.id}>
          {renderCarousel(car)}
          {i % 2 === 1 && i < arr.length - 1 && (
            <CtaBand text={c.sticky.text || c.midcta.button_text} url={c.midcta.button_url || groupUrl} />
          )}
        </div>
      ))}


      {/* ---------------- Statistics ---------------- */}
      {c.stats.visible && (
        <section aria-label="Números do Clube dos Achados" className="border-y border-border bg-card/40">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-0 sm:grid-cols-4">
            {statItems.map((stat, i) => (
              <Reveal key={stat.id} delay={i * 60} className="bg-background/40 px-4 py-7 text-center">
                <p className="text-3xl font-black text-primary sm:text-4xl">
                  {stat.value > 0 ? `+${stat.value.toLocaleString("pt-BR")}` : "—"}
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ---------------- Website promo ---------------- */}
      {c.promo.visible && (
        <section aria-labelledby="vip-site" className="border-t border-border py-14 sm:py-20">
          <Reveal className="mx-auto max-w-4xl px-4">
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
              <h2 id="vip-site" className="relative text-2xl font-black sm:text-4xl">
                {c.promo.title}
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">{c.promo.description}</p>
              <a
                href={c.promo.button_url || "/ofertas"}
                className="relative mt-7 inline-flex min-h-12 items-center justify-center rounded-2xl border border-primary/40 bg-primary/10 px-8 text-base font-black text-primary transition hover:-translate-y-0.5 hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {c.promo.button_text}
              </a>
            </div>
          </Reveal>
        </section>
      )}

      {/* ---------------- FAQ ---------------- */}
      {c.faq.visible && (
        <section aria-labelledby="vip-faq" className="border-t border-border bg-card/30 py-14 sm:py-20">
          <div className="mx-auto max-w-3xl px-4">
            <Reveal className="text-center">
              <h2 id="vip-faq" className="text-2xl font-black sm:text-4xl">
                {c.faq.title}
              </h2>
            </Reveal>

            <div className="mt-10 space-y-3">
              {c.faq.items.map((item, i) => (
                <Reveal key={item.id} delay={i * 60}>
                  <details className="group rounded-2xl border border-border bg-card px-5 transition hover:border-primary/40 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      {item.q}
                      <ChevronDown
                        className="h-5 w-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180"
                        aria-hidden
                      />
                    </summary>
                    <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------- Final CTA ---------------- */}
      {c.midcta.visible && (
        <section aria-labelledby="vip-midcta" className="py-14 sm:py-20">
          <Reveal className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-[2rem] border border-whatsapp/25 bg-card p-8 text-center shadow-card sm:p-14">
              <div aria-hidden className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-whatsapp/15 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-20 -right-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
              <h2 id="vip-midcta" className="relative text-2xl font-black leading-tight tracking-tight sm:text-4xl">
                {c.midcta.heading}
              </h2>
              <p className="relative mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
                {c.midcta.subtitle}
              </p>
              <div className="relative mt-8 flex justify-center">
                <WhatsAppButton href={c.midcta.button_url || groupUrl} size="lg">
                  {c.midcta.button_text}
                </WhatsAppButton>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      <StickyCta enabled={c.sticky.enabled} text={c.sticky.text} url={groupUrl} />
      {c.whatsapp.show_back_to_top && <BackToTop />}
    </div>
  );
}

/** Minimal WhatsApp CTA inserted between product sections. */
function CtaBand({ text, url }: { text: string; url: string }) {
  return (
    <Reveal className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-whatsapp/20 bg-card/60 px-6 py-8 text-center sm:px-10">
        <p className="text-base font-black tracking-tight sm:text-xl">
          Receba estas ofertas primeiro no WhatsApp
        </p>
        <WhatsAppButton href={url} size="md">
          {text}
        </WhatsAppButton>
      </div>
    </Reveal>
  );
}

function BackToTop() {

  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Voltar ao topo"
      className={`fixed bottom-24 left-5 z-40 grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-card transition-all duration-300 hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:bottom-6 sm:h-12 sm:w-12 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <ArrowUp className="h-5 w-5" aria-hidden />
    </button>
  );
}
