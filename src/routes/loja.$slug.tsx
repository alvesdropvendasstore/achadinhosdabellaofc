// Dedicated marketplace page: /loja/mercado-livre, /loja/shopee, /loja/amazon...
// Fully driven by the modular registry in src/lib/marketplaces.ts, so new
// marketplaces work here with no code change.

import { useMemo } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { Clock, Percent, Package, Search, Ticket } from "lucide-react";
import { ProductGrid } from "@/components/ProductGrid";
import { MarketplaceLogo } from "@/components/vip/MarketplaceLogo";
import {
  formatCount,
  getMarketplace,
  relativeTime,
  useMarketplaceProducts,
  type MarketplaceDef,
} from "@/lib/marketplaces";
import { discountPct, type SourcedProduct } from "@/lib/db";

const searchSchema = z.object({
  q: z.string().catch("").optional(),
  sort: z.string().catch("newest").optional(),
  minDiscount: z.coerce.number().catch(0).optional(),
  maxPrice: z.coerce.number().catch(0).optional(),
  category: z.string().catch("").optional(),
  onlyCoupons: z.coerce.boolean().catch(false).optional(),
  onlyFeatured: z.coerce.boolean().catch(false).optional(),
});

type MarketplaceSearch = z.infer<typeof searchSchema>;

const SORTS = [
  { id: "newest", label: "Mais recentes" },
  { id: "discount", label: "Maiores descontos" },
  { id: "price-asc", label: "Menor preço" },
  { id: "price-desc", label: "Maior preço" },
  { id: "rating", label: "Melhor avaliados" },
  { id: "clicks", label: "Mais clicados" },
];

export const Route = createFileRoute("/loja/$slug")({
  validateSearch: (input: Record<string, unknown>): MarketplaceSearch => searchSchema.parse(input),
  beforeLoad: ({ params }) => {
    if (!getMarketplace(params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const mp = getMarketplace(params.slug);
    const name = mp?.name ?? "Loja parceira";
    const title = `Ofertas ${name} — Clube dos Achados`;
    const description = `Todas as ofertas verificadas da ${name} selecionadas pelo Clube dos Achados, com descontos atualizados todos os dias.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: MarketplacePage,
});

function MarketplacePage() {
  const { slug } = Route.useParams();
  const raw = Route.useSearch();
  const s = {
    q: raw.q ?? "",
    sort: raw.sort ?? "newest",
    minDiscount: raw.minDiscount ?? 0,
    maxPrice: raw.maxPrice ?? 0,
    category: raw.category ?? "",
    onlyCoupons: raw.onlyCoupons ?? false,
    onlyFeatured: raw.onlyFeatured ?? false,
  };
  const navigate = Route.useNavigate();
  const mp = getMarketplace(slug) as MarketplaceDef;
  const { items, stats, isLoading } = useMarketplaceProducts(mp.slug);

  const set = (patch: Partial<MarketplaceSearch>) =>
    navigate({ search: (prev: MarketplaceSearch) => ({ ...prev, ...patch }) });

  const categories = useMemo(() => {
    const names = new Set<string>();
    items.forEach((p) => p.category_name && names.add(p.category_name));
    return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [items]);

  const filtered = useMemo(() => {
    const q = s.q.trim().toLowerCase().slice(0, 100);
    let list = items.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (s.category && p.category_name !== s.category) return false;
      if (s.minDiscount > 0 && discountPct(p.price, p.old_price) < s.minDiscount) return false;
      if (s.maxPrice > 0 && p.price > s.maxPrice) return false;
      if (s.onlyCoupons && !p.coupon) return false;
      if (s.onlyFeatured && !p.is_featured) return false;
      return true;
    });
    list = sortList(list, s.sort);
    return list;
  }, [items, s]);

  const featured = useMemo(() => filtered.filter((p) => p.is_featured).slice(0, 8), [filtered]);
  const biggest = useMemo(
    () => [...filtered].sort((a, b) => discountPct(b.price, b.old_price) - discountPct(a.price, a.old_price)).slice(0, 8),
    [filtered],
  );

  return (
    <div className="pb-16">
      {/* Hero banner */}
      <section
        className="border-b border-border"
        style={{ background: `radial-gradient(90% 120% at 20% 0%, ${mp.accent}1f, transparent 70%)` }}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-6 px-4 py-10 sm:flex sm:justify-between sm:py-14">
          <div className="flex min-w-0 items-center gap-4">
            <MarketplaceLogo name={mp.name} marketplaceSlug={mp.slug} className="h-12 shrink-0 sm:h-16" />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black sm:text-4xl">Ofertas {mp.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Achados verificados e atualizados automaticamente.
              </p>
            </div>
          </div>
          <a
            href={mp.site}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl border border-primary/40 px-4 py-2 text-xs font-black uppercase tracking-wider text-primary transition hover:bg-primary hover:text-primary-foreground"
          >
            Visitar loja
          </a>
        </div>

        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 pb-10 sm:grid-cols-4">
          <Stat icon={<Package className="h-4 w-4" />} label="Produtos" value={formatCount(stats.count)} />
          <Stat icon={<Percent className="h-4 w-4" />} label="Desconto médio" value={`${stats.avgDiscount}%`} />
          <Stat icon={<Ticket className="h-4 w-4" />} label="Com cupom" value={formatCount(stats.coupons)} />
          <Stat icon={<Clock className="h-4 w-4" />} label="Última atualização" value={relativeTime(stats.lastUpdate)} />
        </dl>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {/* Filters */}
        <div className="mt-8 rounded-3xl border border-border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="relative flex min-w-0 items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <span className="sr-only">Buscar em {mp.name}</span>
              <input
                value={s.q}
                onChange={(e) => set({ q: e.target.value })}
                placeholder={`Buscar somente na ${mp.name}...`}
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </label>
            <select
              value={s.sort}
              onChange={(e) => set({ sort: e.target.value })}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              aria-label="Ordenar"
            >
              {SORTS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            <select
              value={s.category}
              onChange={(e) => set({ category: e.target.value })}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              aria-label="Categoria"
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {[10, 30, 50].map((d) => (
              <Chip key={d} active={s.minDiscount === d} onClick={() => set({ minDiscount: s.minDiscount === d ? 0 : d })}>
                {d}%+ off
              </Chip>
            ))}
            {[100, 300, 1000].map((v) => (
              <Chip key={v} active={s.maxPrice === v} onClick={() => set({ maxPrice: s.maxPrice === v ? 0 : v })}>
                até R$ {v}
              </Chip>
            ))}
            <Chip active={s.onlyCoupons} onClick={() => set({ onlyCoupons: !s.onlyCoupons })}>Só com cupom</Chip>
            <Chip active={s.onlyFeatured} onClick={() => set({ onlyFeatured: !s.onlyFeatured })}>Só destaques</Chip>
            <Link to="/ofertas" className="ml-auto text-xs font-bold text-primary hover:underline">
              Ver todas as lojas
            </Link>
          </div>
        </div>

        {featured.length > 0 && <Block title="Destaques" items={featured} />}
        {biggest.length > 0 && <Block title="Maiores descontos" items={biggest} />}

        <Block
          title={isLoading ? "Carregando ofertas..." : `Todos os produtos (${formatCount(filtered.length)})`}
          items={filtered}
        />
      </div>
    </div>
  );
}

function sortList(list: SourcedProduct[], sort: string) {
  const arr = [...list];
  switch (sort) {
    case "discount":
      return arr.sort((a, b) => discountPct(b.price, b.old_price) - discountPct(a.price, a.old_price));
    case "price-asc":
      return arr.sort((a, b) => a.price - b.price);
    case "price-desc":
      return arr.sort((a, b) => b.price - a.price);
    case "rating":
      return arr.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case "clicks":
      return arr.sort((a, b) => b.clicks - a.clicks);
    default:
      return arr.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
}

function Block({ title, items }: { title: string; items: SourcedProduct[] }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-black sm:text-2xl">{title}</h2>
      <ProductGrid items={items} />
    </section>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1 text-base font-black sm:text-lg">{value}</dd>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50"
      }`}
    >
      {children}
    </button>
  );
}
