import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProductBySlug, fetchProducts, formatBRL, discountPct, trackAffiliateClick } from "@/lib/db";
import { ProductGrid } from "@/components/ProductGrid";
import { useFavorites } from "@/lib/favorites";
import { AdminProductToolbar } from "@/components/admin/AdminProductToolbar";
import { Heart, Share2, Star, ExternalLink, Check, X as XIcon, ChevronRight, Tag, Copy } from "lucide-react";

export const Route = createFileRoute("/produto/$id")({
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProductBySlug(id),
  });
  const { data: allProducts = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { has, toggle, hydrated } = useFavorites();
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return <div className="container-page py-20 text-center text-muted-foreground">Carregando...</div>;
  }
  if (!product) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-black">Produto não encontrado</h1>
        <Link to="/ofertas" className="mt-6 inline-block text-primary hover:underline">Voltar às ofertas</Link>
      </div>
    );
  }

  const fav = hydrated && has(product.id);
  const pct = discountPct(product.price, product.old_price);
  const related = allProducts.filter((p) => p.category_slug === product.category_slug && p.id !== product.id).slice(0, 4);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product.name, url }); } catch {} }
    else await navigator.clipboard.writeText(url);
  };

  const copyCoupon = async () => {
    if (!product.coupon) return;
    await navigator.clipboard.writeText(product.coupon);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container-page mt-6 pb-24">
      <AdminProductToolbar product={product} />
      <nav className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-primary">Início</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/ofertas" className="hover:text-primary">Ofertas</Link>
        {product.category_slug && product.category_name && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link to="/ofertas" search={{ category: product.category_slug } as never} className="hover:text-primary">
              {product.category_name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3 w-3" />
        <span className="truncate text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-sm">
            <img src={product.image_url} alt={product.name} className="aspect-square w-full object-cover" />
            {pct > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1.5 text-sm font-black text-primary-foreground shadow-glow">
                -{pct}% OFF
              </span>
            )}
          </div>
          {product.gallery.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {product.gallery.slice(0, 4).map((g, i) => (
                <div key={i} className="aspect-square overflow-hidden rounded-xl border border-border bg-card">
                  <img src={g} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">{product.store_name}</span>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">{product.name}</h1>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-primary text-primary" />
                <span className="font-bold">{product.rating.toFixed(1)}</span>
              </div>
              <span className="text-muted-foreground">({product.reviews.toLocaleString("pt-BR")} avaliações)</span>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/15 bg-card p-5 shadow-sm">
            {product.old_price > product.price && (
              <div className="text-sm text-muted-foreground line-through">{formatBRL(product.old_price)}</div>
            )}
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-black text-primary">{formatBRL(product.price)}</span>
              {pct > 0 && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">-{pct}%</span>}
            </div>
            {product.old_price > product.price && (
              <div className="mt-1 text-sm font-bold text-success">
                Você economiza {formatBRL(product.old_price - product.price)}
              </div>
            )}

            {product.coupon && (
              <button onClick={copyCoupon} className="mt-4 flex w-full items-center justify-between rounded-xl border border-dashed border-primary/50 bg-primary/5 px-4 py-3 text-sm hover:bg-primary/10">
                <span className="flex items-center gap-2 font-bold text-primary">
                  <Tag className="h-4 w-4" /> Cupom: {product.coupon}
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold">
                  {copied ? <><Check className="h-3.5 w-3.5" /> Copiado!</> : <><Copy className="h-3.5 w-3.5" /> Copiar</>}
                </span>
              </button>
            )}

            <a
              href={product.affiliate_url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => trackAffiliateClick(product.id, product.store_id)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-base font-black text-primary-foreground shadow-glow transition hover:-translate-y-0.5 hover:brightness-110"
            >
              {product.button_text} na {product.store_name} <ExternalLink className="h-5 w-5" />
            </a>

            <div className="mt-3 flex gap-2">
              <button onClick={() => toggle(product.id)} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary hover:text-primary">
                <Heart className={`h-4 w-4 ${fav ? "fill-primary text-primary" : ""}`} />
                {fav ? "Favoritado" : "Favoritar"}
              </button>
              <button onClick={share} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary hover:text-primary">
                <Share2 className="h-4 w-4" /> Compartilhar
              </button>
            </div>
          </div>

          {product.description && (
            <div>
              <h2 className="mb-2 text-lg font-black">Descrição</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
            </div>
          )}

          {product.features.length > 0 && (
            <div>
              <h2 className="mb-2 text-lg font-black">Características</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {product.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-sm">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(product.pros.length > 0 || product.cons.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {product.pros.length > 0 && (
                <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-black text-success">
                    <Check className="h-4 w-4" /> Pontos positivos
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {product.pros.map((p, i) => <li key={i}>+ {p}</li>)}
                  </ul>
                </div>
              )}
              {product.cons.length > 0 && (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-black text-destructive">
                    <XIcon className="h-4 w-4" /> Pontos de atenção
                  </h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {product.cons.map((p, i) => <li key={i}>− {p}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {Object.keys(product.specs).length > 0 && (
            <div>
              <h2 className="mb-2 text-lg font-black">Especificações</h2>
              <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-2 px-4 py-2.5 text-sm">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-black">Produtos relacionados</h2>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}
