import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchProducts } from "@/lib/db";

export const Route = createFileRoute("/categorias")({
  component: CategoriesPage,
});

function CategoriesPage() {
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });

  return (
    <div className="container-page mt-10">
      <h1 className="text-3xl font-black sm:text-4xl">Categorias</h1>
      <p className="mt-2 text-sm text-muted-foreground">Explore todos os achados por categoria</p>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => {
          const count = products.filter((p) => p.category_slug === c.slug).length;
          return (
            <Link
              key={c.slug}
              to="/ofertas"
              search={{ category: c.slug } as never}
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary/60"
            >
              <div className="text-5xl">{c.icon ?? "🏷️"}</div>
              <h3 className="mt-4 text-lg font-black">{c.name}</h3>
              <p className="text-xs text-muted-foreground">{count} {count === 1 ? "oferta" : "ofertas"}</p>
              <span className="absolute right-4 top-4 text-xs font-bold text-primary opacity-0 transition group-hover:opacity-100">
                Ver →
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
