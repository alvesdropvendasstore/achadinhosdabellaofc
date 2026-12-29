import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Eye,
  GripVertical,
  History,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ImageUploader } from "@/components/ImageUploader";
import {
  VIP_ICON_KEYS,
  VIP_SOURCES,
  defaultVipContent,
  fetchVipContent,
  fetchVipVersions,
  publishVipContent,
  saveVipDraft,
  useInvalidateVip,
  type VipCarousel,
  type VipPartner,
  type VipPageContent,
} from "@/lib/vip-content";

export const Route = createFileRoute("/admin/vip")({ component: AdminVipPage });

/* ---------------- Small UI atoms (match the admin design system) ---------------- */

const inputCls =
  "w-full min-h-11 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary/60";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Text({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <input className={inputCls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function Area({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <Field label={label}>
      <textarea className={`${inputCls} min-h-24`} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3 text-sm font-semibold transition ${
        value ? "border-primary/50 bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground"
      }`}
    >
      <span className="text-left">{label}</span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? "bg-primary" : "bg-muted"}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-background transition-all ${value ? "left-[1.375rem]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} hint="Vazio = usa a cor padrão do site">
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#FFC107"}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-background"
        />
        <input className={inputCls} value={value} placeholder="#FFC107" onChange={(e) => onChange(e.target.value)} />
        {value && (
          <button type="button" onClick={() => onChange("")} className="shrink-0 rounded-lg p-2 text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </Field>
  );
}

function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Ícone">
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {VIP_ICON_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
    </Field>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">{children}</div>;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-black">{children}</h2>;
}

/* ---------------- Sortable wrapper ---------------- */

function Sortable({ id, children }: { id: string; children: (handle: ReactNode) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="rounded-2xl border border-border bg-background p-4"
    >
      {children(
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab rounded-lg p-2 text-muted-foreground hover:text-primary active:cursor-grabbing"
          aria-label="Reordenar"
        >
          <GripVertical className="h-4 w-4" />
        </button>,
      )}
    </div>
  );
}

function SortableList<T extends { id: string }>({
  items,
  onReorder,
  children,
}: {
  items: T[];
  onReorder: (items: T[]) => void;
  children: (item: T, index: number, handle: ReactNode) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {items.map((item, i) => (
            <Sortable key={item.id} id={item.id}>
              {(handle) => children(item, i, handle)}
            </Sortable>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

/* ---------------- Tabs ---------------- */

const TABS = [
  "Hero",
  "Parceiros",
  "Estatísticas",
  "Carrosséis",
  "Benefícios",
  "Como funciona",
  "CTA meio",
  "Urgência",
  "FAQ",
  "CTA",
  "WhatsApp",
  "SEO",
  "Tema",
  "Visibilidade",
  "Preview",
  "Versões",
] as const;

type Tab = (typeof TABS)[number];

const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------------- Page ---------------- */

function AdminVipPage() {
  const [tab, setTab] = useState<Tab>("Hero");
  const [draft, setDraft] = useState<VipPageContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const invalidate = useInvalidateVip();

  const { data: loaded, isLoading, refetch } = useQuery({
    queryKey: ["admin-vip-draft"],
    queryFn: () => fetchVipContent(true),
    staleTime: 0,
  });
  const { data: versions = [], refetch: refetchVersions } = useQuery({
    queryKey: ["admin-vip-versions"],
    queryFn: fetchVipVersions,
    staleTime: 0,
  });

  useEffect(() => {
    if (loaded && !draft) setDraft(loaded);
  }, [loaded, draft]);

  const set = <K extends keyof VipPageContent>(key: K, value: VipPageContent[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const patch = <K extends keyof VipPageContent>(key: K, value: Partial<VipPageContent[K]>) =>
    setDraft((d) => (d ? { ...d, [key]: { ...(d[key] as object), ...(value as object) } as VipPageContent[K] } : d));

  const onSaveDraft = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await saveVipDraft(draft);
      invalidate();
      toast.success("Rascunho salvo");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const onPublish = async () => {
    if (!draft) return;
    setPublishing(true);
    try {
      await publishVipContent(draft);
      invalidate();
      refetchVersions();
      toast.success("Alterações publicadas na página /vip");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao publicar");
    } finally {
      setPublishing(false);
    }
  };

  const onCancel = async () => {
    const fresh = await refetch();
    if (fresh.data) setDraft(fresh.data);
    toast.info("Alterações descartadas");
  };

  const onReset = () => {
    setDraft(structuredClone(defaultVipContent));
    toast.info("Conteúdo padrão restaurado (não publicado)");
  };

  if (isLoading || !draft) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Sticky action bar — always reachable, also on phones */}
      <div className="sticky top-16 z-30 -mx-2 mb-4 rounded-2xl border border-border bg-card/85 px-2 py-3 backdrop-blur sm:top-20">
        <div className="flex flex-wrap items-center gap-2 px-1">
          <h1 className="mr-auto text-lg font-black">💎 VIP Landing Page</h1>
          <button
            onClick={onCancel}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold hover:bg-muted"
          >
            <Undo2 className="h-4 w-4" /> Cancelar
          </button>
          <button
            onClick={onReset}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold hover:bg-muted"
          >
            <RotateCcw className="h-4 w-4" /> Padrão
          </button>
          <button
            onClick={onSaveDraft}
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-sm font-bold text-primary disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar rascunho
          </button>
          <button
            onClick={onPublish}
            disabled={publishing}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-black text-primary-foreground disabled:opacity-60"
          >
            {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Publicar
          </button>
        </div>

        <div className="mt-3 -mx-1 flex gap-1 overflow-x-auto overscroll-x-contain px-1 pb-3 [scrollbar-width:thin] [scrollbar-color: hsl(var(--muted-foreground) / 0.45) hsl(var(--muted))] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-muted [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/40">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`min-h-10 shrink-0 whitespace-nowrap rounded-xl px-3 text-sm font-bold transition ${
                tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {tab === "Hero" && <HeroTab draft={draft} patch={patch} />}
        {tab === "Parceiros" && <PartnersTab draft={draft} patch={patch} />}
        {tab === "Estatísticas" && <StatsTab draft={draft} patch={patch} />}
        {tab === "Carrosséis" && <CarouselsTab draft={draft} set={set} />}
        {tab === "Benefícios" && <BenefitsTab draft={draft} patch={patch} />}
        {tab === "Como funciona" && <StepsTab draft={draft} patch={patch} />}
        {tab === "CTA meio" && <MidCtaTab draft={draft} patch={patch} />}
        {tab === "Urgência" && <UrgencyTab draft={draft} patch={patch} />}

        {tab === "FAQ" && <FaqTab draft={draft} patch={patch} />}
        {tab === "CTA" && <CtaTab draft={draft} patch={patch} />}
        {tab === "WhatsApp" && <WhatsTab draft={draft} patch={patch} />}
        {tab === "SEO" && <SeoTab draft={draft} patch={patch} />}
        {tab === "Tema" && <ThemeTab draft={draft} patch={patch} />}
        {tab === "Visibilidade" && <VisibilityTab draft={draft} patch={patch} onToggleEnabled={(enabled) => set("enabled", enabled)} />}
        {tab === "Preview" && <PreviewTab onSaveDraft={onSaveDraft} saving={saving} />}
        {tab === "Versões" && (
          <VersionsTab
            versions={versions}
            onRestore={(data) => {
              setDraft(data);
              setTab("Hero");
              toast.success("Versão carregada no rascunho. Publique para aplicar.");
            }}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------- Tab: Hero ---------------- */

type PatchFn = <K extends keyof VipPageContent>(key: K, value: Partial<VipPageContent[K]>) => void;

function HeroTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const h = draft.hero;
  return (
    <Card>
      <SectionTitle>Hero</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção Hero" value={h.visible} onChange={(v) => patch("hero", { visible: v })} />
        <Text label="Texto do badge" value={h.badge} onChange={(v) => patch("hero", { badge: v })} />
        <div className="md:col-span-2">
          <ImageUploader
            label="Logo do Hero"
            helperText="Opcional. Sem logo aqui, usamos a logo do site."
            bucket="site-assets"
            folder="vip"
            value={h.logo_url}
            onChange={(url) => patch("hero", { logo_url: url })}
          />
        </div>
        <Text label="Usuário do Instagram" value={h.instagram} onChange={(v) => patch("hero", { instagram: v })} hint="Ex.: @clubedosachados" />
        <Text label="Link do Instagram" value={h.instagram_url} onChange={(v) => patch("hero", { instagram_url: v })} />

        <Text label="Título principal" value={h.title} onChange={(v) => patch("hero", { title: v })} />
        <Text
          label="Destaque do título"
          value={h.title_highlight}
          onChange={(v) => patch("hero", { title_highlight: v })}
          hint="Aparece em degradê amarelo logo após o título"
        />
        <div className="md:col-span-2">
          <Area label="Subtítulo" value={h.subtitle} onChange={(v) => patch("hero", { subtitle: v })} />
        </div>
        <Text label="Texto do botão principal" value={h.primary_text} onChange={(v) => patch("hero", { primary_text: v })} />
        <Text
          label="URL do botão principal"
          value={h.primary_url}
          onChange={(v) => patch("hero", { primary_url: v })}
          hint="Vazio = usa o link do Grupo VIP"
        />
        <Text label="Texto do botão secundário" value={h.secondary_text} onChange={(v) => patch("hero", { secondary_text: v })} />
        <Text label="URL do botão secundário" value={h.secondary_url} onChange={(v) => patch("hero", { secondary_url: v })} />
        <div className="md:col-span-2">
          <ImageUploader
            label="Imagem de fundo do Hero"
            helperText="Opcional. Sem imagem, o fundo animado padrão é usado."
            bucket="site-assets"
            folder="vip"
            aspect="wide"
            value={h.image_url}
            onChange={(url) => patch("hero", { image_url: url })}
          />
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">Selos de confiança</h3>
          <AddButton
            onClick={() => patch("hero", { trust: [...h.trust, { id: uid(), icon: "check", label: "Novo selo" }] })}
          />
        </div>
        <SortableList items={h.trust} onReorder={(trust) => patch("hero", { trust })}>
          {(item, i, handle) => (
            <div className="flex flex-wrap items-end gap-3">
              {handle}
              <div className="w-36">
                <IconPicker value={item.icon} onChange={(icon) => patch("hero", { trust: h.trust.map((t, x) => (x === i ? { ...t, icon } : t)) })} />
              </div>
              <div className="min-w-40 flex-1">
                <Text label="Texto" value={item.label} onChange={(label) => patch("hero", { trust: h.trust.map((t, x) => (x === i ? { ...t, label } : t)) })} />
              </div>
              <RemoveButton onClick={() => patch("hero", { trust: h.trust.filter((_, x) => x !== i) })} />
            </div>
          )}
        </SortableList>
      </div>
    </Card>
  );
}

function AddButton({ onClick, label = "Adicionar" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-sm font-bold text-primary"
    >
      <Plus className="h-4 w-4" /> {label}
    </button>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-muted-foreground transition hover:border-destructive/50 hover:text-destructive"
      aria-label="Remover"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

/* ---------------- Tab: Stats ---------------- */

function StatsTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const s = draft.stats;
  return (
    <Card>
      <SectionTitle>Estatísticas</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={s.visible} onChange={(v) => patch("stats", { visible: v })} />
        <Toggle
          label="Sincronizar automaticamente com o CMS"
          value={s.auto}
          onChange={(v) => patch("stats", { auto: v })}
        />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Com a sincronização ligada, os números vêm direto do banco (produtos publicados, ofertas de hoje, categorias e
        lojas ativas). Desligue para informar valores manuais.
      </p>
      <div className="mt-4 space-y-3">
        {s.items.map((item, i) => (
          <div key={item.id} className="grid gap-3 rounded-2xl border border-border bg-background p-4 md:grid-cols-2">
            <Text
              label="Rótulo"
              value={item.label}
              onChange={(label) => patch("stats", { items: s.items.map((x, k) => (k === i ? { ...x, label } : x)) })}
            />
            <Field label="Valor manual">
              <input
                type="number"
                className={inputCls}
                disabled={s.auto}
                value={item.value}
                onChange={(e) =>
                  patch("stats", {
                    items: s.items.map((x, k) => (k === i ? { ...x, value: Number(e.target.value) || 0 } : x)),
                  })
                }
              />
            </Field>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------------- Tab: Carousels ---------------- */

function CarouselsTab({
  draft,
  set,
}: {
  draft: VipPageContent;
  set: <K extends keyof VipPageContent>(key: K, value: VipPageContent[K]) => void;
}) {
  const list = draft.carousels;
  const update = (i: number, value: Partial<VipCarousel>) =>
    set("carousels", list.map((c, k) => (k === i ? { ...c, ...value } : c)));

  const add = () =>
    set("carousels", [
      ...list,
      {
        id: uid(),
        title: "Novo carrossel",
        subtitle: "",
        icon: "sparkles",
        source: "latest",
        product_ids: [],
        count: 12,
        autoplay: true,
        speed: 48,
        loop: true,
        reverse: false,
        show_price: true,
        show_discount: true,
        show_store: true,
        show_freshness: false,
        visible: true,
      },
    ]);

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <SectionTitle>Carrosséis de produtos</SectionTitle>
        <AddButton onClick={add} label="Novo carrossel" />
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Arraste para reordenar. Todos os produtos vêm do CMS — a página se atualiza sozinha quando você publica novos
        produtos.
      </p>

      <SortableList items={list} onReorder={(v) => set("carousels", v)}>
        {(car, i, handle) => (
          <div>
            <div className="mb-3 flex items-center gap-2">
              {handle}
              <span className="mr-auto truncate text-sm font-black">{car.title || "Sem título"}</span>
              <button
                type="button"
                onClick={() => update(i, { visible: !car.visible })}
                className={`rounded-lg px-2 py-1 text-[11px] font-black uppercase ${
                  car.visible ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {car.visible ? "Visível" : "Oculto"}
              </button>
              <RemoveButton onClick={() => set("carousels", list.filter((_, k) => k !== i))} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Text label="Título" value={car.title} onChange={(v) => update(i, { title: v })} />
              <Text label="Subtítulo" value={car.subtitle} onChange={(v) => update(i, { subtitle: v })} />
              <IconPicker value={car.icon} onChange={(v) => update(i, { icon: v })} />
              <Field label="Origem dos dados">
                <select
                  className={inputCls}
                  value={car.source}
                  onChange={(e) => update(i, { source: e.target.value as VipCarousel["source"] })}
                >
                  {VIP_SOURCES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quantidade de produtos">
                <input
                  type="number"
                  min={1}
                  max={40}
                  className={inputCls}
                  value={car.count}
                  onChange={(e) => update(i, { count: Number(e.target.value) || 1 })}
                />
              </Field>
              <Field label={`Velocidade do slide: ${car.speed}s por volta`}>
                <input
                  type="range"
                  min={15}
                  max={120}
                  value={car.speed}
                  onChange={(e) => update(i, { speed: Number(e.target.value) })}
                  className="h-11 w-full accent-primary"
                />
              </Field>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <Toggle label="Auto-slide" value={car.autoplay} onChange={(v) => update(i, { autoplay: v })} />
              <Toggle label="Loop infinito" value={car.loop} onChange={(v) => update(i, { loop: v })} />
              <Toggle label="Sentido invertido" value={car.reverse} onChange={(v) => update(i, { reverse: v })} />
              <Toggle label="Mostrar preços" value={car.show_price} onChange={(v) => update(i, { show_price: v })} />
              <Toggle label="Mostrar selo de desconto" value={car.show_discount} onChange={(v) => update(i, { show_discount: v })} />
              <Toggle label="Mostrar logo do marketplace" value={car.show_store} onChange={(v) => update(i, { show_store: v })} />
              <Toggle label="Mostrar tempo de publicação" value={car.show_freshness} onChange={(v) => update(i, { show_freshness: v })} />
            </div>

            {car.source === "manual" && (
              <ManualPicker selected={car.product_ids} onChange={(product_ids) => update(i, { product_ids })} />
            )}
          </div>
        )}
      </SortableList>
    </Card>
  );
}

function ManualPicker({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const [term, setTerm] = useState("");
  const { data: products = [] } = useQuery({
    queryKey: ["admin-vip-products"],
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name,image_url,price")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(300);
      return data ?? [];
    },
  });

  const filtered = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(term.toLowerCase())).slice(0, 40),
    [products, term],
  );

  return (
    <div className="mt-4 rounded-2xl border border-border bg-card p-4">
      <h4 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
        Seleção manual ({selected.length})
      </h4>
      <input className={inputCls} placeholder="Buscar produto…" value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
        {filtered.map((p) => {
          const on = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(on ? selected.filter((id) => id !== p.id) : [...selected, p.id])}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition ${
                on ? "border-primary/50 bg-primary/10" : "border-border hover:bg-muted"
              }`}
            >
              {p.image_url ? (
                <img src={p.image_url} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="h-9 w-9 shrink-0 rounded-lg bg-muted" />
              )}
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              {on && <span className="text-xs font-black text-primary">Selecionado</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Tab: Benefits / Steps / FAQ ---------------- */

function BenefitsTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const b = draft.benefits;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <SectionTitle>Benefícios</SectionTitle>
        <AddButton
          onClick={() =>
            patch("benefits", { items: [...b.items, { id: uid(), icon: "gift", title: "Novo benefício", text: "" }] })
          }
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={b.visible} onChange={(v) => patch("benefits", { visible: v })} />
        <Text label="Título da seção" value={b.title} onChange={(v) => patch("benefits", { title: v })} />
        <div className="md:col-span-2">
          <Text label="Subtítulo" value={b.subtitle} onChange={(v) => patch("benefits", { subtitle: v })} />
        </div>
      </div>

      <div className="mt-5">
        <SortableList items={b.items} onReorder={(items) => patch("benefits", { items })}>
          {(item, i, handle) => (
            <div>
              <div className="mb-2 flex items-center gap-2">
                {handle}
                <span className="mr-auto truncate text-sm font-black">{item.title}</span>
                <RemoveButton onClick={() => patch("benefits", { items: b.items.filter((_, k) => k !== i) })} />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <IconPicker value={item.icon} onChange={(icon) => patch("benefits", { items: b.items.map((x, k) => (k === i ? { ...x, icon } : x)) })} />
                <Text label="Título" value={item.title} onChange={(title) => patch("benefits", { items: b.items.map((x, k) => (k === i ? { ...x, title } : x)) })} />
                <Text label="Descrição" value={item.text} onChange={(text) => patch("benefits", { items: b.items.map((x, k) => (k === i ? { ...x, text } : x)) })} />
              </div>
            </div>
          )}
        </SortableList>
      </div>
    </Card>
  );
}

function StepsTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const s = draft.steps;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <SectionTitle>Como funciona</SectionTitle>
        <AddButton onClick={() => patch("steps", { items: [...s.items, { id: uid(), title: "Novo passo", text: "" }] })} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={s.visible} onChange={(v) => patch("steps", { visible: v })} />
        <Text label="Título da seção" value={s.title} onChange={(v) => patch("steps", { title: v })} />
        <div className="md:col-span-2">
          <Text label="Subtítulo" value={s.subtitle} onChange={(v) => patch("steps", { subtitle: v })} />
        </div>
      </div>
      <div className="mt-5">
        <SortableList items={s.items} onReorder={(items) => patch("steps", { items })}>
          {(item, i, handle) => (
            <div>
              <div className="mb-2 flex items-center gap-2">
                {handle}
                <span className="mr-auto truncate text-sm font-black">{item.title}</span>
                <RemoveButton onClick={() => patch("steps", { items: s.items.filter((_, k) => k !== i) })} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Text label="Título" value={item.title} onChange={(title) => patch("steps", { items: s.items.map((x, k) => (k === i ? { ...x, title } : x)) })} />
                <Text label="Descrição" value={item.text} onChange={(text) => patch("steps", { items: s.items.map((x, k) => (k === i ? { ...x, text } : x)) })} />
              </div>
            </div>
          )}
        </SortableList>
      </div>
    </Card>
  );
}

function FaqTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const f = draft.faq;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <SectionTitle>FAQ</SectionTitle>
        <AddButton onClick={() => patch("faq", { items: [...f.items, { id: uid(), q: "Nova pergunta", a: "" }] })} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={f.visible} onChange={(v) => patch("faq", { visible: v })} />
        <Text label="Título da seção" value={f.title} onChange={(v) => patch("faq", { title: v })} />
      </div>
      <div className="mt-5">
        <SortableList items={f.items} onReorder={(items) => patch("faq", { items })}>
          {(item, i, handle) => (
            <div>
              <div className="mb-2 flex items-center gap-2">
                {handle}
                <span className="mr-auto truncate text-sm font-black">{item.q}</span>
                <RemoveButton onClick={() => patch("faq", { items: f.items.filter((_, k) => k !== i) })} />
              </div>
              <Text label="Pergunta" value={item.q} onChange={(q) => patch("faq", { items: f.items.map((x, k) => (k === i ? { ...x, q } : x)) })} />
              <div className="mt-3">
                <Area label="Resposta" value={item.a} onChange={(a) => patch("faq", { items: f.items.map((x, k) => (k === i ? { ...x, a } : x)) })} />
              </div>
            </div>
          )}
        </SortableList>
      </div>
    </Card>
  );
}

/* ---------------- Tab: CTA / WhatsApp / SEO / Theme ---------------- */

function CtaTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const c = draft.cta;
  const p = draft.promo;
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>Chamada final (CTA)</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle label="Exibir seção" value={c.visible} onChange={(v) => patch("cta", { visible: v })} />
          <Text label="Badge" value={c.badge} onChange={(v) => patch("cta", { badge: v })} />
          <Text label="Título" value={c.heading} onChange={(v) => patch("cta", { heading: v })} />
          <Text label="Descrição" value={c.description} onChange={(v) => patch("cta", { description: v })} />
          <Text label="Texto do botão" value={c.button_text} onChange={(v) => patch("cta", { button_text: v })} />
          <Text label="Destino do botão" value={c.button_url} onChange={(v) => patch("cta", { button_url: v })} hint="Vazio = link do Grupo VIP" />
          <div className="md:col-span-2">
            <Text label="Observação abaixo do botão" value={c.note} onChange={(v) => patch("cta", { note: v })} />
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle>Bloco “Explore o site”</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle label="Exibir seção" value={p.visible} onChange={(v) => patch("promo", { visible: v })} />
          <Text label="Título" value={p.title} onChange={(v) => patch("promo", { title: v })} />
          <div className="md:col-span-2">
            <Text label="Descrição" value={p.description} onChange={(v) => patch("promo", { description: v })} />
          </div>
          <Text label="Texto do botão" value={p.button_text} onChange={(v) => patch("promo", { button_text: v })} />
          <Text label="Destino do botão" value={p.button_url} onChange={(v) => patch("promo", { button_url: v })} />
        </div>
      </Card>
    </div>
  );
}

function WhatsTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const w = draft.whatsapp;
  return (
    <Card>
      <SectionTitle>Botão flutuante do WhatsApp</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Ativar botão" value={w.enabled} onChange={(v) => patch("whatsapp", { enabled: v })} />
        <Toggle label="Exibir botão “voltar ao topo”" value={w.show_back_to_top} onChange={(v) => patch("whatsapp", { show_back_to_top: v })} />
        <Text label="Número de telefone" value={w.phone} onChange={(v) => patch("whatsapp", { phone: v })} hint="Ex.: 5511999999999 — usado quando não houver link do grupo" />
        <Text label="URL do grupo" value={w.url} onChange={(v) => patch("whatsapp", { url: v })} hint="https://chat.whatsapp.com/…" />
        <IconPicker value={w.icon} onChange={(v) => patch("whatsapp", { icon: v })} />
        <Field label="Posição">
          <select
            className={inputCls}
            value={w.position}
            onChange={(e) => patch("whatsapp", { position: e.target.value as "bottom-right" | "bottom-left" })}
          >
            <option value="bottom-right">Inferior direito</option>
            <option value="bottom-left">Inferior esquerdo</option>
          </select>
        </Field>
        <Color label="Cor do botão" value={w.color} onChange={(v) => patch("whatsapp", { color: v })} />
      </div>
    </Card>
  );
}

function SeoTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const s = draft.seo;
  return (
    <Card>
      <SectionTitle>SEO</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Text label="Meta title" value={s.meta_title} onChange={(v) => patch("seo", { meta_title: v })} />
        <Text label="Canonical URL" value={s.canonical_url} onChange={(v) => patch("seo", { canonical_url: v })} />
        <div className="md:col-span-2">
          <Area label="Meta description" value={s.meta_description} onChange={(v) => patch("seo", { meta_description: v })} />
        </div>
        <div className="md:col-span-2">
          <Text label="Palavras-chave" value={s.keywords} onChange={(v) => patch("seo", { keywords: v })} hint="Separadas por vírgula" />
        </div>
        <div className="md:col-span-2">
          <ImageUploader
            label="Imagem Open Graph"
            helperText="Recomendado 1200×630"
            bucket="site-assets"
            folder="vip-seo"
            aspect="wide"
            value={s.og_image}
            onChange={(url) => patch("seo", { og_image: url })}
          />
        </div>
      </div>
    </Card>
  );
}

function ThemeTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const t = draft.theme;
  return (
    <Card>
      <SectionTitle>Tema da página VIP</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Color label="Cor primária" value={t.primary} onChange={(v) => patch("theme", { primary: v })} />
        <Color label="Cor secundária" value={t.secondary} onChange={(v) => patch("theme", { secondary: v })} />
        <Color label="Cor de destaque" value={t.accent} onChange={(v) => patch("theme", { accent: v })} />
        <Color label="Fundo dos botões" value={t.button_bg} onChange={(v) => patch("theme", { button_bg: v })} />
        <Color label="Texto dos botões" value={t.button_text} onChange={(v) => patch("theme", { button_text: v })} />
        <Color label="Cor de fundo" value={t.background} onChange={(v) => patch("theme", { background: v })} />
        <Color label="Cor dos cards" value={t.card} onChange={(v) => patch("theme", { card: v })} />
      </div>
    </Card>
  );
}

/* ---------------- Tab: Visibility ---------------- */

function VisibilityTab({ draft, patch, onToggleEnabled }: { draft: VipPageContent; patch: PatchFn; onToggleEnabled: (enabled: boolean) => void }) {
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>Ativação geral do Grupo VIP</SectionTitle>
        <Toggle label="Grupo VIP ativo em todo o site" value={draft.enabled} onChange={onToggleEnabled} />
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Ao desativar, a página /vip será bloqueada para visitantes e os links, banners e botões de divulgação do Grupo VIP serão ocultados. O conteúdo e as configurações ficam salvos e voltam a aparecer quando você ativar novamente.
        </p>
      </Card>
      <Card>
      <SectionTitle>Visibilidade das seções</SectionTitle>
      <div className="grid gap-2 sm:grid-cols-2">
        <Toggle label="Hero" value={draft.hero.visible} onChange={(v) => patch("hero", { visible: v })} />
        <Toggle label="Estatísticas" value={draft.stats.visible} onChange={(v) => patch("stats", { visible: v })} />
        <Toggle label="Benefícios" value={draft.benefits.visible} onChange={(v) => patch("benefits", { visible: v })} />
        <Toggle label="Como funciona" value={draft.steps.visible} onChange={(v) => patch("steps", { visible: v })} />
        <Toggle label="Explore o site" value={draft.promo.visible} onChange={(v) => patch("promo", { visible: v })} />
        <Toggle label="FAQ" value={draft.faq.visible} onChange={(v) => patch("faq", { visible: v })} />
        <Toggle label="Chamada final (CTA)" value={draft.cta.visible} onChange={(v) => patch("cta", { visible: v })} />
        <Toggle label="Botão flutuante do WhatsApp" value={draft.whatsapp.enabled} onChange={(v) => patch("whatsapp", { enabled: v })} />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        A visibilidade de cada carrossel é controlada na aba <strong>Carrosséis</strong>.
      </p>
      </Card>
    </div>
  );
}

/* ---------------- Tab: Preview ---------------- */

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: 1280 },
  { id: "tablet", label: "Tablet", icon: Tablet, width: 834 },
  { id: "mobile", label: "Mobile", icon: Smartphone, width: 390 },
] as const;

function PreviewTab({ onSaveDraft, saving }: { onSaveDraft: () => Promise<void>; saving: boolean }) {
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [nonce, setNonce] = useState(0);
  const current = DEVICES.find((d) => d.id === device)!;

  const refresh = async () => {
    await onSaveDraft();
    setNonce((n) => n + 1);
  };

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SectionTitle>Pré-visualização</SectionTitle>
        <div className="ml-auto flex gap-1 rounded-xl border border-border p-1">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              onClick={() => setDevice(d.id)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                device === d.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <d.icon className="h-4 w-4" /> {d.label}
            </button>
          ))}
        </div>
        <button
          onClick={refresh}
          disabled={saving}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-sm font-bold text-primary disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Atualizar preview
        </button>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        O preview mostra o rascunho salvo (<code>/vip?preview=draft</code>) — os visitantes continuam vendo a versão
        publicada.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-border bg-background p-3">
        <div className="mx-auto" style={{ width: current.width, maxWidth: "100%" }}>
          <iframe
            key={`${device}-${nonce}`}
            src="/vip?preview=draft"
            title="Preview da landing VIP"
            className="h-[70vh] w-full rounded-xl border border-border bg-background"
          />
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Tab: Versions ---------------- */

function VersionsTab({
  versions,
  onRestore,
}: {
  versions: { id: string; at: string; label: string; data: VipPageContent }[];
  onRestore: (data: VipPageContent) => void;
}) {
  return (
    <Card>
      <SectionTitle>Histórico de versões</SectionTitle>
      {versions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma versão anterior ainda. Cada publicação guarda automaticamente a versão substituída.
        </p>
      ) : (
        <ul className="space-y-2">
          {versions.map((v) => (
            <li key={v.id} className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3">
              <History className="h-4 w-4 shrink-0 text-primary" />
              <span className="mr-auto text-sm font-semibold">{v.label}</span>
              <button
                onClick={() => onRestore(v.data)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold hover:bg-muted"
              >
                <RotateCcw className="h-4 w-4" /> Restaurar
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------------- Tab: Partner stores ---------------- */

function PartnersTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const p = draft.partners;
  const update = (i: number, value: Partial<VipPartner>) =>
    patch("partners", { items: p.items.map((it, x) => (x === i ? { ...it, ...value } : it)) });

  return (
    <Card>
      <SectionTitle>Lojas parceiras</SectionTitle>
      <p className="text-sm text-muted-foreground">
        A seção pública exibe apenas os logotipos oficiais de Mercado Livre, Shopee e Amazon.
        Use os controles abaixo para ativar/desativar a exibição e editar o título da faixa.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={p.visible} onChange={(v) => patch("partners", { visible: v })} />
        <Text label="Título da faixa" value={p.title} onChange={(v) => patch("partners", { title: v })} />
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">Lojas (ordem e ativação)</h3>
          <AddButton
            onClick={() =>
              patch("partners", {
                items: [...p.items, { id: uid(), name: "Nova loja", logo_url: null, url: "", enabled: true }],
              })
            }
          />
        </div>
        <SortableList items={p.items} onReorder={(items) => patch("partners", { items })}>
          {(item, i, handle) => (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {handle}
                <div className="flex-1">
                  <Text label="Nome" value={item.name} onChange={(name) => update(i, { name })} />
                </div>
                <RemoveButton onClick={() => patch("partners", { items: p.items.filter((_, x) => x !== i) })} />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <Text
                  label="Marketplace"
                  value={item.marketplace ?? ""}
                  onChange={(marketplace) => update(i, { marketplace })}
                  hint="Identificador usado na página /loja/... (ex.: mercado-livre, shopee, amazon)"
                />
                <Text label="Link personalizado (opcional)" value={item.url} onChange={(url) => update(i, { url })} />
              </div>

              <Toggle label="Loja ativa" value={item.enabled !== false} onChange={(enabled) => update(i, { enabled })} />

              <ImageUploader
                label="Logo oficial"
                helperText="PNG/SVG com fundo transparente funciona melhor."
                bucket="site-assets"
                folder="vip/parceiros"
                value={item.logo_url}
                onChange={(logo_url) => update(i, { logo_url })}
              />
            </div>
          )}
        </SortableList>
      </div>
    </Card>
  );
}

/* ---------------- Tab: Mid page CTA ---------------- */

function MidCtaTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const m = draft.midcta;
  const s = draft.sticky;
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>CTA do meio da página</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle label="Exibir seção" value={m.visible} onChange={(v) => patch("midcta", { visible: v })} />
          <Text label="Texto do botão" value={m.button_text} onChange={(v) => patch("midcta", { button_text: v })} />
          <div className="md:col-span-2">
            <Area label="Título" value={m.heading} onChange={(v) => patch("midcta", { heading: v })} rows={2} />
          </div>
          <div className="md:col-span-2">
            <Text label="Subtítulo" value={m.subtitle} onChange={(v) => patch("midcta", { subtitle: v })} />
          </div>
          <Text label="Destino do botão" value={m.button_url} onChange={(v) => patch("midcta", { button_url: v })} hint="Vazio = link do Grupo VIP" />
        </div>
      </Card>

      <Card>
        <SectionTitle>Botão fixo (sticky)</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <Toggle label="Ativar botão fixo" value={s.enabled} onChange={(v) => patch("sticky", { enabled: v })} />
          <Text label="Texto do botão" value={s.text} onChange={(v) => patch("sticky", { text: v })} />
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Tab: Urgency ---------------- */

function UrgencyTab({ draft, patch }: { draft: VipPageContent; patch: PatchFn }) {
  const u = draft.urgency;
  return (
    <Card>
      <SectionTitle>Bloco de urgência</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Exibir seção" value={u.visible} onChange={(v) => patch("urgency", { visible: v })} />
        <Text label="Título" value={u.heading} onChange={(v) => patch("urgency", { heading: v })} />
        <Field label="Total de vagas">
          <input
            type="number"
            min={1}
            className={inputCls}
            value={u.spots_total}
            onChange={(e) => patch("urgency", { spots_total: Number(e.target.value) })}
          />
        </Field>
        <Field label="Vagas já preenchidas" hint="Define a barra de progresso">
          <input
            type="number"
            min={0}
            className={inputCls}
            value={u.spots_taken}
            onChange={(e) => patch("urgency", { spots_taken: Number(e.target.value) })}
          />
        </Field>
        <Field label="Duração do contador (segundos)" hint="Reinicia automaticamente ao chegar a zero">
          <input
            type="number"
            min={10}
            className={inputCls}
            value={u.countdown_seconds}
            onChange={(e) => patch("urgency", { countdown_seconds: Number(e.target.value) })}
          />
        </Field>
        <Text
          label="Texto de vagas restantes"
          value={u.remaining_text}
          onChange={(v) => patch("urgency", { remaining_text: v })}
          hint="Use {n} para o número de vagas restantes"
        />
        <Text label="Texto do botão" value={u.button_text} onChange={(v) => patch("urgency", { button_text: v })} />
        <div className="md:col-span-2">
          <Text label="Observação" value={u.note} onChange={(v) => patch("urgency", { note: v })} />
        </div>
        <Text label="Destino do botão" value={u.button_url} onChange={(v) => patch("urgency", { button_url: v })} hint="Vazio = link do Grupo VIP" />
      </div>
    </Card>
  );
}
