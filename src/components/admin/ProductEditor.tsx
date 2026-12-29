import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { ImageUploader } from "@/components/ImageUploader";

export type ProductForm = {
  id: string | null;
  slug: string; name: string; short_description: string; description: string;
  image_url: string; gallery: string;
  price: number; old_price: number; category_id: string; store_id: string;
  affiliate_url: string; coupon: string; rating: number; reviews: number; status: string;
  is_hot: boolean; is_trending: boolean; is_bestseller: boolean; is_new: boolean; is_featured: boolean;
  features: string; pros: string; cons: string; tags: string; specs: string;
  seo_title: string; seo_description: string;
  auto_sync: boolean; sync_frequency: string;
};

export const emptyProduct: ProductForm = {
  id: null,
  slug: "", name: "", short_description: "", description: "",
  image_url: "", gallery: "",
  price: 0, old_price: 0, category_id: "", store_id: "",
  affiliate_url: "", coupon: "", rating: 0, reviews: 0, status: "published",
  is_hot: false, is_trending: false, is_bestseller: false, is_new: false, is_featured: false,
  features: "", pros: "", cons: "", tags: "", specs: "",
  seo_title: "", seo_description: "",
  auto_sync: false, sync_frequency: "manual",
};

const lines = (v: unknown) => (Array.isArray(v) ? (v as string[]).join("\n") : "");

/** Loads a product row and maps it into the editor form shape. */
export async function loadProductForm(id: string): Promise<ProductForm | null> {
  const { data } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  return {
    id: data.id, slug: data.slug, name: data.name,
    short_description: data.short_description ?? "",
    description: data.description ?? "",
    image_url: data.image_url ?? "",
    gallery: lines(data.gallery),
    price: Number(data.price), old_price: Number(data.old_price ?? 0),
    category_id: data.category_id ?? "", store_id: data.store_id ?? "",
    affiliate_url: data.affiliate_url, coupon: data.coupon ?? "",
    rating: Number(data.rating ?? 0), reviews: data.reviews ?? 0,
    status: data.status,
    is_hot: data.is_hot, is_trending: data.is_trending, is_bestseller: data.is_bestseller,
    is_new: data.is_new, is_featured: data.is_featured,
    features: lines(data.features), pros: lines(data.pros), cons: lines(data.cons),
    tags: lines(data.tags),
    specs: data.specs && typeof data.specs === "object"
      ? Object.entries(data.specs as Record<string, unknown>).map(([k, v]) => `${k}: ${v}`).join("\n")
      : "",
    seo_title: data.seo_title ?? "", seo_description: data.seo_description ?? "",
    auto_sync: data.auto_sync ?? false,
    sync_frequency: data.sync_frequency ?? "manual",
  };
}

const toArr = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const toSpecs = (s: string) => {
  const out: Record<string, string> = {};
  toArr(s).forEach((line) => {
    const i = line.indexOf(":");
    if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  });
  return out;
};

export function buildProductPayload(form: ProductForm) {
  return {
    slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    name: form.name,
    short_description: form.short_description || null,
    description: form.description || null,
    image_url: form.image_url || null,
    gallery: toArr(form.gallery),
    price: Number(form.price),
    old_price: Number(form.old_price) || null,
    category_id: form.category_id || null,
    store_id: form.store_id || null,
    affiliate_url: form.affiliate_url,
    coupon: form.coupon || null,
    rating: Number(form.rating),
    reviews: Number(form.reviews),
    status: form.status,
    is_hot: form.is_hot, is_trending: form.is_trending, is_bestseller: form.is_bestseller,
    is_new: form.is_new, is_featured: form.is_featured,
    features: toArr(form.features),
    pros: toArr(form.pros),
    cons: toArr(form.cons),
    tags: toArr(form.tags),
    specs: toSpecs(form.specs),
    seo_title: form.seo_title || null,
    seo_description: form.seo_description || null,
    auto_sync: form.auto_sync,
    sync_frequency: form.sync_frequency,
  };
}

export function ProductEditor({ initial, categories, stores, focus, onClose, onSaved }: {
  initial: ProductForm;
  categories: { id: string; name: string }[];
  stores: { id: string; name: string }[];
  /** Optional section to scroll to when the modal opens (e.g. "images" or "price"). */
  focus?: "images" | "price" | null;
  onClose: () => void;
  onSaved: (saved: { id: string; payload: ReturnType<typeof buildProductPayload> }) => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name || !form.affiliate_url) return toast.error("Nome e link afiliado são obrigatórios");
    setSaving(true);
    try {
      const payload = buildProductPayload(form);
      let id = form.id;
      if (id) {
        const { error } = await supabase.from("products").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      toast.success("Produto atualizado com sucesso.");
      onSaved({ id: id as string, payload });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  // Ctrl+S saves, Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) void save();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById(`pe-${focus}`);
    el?.scrollIntoView({ block: "center" });
  }, [focus]);

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{form.id ? "Editar produto" : "Novo produto"}</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Atalhos: Ctrl+S salvar · Esc fechar</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nome*"><input value={form.name} onChange={(e) => set("name", e.target.value)} className="input" /></Field>
          <Field label="Slug (URL)"><input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto" className="input" /></Field>
          <Field label="Imagem do produto" full>
            <div id="pe-images">
              <ImageUploader
                value={form.image_url || null}
                onChange={(url) => set("image_url", url ?? "")}
                bucket="products"
                aspect="square"
                compressToMB={0.8}
                helperText="PNG, JPG, WEBP · até 5MB"
              />
            </div>
          </Field>
          <Field label={`Fotos adicionais (${form.gallery.split("\\n").filter(Boolean).length})`} full>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {form.gallery.split("\\n").map((url) => url.trim()).filter(Boolean).map((url, i) => (
                  <div key={url + i} className="relative">
                    <img src={url} alt={`Foto ${i + 1}`} className="h-20 w-20 rounded-lg border border-border object-cover" />
                    <button type="button" onClick={() => set("gallery", form.gallery.split("\\n").filter((_, k) => k !== i).join("\\n"))} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-destructive text-destructive-foreground"><X className="h-3 w-3" /></button>
                  </div>
                ))}
              </div>
              <ImageUploader value={null} onChange={(url) => { if (url) set("gallery", [...form.gallery.split("\\n").filter(Boolean), url].join("\\n")); }} bucket="products" aspect="square" compressToMB={0.8} helperText="Adicione fotos extras enviando, colando ou usando um link." deleteOnRemove={false} />
              <details className="text-xs text-muted-foreground"><summary className="cursor-pointer font-semibold">Editar URLs manualmente</summary><textarea rows={3} value={form.gallery} onChange={(e) => set("gallery", e.target.value)} className="input mt-2" /></details>
            </div>
          </Field>
          <Field label="Descrição curta" full><input value={form.short_description} onChange={(e) => set("short_description", e.target.value)} className="input" /></Field>
          <Field label="Descrição completa" full><textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={4} className="input" /></Field>
          <Field label="Preço (R$)*"><input id="pe-price" type="number" step="0.01" value={form.price} onChange={(e) => set("price", Number(e.target.value))} className="input" /></Field>
          <Field label="Preço antigo (R$)"><input type="number" step="0.01" value={form.old_price} onChange={(e) => set("old_price", Number(e.target.value))} className="input" /></Field>
          <Field label="Categoria">
            <select value={form.category_id} onChange={(e) => set("category_id", e.target.value)} className="input">
              <option value="">—</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Loja">
            <select value={form.store_id} onChange={(e) => set("store_id", e.target.value)} className="input">
              <option value="">—</option>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Link afiliado*" full><input value={form.affiliate_url} onChange={(e) => set("affiliate_url", e.target.value)} className="input" /></Field>
          <Field label="Cupom"><input value={form.coupon} onChange={(e) => set("coupon", e.target.value)} className="input" /></Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => set("status", e.target.value)} className="input">
              <option value="published">Publicado</option>
              <option value="draft">Rascunho</option>
              <option value="hidden">Oculto</option>
              <option value="out_of_stock">Sem estoque</option>
            </select>
          </Field>
          <Field label="Rating (0-5)"><input type="number" step="0.1" min="0" max="5" value={form.rating} onChange={(e) => set("rating", Number(e.target.value))} className="input" /></Field>
          <Field label="Nº avaliações"><input type="number" value={form.reviews} onChange={(e) => set("reviews", Number(e.target.value))} className="input" /></Field>
          <Field label="Características (uma por linha)" full><textarea rows={3} value={form.features} onChange={(e) => set("features", e.target.value)} className="input" /></Field>
          <Field label="Prós (uma por linha)"><textarea rows={3} value={form.pros} onChange={(e) => set("pros", e.target.value)} className="input" /></Field>
          <Field label="Contras (uma por linha)"><textarea rows={3} value={form.cons} onChange={(e) => set("cons", e.target.value)} className="input" /></Field>
          <Field label="Tags (uma por linha)"><textarea rows={3} value={form.tags} onChange={(e) => set("tags", e.target.value)} className="input" /></Field>
          <Field label="Especificações (chave: valor por linha)"><textarea rows={3} value={form.specs} onChange={(e) => set("specs", e.target.value)} className="input" /></Field>
          <Field label="SEO título"><input value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} className="input" /></Field>
          <Field label="SEO descrição"><input value={form.seo_description} onChange={(e) => set("seo_description", e.target.value)} className="input" /></Field>
          <div className="col-span-full flex flex-wrap gap-3">
            {(["is_hot", "is_trending", "is_bestseller", "is_new", "is_featured"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form[k]} onChange={(e) => set(k, e.target.checked)} />
                {({ is_hot: "🔥 Quente", is_trending: "📈 Em alta", is_bestseller: "🏆 Mais vendido", is_new: "✨ Novo", is_featured: "⭐ Destaque" } as const)[k]}
              </label>
            ))}
          </div>
          <div className="col-span-full rounded-xl border border-border p-3">
            <label className="flex items-center justify-between text-sm font-bold">
              Sincronização automática com a loja
              <input type="checkbox" checked={form.auto_sync} onChange={(e) => set("auto_sync", e.target.checked)} className="h-4 w-4" />
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              Atualiza somente preço, desconto, nota, avaliações e disponibilidade. Título, descrição, categoria e SEO editados manualmente nunca são sobrescritos.
            </p>
            <select value={form.sync_frequency} onChange={(e) => set("sync_frequency", e.target.value)} disabled={!form.auto_sync} className="input mt-2 disabled:opacity-50">
              <option value="hourly">A cada hora</option>
              <option value="6h">A cada 6 horas</option>
              <option value="daily">Diariamente</option>
              <option value="weekly">Semanalmente</option>
              <option value="manual">Somente manual</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">Cancelar</button>
          <button onClick={save} disabled={saving || !form.name || !form.affiliate_url} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </button>
        </div>
      </div>
      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "col-span-full" : ""}`}>
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
