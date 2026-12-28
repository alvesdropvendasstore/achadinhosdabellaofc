// Product card used by the VIP landing carousels.
// Independent from the site-wide ProductCard so the existing grid keeps
// its current behaviour untouched.

import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock, Store } from "lucide-react";
import { formatBRL, trackAffiliateClick } from "@/lib/db";
import { freshnessLabel, isNewArrival, type VipProduct } from "@/lib/vip";

export function VipProductCard({
  product,
  showFreshness = false,
  showPrice = true,
  showDiscount = true,
  showStore = true,
}: {
  product: VipProduct;
  showFreshness?: boolean;
  showPrice?: boolean;
  showDiscount?: boolean;
  showStore?: boolean;
}) {
  const fresh = isNewArrival(product);

  return (
    <article className="group/card h-full">
      <Link
        to="/produto/$id"
        params={{ id: product.slug }}
        className="flex h-full flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-[0_10px_36px_-22px_rgb(0_0_0/0.9)] transition duration-300 hover:-translate-y-2 hover:border-primary/50 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-[600ms] ease-out group-hover/card:scale-[1.08]"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-muted-foreground">
              <Store className="h-8 w-8" aria-hidden />
            </div>
          )}

          {showDiscount && product.discount > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1.5 text-xs font-black text-primary-foreground shadow-glow">
              -{product.discount}%
            </span>
          )}
          {fresh && (
            <span className="absolute right-3 top-3 rounded-full bg-foreground px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-background">
              Novo
            </span>
          )}


          {showStore && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex max-w-[85%] items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-[11px] font-bold backdrop-blur">
            {product.store_logo ? (
              <img src={product.store_logo} alt="" aria-hidden className="h-3.5 w-3.5 rounded-full object-cover" />
            ) : (
              <Store className="h-3 w-3 text-primary" aria-hidden />
            )}
            <span className="truncate">{product.store_name}</span>
          </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground/90">{product.name}</h3>

          {showFreshness && (
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
              <Clock className="h-3 w-3" aria-hidden />
              {freshnessLabel(product)}
            </p>
          )}

          <div className="mt-auto pt-1">
            {showPrice && product.old_price > product.price && (
              <p className="text-[11px] text-muted-foreground/80 line-through">{formatBRL(product.old_price)}</p>
            )}
            {showPrice && <p className="text-xl font-black tracking-tight text-primary">{formatBRL(product.price)}</p>}
          </div>


          <span
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              trackAffiliateClick(product.id, null);
              window.open(product.affiliate_url, "_blank", "noopener,noreferrer");
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                trackAffiliateClick(product.id, null);
                window.open(product.affiliate_url, "_blank", "noopener,noreferrer");
              }
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-black text-primary-foreground transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            Ver oferta
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </span>
        </div>
      </Link>
    </article>
  );
}

export function VipCardSkeleton() {
  return (
    <div className="h-full overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-[4/5] animate-pulse bg-muted" />
      <div className="space-y-2 p-3.5">
        <div className="h-3.5 animate-pulse rounded bg-muted" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-6 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-11 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}
