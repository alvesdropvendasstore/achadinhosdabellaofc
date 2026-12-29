import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "@/lib/db";
import { useContent } from "@/lib/content";
import { useViewport } from "@/lib/viewport";

export function CategoryGrid() {
  const viewport = useViewport();
  const isMobile = viewport === "mobile";
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });
  const { data: catV } = useContent("categories_v");
  const cfg = catV?.[viewport];
  const maxCount = isMobile ? 4 : 6;
  const count = Math.min(cfg?.count ?? maxCount, maxCount);
  const showViewAll = cfg?.show_view_all ?? true;
  const gap = cfg?.gap_px ?? (isMobile ? 8 : 12);
  const size = cfg?.card_size ?? (isMobile ? "sm" : "md");
  const homepageCategories = categories.slice(0, count);

  if (categories.length === 0) return null;

  const iconBox = size === "lg" ? "h-16 w-16 text-3xl" : size === "sm" ? "h-10 w-10 text-xl" : "h-14 w-14 text-3xl";
  const labelCls = size === "lg" ? "text-base" : size === "sm" ? "text-[11px]" : "text-sm";
  const cardPad = size === "lg" ? "p-5" : size === "sm" ? "p-2" : "p-4";

  const cols = isMobile
    ? `grid-cols-4`
    : `sm:grid-cols-3 md:grid-cols-${Math.min(6, Math.max(3, Math.ceil(count / 2)))}`;

  return (
    <section className="container-page isabella-category-section mt-6 sm:mt-14">
      <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
        <div>
          <h2 className="text-xl font-black sm:text-3xl">Categorias</h2>
          <p className="text-xs text-muted-foreground sm:text-sm">Escolha e comece a garimpar</p>
        </div>
        {!isMobile && (
          <Link to="/categorias" className="text-xs font-bold uppercase tracking-wider text-primary hover:brightness-125">
            Ver todas →
          </Link>
        )}
      </div>

      <div className={`grid ${cols}`} style={{ gap: `${gap}px` }}>
        {homepageCategories.map((c) => (
          <Link
            key={c.slug}
            to="/ofertas"
            search={{ category: c.slug } as never}
            className={`group isabella-category-card flex flex-col items-center gap-2 rounded-2xl border border-border bg-card ${cardPad} text-center transition hover:-translate-y-1 hover:border-primary/60 hover:bg-primary/5`}
          >
            <span className={`grid place-items-center rounded-2xl bg-muted transition group-hover:bg-primary group-hover:text-primary-foreground ${iconBox}`}>
              {c.icon ?? "🏷️"}
            </span>
            <span className={`line-clamp-1 font-semibold ${labelCls}`}>{c.name}</span>
          </Link>
        ))}
      </div>

      {showViewAll && isMobile && (
        <div className="mt-3">
          <Link
            to="/categorias"
            className="flex w-full items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary hover:border-primary"
          >
            Ver todas as categorias →
          </Link>
        </div>
      )}
    </section>
  );
}
