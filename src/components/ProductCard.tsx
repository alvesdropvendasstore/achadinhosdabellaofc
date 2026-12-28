import { Link } from "@tanstack/react-router";
import { Heart, Share2, Star, ExternalLink, Tag } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import { formatBRL, discountPct, trackAffiliateClick, type Product } from "@/lib/db";

const storeColors: Record<string, string> = {
  "mercado-livre": "bg-secondary text-secondary-foreground",
  amazon: "bg-accent/30 text-accent-foreground",
  shopee: "bg-primary/10 text-primary",
  "magazine-luiza": "bg-secondary text-secondary-foreground",
  aliexpress: "bg-primary/10 text-primary",
};

export function ProductCard({ product }: { product: Product }) {
  const { has, toggle, hydrated } = useFavorites();
  const pct = discountPct(product.price, product.old_price);
  const fav = hydrated && has(product.id);

  const share = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/produto/${product.slug}`;
    if (navigator.share) {
      try { await navigator.share({ title: product.name, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  const handleAffiliate = (e: React.MouseEvent) => {
    e.stopPropagation();
    trackAffiliateClick(product.id, product.store_id);
  };

  const storeClass = product.store_slug ? storeColors[product.store_slug] ?? "bg-primary text-primary-foreground" : "bg-primary text-primary-foreground";

  return (
    <Link
      to="/produto/$id"
      params={{ id: product.slug }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-card transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow"
    >
      <div className="relative aspect-square overflow-hidden bg-secondary/40">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {pct > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-xs font-black text-primary-foreground shadow-glow">
            -{pct}%
          </span>
        )}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(product.id); }}
            className="grid h-9 w-9 place-items-center rounded-full bg-background/80 backdrop-blur hover:bg-primary hover:text-primary-foreground"
            aria-label="Favoritar"
          >
            <Heart className={`h-4 w-4 ${fav ? "fill-primary text-primary" : ""}`} />
          </button>
          <button
            onClick={share}
            className="grid h-9 w-9 place-items-center rounded-full bg-background/80 backdrop-blur hover:bg-primary hover:text-primary-foreground"
            aria-label="Compartilhar"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
        <span className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${storeClass}`}>
          {product.store_name}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug">{product.name}</h3>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="h-3.5 w-3.5 fill-primary text-primary" />
          <span className="font-semibold text-foreground">{product.rating.toFixed(1)}</span>
          <span>({product.reviews.toLocaleString("pt-BR")})</span>
        </div>

        <div>
          {product.old_price > product.price && (
            <div className="text-xs text-muted-foreground line-through">{formatBRL(product.old_price)}</div>
          )}
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-primary">{formatBRL(product.price)}</span>
          </div>
          {product.old_price > product.price && (
            <div className="text-xs font-semibold text-success">
              Economize {formatBRL(product.old_price - product.price)}
            </div>
          )}
        </div>

        {product.coupon && (
          <div className="flex items-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-2 py-1 text-xs font-bold text-primary">
            <Tag className="h-3 w-3" /> Cupom: {product.coupon}
          </div>
        )}

        <a
          href={product.affiliate_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleAffiliate}
          className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:brightness-110"
        >
          {product.button_text} <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </Link>
  );
}
