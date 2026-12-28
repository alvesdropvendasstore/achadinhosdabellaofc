import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Pencil, Images, Tag, RefreshCw, LayoutDashboard, ArrowLeft, ExternalLink,
  Link2, Download, ChevronDown, ShieldCheck, Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchCategories, fetchStores, type Product } from "@/lib/db";
import { syncProductNow } from "@/lib/importer.functions";
import { ProductEditor, loadProductForm, type ProductForm } from "@/components/admin/ProductEditor";

const STATUS_LABEL: Record<string, string> = {
  published: "Publicado",
  draft: "Rascunho",
  hidden: "Oculto",
  out_of_stock: "Sem estoque",
};
const STATUS_CLASS: Record<string, string> = {
  published: "bg-success/20 text-success border-success/40",
  draft: "bg-muted text-muted-foreground border-border",
  hidden: "bg-muted text-muted-foreground border-border",
  out_of_stock: "bg-destructive/15 text-destructive border-destructive/40",
};

const MARKETPLACE_LABEL: Record<string, string> = {
  mercadolivre: "Mercado Livre",
  mercado_livre: "Mercado Livre",
  amazon: "Amazon",
  shopee: "Shopee",
};

export const ADMIN_PRODUCTS_RETURN_KEY = "admin:products:return";

type AdminMeta = { status: string; source_url: string | null; marketplace: string | null };

/**
 * Floating admin toolbar shown on the public product page for staff only.
 * Visitors never render this component's controls.
 */
export function AdminProductToolbar({ product }: { product: Product }) {
  const { isStaff, loading } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<ProductForm | null>(null);
  const [focus, setFocus] = useState<"images" | "price" | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const runSync = useServerFn(syncProductNow);

  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, enabled: isStaff });
  const { data: stores = [] } = useQuery({ queryKey: ["stores"], queryFn: fetchStores, enabled: isStaff });
  const { data: meta } = useQuery({
    queryKey: ["admin-product-meta", product.id],
    enabled: isStaff,
    queryFn: async (): Promise<AdminMeta> => {
      const { data, error } = await supabase
        .from("products").select("status,source_url,marketplace").eq("id", product.id).maybeSingle();
      if (error) throw error;
      return (data ?? { status: product.status, source_url: null, marketplace: null }) as AdminMeta;
    },
  });

  const openEditor = useCallback(async (which: "images" | "price" | null) => {
    const form = await loadProductForm(product.id);
    if (!form) return toast.error("Produto não encontrado");
    setFocus(which);
    setEditing(form);
  }, [product.id]);

  // "E" opens the editor for staff, unless typing in a field.
  useEffect(() => {
    if (!isStaff) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (t?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "e" && !editing) {
        e.preventDefault();
        void openEditor(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isStaff, editing, openEditor]);

  if (loading || !isStaff) return null;

  const status = meta?.status ?? product.status;
  const marketplace = meta?.marketplace ?? null;
  const sourceUrl = meta?.source_url ?? null;
  const imported = Boolean(marketplace || sourceUrl);

  const setStatus = async (next: string) => {
    setStatusOpen(false);
    const prev = status;
    qc.setQueryData(["admin-product-meta", product.id], (m: AdminMeta | undefined) =>
      m ? { ...m, status: next } : m);
    const { error } = await supabase.from("products").update({ status: next }).eq("id", product.id);
    if (error) {
      qc.setQueryData(["admin-product-meta", product.id], (m: AdminMeta | undefined) =>
        m ? { ...m, status: prev } : m);
      return toast.error(error.message);
    }
    qc.setQueryData(["product", product.slug], (p: Product | null | undefined) =>
      p ? { ...p, status: next } : p);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    toast.success(`Status alterado para ${STATUS_LABEL[next] ?? next}`);
  };

  const sync = async () => {
    setSyncing(true);
    try {
      await runSync({ data: { id: product.id } });
      await qc.invalidateQueries({ queryKey: ["product", product.slug] });
      qc.invalidateQueries({ queryKey: ["admin-product-meta", product.id] });
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Dados sincronizados com a loja");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao sincronizar");
    } finally {
      setSyncing(false);
    }
  };

  const backToProducts = () => {
    const saved = typeof window !== "undefined" ? sessionStorage.getItem(ADMIN_PRODUCTS_RETURN_KEY) : null;
    if (saved) window.location.href = saved;
    else navigate({ to: "/admin/produtos", search: { q: "", status: "all", sort: "recent", page: 1 } });
  };

  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-[70] w-[min(100%-1rem,64rem)] -translate-x-1/2">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-primary/40 bg-card/95 p-2 shadow-2xl backdrop-blur">
          <span className="ml-1 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4" /> Admin
          </span>

          <div className="relative">
            <button
              onClick={() => setStatusOpen((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold ${STATUS_CLASS[status] ?? STATUS_CLASS.draft}`}
            >
              {STATUS_LABEL[status] ?? status} <ChevronDown className="h-3 w-3" />
            </button>
            {statusOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-44 overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
                {Object.entries(STATUS_LABEL).map(([k, label]) => (
                  <button key={k} onClick={() => setStatus(k)} className={`block w-full px-3 py-2 text-left text-sm hover:bg-muted ${k === status ? "font-black text-primary" : ""}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ToolbarBtn onClick={() => openEditor(null)} icon={<Pencil className="h-4 w-4" />} label="Editar produto" primary hint="E" />
          <ToolbarBtn onClick={() => openEditor("images")} icon={<Images className="h-4 w-4" />} label="Trocar imagens" />
          <ToolbarBtn onClick={() => openEditor("price")} icon={<Tag className="h-4 w-4" />} label="Atualizar preço" />

          {imported && (
            <>
              <ToolbarBtn
                onClick={sync}
                icon={syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                label={marketplace ? `Sincronizar ${MARKETPLACE_LABEL[marketplace] ?? marketplace}` : "Sincronizar agora"}
                disabled={syncing}
              />
              {sourceUrl && (
                <>
                  <ToolbarLink href={sourceUrl} icon={<ExternalLink className="h-4 w-4" />} label="Anúncio original" />
                  <ToolbarBtn onClick={() => navigate({ to: "/admin/produtos", search: { reimport: sourceUrl } as never })} icon={<Download className="h-4 w-4" />} label="Importar novamente" />
                </>
              )}
            </>
          )}
          <ToolbarLink href={product.affiliate_url} icon={<Link2 className="h-4 w-4" />} label="Link afiliado" />

          <div className="ml-auto flex items-center gap-2">
            <ToolbarBtn onClick={() => navigate({ to: "/admin" })} icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" />
            <ToolbarBtn onClick={backToProducts} icon={<ArrowLeft className="h-4 w-4" />} label="Voltar aos produtos" />
          </div>
        </div>
      </div>

      {editing && (
        <ProductEditor
          initial={editing}
          focus={focus}
          categories={cats.map((c) => ({ id: c.id, name: c.name }))}
          stores={stores.map((s) => ({ id: s.id, name: s.name }))}
          onClose={() => setEditing(null)}
          onSaved={({ payload }) => {
            setEditing(null);
            // Optimistically patch only the modified fields on the visible page.
            qc.setQueryData(["product", product.slug], (p: Product | null | undefined) =>
              p
                ? {
                    ...p,
                    name: payload.name,
                    slug: payload.slug,
                    short_description: payload.short_description,
                    description: payload.description,
                    image_url: payload.image_url ?? "",
                    gallery: payload.gallery,
                    price: payload.price,
                    old_price: payload.old_price ?? payload.price,
                    coupon: payload.coupon,
                    rating: payload.rating,
                    reviews: payload.reviews,
                    features: payload.features,
                    pros: payload.pros,
                    cons: payload.cons,
                    specs: payload.specs,
                    tags: payload.tags,
                    is_hot: payload.is_hot, is_trending: payload.is_trending,
                    is_bestseller: payload.is_bestseller, is_new: payload.is_new,
                    is_featured: payload.is_featured,
                    seo_title: payload.seo_title, seo_description: payload.seo_description,
                    status: payload.status,
                    category_id: payload.category_id, store_id: payload.store_id,
                    affiliate_url: payload.affiliate_url,
                  }
                : p);
            qc.setQueryData(["admin-product-meta", product.id], (m: AdminMeta | undefined) =>
              m ? { ...m, status: payload.status } : m);
            qc.invalidateQueries({ queryKey: ["admin-products"] });
            qc.invalidateQueries({ queryKey: ["products"] });
            if (payload.slug !== product.slug) {
              navigate({ to: "/produto/$id", params: { id: payload.slug }, replace: true });
            } else {
              qc.invalidateQueries({ queryKey: ["product", product.slug] });
            }
          }}
        />
      )}
    </>
  );
}

function ToolbarBtn({ onClick, icon, label, primary, hint, disabled }: {
  onClick: () => void; icon: React.ReactNode; label: string; primary?: boolean; hint?: string; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={hint ? `${label} (${hint})` : label}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
        primary
          ? "bg-primary text-primary-foreground hover:brightness-110"
          : "border border-border hover:border-primary hover:text-primary"
      }`}
    >
      {icon} <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function ToolbarLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={label}
      className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold transition hover:border-primary hover:text-primary"
    >
      {icon} <span className="hidden sm:inline">{label}</span>
    </a>
  );
}
