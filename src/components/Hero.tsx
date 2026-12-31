import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { fetchBanners, type Banner, type BannerDevice } from "@/lib/db";
import { useViewport } from "@/lib/viewport";

function WhatsAppOutlineIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M12 21a9 9 0 1 0-7.8-4.5L3 21l4.6-1.2A9 9 0 0 0 12 21Z" />
      <path d="M9.2 8.4c.3 0 .5.2.6.4l.6 1.4c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3-.1.5.3.7 1.3 1.9 2.5 2.4.2.1.4 0 .5-.1l.6-.6c.2-.2.4-.2.6-.1l1.4.6c.2.1.4.3.4.6 0 .8-.6 1.5-1.4 1.6-.4 0-.8 0-1.3-.1-2.6-.7-4.7-3-5.3-5.2-.2-.5-.2-1-.2-1.4.1-.8.8-1.4 1.6-1.4h.1Z" />
    </svg>
  );
}

export function Hero() {
  const viewport = useViewport();
  const isMobile = viewport === "mobile";
  const device: BannerDevice = isMobile ? "mobile" : "desktop";

  const { data: overlaySettings } = useQuery({
    queryKey: ["hero-overlay-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("value").eq("key", "hero").maybeSingle();
      if (error) throw error;
      return ((data?.value as Record<string, unknown> | null)?.overlay ?? {}) as Record<string, { opacity?: number; coverage?: number; direction?: string }>;
    },
    staleTime: 60_000,
  });

  const { data: banners } = useQuery({
    queryKey: ["banners", device],
    queryFn: () => fetchBanners(device),
  });

  const slides: Banner[] = (banners ?? []).filter((b) => {
    const img = isMobile ? (b.mobile_image_url ?? b.image_url) : b.image_url;
    return !!img;
  });

  const [i, setI] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const s = slides[Math.min(i, slides.length - 1)];
  const img = (isMobile ? (s.mobile_image_url ?? s.image_url) : s.image_url) as string;
  const overlay = overlaySettings?.[device] ?? {};
  const opacity = Math.max(0, Math.min(1, Number(overlay.opacity ?? (isMobile ? 0.75 : 0.85))));
  const coverage = Math.max(20, Math.min(100, Number(overlay.coverage ?? (isMobile ? 55 : 58))));
  const direction = overlay.direction ?? (isMobile ? "bottom" : "left");
  const gradientDirection = direction === "right" ? "270deg" : direction === "top" ? "180deg" : direction === "bottom" ? "0deg" : "90deg";
  const gradientMidpoint = Math.round(coverage * 0.72);
  const heightStyle = isMobile
    ? { aspectRatio: "1 / 1" as const }
    : { aspectRatio: "1920 / 720" as const };

  return (
    <section className="container-page mt-4 sm:mt-6">
      <div className="relative overflow-hidden rounded-2xl border border-border sm:rounded-3xl">
        <div className="relative w-full" style={heightStyle}>
          {slides.map((sl, idx) => {
            const src = (isMobile ? (sl.mobile_image_url ?? sl.image_url) : sl.image_url) as string;
            const fx = Number(sl.focal_x ?? 0.5);
            const fy = Number(sl.focal_y ?? 0.5);
            const zoom = Math.max(1, Number(sl.zoom ?? 1));
            return (
              <img
                key={sl.id}
                src={src}
                alt={sl.title ?? ""}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${idx === i ? "opacity-100" : "opacity-0"}`}
                style={{
                  objectPosition: `${fx * 100}% ${fy * 100}%`,
                  transform: zoom > 1 ? `scale(${zoom})` : undefined,
                  transformOrigin: `${fx * 100}% ${fy * 100}%`,
                }}
                width={isMobile ? 1000 : 1920}
                height={isMobile ? 1000 : 820}
                loading={idx === 0 ? "eager" : "lazy"}
              />
            );
          })}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: `linear-gradient(${gradientDirection}, hsl(var(--background)) 0%, hsl(var(--background) / 0.85) ${gradientMidpoint}%, transparent ${coverage}%)`, opacity }}
          />
          {(s.title || s.subtitle || s.button_text) && (
            <>
              <div className="absolute inset-0 flex items-end p-4 sm:items-center sm:p-12">
                <div className="flex max-w-xl flex-col gap-2">
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary ring-1 ring-primary/30 sm:px-3 sm:py-1 sm:text-xs">
                    <Zap className="h-3 w-3" /> Destaque
                  </span>
                  {s.title && <h1 className="text-2xl font-black leading-tight sm:text-5xl">{s.title}</h1>}
                  {s.subtitle && <p className="max-w-md text-sm text-muted-foreground sm:text-base">{s.subtitle}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {s.button_text && s.button_link && (
                      <Link to={s.button_link} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow transition hover:brightness-110 sm:px-6 sm:py-3 sm:text-sm">
                        {s.button_text}
                      </Link>
                    )}
                    <Link to="/vip" search={{ preview: undefined }} className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-background/70 px-4 py-2 text-xs font-bold text-primary backdrop-blur transition hover:bg-primary hover:text-primary-foreground sm:px-6 sm:py-3 sm:text-sm">
                      <WhatsAppOutlineIcon className="h-4 w-4 shrink-0" />
                      Entrar no Grupo VIP
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {slides.length > 1 && (
          <>
            {!isMobile && (
              <>
                <button onClick={() => setI((v) => (v - 1 + slides.length) % slides.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-background/70 p-2 backdrop-blur hover:bg-primary hover:text-primary-foreground" aria-label="Anterior">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={() => setI((v) => (v + 1) % slides.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-background/70 p-2 backdrop-blur hover:bg-primary hover:text-primary-foreground" aria-label="Próximo">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 sm:bottom-4">
              {slides.map((_, idx) => (
                <button key={idx} onClick={() => setI(idx)} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-8 bg-primary" : "w-2 bg-white/40"}`} aria-label={`Slide ${idx + 1}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
