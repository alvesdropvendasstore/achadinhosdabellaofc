import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ProductGrid } from "@/components/ProductGrid";
import { fetchProducts, fetchCategories, fetchStores, discountPct } from "@/lib/db";
import { useContent } from "@/lib/content";
import { useViewport } from "@/lib/viewport";
import { SlidersHorizontal, X } from "lucide-react";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  store: z.string().optional(),
  filter: z.enum(["hot", "trending", "bestseller", "new", "featured"]).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  minRating: z.coerce.number().optional(),
  sort: z.enum(["relevance", "price-asc", "price-desc", "discount", "newest", "rating"]).optional(),
});

export const Route = createFileRoute("/ofertas")({
  validateSearch: (s) => searchSchema.parse(s),
  component: OffersPage,
});

function OffersPage() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const viewport = useViewport();
  const { data: filtersCfg } = useContent("filters_v");
  const fc = filtersCfg?.[viewport] ?? { show_category: true, show_store: true, show_price: true };

  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: stores = [] } = useQuery({ queryKey: ["stores"], queryFn: fetchStores });

  const filtered = useMemo(() => {
    let list = [...products];
    if (s.q) {
      const q = s.q.toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category_name ?? "").toLowerCase().includes(q) ||
        p.store_name.toLowerCase().includes(q)
      );
    }
    if (s.category) list = list.filter((p) => p.category_slug === s.category);
    if (s.store) list = list.filter((p) => p.store_slug === s.store);
    if (s.filter) list = list.filter((p) => p.tags.includes(s.filter!));
    if (s.minPrice) list = list.filter((p) => p.price >= s.minPrice!);
    if (s.maxPrice) list = list.filter((p) => p.price <= s.maxPrice!);
    if (s.minRating) list = list.filter((p) => p.rating >= s.minRating!);

    switch (s.sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "discount":
        list.sort((a, b) => discountPct(b.price, b.old_price) - discountPct(a.price, a.old_price));
        break;
      case "newest": list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); break;
      case "rating": list.sort((a, b) => b.rating - a.rating); break;
    }
    return list;
  }, [s, products]);

  const setSearch = (patch: Partial<typeof s>) =>
    navigate({ search: (prev: typeof s) => ({ ...prev, ...patch }) as never });

  const hasFilters = !!(s.category || s.store || s.filter || s.minPrice || s.maxPrice || s.minRating || s.q);

  return (
    <div className="container-page mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-6 lg:sticky lg:top-36 lg:self-start">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-black">
            <SlidersHorizontal className="h-4 w-4 text-primary" /> Filtros
          </h3>
          {hasFilters && (
            <Link to="/ofertas" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
              <X className="h-3 w-3" /> Limpar
            </Link>
          )}
        </div>

        {fc.show_category && (
          <FilterBlock title="Categoria">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <Chip key={c.slug} active={s.category === c.slug} onClick={() => setSearch({ category: s.category === c.slug ? undefined : c.slug })}>
                  {c.icon} {c.name}
                </Chip>
              ))}
            </div>
          </FilterBlock>
        )}

        {fc.show_store && (
          <FilterBlock title="Loja">
            <div className="flex flex-col gap-1">
              {stores.map((st) => (
                <button
                  key={st.slug}
                  onClick={() => setSearch({ store: s.store === st.slug ? undefined : st.slug })}
                  className={`rounded-lg px-3 py-2 text-left text-sm transition ${s.store === st.slug ? "bg-primary text-primary-foreground font-bold" : "hover:bg-secondary"}`}
                >
                  {st.name}
                </button>
              ))}
            </div>
          </FilterBlock>
        )}

        {fc.show_price && (
          <FilterBlock title="Faixa de preço">
            <div className="flex gap-2">
              <input type="number" placeholder="Min" value={s.minPrice ?? ""} onChange={(e) => setSearch({ minPrice: e.target.value ? Number(e.target.value) : undefined })} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
              <input type="number" placeholder="Max" value={s.maxPrice ?? ""} onChange={(e) => setSearch({ maxPrice: e.target.value ? Number(e.target.value) : undefined })} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
            </div>
          </FilterBlock>
        )}

      </aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">
              {s.q ? `Resultados para "${s.q}"` : "Todas as ofertas"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "achado" : "achados"} encontrados
            </p>
          </div>
          <select value={s.sort ?? "relevance"} onChange={(e) => setSearch({ sort: e.target.value as never })} className="rounded-full border border-border bg-card px-4 py-2 text-sm outline-none">
            <option value="relevance">Relevância</option>
            <option value="discount">Maior desconto</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="rating">Melhor avaliados</option>
            <option value="newest">Mais recentes</option>
          </select>
        </div>
        <ProductGrid items={filtered} />
      </div>
    </div>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-card p-4 shadow-sm">
      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</h4>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-full border px-3 py-1 text-xs font-medium transition ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/30 hover:border-primary/60 hover:text-primary"}`}>
      {children}
    </button>
  );
}

function labelFilter(f: string) {
  return {
    hot: "🔥 Quentes",
    trending: "📈 Em alta",
    bestseller: "🏆 Mais vendidos",
    new: "✨ Novos",
    featured: "⭐ Destaques",
  }[f] ?? f;
}
