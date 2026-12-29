import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Check, Loader2, X, Sparkles, Link2, AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, ExternalLink, Copy,
} from "lucide-react";
import { importProductFromUrl, saveImportedProduct } from "@/lib/importer.functions";
import { MARKETPLACES, FIELD_ORIGIN_LABEL, detectMarketplace, type ImportedProduct, type ImportSummaryItem, type MarketplaceId } from "@/lib/importer/types";
import { fetchCategories, fetchStores, formatBRL, type Product } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { ImageUploader } from "@/components/ImageUploader";

const STEPS = [
  "Detectando marketplace...",
  "Lendo o produto...",
  "Baixando imagens...",
  "Gerando descrição com IA...",
  "Pronto para revisão",
];

type Job = {
  url: string;
  marketplace: MarketplaceId;
  step: number;
  status: "queued" | "running" | "done" | "error";
  error?: string;
  product?: ImportedProduct;
  duplicate?: { id: string; slug: string; name: string } | null;
};

export function ProductImporter({ onClose, onSaved, initialUrls = "" }: { onClose: () => void; onSaved: () => void; initialUrls?: string }) {
  const STORAGE_KEY = "achadinhos-bella-product-import-session-v1";
  const [savedSession] = useState(() => {
    if (typeof window === "undefined") return null;
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as { phase?: "input" | "running" | "review"; raw?: string; jobs?: Job[]; index?: number } | null; }
    catch { return null; }
  });
  const [phase, setPhase] = useState<"input" | "running" | "review">(savedSession?.phase ?? "input");
  const [raw, setRaw] = useState(savedSession?.raw ?? initialUrls);
  const [jobs, setJobs] = useState<Job[]>(savedSession?.jobs ?? []);
  const [index, setIndex] = useState(savedSession?.index ?? 0);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ phase, raw, jobs, index })); } catch { /* storage may be unavailable */ }
  }, [phase, raw, jobs, index]);
  const runImport = useServerFn(importProductFromUrl);

  const urls = useMemo(
    () => raw.split(/[\s,]+/).map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u)),
    [raw],
  );

  const start = async () => {
    if (urls.length === 0) return toast.error("Cole ao menos um link válido (http/https).");
    const initial: Job[] = urls.map((url) => ({ url, marketplace: detectMarketplace(url), step: 0, status: "queued" }));
    setJobs(initial);
    setPhase("running");

    for (let i = 0; i < initial.length; i++) {
      setJobs((prev) => prev.map((j, k) => (k === i ? { ...j, status: "running", step: 1 } : j)));
      const ticker = setInterval(() => {
        setJobs((prev) => prev.map((j, k) => (k === i && j.status === "running" ? { ...j, step: Math.min(j.step + 1, 3) } : j)));
      }, 1400);
      try {
        const res = await runImport({ data: { url: initial[i].url } });
        clearInterval(ticker);
        setJobs((prev) =>
          prev.map((j, k) =>
            k === i
              ? res.ok
                ? { ...j, status: "done", step: 4, marketplace: res.product.marketplace, product: res.product, duplicate: res.duplicate }
                : { ...j, status: "error", error: res.error }
              : j,
          ),
        );
      } catch (e) {
        clearInterval(ticker);
        setJobs((prev) =>
          prev.map((j, k) => (k === i ? { ...j, status: "error", error: e instanceof Error ? e.message : "Falha na importação" } : j)),
        );
      }
    }
  };

  const retry = async (i: number) => {
    setJobs((prev) => prev.map((j, k) => (k === i ? { ...j, status: "running", step: 1, error: undefined } : j)));
    try {
      const res = await runImport({ data: { url: jobs[i].url } });
      setJobs((prev) =>
        prev.map((j, k) =>
          k === i
            ? res.ok
              ? { ...j, status: "done", step: 4, marketplace: res.product.marketplace, product: res.product, duplicate: res.duplicate }
              : { ...j, status: "error", error: res.error }
            : j,
        ),
      );
    } catch (e) {
      setJobs((prev) => prev.map((j, k) => (k === i ? { ...j, status: "error", error: String(e) } : j)));
    }
  };

  const ready = jobs.filter((j) => j.status === "done" && j.product);
  const running = jobs.some((j) => j.status === "running" || j.status === "queued");

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-5xl rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-black">Importar produto</h2>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        {phase === "input" && (
          <div className="p-5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Cole um ou mais links de afiliado
            </label>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={7}
              spellCheck={false}
              placeholder={"https://amazon.com.br/dp/...\nhttps://mercadolivre.com.br/...\nhttps://shopee.com.br/..."}
              className="mt-2 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs outline-none focus:border-primary"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" />
              {urls.length} link{urls.length === 1 ? "" : "s"} detectado{urls.length === 1 ? "" : "s"}
              {urls.slice(0, 6).map((u, i) => {
                const mk = MARKETPLACES[detectMarketplace(u)];
                return (
                  <span key={i} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${mk.color}`}>
                    {mk.emoji} {mk.name}
                  </span>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Suportado: Amazon, Mercado Livre, Shopee, AliExpress, Magazine Luiza, Casas Bahia, KaBuM!, Americanas, Temu e SHEIN.
              Nada é publicado antes da sua revisão.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">
                Cancelar
              </button>
              <button
                onClick={start}
                disabled={urls.length === 0}
                className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" /> Importar produtos
              </button>
            </div>
          </div>
        )}

        {phase === "running" && (
          <div className="p-5">
            <div className="space-y-3">
              {jobs.map((j, i) => {
                const mk = MARKETPLACES[j.marketplace];
                return (
                  <div key={i} className="rounded-xl border border-border bg-background p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${mk.color}`}>{mk.emoji} {mk.name}</span>
                          <p className="truncate text-xs text-muted-foreground">{j.url}</p>
                        </div>
                        {j.status === "error" ? (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                            <AlertTriangle className="h-3.5 w-3.5" /> {j.error}
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-1">
                            {STEPS.map((s, si) => {
                              const done = j.step > si || j.status === "done";
                              const active = j.step === si && j.status === "running";
                              return (
                                <li key={s} className={`flex items-center gap-2 text-xs ${done ? "text-success" : active ? "text-foreground" : "text-muted-foreground/50"}`}>
                                  {done ? <Check className="h-3.5 w-3.5" /> : active ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span className="h-3.5 w-3.5" />}
                                  {s}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                      {j.status === "error" && (
                        <button onClick={() => retry(i)} className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted">
                          <RefreshCw className="h-3.5 w-3.5" /> Tentar de novo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">Fechar</button>
              <button
                onClick={() => { setIndex(0); setPhase("review"); }}
                disabled={running || ready.length === 0}
                className="rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-50"
              >
                Revisar {ready.length} produto{ready.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        )}

        {phase === "review" && ready[index]?.product && (
          <ReviewEditor
            key={ready[index].url}
            job={ready[index]}
            position={index + 1}
            total={ready.length}
            onPrev={index > 0 ? () => setIndex((i) => i - 1) : undefined}
            onNext={index < ready.length - 1 ? () => setIndex((i) => i + 1) : undefined}
            onDiscard={() => {
              setJobs((prev) => prev.filter((j) => j.url !== ready[index].url));
              setIndex((i) => Math.max(0, Math.min(i, ready.length - 2)));
              if (ready.length <= 1) {
                setPhase("input");
                setRaw("");
                try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
                onClose();
              }
            }}
            onSaved={() => {
              onSaved();
              setJobs((prev) => prev.filter((j) => j.url !== ready[index].url));
              setIndex((i) => Math.max(0, Math.min(i, ready.length - 2)));
              if (ready.length <= 1) {
                setPhase("input");
                setRaw("");
                try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
                onClose();
              }
            }}
          />
        )}
        {phase === "review" && ready.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">Nenhum produto para revisar.</div>
        )}
      </div>
    </div>
  );
}

const BADGE_OPTIONS = ["Mais vendido", "Oferta limitada", "Loja oficial", "Nota alta", "Oferta relâmpago"];

function ReviewEditor({ job, position, total, onPrev, onNext, onDiscard, onSaved }: {
  job: Job;
  position: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
  onDiscard: () => void;
  onSaved: () => void;
}) {
  const p = job.product!;
  const qc = useQueryClient();
  const save = useServerFn(saveImportedProduct);
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: stores = [] } = useQuery({ queryKey: ["stores"], queryFn: fetchStores });
  const draftKey = `achadinhos-bella-product-draft:${p.affiliate_url}`;
  const [dupChoice, setDupChoice] = useState<"pending" | "copy">(job.duplicate ? "pending" : "copy");

  const [form, setForm] = useState(() => {
    try {
      if (typeof window === "undefined") throw new Error("Draft storage unavailable during server render");
      const saved = localStorage.getItem(draftKey);
      if (saved) return { ...p, ...JSON.parse(saved) };
    } catch { /* ignore invalid local draft */ }
    return {
    ...p,
    coupon: "",
    auto_sync: true,
    sync_frequency: "daily",
    is_featured: false,
    is_hot: false,
    is_new: true,
    is_bestseller: p.badges.includes("Mais vendido"),
    is_trending: false,
    };
  });
  useEffect(() => {
    try { localStorage.setItem(draftKey, JSON.stringify(form)); } catch { /* storage may be unavailable */ }
  }, [draftKey, form]);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const mk = MARKETPLACES[p.marketplace];
  const pct = form.old_price > form.price && form.old_price > 0
    ? Math.round(((form.old_price - form.price) / form.old_price) * 100)
    : 0;

  const preview: Product = {
    id: "preview",
    slug: form.slug,
    name: form.name,
    short_description: form.short_description,
    description: form.description,
    image_url: form.image_url,
    gallery: form.gallery,
    price: Number(form.price),
    old_price: Number(form.old_price) || Number(form.price),
    category_id: form.category_id,
    store_id: form.store_id,
    category_slug: null,
    category_name: null,
    store_slug: p.marketplace,
    store_name: form.store_name,
    affiliate_url: form.affiliate_url,
    button_text: "Ver Oferta",
    coupon: form.coupon || null,
    rating: Number(form.rating),
    reviews: Number(form.reviews),
    features: form.features,
    specs: {},
    pros: [],
    cons: [],
    tags: form.tags,
    is_featured: form.is_featured,
    is_trending: form.is_trending,
    is_bestseller: form.is_bestseller,
    is_new: form.is_new,
    is_hot: form.is_hot,
    seo_title: form.seo_title,
    seo_description: form.seo_description,
    status: "published",
    created_at: new Date().toISOString(),
  };

  const mutation = useMutation({
    mutationFn: async (status: "published" | "draft") => save({ data: { ...form, status, allow_duplicate: Boolean(job.duplicate && dupChoice === "copy") } }),
    onSuccess: (_d, status) => {
      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      toast.success(status === "published" ? "Produto publicado!" : "Rascunho salvo");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["import-history"] });
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (job.duplicate && dupChoice === "pending") {
    return (
      <div className="p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-primary" />
        <h3 className="mt-3 text-lg font-black">Este produto já existe</h3>
        <p className="mt-1 text-sm text-muted-foreground">“{job.duplicate.name}” já está cadastrado com este link.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <a href={`/produto/${job.duplicate.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">
            <ExternalLink className="h-4 w-4" /> Abrir existente
          </a>
          <button onClick={() => setDupChoice("copy")} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground">
            <Copy className="h-4 w-4" /> Criar cópia
          </button>
          <button onClick={onDiscard} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">Cancelar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${mk.color}`}>{mk.emoji} {mk.name}</span>
          <span className="text-xs text-muted-foreground">Produto {position} de {total}</span>
        </div>
        <div className="flex gap-1">
          <button onClick={onPrev} disabled={!onPrev} className="grid h-8 w-8 place-items-center rounded-lg border border-border disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={onNext} disabled={!onNext} className="grid h-8 w-8 place-items-center rounded-lg border border-border disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      {(p.summary?.length ?? 0) > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-card/40 p-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
            Resumo da importação
            <span className="text-muted-foreground">
              {p.summary.filter((s: ImportSummaryItem) => s.found).length}/{p.summary.length} campos detectados
            </span>
            <span className="ml-auto rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              Importado com sucesso
            </span>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {p.summary.map((s: ImportSummaryItem) => (
              <div key={s.key} className="flex items-start gap-2 text-[11px]">
                <span className={s.found ? "text-emerald-400" : "text-muted-foreground"}>{s.found ? "✓" : "—"}</span>
                <span className="min-w-[92px] font-medium">{s.label}</span>
                <span className={s.found ? "text-muted-foreground" : "italic text-muted-foreground/70"}>
                  {s.value}
                  {s.found && s.origin !== "none" ? ` · ${FIELD_ORIGIN_LABEL[s.origin]}` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="max-h-[62vh] space-y-3 overflow-y-auto pr-1">
          <F label="Imagem principal">
            <ImageUploader value={form.image_url || null} onChange={(url) => set("image_url", url ?? "")} bucket="products" aspect="square" compressToMB={0.8} />
          </F>
          <F label={`Fotos adicionais (${form.gallery.length})`}>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {form.gallery.map((g, i) => (
                  <div key={g + i} className="relative">
                    <img src={g} alt={`Foto ${i + 1}`} className="h-20 w-20 rounded-lg border border-border object-cover" />
                    <button type="button" onClick={() => set("gallery", form.gallery.filter((_, k) => k !== i))} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-destructive text-destructive-foreground"><X className="h-3 w-3" /></button>
                  </div>
                ))}
              </div>
              <ImageUploader value={null} onChange={(url) => { if (url) set("gallery", [...form.gallery, url]); }} bucket="products" aspect="square" compressToMB={0.8} helperText="Adicione mais fotos: envie, cole uma imagem ou use um link." deleteOnRemove={false} />
            </div>
          </F>
          <F label="Título"><input value={form.name} onChange={(e) => set("name", e.target.value)} className="inp" /></F>
          <F label="Descrição curta"><input value={form.short_description} onChange={(e) => set("short_description", e.target.value)} className="inp" /></F>
          <F label="Descrição (gerada por IA)"><textarea rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} className="inp" /></F>
          <div className="grid gap-3 sm:grid-cols-3">
            <F label="Preço atual (R$)"><input type="number" step="0.01" value={form.price} onChange={(e) => set("price", Number(e.target.value))} className="inp" /></F>
            <F label="Preço original (R$)"><input type="number" step="0.01" value={form.old_price} onChange={(e) => set("old_price", Number(e.target.value))} className="inp" /></F>
            <F label="Desconto"><div className="inp bg-muted font-bold text-primary">{pct}%</div></F>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <F label="Categoria">
              <select value={form.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)} className="inp">
                <option value="">— sem categoria —</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </F>
            <F label="Loja">
              <select value={form.store_id ?? ""} onChange={(e) => set("store_id", e.target.value || null)} className="inp">
                <option value="">— {mk.name} —</option>
                {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </F>
            <F label="Marca"><input value={form.brand} onChange={(e) => set("brand", e.target.value)} className="inp" /></F>
            <F label="Vendedor"><input value={form.seller} onChange={(e) => set("seller", e.target.value)} className="inp" /></F>
            <F label="Nota (0-5)">
              <input
                type="number"
                step="0.1"
                max={5}
                placeholder="Não informado pela origem"
                value={form.rating ?? ""}
                onChange={(e) => set("rating", e.target.value === "" ? null : Number(e.target.value))}
                className="inp"
              />
            </F>
            <F label="Avaliações">
              <input
                type="number"
                placeholder="Não informado pela origem"
                value={form.reviews ?? ""}
                onChange={(e) => set("reviews", e.target.value === "" ? null : Number(e.target.value))}
                className="inp"
              />
            </F>
            <F label="Disponibilidade"><input value={form.availability} onChange={(e) => set("availability", e.target.value)} className="inp" /></F>
            <F label="Cupom"><input value={form.coupon} onChange={(e) => set("coupon", e.target.value)} className="inp" /></F>
          </div>
          <F label="Link de afiliado"><input value={form.affiliate_url} onChange={(e) => set("affiliate_url", e.target.value)} className="inp" /></F>

          <F label="Selos automáticos">
            <div className="flex flex-wrap gap-2">
              {BADGE_OPTIONS.map((b) => {
                const on = form.badges.includes(b);
                return (
                  <button
                    key={b}
                    onClick={() => set("badges", on ? form.badges.filter((x) => x !== b) : [...form.badges, b])}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}
                  >{b}</button>
                );
              })}
            </div>
          </F>

          <F label="Tags automáticas">
            <div className="flex flex-wrap gap-2">
              {form.tags.map((t, i) => (
                <span key={t + i} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs">
                  {t}
                  <button onClick={() => set("tags", form.tags.filter((_, k) => k !== i))}><X className="h-3 w-3" /></button>
                </span>
              ))}
              <input
                placeholder="+ tag"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const v = e.currentTarget.value.trim().toLowerCase();
                    if (v) { set("tags", [...form.tags, v]); e.currentTarget.value = ""; }
                  }
                }}
                className="w-24 rounded-full border border-dashed border-border bg-transparent px-2.5 py-1 text-xs outline-none"
              />
            </div>
          </F>

          <div className="rounded-xl border border-border p-3">
            <label className="flex items-center justify-between text-sm font-bold">
              Sincronização automática
              <input type="checkbox" checked={form.auto_sync} onChange={(e) => set("auto_sync", e.target.checked)} className="h-4 w-4" />
            </label>
            <p className="mt-1 text-xs text-muted-foreground">Atualiza preço, desconto, nota, avaliações e disponibilidade. Nunca sobrescreve título, descrição, categoria ou SEO.</p>
            <select value={form.sync_frequency} onChange={(e) => set("sync_frequency", e.target.value)} disabled={!form.auto_sync} className="inp mt-2 disabled:opacity-50">
              <option value="hourly">A cada hora</option>
              <option value="6h">A cada 6 horas</option>
              <option value="daily">Diariamente</option>
              <option value="weekly">Semanalmente</option>
              <option value="manual">Somente manual</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3 rounded-xl border border-border p-3">
            {(["is_hot", "is_trending", "is_bestseller", "is_new", "is_featured"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form[k]} onChange={(e) => set(k, e.target.checked)} />
                {({ is_hot: "🔥 Quente", is_trending: "📈 Em alta", is_bestseller: "🏆 Mais vendido", is_new: "✨ Novo", is_featured: "⭐ Destaque" } as const)[k]}
              </label>
            ))}
          </div>
        </div>

        <div className="lg:sticky lg:top-0 lg:self-start">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Pré-visualização ao vivo</p>
          <div className="pointer-events-none">
            <ProductCard product={preview} />
          </div>
          <div className="mt-3 rounded-xl border border-border p-3 text-xs text-muted-foreground">
            <div className="flex justify-between"><span>Preço</span><span className="font-bold text-primary">{formatBRL(Number(form.price))}</span></div>
            {pct > 0 && <div className="flex justify-between"><span>De</span><span className="line-through">{formatBRL(Number(form.old_price))}</span></div>}
            {form.badges.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{form.badges.map((b) => <span key={b} className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">{b}</span>)}</div>}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <button onClick={onDiscard} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted">Cancelar</button>
        <button onClick={() => mutation.mutate("draft")} disabled={mutation.isPending} className="rounded-full border border-border px-5 py-2 text-sm font-bold hover:bg-muted disabled:opacity-50">
          Salvar rascunho
        </button>
        <button onClick={() => mutation.mutate("published")} disabled={mutation.isPending || !form.name || !form.affiliate_url} className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-50">
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {mutation.isError ? "Tentar salvar novamente" : "Publicar"}
        </button>
      </div>

      <style>{`.inp{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.inp:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
