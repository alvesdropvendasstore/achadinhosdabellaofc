// A live product section: heading + auto carousel, with skeletons while
// loading and an elegant empty state when the CMS has nothing yet.
// Adding a future section (coupons, flash sales, recently viewed) is just
// another <VipSection /> — no structural change required.

import type { LucideIcon } from "lucide-react";
import { AutoCarousel } from "./AutoCarousel";
import { VipCardSkeleton, VipProductCard } from "./VipProductCard";
import { Reveal } from "./Reveal";
import type { VipProduct } from "@/lib/vip";

export function VipSection({
  id,
  icon: Icon,
  title,
  subtitle,
  products,
  loading,
  speed = 48,
  reverse = false,
  showFreshness = false,
  badge,
  autoplay = true,
  loop = true,
  showPrice = true,
  showDiscount = true,
  showStore = true,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  products: VipProduct[];
  loading: boolean;
  speed?: number;
  reverse?: boolean;
  showFreshness?: boolean;
  badge?: string;
  autoplay?: boolean;
  loop?: boolean;
  showPrice?: boolean;
  showDiscount?: boolean;
  showStore?: boolean;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-10 sm:py-14">
      <Reveal className="mx-auto mb-7 w-full max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="flex flex-wrap items-center gap-2 text-xl font-black tracking-tight sm:text-2xl">
              {title}
              {badge && (
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-primary">
                  {badge}
                </span>
              )}
            </h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </Reveal>


      {loading ? (
        <ul className="mx-auto flex w-full max-w-7xl gap-4 overflow-hidden px-4" aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i} className="w-[210px] shrink-0 sm:w-[240px]">
              <VipCardSkeleton />
            </li>
          ))}
        </ul>
      ) : products.length === 0 ? (
        <Reveal className="mx-auto w-full max-w-7xl px-4">
          <p className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
            Ainda não há produtos nesta seção. Assim que novas ofertas forem publicadas, elas aparecem aqui
            automaticamente.
          </p>
        </Reveal>
      ) : (
        <AutoCarousel
          ariaLabel={title}
          duration={speed}
          reverse={reverse}
          autoplay={autoplay}
          loop={loop}
          items={products.map((p) => ({
            key: p.id,
            node: (
              <VipProductCard
                product={p}
                showFreshness={showFreshness}
                showPrice={showPrice}
                showDiscount={showDiscount}
                showStore={showStore}
              />
            ),
          }))}
        />
      )}
    </section>
  );
}
