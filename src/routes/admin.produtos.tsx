import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { fetchCategories, fetchStores, formatBRL } from "@/lib/db";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, Eye, Sparkles, RefreshCw } from "lucide-react";
import { ProductImporter } from "@/components/admin/ProductImporter";
import { syncProductNow } from "@/lib/importer.functions";
import { ProductEditor, emptyProduct, loadProductForm, type ProductForm } from "@/components/admin/ProductEditor";
import { ADMIN_PRODUCTS_RETURN_KEY } from "@/components/admin/AdminProductToolbar";

type ListSearch = { q: string; status: string; sort: string; page: number; reimport?: string };

export const Route = createFileRoute("/admin/produtos")({
  validateSearch: (s: Record<string, unknown>): ListSearch => ({
    q: typeof s.q === "string" ? s.q : "",
    status: typeof s.status === "string" ? s.status : "all",
    sort: typeof s.sort === "string" ? s.sort : "recent",
    page: Number(s.page) > 0 ? Number(s.page) : 1,
    reimport: typeof s.reimport === "string" ? s.reimport : undefined,
  }),
  component: AdminProducts,
});

const PER_PAGE = 20;
const SCROLL_KEY = "admin:products:scroll";

type Row = {
  id: string; slug: string; name: string; image_url: string | null; price: number; old_price: number | null;
  status: string; store_id: string | null; category_id: string | null;
  source_url: string | null; auto_sync: boolean; last_synced_at: string | null; created_at: string;
  stores: { name: string } | null; categories: { name: string } | null;
};

async function fetchAll(): Promise<Row[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id,slug,name,image_url,price,old_price,status,store_id,category_id,source_url,auto_sync,last_synced_at,created_at,stores(name),categories(name)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}

const STATUS_LABEL: Record<string, string> = {
  published: "Publicado", draft: "Rascunho", hidden: "Oculto", out_of_stock: "Sem estoque",
};

function AdminProducts() {
  const qc = useQueryClient();
  const navigate = useNavigate({ from: "/admin/produtos" });
  const search = Route.useSearch();
  const { data: rows = [], isLoading } = useQuery({ queryKey: ["admin-products"], queryFn: fetchAll });
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: stores = [] } = useQuery({ queryKey: ["stores"], queryFn: fetchStores });
  const [editing, setEditing] = useState<ProductForm | null>(null);
  const [importing, setImporting] = useState(search.reimport ? search.reimport : false as string | false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const runSync = useServerFn(syncProductNow);
  const restored = useRef(false);

  const setSearch = (patch: Partial<ListSearch>) =>
    navigate({ search: (prev: ListSearch) => ({ ...prev, page: 1, ...patch }), replace: true });

  // Remember this exact list view (filters + scroll) so the product toolbar can return to it.
  useEffect(() => {
    const save = () => {
      sessionStorage.setItem(ADMIN_PRODUCTS_RETURN_KEY, window.location.pathname + window.location.search);
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    };
    save();
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [search.q, search.status, search.sort, search.page]);

  useEffect(() => {
    if (restored.current || isLoading) return;
    restored.current = true;
    const y = Number(sessionStorage.getItem(SCROLL_KEY) ?? 0);
    if (y > 0) window.scrollTo({ top: y });
  }, [isLoading]);


  const syncNow = async (id: string) => {
    setSyncingId(id);
    try {
      await runSync({ data: { id } });
      toast.success("Dados atualizados a partir da loja");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao sincronizar");
    } finally {
      setSyncingId(null);
    }
  };


  const filtered = useMemo(() => {
    const q = search.q.toLowerCase();
    let list = rows.filter((r) =>
      (!q || r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)) &&
      (search.status === "all" || r.status === search.status));
    list = [...list].sort((a, b) => {
      if (search.sort === "name") return a.name.localeCompare(b.name, "pt-BR");
      if (search.sort === "price_asc") return Number(a.price) - Number(b.price);
      if (search.sort === "price_desc") return Number(b.price) - Number(a.price);
      return (b.created_at ?? "").localeCompare(a.created_at ?? "");
    });
    return list;
  }, [rows, search.q, search.status, search.sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(search.page, totalPages);
  const pageRows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto removido");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openNew = () => setEditing({ ...emptyProduct });
  const openEdit = async (id: string) => {
    const form = await loadProductForm(id);
    if (!form) return toast.error("Produto não encontrado");
    setEditing(form);

  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">Produtos</h1>
          <p className="text-sm text-muted-foreground">{rows.length} produtos cadastrados</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setImporting("")} className="flex items-center gap-2 rounded-full border border-primary/60 bg-primary/10 px-4 py-2 text-sm font-black text-primary hover:bg-primary/20">
            <Sparkles className="h-4 w-4" /> Importar produto
          </button>
          <button onClick={openNew} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-black text-primary-foreground shadow-glow">
            <Plus className="h-4 w-4" /> Novo produto
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={search.q} onChange={(e) => setSearch({ q: e.target.value })} placeholder="Buscar produtos..." className="w-full bg-transparent text-sm outline-none" />
        </div>
        <select value={search.status} onChange={(e) => setSearch({ status: e.target.value })} className="rounded-full border border-border bg-card px-4 py-2 text-sm outline-none">
          <option value="all">Todos os status</option>
          {Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select value={search.sort} onChange={(e) => setSearch({ sort: e.target.value })} className="rounded-full border border-border bg-card px-4 py-2 text-sm outline-none">
          <option value="recent">Mais recentes</option>
          <option value="name">Nome (A-Z)</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
        </select>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="p-3">Produto</th>
              <th className="p-3 hidden md:table-cell">Categoria</th>
              <th className="p-3 hidden md:table-cell">Loja</th>
              <th className="p-3">Preço</th>
              <th className="p-3 hidden sm:table-cell">Status</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Carregando...</td></tr>
            ) : pageRows.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum produto</td></tr>
            ) : pageRows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {r.image_url && (
                      <Link to="/produto/$id" params={{ id: r.slug }} title="Abrir página do produto" className="shrink-0">
                        <img src={r.image_url} alt="" className="h-10 w-10 rounded-lg object-cover transition hover:ring-2 hover:ring-primary" />
                      </Link>
                    )}
                    <div className="min-w-0">
                      <Link to="/produto/$id" params={{ id: r.slug }} title="Abrir página do produto" className="line-clamp-1 font-semibold hover:text-primary hover:underline">
                        {r.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        /{r.slug}
                        {r.auto_sync && <span className="ml-2 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">sync auto</span>}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 hidden md:table-cell text-muted-foreground">{r.categories?.name ?? "—"}</td>
                <td className="p-3 hidden md:table-cell text-muted-foreground">{r.stores?.name ?? "—"}</td>
                <td className="p-3 font-bold text-primary">{formatBRL(Number(r.price))}</td>
                <td className="p-3 hidden sm:table-cell">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r.status === "published" ? "bg-success/20 text-success" : "bg-muted"}`}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    {r.source_url && (
                      <button
                        title="Sincronizar preço e avaliações agora"
                        onClick={() => syncNow(r.id)}
                        disabled={syncingId === r.id}
                        className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted disabled:opacity-50"
                      >
                        <RefreshCw className={`h-4 w-4 ${syncingId === r.id ? "animate-spin" : ""}`} />
                      </button>
                    )}
                    <a href={`/produto/${r.slug}`} target="_blank" rel="noreferrer" title="Pré-visualizar" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><Eye className="h-4 w-4" /></a>
                    <button onClick={() => openEdit(r.id)} title="Editar" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm("Remover este produto?")) remove.mutate(r.id); }} title="Remover" className="grid h-8 w-8 place-items-center rounded-lg text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => navigate({ search: (p: ListSearch) => ({ ...p, page: page - 1 }), replace: true })} className="rounded-full border border-border px-4 py-1.5 text-sm font-bold disabled:opacity-40">Anterior</button>
          <span className="text-sm text-muted-foreground">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => navigate({ search: (p: ListSearch) => ({ ...p, page: page + 1 }), replace: true })} className="rounded-full border border-border px-4 py-1.5 text-sm font-bold disabled:opacity-40">Próxima</button>
        </div>
      )}

      {importing !== false && (
        <ProductImporter
          initialUrls={importing}
          onClose={() => { setImporting(false); if (search.reimport) setSearch({ reimport: undefined }); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["admin-products"] });
            qc.invalidateQueries({ queryKey: ["products"] });
          }}
        />
      )}


      {editing && (
        <ProductEditor
          initial={editing}
          categories={cats.map((c) => ({ id: c.id, name: c.name }))}
          stores={stores.map((s) => ({ id: s.id, name: s.name }))}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["admin-products"] });
            qc.invalidateQueries({ queryKey: ["products"] });
          }}
        />
      )}
    </div>
  );
}
