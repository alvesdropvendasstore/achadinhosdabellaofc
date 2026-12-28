import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Save, Trash2, ArrowUp, ArrowDown, GripVertical, Eye, EyeOff, ExternalLink, Monitor, Smartphone } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  useContent,
  useSaveContent,
  CONTENT_DEFAULTS,
  type GeneralContent,
  type NewsletterContent,
  type FooterContent,
  type FooterLink,
  type Partner,
  type SocialLinks,
  type SeoContent,
  type HeroResponsive,
  type HeroViewport,
  type NewsletterBg,
  type LayoutContent,
  type LayoutSection,
  type SectionId,
  type CategoriesResponsive,
  type CategoriesViewport,
  type FiltersResponsive,
  type FiltersViewport,
  type TypographyContent,
  type TypographyViewport,
  type AuthContent,
} from "@/lib/content";
import { ImageUploader } from "@/components/ImageUploader";
import type { Viewport } from "@/lib/viewport";

export const Route = createFileRoute("/admin/conteudo")({
  component: AdminContent,
});

type Tab =
  | "geral"
  | "hero"
  | "layout"
  | "categorias"
  | "filtros"
  | "tipografia"
  | "newsletter"
  | "footer"
  | "links"
  | "parceiros"
  | "sociais"
  | "seo"
  | "auth";

const TABS: { id: Tab; label: string; viewportAware: boolean }[] = [
  { id: "geral", label: "Geral", viewportAware: false },
  { id: "hero", label: "Hero", viewportAware: true },
  { id: "layout", label: "Layout", viewportAware: true },
  { id: "categorias", label: "Categorias", viewportAware: true },
  { id: "filtros", label: "Filtros", viewportAware: true },
  { id: "tipografia", label: "Tipografia", viewportAware: true },
  { id: "newsletter", label: "Newsletter", viewportAware: true },
  { id: "footer", label: "Rodapé", viewportAware: false },
  { id: "links", label: "Links do rodapé", viewportAware: false },
  { id: "parceiros", label: "Parceiros", viewportAware: false },
  { id: "sociais", label: "Redes sociais", viewportAware: false },
  { id: "seo", label: "SEO", viewportAware: false },
  { id: "auth", label: "Login e Conta", viewportAware: false },
];


function AdminContent() {
  const [tab, setTab] = useState<Tab>("geral");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const activeTabMeta = TABS.find((t) => t.id === tab);

  const openPreview = (v: Viewport) => {
    if (typeof window === "undefined") return;
    window.open(`/?preview=${v}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-black sm:text-3xl">Conteúdo do site</h1>
        <p className="text-sm text-muted-foreground">
          Desktop e Mobile compartilham o mesmo conteúdo, mas têm layouts independentes.
        </p>
      </div>

      {/* Sticky controls: viewport switch + preview + tabs (always visible, incl. mobile) */}
      <div className="sticky top-0 z-30 -mx-4 space-y-2 border-b border-border bg-background/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:top-2 sm:mx-0 sm:rounded-2xl sm:border sm:bg-card sm:px-3 sm:py-3 sm:backdrop-blur-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden text-xs font-bold uppercase tracking-wider text-muted-foreground sm:inline">Editando</span>
            <div className="inline-flex overflow-hidden rounded-full border border-border">
              <button
                onClick={() => setViewport("desktop")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${viewport === "desktop" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                onClick={() => setViewport("mobile")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${viewport === "mobile" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => openPreview("desktop")}
              aria-label="Preview desktop"
              title="Preview desktop"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-xs font-bold hover:border-primary hover:text-primary"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview desktop</span>
              <ExternalLink className="h-3 w-3" />
            </button>
            <button
              onClick={() => openPreview("mobile")}
              aria-label="Preview mobile"
              title="Preview mobile"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-xs font-bold hover:border-primary hover:text-primary"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview mobile</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>
        {activeTabMeta && !activeTabMeta.viewportAware && (
          <p className="text-[11px] text-muted-foreground sm:text-xs">Aba compartilhada — o switch não afeta esta seção.</p>
        )}

        {/* Tabs — horizontal scroll on mobile, wrap on desktop */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 sm:pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                tab === t.id ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted sm:border-0"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "geral" && <GeneralEditor />}
      {tab === "hero" && <HeroEditor viewport={viewport} />}
      {tab === "layout" && <LayoutEditor viewport={viewport} />}
      {tab === "categorias" && <CategoriesEditor viewport={viewport} />}
      {tab === "filtros" && <FiltersEditor viewport={viewport} />}
      {tab === "tipografia" && <TypographyEditor viewport={viewport} />}
      {tab === "newsletter" && <NewsletterEditor viewport={viewport} />}
      {tab === "footer" && <FooterEditor />}
      {tab === "links" && <FooterLinksEditor />}
      {tab === "parceiros" && <PartnersEditor />}
      {tab === "sociais" && <SocialEditor />}
      {tab === "seo" && <SeoEditor />}
      {tab === "auth" && <AuthEditor />}
      <style>{`.cms-input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.cms-input:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}

/* ---------- Reusable UI ---------- */

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      {title && <h2 className="mb-4 text-lg font-black">{title}</h2>}
      {children}
    </div>
  );
}
function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
function SaveBar({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <div className="flex justify-end">
      <button
        onClick={onSave}
        disabled={saving}
        className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-60"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
      </button>
    </div>
  );
}
function useEditor<K extends keyof typeof CONTENT_DEFAULTS>(key: K) {
  const { data } = useContent(key);
  const save = useSaveContent();
  const [state, setState] = useState<(typeof CONTENT_DEFAULTS)[K] | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data && !state) setState(data); }, [data, state]);
  const persist = async (next?: (typeof CONTENT_DEFAULTS)[K]) => {
    const v = next ?? state;
    if (!v) return;
    setSaving(true);
    try { await save(key, v); } finally { setSaving(false); }
  };
  return { state, setState, persist, saving, ready: !!state };
}
function Spinner() { return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>; }

/* ---------- Shared editors ---------- */

function GeneralEditor() {
  const { state, setState, persist, saving, ready } = useEditor("geral" as never);
  if (!ready || !state) return <Spinner />;
  const s = state as GeneralContent;
  const set = (k: keyof GeneralContent, v: string) => setState({ ...s, [k]: v } as never);
  return (
    <Card title="Informações gerais">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome do site"><input className="cms-input" value={s.site_name} onChange={(e) => set("site_name", e.target.value)} /></Field>
        <Field label="Slogan"><input className="cms-input" value={s.site_slogan} onChange={(e) => set("site_slogan", e.target.value)} /></Field>
        <Field label="Título principal da home"><input className="cms-input" value={s.home_title} onChange={(e) => set("home_title", e.target.value)} /></Field>
        <Field label="Subtítulo da home"><input className="cms-input" value={s.home_subtitle} onChange={(e) => set("home_subtitle", e.target.value)} /></Field>
        <Field label="Descrição do rodapé" full><textarea rows={3} className="cms-input" value={s.footer_description} onChange={(e) => set("footer_description", e.target.value)} /></Field>
        <Field label="Copyright (use {year} para o ano atual)" full><input className="cms-input" value={s.copyright} onChange={(e) => set("copyright", e.target.value)} /></Field>
        <Field label="E-mail de contato"><input className="cms-input" value={s.contact_email} onChange={(e) => set("contact_email", e.target.value)} /></Field>
        <Field label="Telefone"><input className="cms-input" value={s.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} /></Field>
        <Field label="WhatsApp"><input className="cms-input" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

/* ---------- Responsive editors (per viewport) ---------- */

function HeroEditor({ viewport }: { viewport: Viewport }) {
  const { state, setState, persist, saving, ready } = useEditor("hero_v" as never);
  if (!ready || !state) return <Spinner />;
  const full = state as HeroResponsive;
  const s = full[viewport];
  const set = <K extends keyof HeroViewport>(k: K, v: HeroViewport[K]) =>
    setState({ ...full, [viewport]: { ...s, [k]: v } } as never);
  return (
    <Card title={`Hero — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
      <p className="mb-4 text-xs text-muted-foreground">
        Imagens e textos independentes por dispositivo. O visitante só carrega a versão do seu aparelho.
      </p>
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Imagem do Hero ({viewport})</span>
          <div className="mt-2">
            <ImageUploader
              value={s.image_url}
              onChange={(url) => set("image_url", url)}
              bucket="site-assets"
              folder={`hero/${viewport}`}
              aspect={viewport === "mobile" ? "square" : "wide"}
              compressToMB={1}
              helperText={viewport === "mobile" ? "Formato quadrado ou portrait" : "Formato horizontal 16:9 / 21:9"}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Badge"><input className="cms-input" value={s.badge} onChange={(e) => set("badge", e.target.value)} /></Field>
          <Field label="Alinhamento">
            <select className="cms-input" value={s.alignment} onChange={(e) => set("alignment", e.target.value as HeroViewport["alignment"])}>
              <option value="left">Esquerda</option>
              <option value="center">Centro</option>
              <option value="right">Direita</option>
            </select>
          </Field>
          <Field label="Título" full><input className="cms-input" value={s.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Subtítulo" full><textarea rows={2} className="cms-input" value={s.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></Field>
          <Field label="Botão primário — texto"><input className="cms-input" value={s.primary_text} onChange={(e) => set("primary_text", e.target.value)} /></Field>
          <Field label="Botão primário — URL"><input className="cms-input" value={s.primary_url} onChange={(e) => set("primary_url", e.target.value)} /></Field>
          <Field label="Botão secundário — texto"><input className="cms-input" value={s.secondary_text} onChange={(e) => set("secondary_text", e.target.value)} /></Field>
          <Field label="Botão secundário — URL"><input className="cms-input" value={s.secondary_url} onChange={(e) => set("secondary_url", e.target.value)} /></Field>
          <Field label="Altura (vh)"><input type="number" min={20} max={100} className="cms-input" value={s.height_vh} onChange={(e) => set("height_vh", Number(e.target.value) || 0)} /></Field>
          <Field label="Padding (px)"><input type="number" min={0} max={120} className="cms-input" value={s.padding_px} onChange={(e) => set("padding_px", Number(e.target.value) || 0)} /></Field>
          <Field label="Tamanho do título (px)"><input type="number" min={12} max={120} className="cms-input" value={s.title_px} onChange={(e) => set("title_px", Number(e.target.value) || 0)} /></Field>
          <Field label="Tamanho do subtítulo (px)"><input type="number" min={10} max={40} className="cms-input" value={s.subtitle_px} onChange={(e) => set("subtitle_px", Number(e.target.value) || 0)} /></Field>
        </div>
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

const SECTION_LABELS: Record<SectionId, string> = {
  hero: "Hero (banner)",
  categories: "Categorias",
  hot: "Ofertas Quentes",
  trending: "Em Alta",
  new: "Novidades",
  newsletter: "Newsletter",
};

function LayoutEditor({ viewport }: { viewport: Viewport }) {
  const { state, setState, persist, saving, ready } = useEditor("layout" as never);
  if (!ready || !state) return <Spinner />;
  const full = state as LayoutContent;
  const sections = full[viewport].sections;

  const setSections = (next: LayoutSection[]) =>
    setState({ ...full, [viewport]: { sections: next } } as never);

  const toggleVisible = (id: SectionId) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)));

  return (
    <Card title={`Ordem de seções — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
      <p className="mb-4 text-xs text-muted-foreground">
        Arraste para reordenar. Cada dispositivo tem sua ordem independente.
      </p>
      <SortableList
        items={sections.map((s) => s.id)}
        onReorder={(from, to) => setSections(arrayMove(sections, from, to))}
        renderItem={(id) => {
          const s = sections.find((x) => x.id === id)!;
          return (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold">{SECTION_LABELS[id as SectionId]}</span>
              </div>
              <button
                onClick={() => toggleVisible(s.id)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${s.visible ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
              >
                {s.visible ? <><Eye className="h-3 w-3" /> Visível</> : <><EyeOff className="h-3 w-3" /> Oculta</>}
              </button>
            </div>
          );
        }}
      />
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

function SortableList({
  items,
  onReorder,
  renderItem,
}: {
  items: string[];
  onReorder: (from: number, to: number) => void;
  renderItem: (id: string) => React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = items.indexOf(String(active.id));
    const to = items.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onReorder(from, to);
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {items.map((id) => (
            <SortableItem key={id} id={id}>{renderItem(id)}</SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab select-none rounded-xl border border-border bg-background/60 p-3 active:cursor-grabbing"
    >
      {children}
    </div>
  );
}

function CategoriesEditor({ viewport }: { viewport: Viewport }) {
  const { state, setState, persist, saving, ready } = useEditor("categories_v" as never);
  if (!ready || !state) return <Spinner />;
  const full = state as CategoriesResponsive;
  const s = full[viewport];
  const set = <K extends keyof CategoriesViewport>(k: K, v: CategoriesViewport[K]) =>
    setState({ ...full, [viewport]: { ...s, [k]: v } } as never);
  return (
    <Card title={`Categorias — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quantidade exibida na home">
          <input type="number" min={2} max={20} className="cms-input" value={s.count} onChange={(e) => set("count", Number(e.target.value) || 0)} />
        </Field>
        <Field label="Tamanho do card">
          <select className="cms-input" value={s.card_size} onChange={(e) => set("card_size", e.target.value as CategoriesViewport["card_size"])}>
            <option value="sm">Pequeno</option>
            <option value="md">Médio</option>
            <option value="lg">Grande</option>
          </select>
        </Field>
        <Field label="Espaçamento entre cards (px)">
          <input type="number" min={0} max={40} className="cms-input" value={s.gap_px} onChange={(e) => set("gap_px", Number(e.target.value) || 0)} />
        </Field>
        <Field label="Mostrar botão “Ver todas”" full>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={s.show_view_all} onChange={(e) => set("show_view_all", e.target.checked)} />
            Exibir botão abaixo das categorias
          </label>
        </Field>
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

function FiltersEditor({ viewport }: { viewport: Viewport }) {
  const { state, setState, persist, saving, ready } = useEditor("filters_v" as never);
  if (!ready || !state) return <Spinner />;
  const full = state as FiltersResponsive;
  const s = full[viewport];
  const set = <K extends keyof FiltersViewport>(k: K, v: FiltersViewport[K]) =>
    setState({ ...full, [viewport]: { ...s, [k]: v } } as never);
  return (
    <Card title={`Filtros — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
      <p className="mb-3 text-xs text-muted-foreground">Escolha quais filtros aparecem na página /ofertas.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <FilterToggle label="Categoria" checked={s.show_category} onChange={(v) => set("show_category", v)} />
        <FilterToggle label="Loja" checked={s.show_store} onChange={(v) => set("show_store", v)} />
        <FilterToggle label="Faixa de preço" checked={s.show_price} onChange={(v) => set("show_price", v)} />
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}
function FilterToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-border bg-background/60 p-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="font-semibold">{label}</span>
    </label>
  );
}

function TypographyEditor({ viewport }: { viewport: Viewport }) {
  const { state, setState, persist, saving, ready } = useEditor("typography" as never);
  if (!ready || !state) return <Spinner />;
  const full = state as TypographyContent;
  const s = full[viewport];
  const set = <K extends keyof TypographyViewport>(k: K, v: TypographyViewport[K]) =>
    setState({ ...full, [viewport]: { ...s, [k]: v } } as never);
  return (
    <Card title={`Tipografia e espaçamento — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
      <p className="mb-3 text-xs text-muted-foreground">
        Escala global aplicada em todo o site. Rem-based utilities do Tailwind respeitam esta base.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tamanho base de fonte (px)">
          <input type="number" min={12} max={24} className="cms-input" value={s.base_px} onChange={(e) => set("base_px", Number(e.target.value) || 16)} />
        </Field>
        <Field label="Unidade base de espaçamento (px)">
          <input type="number" min={4} max={32} className="cms-input" value={s.spacing_px} onChange={(e) => set("spacing_px", Number(e.target.value) || 16)} />
        </Field>
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

function NewsletterEditor({ viewport }: { viewport: Viewport }) {
  const text = useEditor("newsletter" as never);
  const bg = useEditor("newsletter_bg" as never);
  if (!text.ready || !text.state || !bg.ready || !bg.state) return <Spinner />;
  const s = text.state as NewsletterContent;
  const b = bg.state as NewsletterBg;
  const set = (k: keyof NewsletterContent, v: string) => text.setState({ ...s, [k]: v } as never);
  const bgField = viewport === "desktop" ? "desktop_url" : "mobile_url";
  return (
    <div className="space-y-6">
      <Card title="Newsletter — Textos (compartilhados)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Título" full><input className="cms-input" value={s.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Subtítulo" full><textarea rows={2} className="cms-input" value={s.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></Field>
          <Field label="Placeholder"><input className="cms-input" value={s.placeholder} onChange={(e) => set("placeholder", e.target.value)} /></Field>
          <Field label="Texto do botão"><input className="cms-input" value={s.button_text} onChange={(e) => set("button_text", e.target.value)} /></Field>
          <Field label="Mensagem de sucesso"><input className="cms-input" value={s.success_message} onChange={(e) => set("success_message", e.target.value)} /></Field>
          <Field label="Mensagem de erro"><input className="cms-input" value={s.error_message} onChange={(e) => set("error_message", e.target.value)} /></Field>
        </div>
        <div className="mt-4"><SaveBar saving={text.saving} onSave={() => text.persist()} /></div>
      </Card>
      <Card title={`Fundo da Newsletter — ${viewport === "desktop" ? "Desktop" : "Mobile"}`}>
        <p className="mb-3 text-xs text-muted-foreground">Imagem de fundo específica para {viewport === "desktop" ? "desktop" : "mobile"}. Deixe vazio para usar o gradiente padrão.</p>
        <ImageUploader
          value={b[bgField]}
          onChange={(url) => bg.setState({ ...b, [bgField]: url } as never)}
          bucket="site-assets"
          folder={`newsletter/${viewport}`}
          aspect={viewport === "mobile" ? "square" : "wide"}
          compressToMB={1}
          helperText={viewport === "mobile" ? "Portrait/quadrado" : "16:9 / 21:9"}
        />
        <div className="mt-4"><SaveBar saving={bg.saving} onSave={() => bg.persist()} /></div>
      </Card>
    </div>
  );
}

/* ---------- Remaining shared editors (unchanged from previous version) ---------- */

function FooterEditor() {
  const { state: gen, setState: setGen, persist: saveGen, saving: g1 } = useEditor("geral" as never);
  if (!gen) return <Spinner />;
  const s = gen as GeneralContent;
  const set = (k: keyof GeneralContent, v: string) => setGen({ ...s, [k]: v } as never);
  return (
    <Card title="Rodapé">
      <p className="mb-3 text-xs text-muted-foreground">O rodapé usa os textos definidos em <b>Geral</b>. Edite abaixo:</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Descrição da empresa" full><textarea rows={3} className="cms-input" value={s.footer_description} onChange={(e) => set("footer_description", e.target.value)} /></Field>
        <Field label="Copyright" full><input className="cms-input" value={s.copyright} onChange={(e) => set("copyright", e.target.value)} /></Field>
        <Field label="E-mail"><input className="cms-input" value={s.contact_email} onChange={(e) => set("contact_email", e.target.value)} /></Field>
        <Field label="Telefone"><input className="cms-input" value={s.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} /></Field>
        <Field label="WhatsApp"><input className="cms-input" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
      </div>
      <div className="mt-4"><SaveBar saving={g1} onSave={() => saveGen()} /></div>
    </Card>
  );
}

function FooterLinksEditor() {
  const { state, setState, persist, saving, ready } = useEditor("footer" as never);
  if (!ready || !state) return <Spinner />;
  const s = state as FooterContent;
  const setColumns = (cols: FooterContent["columns"]) => setState({ ...s, columns: cols } as never);
  const addColumn = () => setColumns([...s.columns, { id: crypto.randomUUID(), title: "Nova coluna", links: [] }]);
  const removeColumn = (id: string) => setColumns(s.columns.filter((c) => c.id !== id));
  const updateColumn = (id: string, patch: Partial<FooterContent["columns"][number]>) =>
    setColumns(s.columns.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const addLink = (colId: string) =>
    updateColumn(colId, { links: [...(s.columns.find((c) => c.id === colId)?.links ?? []), { id: crypto.randomUUID(), title: "Novo link", url: "/", new_tab: false, visible: true }] });
  const updateLink = (colId: string, linkId: string, patch: Partial<FooterLink>) => {
    const col = s.columns.find((c) => c.id === colId); if (!col) return;
    updateColumn(colId, { links: col.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)) });
  };
  const removeLink = (colId: string, linkId: string) => {
    const col = s.columns.find((c) => c.id === colId); if (!col) return;
    updateColumn(colId, { links: col.links.filter((l) => l.id !== linkId) });
  };
  const move = (colId: string, linkId: string, dir: -1 | 1) => {
    const col = s.columns.find((c) => c.id === colId); if (!col) return;
    const idx = col.links.findIndex((l) => l.id === linkId); const j = idx + dir;
    if (idx < 0 || j < 0 || j >= col.links.length) return;
    const links = [...col.links]; [links[idx], links[j]] = [links[j], links[idx]];
    updateColumn(colId, { links });
  };

  return (
    <Card title="Links do rodapé">
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        <button onClick={addColumn} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:border-primary hover:text-primary">
          <Plus className="h-3.5 w-3.5" /> Coluna
        </button>
        <SaveBar saving={saving} onSave={() => persist()} />
      </div>
      <div className="space-y-4">
        {s.columns.map((col) => (
          <div key={col.id} className="rounded-xl border border-border/60 bg-background/40 p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2">
              <input className="cms-input" value={col.title} onChange={(e) => updateColumn(col.id, { title: e.target.value })} placeholder="Título da coluna" />
              <button onClick={() => addLink(col.id)} className="shrink-0 rounded-full border border-border p-2 hover:border-primary hover:text-primary" title="Adicionar link"><Plus className="h-4 w-4" /></button>
              <button onClick={() => removeColumn(col.id)} className="shrink-0 rounded-full border border-destructive/40 p-2 text-destructive hover:bg-destructive/10" title="Remover coluna"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2">
              {col.links.map((l, i) => (
                <div key={l.id} className="grid gap-2 rounded-lg border border-border/50 bg-card p-2 sm:grid-cols-[1fr_1fr_auto_auto_auto_auto]">
                  <input className="cms-input" value={l.title} onChange={(e) => updateLink(col.id, l.id, { title: e.target.value })} placeholder="Título" />
                  <input className="cms-input" value={l.url} onChange={(e) => updateLink(col.id, l.id, { url: e.target.value })} placeholder="URL" />
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={l.new_tab} onChange={(e) => updateLink(col.id, l.id, { new_tab: e.target.checked })} /> Nova aba</label>
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={l.visible} onChange={(e) => updateLink(col.id, l.id, { visible: e.target.checked })} /> Visível</label>
                  <div className="flex items-center gap-1">
                    <button onClick={() => move(col.id, l.id, -1)} disabled={i === 0} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button onClick={() => move(col.id, l.id, 1)} disabled={i === col.links.length - 1} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                  </div>
                  <button onClick={() => removeLink(col.id, l.id)} className="rounded p-1 text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function PartnersEditor() {
  const { state, setState, persist, saving, ready } = useEditor("parceiros" as never);
  if (!ready || !state) return <Spinner />;
  const list = state as Partner[];
  const setList = (v: Partner[]) => setState(v as never);
  const update = (id: string, patch: Partial<Partner>) => setList(list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const remove = (id: string) => setList(list.filter((p) => p.id !== id));
  const add = () => setList([...list, { id: crypto.randomUUID(), name: "Novo parceiro", logo_url: null, affiliate_url: "", order: list.length + 1, enabled: true }]);
  const move = (id: string, dir: -1 | 1) => {
    const sorted = [...list].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((p) => p.id === id); const j = idx + dir;
    if (j < 0 || j >= sorted.length) return;
    [sorted[idx], sorted[j]] = [sorted[j], sorted[idx]];
    setList(sorted.map((p, i) => ({ ...p, order: i + 1 })));
  };

  return (
    <Card title="Parceiros afiliados">
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        <button onClick={add} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:border-primary hover:text-primary">
          <Plus className="h-3.5 w-3.5" /> Parceiro
        </button>
        <SaveBar saving={saving} onSave={() => persist()} />
      </div>
      <div className="space-y-3">
        {[...list].sort((a, b) => a.order - b.order).map((p, i, arr) => (
          <div key={p.id} className="grid gap-3 rounded-xl border border-border/60 bg-background/40 p-3 sm:p-4 md:grid-cols-[140px_1fr]">
            <ImageUploader value={p.logo_url} onChange={(url) => update(p.id, { logo_url: url })} bucket="site-assets" folder="partners" aspect="square" compressToMB={0.3} helperText="Logo quadrada" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome"><input className="cms-input" value={p.name} onChange={(e) => update(p.id, { name: e.target.value })} /></Field>
              <Field label="URL de afiliado"><input className="cms-input" value={p.affiliate_url} onChange={(e) => update(p.id, { affiliate_url: e.target.value })} /></Field>
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={p.enabled} onChange={(e) => update(p.id, { enabled: e.target.checked })} /> Ativo</label>
                <button onClick={() => move(p.id, -1)} disabled={i === 0} className="rounded border border-border p-2 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button onClick={() => move(p.id, 1)} disabled={i === arr.length - 1} className="rounded border border-border p-2 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button onClick={() => remove(p.id)} className="ml-auto rounded border border-destructive/40 p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SocialEditor() {
  const { state, setState, persist, saving, ready } = useEditor("sociais" as never);
  if (!ready || !state) return <Spinner />;
  const s = state as SocialLinks;
  const keys = Object.keys(s) as (keyof SocialLinks)[];
  return (
    <Card title="Redes sociais">
      <div className="grid gap-3 sm:grid-cols-2">
        {keys.map((k) => (
          <div key={k} className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 p-3">
            <span className="w-24 shrink-0 text-xs font-bold capitalize">{k}</span>
            <input className="cms-input" value={s[k].url} onChange={(e) => setState({ ...s, [k]: { ...s[k], url: e.target.value } } as never)} placeholder="https://..." />
            <label className="flex shrink-0 items-center gap-1 text-xs"><input type="checkbox" checked={s[k].enabled} onChange={(e) => setState({ ...s, [k]: { ...s[k], enabled: e.target.checked } } as never)} /> Ativo</label>
          </div>
        ))}
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

function SeoEditor() {
  const { state, setState, persist, saving, ready } = useEditor("seo" as never);
  if (!ready || !state) return <Spinner />;
  const s = state as SeoContent;
  const set = (k: keyof SeoContent, v: string) => setState({ ...s, [k]: v } as never);
  return (
    <Card title="SEO">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Meta title" full><input className="cms-input" value={s.meta_title} onChange={(e) => set("meta_title", e.target.value)} /></Field>
        <Field label="Meta description" full><textarea rows={2} className="cms-input" value={s.meta_description} onChange={(e) => set("meta_description", e.target.value)} /></Field>
        <Field label="Keywords" full><input className="cms-input" value={s.keywords} onChange={(e) => set("keywords", e.target.value)} /></Field>
        <Field label="Autor"><input className="cms-input" value={s.author} onChange={(e) => set("author", e.target.value)} /></Field>
        <Field label="URL canônica"><input className="cms-input" value={s.canonical_url} onChange={(e) => set("canonical_url", e.target.value)} /></Field>
        <Field label="Robots"><input className="cms-input" value={s.robots} onChange={(e) => set("robots", e.target.value)} placeholder="index,follow" /></Field>
        <Field label="OG title"><input className="cms-input" value={s.og_title} onChange={(e) => set("og_title", e.target.value)} /></Field>
        <Field label="OG description"><input className="cms-input" value={s.og_description} onChange={(e) => set("og_description", e.target.value)} /></Field>
        <Field label="Twitter title"><input className="cms-input" value={s.twitter_title} onChange={(e) => set("twitter_title", e.target.value)} /></Field>
        <Field label="Twitter description"><input className="cms-input" value={s.twitter_description} onChange={(e) => set("twitter_description", e.target.value)} /></Field>
      </div>
      <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
    </Card>
  );
}

function AuthEditor() {
  const { state, setState, persist, saving, ready } = useEditor("auth" as never);
  if (!ready || !state) return <Spinner />;
  const s = state as AuthContent;
  const set = <K extends keyof AuthContent>(k: K, v: AuthContent[K]) =>
    setState({ ...s, [k]: v } as never);
  return (
    <div className="space-y-6">
      <Card title="Identidade visual">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Logo (opcional — usa o logo do site se vazio)" full>
            <ImageUploader
              value={s.logo_url}
              onChange={(url) => set("logo_url", url)}
              bucket="site-assets"
              folder="auth"
              aspect="square"
              compressToMB={0.3}
              helperText="PNG/SVG quadrado, fundo transparente de preferência"
            />
          </Field>
          <Field label="Nome da marca" full>
            <input className="cms-input" value={s.brand_name} onChange={(e) => set("brand_name", e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="Textos da página de login">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Título — Entrar"><input className="cms-input" value={s.signin_title} onChange={(e) => set("signin_title", e.target.value)} /></Field>
          <Field label="Título — Criar conta"><input className="cms-input" value={s.signup_title} onChange={(e) => set("signup_title", e.target.value)} /></Field>
          <Field label="Subtítulo — Entrar" full><textarea rows={2} className="cms-input" value={s.signin_subtitle} onChange={(e) => set("signin_subtitle", e.target.value)} /></Field>
          <Field label="Subtítulo — Criar conta" full><textarea rows={2} className="cms-input" value={s.signup_subtitle} onChange={(e) => set("signup_subtitle", e.target.value)} /></Field>
          <Field label="Texto do botão Google"><input className="cms-input" value={s.google_button_text} onChange={(e) => set("google_button_text", e.target.value)} /></Field>
          <Field label="Texto do divisor"><input className="cms-input" value={s.divider_text} onChange={(e) => set("divider_text", e.target.value)} /></Field>
          <Field label="Placeholder de e-mail"><input className="cms-input" value={s.email_placeholder} onChange={(e) => set("email_placeholder", e.target.value)} /></Field>
          <Field label="Placeholder de senha"><input className="cms-input" value={s.password_placeholder} onChange={(e) => set("password_placeholder", e.target.value)} /></Field>
          <Field label="Botão Entrar"><input className="cms-input" value={s.signin_button_text} onChange={(e) => set("signin_button_text", e.target.value)} /></Field>
          <Field label="Botão Criar conta"><input className="cms-input" value={s.signup_button_text} onChange={(e) => set("signup_button_text", e.target.value)} /></Field>
          <Field label="Link — ir para Criar conta" full><input className="cms-input" value={s.switch_to_signup_text} onChange={(e) => set("switch_to_signup_text", e.target.value)} /></Field>
          <Field label="Link — voltar para Entrar" full><input className="cms-input" value={s.switch_to_signin_text} onChange={(e) => set("switch_to_signin_text", e.target.value)} /></Field>
        </div>
        <div className="mt-4"><SaveBar saving={saving} onSave={() => persist()} /></div>
      </Card>
    </div>
  );
}
