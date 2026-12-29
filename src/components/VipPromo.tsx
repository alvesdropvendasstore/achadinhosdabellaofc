import { Link } from "@tanstack/react-router";
import { Gem, MessageCircle, Sparkles } from "lucide-react";
import { useVipContent } from "@/lib/vip-content";

function WhatsAppOutlineIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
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

/** Wide premium promo shown between the hero and the categories grid. */
export function VipPromoSection() {
  const { data: vipContent } = useVipContent();
  if (vipContent?.enabled === false) return null;

  return (
    <section className="container-page mt-8 sm:mt-14" aria-labelledby="home-vip-promo">
      <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card p-6 text-center sm:p-12">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />

        <span className="relative inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-primary sm:text-xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> Clube dos Achados VIP
        </span>

        <h2 id="home-vip-promo" className="relative mt-5 flex flex-wrap items-center justify-center gap-2 text-2xl font-black sm:text-4xl">
          <Gem className="h-6 w-6 text-primary sm:h-8 sm:w-8" aria-hidden />
          Entre para o Clube dos Achados VIP
        </h2>

        <p className="relative mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Receba ofertas diárias, descontos exclusivos e achados selecionados a dedo dos maiores marketplaces do Brasil.
        </p>

        <Link
          to="/vip" search={{ preview: undefined }}
          className="relative mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-8 text-sm font-black text-primary-foreground shadow-glow transition hover:-translate-y-0.5 hover:brightness-110 sm:text-base"
        >
          <MessageCircle className="h-5 w-5" aria-hidden />
          Entrar no Grupo VIP
        </Link>
      </div>
    </section>
  );
}

/** Compact promo card shown after the featured products grid. */
export function VipPromoCard() {
  const { data: vipContent } = useVipContent();
  if (vipContent?.enabled === false) return null;

  return (
    <section className="container-page mt-8 sm:mt-16">
      <div className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-card p-6 text-center sm:flex-row sm:items-center sm:justify-between sm:p-8 sm:text-left">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
            <WhatsAppOutlineIcon className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-black sm:text-2xl">Entre para o Grupo VIP</h2>
            <p className="mt-1 text-sm text-muted-foreground">Receba promoções diárias diretamente no WhatsApp.</p>
          </div>
        </div>
        <Link
          to="/vip" search={{ preview: undefined }}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-6 text-sm font-black text-primary-foreground transition hover:brightness-110 sm:w-auto"
        >
          Entrar Agora
        </Link>
      </div>
    </section>
  );
}
