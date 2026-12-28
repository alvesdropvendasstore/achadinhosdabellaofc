import { ProductCard } from "./ProductCard";
import type { Product } from "@/lib/products";

export function ProductGrid({ items }: { items: Product[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center">
        <p className="text-lg font-semibold">Nenhum achado encontrado</p>
        <p className="mt-1 text-sm text-muted-foreground">Tente ajustar os filtros ou a busca.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
