import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Package, Tag, MousePointerClick, Ticket } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: Dashboard,
});

async function fetchStats() {
  const [p, c, cp, cl] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("coupons").select("id", { count: "exact", head: true }),
    supabase.from("affiliate_clicks").select("id", { count: "exact", head: true }),
  ]);
  return {
    products: p.count ?? 0,
    categories: c.count ?? 0,
    coupons: cp.count ?? 0,
    clicks: cl.count ?? 0,
  };
}

function Dashboard() {
  const { data } = useQuery({ queryKey: ["admin-stats"], queryFn: fetchStats });

  const cards = [
    { label: "Produtos", value: data?.products ?? 0, icon: Package, to: "/admin/produtos", color: "text-primary" },
    { label: "Categorias", value: data?.categories ?? 0, icon: Tag, to: "/admin/categorias", color: "text-blue-400" },
    { label: "Cupons", value: data?.coupons ?? 0, icon: Ticket, to: "/admin/cupons", color: "text-green-400" },
    { label: "Cliques Afiliado", value: data?.clicks ?? 0, icon: MousePointerClick, to: "/admin/produtos", color: "text-orange-400" },
  ];

  return (
    <div>
      <h1 className="text-3xl font-black">Dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">Visão geral do Clube dos Achados</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="group rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-1 hover:border-primary/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{c.label}</span>
              <c.icon className={`h-4 w-4 ${c.color}`} />
            </div>
            <div className="mt-3 text-3xl font-black">{c.value}</div>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-black">Ações rápidas</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/admin/produtos" search={{ q: "", status: "all", sort: "recent", page: 1 }} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">+ Novo Produto</Link>
          <Link to="/admin/categorias" className="rounded-full border border-border px-4 py-2 text-sm font-bold hover:border-primary">+ Categoria</Link>
          <Link to="/admin/cupons" className="rounded-full border border-border px-4 py-2 text-sm font-bold hover:border-primary">+ Cupom</Link>
          <Link to="/admin/banners" className="rounded-full border border-border px-4 py-2 text-sm font-bold hover:border-primary">+ Banner</Link>
        </div>
      </div>
    </div>
  );
}
