import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useFavorites } from "@/lib/favorites";
import { fetchProducts } from "@/lib/db";
import { ProductGrid } from "@/components/ProductGrid";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/favoritos")({
  component: FavoritesPage,
});

function FavoritesPage() {
  const { ids, hydrated } = useFavorites();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const favs = products.filter((p) => ids.includes(p.id));

  return (
    <div className="container-page mt-10">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Heart className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-3xl font-black">Meus favoritos</h1>
          <p className="text-sm text-muted-foreground">
            {hydrated ? `${favs.length} ${favs.length === 1 ? "achado salvo" : "achados salvos"}` : "Carregando..."}
          </p>
        </div>
      </div>

      <div className="mt-8">
        {hydrated && favs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="text-lg font-semibold">Você ainda não favoritou nada</p>
            <p className="mt-1 text-sm text-muted-foreground">Toque no coração dos produtos para salvá-los aqui.</p>
            <Link to="/ofertas" className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-110">
              Explorar ofertas
            </Link>
          </div>
        ) : (
          <ProductGrid items={favs} />
        )}
      </div>
    </div>
  );
}
