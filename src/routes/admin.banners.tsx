import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, X, Loader2, Monitor, Smartphone,
  RefreshCw, Crop, Maximize2, ZoomIn, ZoomOut, RotateCcw, Move, ImagePlus, Zap,
  Copy, ClipboardPaste, ArrowUp, ArrowDown, Undo2, Redo2, Grid3x3, Download, AlertTriangle,
} from "lucide-react";
import {
  ACCEPTED_MIME, compressImage, removeImage, uploadImage, validateImageFile,
} from "@/lib/upload";

export const Route = createFileRoute("/admin/banners")({
  component: AdminBanners,
});

type Device = "desktop" | "mobile";

type Row = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string | null;
  mobile_image_url: string | null;
  button_text: string | null;
  button_link: string | null;
  priority: number;
  active: boolean;
  device: Device;
  focal_x: number;
  focal_y: number;
  zoom: number;
};

type ClipboardSettings = {
  title: string | null; subtitle: string | null;
  button_text: string | null; button_link: string | null;
  focal_x: number; focal_y: number; zoom: number;
};

function AdminBanners() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery<Row[]>({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banners").select("*").order("priority", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const [editing, setEditing] = useState<Partial<Row> | null>(null);
  const [clipboard, setClipboard] = useState<ClipboardSettings | null>(null);
  const defaultOverlay = { desktop: { opacity: 0.94, coverage: 76, direction: "left" }, mobile: { opacity: 0.82, coverage: 62, direction: "bottom" } };
  const { data: savedOverlay } = useQuery({ queryKey: ["hero-overlay-settings"], queryFn: async () => { const { data, error } = await supabase.from("settings").select("value").eq("key", "hero").maybeSingle(); if (error) throw error; return (((data?.value as Record<string, unknown> | null)?.overlay ?? defaultOverlay) as typeof defaultOverlay); } });
  const [overlayDraft, setOverlayDraft] = useState(defaultOverlay);
  useEffect(() => { if (savedOverlay) setOverlayDraft({ desktop: { ...defaultOverlay.desktop, ...savedOverlay.desktop }, mobile: { ...defaultOverlay.mobile, ...savedOverlay.mobile } }); }, [savedOverlay]);
  const { data: savedButtonEnabled } = useQuery({
    queryKey: ["hero-button-enabled"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("value").eq("key", "hero").maybeSingle();
      if (error) throw error;
      return (data?.value as Record<string, unknown> | null)?.show_button !== false;
    },
  });
  const [buttonEnabledDraft, setButtonEnabledDraft] = useState(true);
  useEffect(() => { if (savedButtonEnabled !== undefined) setButtonEnabledDraft(savedButtonEnabled); }, [savedButtonEnabled]);
  const [savingButtonEnabled, setSavingButtonEnabled] = useState(false);
  const saveButtonEnabled = async () => {
    setSavingButtonEnabled(true);
    const { data: current, error: readError } = await supabase.from("settings").select("value").eq("key", "hero").maybeSingle();
    if (readError) { setSavingButtonEnabled(false); return toast.error(`Não foi possível carregar as configurações: ${readError.message}`); }
    const currentValue = (current?.value ?? {}) as Record<string, unknown>;
    const { error } = await supabase.from("settings").upsert({ key: "hero", value: { ...currentValue, show_button: buttonEnabledDraft } }, { onConflict: "key" });
    setSavingButtonEnabled(false);
    if (error) return toast.error(`Não foi possível salvar a visibilidade do botão: ${error.message}`);
    await qc.invalidateQueries({ queryKey: ["hero-display-settings"] });
    await qc.invalidateQueries({ queryKey: ["hero-button-enabled"] });
    toast.success(buttonEnabledDraft ? "Botão do banner ativado!" : "Botão do banner ocultado!");
  };

  const [savingOverlay, setSavingOverlay] = useState(false);
  const saveOverlay = async () => { setSavingOverlay(true); const { data: current, error: readError } = await supabase.from("settings").select("value").eq("key", "hero").maybeSingle(); if (readError) { setSavingOverlay(false); return toast.error(`Não foi possível carregar as configurações: ${readError.message}`); } const currentValue = (current?.value ?? {}) as Record<string, unknown>; const { error } = await supabase.from("settings").upsert({ key: "hero", value: { ...currentValue, overlay: overlayDraft } }, { onConflict: "key" }); setSavingOverlay(false); if (error) return toast.error(`Não foi possível salvar o degradê: ${error.message}`); await qc.invalidateQueries({ queryKey: ["hero-overlay-settings"] }); toast.success("Efeito do banner atualizado!"); };

  const desktopRows = rows.filter((r) => r.device === "desktop");
  const mobileRows = rows.filter((r) => r.device === "mobile");

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-banners"] });
    qc.invalidateQueries({ queryKey: ["banners"] });
  };

  return (
    <div>
      <div>
        <h1 className="text-3xl font-black">Banners do Hero</h1>
        <p className="text-sm text-muted-foreground">
          Editor profissional com reposicionamento, área segura, grid, undo/redo e pré-visualização em tempo real.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card/50 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black">Botão do banner principal</h2>
            <p className="mt-1 text-sm text-muted-foreground">Você pode ocultar ou mostrar o botão sem apagar o texto nem o link configurados no banner.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={buttonEnabledDraft} onChange={(e) => setButtonEnabledDraft(e.target.checked)} />
              {buttonEnabledDraft ? "Botão ativado" : "Botão oculto"}
            </label>
            <button onClick={saveButtonEnabled} disabled={savingButtonEnabled} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
              {savingButtonEnabled ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card/50 p-4 sm:p-6">
        <div className="mb-4"><h2 className="text-xl font-black">Efeito de degradê dos banners</h2><p className="text-sm text-muted-foreground">Ajuste a intensidade, o alcance e a direção do brilho branco. Desktop e Mobile têm configurações independentes.</p></div>
        <div className="grid gap-5 lg:grid-cols-2">
          {(["desktop", "mobile"] as const).map((device) => {
            const cfg = overlayDraft[device];
            const previewBanner = (device === "desktop" ? desktopRows : mobileRows).find((r) => r.active);
            const previewSrc = device === "mobile"
              ? (previewBanner?.mobile_image_url ?? previewBanner?.image_url ?? "")
              : (previewBanner?.image_url ?? "");
            return (
              <div key={device} className="rounded-xl border border-border p-4">
                <h3 className="mb-3 font-bold">{device === "desktop" ? "Banner Desktop" : "Banner Mobile"}</h3>
                <L label={`Intensidade do branco · ${Math.round(cfg.opacity * 100)}%`}>
                  <input type="range" min="0" max="100" value={Math.round(cfg.opacity * 100)}
                    onChange={(e) => setOverlayDraft((p) => ({ ...p, [device]: { ...p[device], opacity: Number(e.target.value) / 100 } }))} />
                </L>
                <div className="mt-3">
                  <L label={`Alcance do degradê · ${cfg.coverage}%`}>
                    <input type="range" min="20" max="100" value={cfg.coverage}
                      onChange={(e) => setOverlayDraft((p) => ({ ...p, [device]: { ...p[device], coverage: Number(e.target.value) } }))} />
                  </L>
                </div>
                <div className="mt-3">
                  <L label="Direção do efeito">
                    <select className="input" value={cfg.direction}
                      onChange={(e) => setOverlayDraft((p) => ({ ...p, [device]: { ...p[device], direction: e.target.value } }))}>
                      {(device === "desktop"
                        ? [{ v: "left", t: "Da esquerda para a direita" }, { v: "right", t: "Da direita para a esquerda" }]
                        : [{ v: "bottom", t: "De baixo para cima" }, { v: "top", t: "De cima para baixo" }]
                      ).map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
                    </select>
                  </L>
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Prévia ao vivo — atualiza enquanto você ajusta</p>
                  <OverlaySettingsPreview device={device} config={cfg} src={previewSrc}
                    title={previewBanner?.title ?? "Título do banner"}
                    subtitle={previewBanner?.subtitle ?? "O texto aparecerá nesta área"} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">O efeito fica ativado por padrão. Intensidade 0% deixa o degradê invisível.</p><button onClick={saveOverlay} disabled={savingOverlay} className="rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground disabled:opacity-60">{savingOverlay ? "Salvando…" : "Salvar efeito dos banners"}</button></div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/50 p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-black">Botão do banner principal</h2>
          <p className="text-sm text-muted-foreground">Controle se o botão configurado nos banners aparece na página inicial. O título, subtítulo e selo Destaque continuam visíveis.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs font-bold ${buttonEnabledDraft ? "text-primary" : "text-muted-foreground"}`}>{buttonEnabledDraft ? "Visível" : "Oculto"}</span>
          <button type="button" role="switch" aria-checked={buttonEnabledDraft} onClick={() => setButtonEnabledDraft((v) => !v)} className={`relative h-7 w-12 rounded-full transition ${buttonEnabledDraft ? "bg-primary" : "bg-muted"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${buttonEnabledDraft ? "left-6" : "left-1"}`} />
          </button>
          <button onClick={saveButtonEnabled} disabled={savingButtonEnabled || savedButtonEnabled === undefined} className="rounded-full bg-primary px-4 py-2 text-sm font-black text-primary-foreground disabled:opacity-60">{savingButtonEnabled ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
      <Section
        title="Banner Desktop" subtitle="Proporção 16:9 · Recomendado 1920×820"
        icon={<Monitor className="h-5 w-5" />} rows={desktopRows} allRows={rows} device="desktop"
        clipboard={clipboard} setClipboard={setClipboard}
        onNew={() => setEditing({ active: true, priority: 0, device: "desktop", focal_x: 0.5, focal_y: 0.5, zoom: 1 })}
        onEdit={(r) => setEditing(r)} onChanged={invalidate}
      />
      <Section
        title="Banner Mobile" subtitle="Proporção 1:1 · Recomendado 1000×1000"
        icon={<Smartphone className="h-5 w-5" />} rows={mobileRows} allRows={rows} device="mobile"
        clipboard={clipboard} setClipboard={setClipboard}
        onNew={() => setEditing({ active: true, priority: 0, device: "mobile", focal_x: 0.5, focal_y: 0.5, zoom: 1 })}
        onEdit={(r) => setEditing(r)} onChanged={invalidate}
      />

      {editing && (
        <Editor initial={editing} clipboard={clipboard} setClipboard={setClipboard}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); invalidate(); }} />
      )}
    </div>
  );
}

function Section({
  title, subtitle, icon, rows, allRows, device, onNew, onEdit, onChanged, clipboard, setClipboard,
}: {
  title: string; subtitle: string; icon: React.ReactNode; rows: Row[]; allRows: Row[]; device: Device;
  onNew: () => void; onEdit: (r: Row) => void; onChanged: () => void;
  clipboard: ClipboardSettings | null; setClipboard: (c: ClipboardSettings | null) => void;
}) {
  const del = async (id: string) => {
    if (!confirm("Remover este banner?")) return;
    const { error } = await supabase.from("banners").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    onChanged();
  };
  const toggleActive = async (r: Row) => {
    const { error } = await supabase.from("banners").update({ active: !r.active }).eq("id", r.id);
    if (error) return toast.error(error.message);
    onChanged();
  };
  const duplicate = async (r: Row) => {
    const payload = {
      title: r.title, subtitle: r.subtitle,
      image_url: r.image_url, mobile_image_url: r.mobile_image_url,
      button_text: r.button_text, button_link: r.button_link,
      priority: r.priority, active: false, device: r.device,
      focal_x: r.focal_x, focal_y: r.focal_y, zoom: r.zoom,
    };
    const { error } = await supabase.from("banners").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Banner duplicado (inativo)");
    onChanged();
  };
  const move = async (r: Row, dir: 1 | -1) => {
    const sorted = [...rows].sort((a, b) => b.priority - a.priority);
    const idx = sorted.findIndex((x) => x.id === r.id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    const a = r.priority, b = swap.priority;
    const p1 = a === b ? a + (dir === -1 ? 1 : -1) : b;
    const p2 = a === b ? a : a;
    const { error: e1 } = await supabase.from("banners").update({ priority: p1 }).eq("id", r.id);
    const { error: e2 } = await supabase.from("banners").update({ priority: p2 }).eq("id", swap.id);
    if (e1 || e2) return toast.error((e1 ?? e2)!.message);
    onChanged();
  };
  const copySettings = (r: Row) => {
    setClipboard({
      title: r.title, subtitle: r.subtitle,
      button_text: r.button_text, button_link: r.button_link,
      focal_x: r.focal_x, focal_y: r.focal_y, zoom: r.zoom,
    });
    toast.success("Configurações copiadas");
  };
  const pasteSettings = async (r: Row) => {
    if (!clipboard) return;
    const { error } = await supabase.from("banners").update({
      title: clipboard.title, subtitle: clipboard.subtitle,
      button_text: clipboard.button_text, button_link: clipboard.button_link,
      focal_x: clipboard.focal_x, focal_y: clipboard.focal_y, zoom: clipboard.zoom,
    }).eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Configurações coladas");
    onChanged();
  };

  const aspect = device === "desktop" ? "aspect-[16/9]" : "aspect-square";

  return (
    <div className="mt-8 rounded-2xl border border-border bg-card/40 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">{icon}</div>
          <div>
            <h2 className="text-xl font-black">{title}</h2>
            <p className="text-xs text-muted-foreground">{subtitle} · {rows.length} {rows.length === 1 ? "banner" : "banners"}</p>
          </div>
        </div>
        <button onClick={onNew} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-black text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4" /> Novo banner
        </button>
      </div>

      {rows.length === 0 ? (
        <div className={`mt-4 grid ${aspect} place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground`}>
          Nenhum banner cadastrado. Clique em "Novo banner".
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 ${device === "desktop" ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {rows.map((r, idx) => {
            const img = device === "mobile" ? (r.mobile_image_url ?? r.image_url) : r.image_url;
            return (
              <div key={r.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                {img ? (
                  <div className={`${aspect} relative w-full overflow-hidden`}>
                    <img src={img} alt="" className="h-full w-full object-cover"
                      style={{
                        objectPosition: `${(r.focal_x ?? 0.5) * 100}% ${(r.focal_y ?? 0.5) * 100}%`,
                        transform: (r.zoom ?? 1) > 1 ? `scale(${r.zoom})` : undefined,
                        transformOrigin: `${(r.focal_x ?? 0.5) * 100}% ${(r.focal_y ?? 0.5) * 100}%`,
                      }} />
                  </div>
                ) : (
                  <div className={`${aspect} grid w-full place-items-center bg-muted text-xs text-muted-foreground`}>Sem imagem</div>
                )}
                <div className="p-3">
                  <p className="truncate text-sm font-black">{r.title || "Sem título"}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{r.subtitle}</p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <button onClick={() => toggleActive(r)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {r.active ? "Ativo" : "Inativo"}
                    </button>
                    <span className="text-muted-foreground">Prio: {r.priority}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <IconBtn label="Mover para cima" onClick={() => move(r, -1)} disabled={idx === 0}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label="Mover para baixo" onClick={() => move(r, 1)} disabled={idx === rows.length - 1}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label="Duplicar" onClick={() => duplicate(r)}><Copy className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label="Copiar configurações" onClick={() => copySettings(r)}><ClipboardPaste className="h-3.5 w-3.5 rotate-180" /></IconBtn>
                    <IconBtn label="Colar configurações" onClick={() => pasteSettings(r)} disabled={!clipboard}><ClipboardPaste className="h-3.5 w-3.5" /></IconBtn>
                    <div className="mx-0.5 h-4 w-px bg-border" />
                    <IconBtn label="Editar" onClick={() => onEdit(r)}><Pencil className="h-3.5 w-3.5" /></IconBtn>
                    <IconBtn label="Remover" onClick={() => del(r.id)} tone="danger"><Trash2 className="h-3.5 w-3.5" /></IconBtn>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function IconBtn({ children, onClick, label, disabled, tone }: {
  children: React.ReactNode; onClick: () => void; label: string; disabled?: boolean;
  tone?: "danger";
}) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-7 w-7 place-items-center rounded-lg border border-border transition ${
        tone === "danger" ? "text-destructive hover:bg-destructive/10" : "hover:bg-muted"
      } disabled:opacity-40 disabled:cursor-not-allowed`}>
      {children}
    </button>
  );
}

/* ---------------- Editor ---------------- */

type Fields = {
  id?: string;
  title: string; subtitle: string;
  image_url: string; mobile_image_url: string;
  button_text: string; button_link: string;
  priority: number; active: boolean;
  device: Device;
  focal_x: number; focal_y: number; zoom: number;
};

type Crop = { fx: number; fy: number; zoom: number };

function Editor({ initial, clipboard, setClipboard, onClose, onSaved }: {
  initial: Partial<Row>; clipboard: ClipboardSettings | null;
  setClipboard: (c: ClipboardSettings | null) => void;
  onClose: () => void; onSaved: () => void;
}) {
  const device: Device = (initial.device as Device) ?? "desktop";
  const isMobile = device === "mobile";

  const [f, setF] = useState<Fields>({
    id: initial.id,
    title: initial.title ?? "",
    subtitle: initial.subtitle ?? "",
    image_url: initial.image_url ?? "",
    mobile_image_url: initial.mobile_image_url ?? "",
    button_text: initial.button_text ?? "",
    button_link: initial.button_link ?? "",
    priority: initial.priority ?? 0,
    active: initial.active ?? true,
    device,
    focal_x: initial.focal_x ?? 0.5,
    focal_y: initial.focal_y ?? 0.5,
    zoom: initial.zoom ?? 1,
  });
  const [saving, setSaving] = useState(false);
  const [showSafe, setShowSafe] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [fullPreview, setFullPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Undo/redo history for crop (fx, fy, zoom)
  const [history, setHistory] = useState<Crop[]>([{ fx: f.focal_x, fy: f.focal_y, zoom: f.zoom }]);
  const [hIdx, setHIdx] = useState(0);
  const pushHistory = useCallback((c: Crop) => {
    setHistory((h) => {
      const trimmed = h.slice(0, hIdx + 1);
      const last = trimmed[trimmed.length - 1];
      if (last && last.fx === c.fx && last.fy === c.fy && last.zoom === c.zoom) return trimmed;
      const next = [...trimmed, c].slice(-50);
      setHIdx(next.length - 1);
      return next;
    });
  }, [hIdx]);
  const undo = () => {
    if (hIdx <= 0) return;
    const c = history[hIdx - 1];
    setHIdx(hIdx - 1);
    setF((p) => ({ ...p, focal_x: c.fx, focal_y: c.fy, zoom: c.zoom }));
  };
  const redo = () => {
    if (hIdx >= history.length - 1) return;
    const c = history[hIdx + 1];
    setHIdx(hIdx + 1);
    setF((p) => ({ ...p, focal_x: c.fx, focal_y: c.fy, zoom: c.zoom }));
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const currentImage = isMobile ? f.mobile_image_url : f.image_url;

  const uploadFile = async (file: File) => {
    const err = validateImageFile(file, 5);
    if (err) return toast.error(err);
    setUploading(true);
    try {
      const processed = await compressImage(file, { maxSizeMB: 1.5, convertToWebP: true });
      const previous = currentImage;
      const { url } = await uploadImage({ file: processed, bucket: "site-assets", folder: "banner" });
      // Preserve crop, title, subtitle, button, etc. Only swap the image URL.
      setF((prev) => isMobile ? { ...prev, mobile_image_url: url } : { ...prev, image_url: url });
      if (previous) removeImage("site-assets", previous).catch(() => void 0);
      toast.success("Imagem substituída · configurações preservadas");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no upload");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearImage = () => {
    const previous = currentImage;
    setF((prev) => isMobile ? { ...prev, mobile_image_url: "" } : { ...prev, image_url: "" });
    if (previous) removeImage("site-assets", previous).catch(() => void 0);
    toast.success("Imagem removida");
  };

  const applyCrop = (fx: number, fy: number, zoom: number, commit = true) => {
    setF((prev) => ({ ...prev, focal_x: fx, focal_y: fy, zoom }));
    if (commit) pushHistory({ fx, fy, zoom });
  };

  const resetCrop = () => applyCrop(0.5, 0.5, 1);
  const fitImage = () => applyCrop(0.5, 0.5, 1);
  const fillImage = () => applyCrop(f.focal_x, f.focal_y, 1.4);

  // Autosave crop for existing banners (debounced)
  const initialCropKey = useRef(`${initial.focal_x ?? 0.5}|${initial.focal_y ?? 0.5}|${initial.zoom ?? 1}`);
  useEffect(() => {
    if (!f.id) return;
    const key = `${f.focal_x}|${f.focal_y}|${f.zoom}`;
    if (key === initialCropKey.current) return;
    const t = setTimeout(async () => {
      const { error } = await supabase.from("banners").update({
        focal_x: Number(f.focal_x), focal_y: Number(f.focal_y), zoom: Number(f.zoom),
      }).eq("id", f.id!);
      if (!error) initialCropKey.current = key;
    }, 700);
    return () => clearTimeout(t);
  }, [f.id, f.focal_x, f.focal_y, f.zoom]);

  const copyThis = () => {
    setClipboard({
      title: f.title || null, subtitle: f.subtitle || null,
      button_text: f.button_text || null, button_link: f.button_link || null,
      focal_x: f.focal_x, focal_y: f.focal_y, zoom: f.zoom,
    });
    toast.success("Configurações copiadas");
  };
  const pasteThis = () => {
    if (!clipboard) return;
    setF((p) => ({
      ...p,
      title: clipboard.title ?? "", subtitle: clipboard.subtitle ?? "",
      button_text: clipboard.button_text ?? "", button_link: clipboard.button_link ?? "",
      focal_x: clipboard.focal_x, focal_y: clipboard.focal_y, zoom: clipboard.zoom,
    }));
    pushHistory({ fx: clipboard.focal_x, fy: clipboard.focal_y, zoom: clipboard.zoom });
    toast.success("Configurações coladas");
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      title: f.title || null,
      subtitle: f.subtitle || null,
      image_url: f.image_url || null,
      mobile_image_url: f.mobile_image_url || null,
      button_text: f.button_text || null,
      button_link: f.button_link || null,
      priority: Number(f.priority),
      active: f.active,
      device: f.device,
      focal_x: Number(f.focal_x),
      focal_y: Number(f.focal_y),
      zoom: Number(f.zoom),
    };
    const q = f.id
      ? supabase.from("banners").update(payload).eq("id", f.id)
      : supabase.from("banners").insert(payload);
    const { error } = await q;
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Salvo");
    onSaved();
  };

  // Visibility warning heuristic: if focal falls inside the safe-area region with high zoom,
  // subject may be occluded by the text overlay.
  const focalInsideSafeArea = isMobile ? f.focal_y > 0.58 : f.focal_x < 0.55;
  const warnOverlap = !!currentImage && focalInsideSafeArea && f.zoom >= 1.2;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-2 sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-card">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-4">
          <div>
            <h2 className="text-xl font-black">{f.id ? "Editar" : "Novo"} banner {isMobile ? "Mobile" : "Desktop"}</h2>
            <p className="text-xs text-muted-foreground">
              {isMobile ? "1:1 · 1000×1000" : "16:9 · 1920×820"} · Arraste a imagem, use pinça ou scroll para zoom.
            </p>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {/* Left: Editor Canvas + Live previews */}
          <div className="flex flex-col gap-3">
            <input ref={fileInputRef} type="file" accept={ACCEPTED_MIME.join(",")} className="hidden"
              onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadFile(file); }} />

            {currentImage ? (
              <>
                <CropCanvas
                  src={currentImage} device={device}
                  fx={f.focal_x} fy={f.focal_y} zoom={f.zoom}
                  onChange={(fx, fy, zoom, commit) => applyCrop(fx, fy, zoom, commit)}
                  showSafe={showSafe} showGrid={showGrid}
                  fields={{ title: f.title, subtitle: f.subtitle, button_text: f.button_text }}
                />

                {/* Image action toolbar */}
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                    className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-black text-primary-foreground shadow-glow disabled:opacity-60">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    Substituir
                  </button>
                  <button onClick={clearImage} className="flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-2 text-xs font-black text-destructive hover:bg-destructive/20">
                    <Trash2 className="h-3.5 w-3.5" /> Remover
                  </button>
                  <button onClick={() => setFullPreview(true)} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-black hover:bg-muted">
                    <Maximize2 className="h-3.5 w-3.5" /> Pré-visualizar
                  </button>
                  <a href={currentImage} target="_blank" rel="noreferrer" download
                    className="flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-black hover:bg-muted">
                    <Download className="h-3.5 w-3.5" /> Original
                  </a>
                </div>

                {/* Crop toolbar */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/20 p-2">
                  <IconBtn label="Desfazer (Ctrl+Z)" onClick={undo} disabled={hIdx <= 0}><Undo2 className="h-3.5 w-3.5" /></IconBtn>
                  <IconBtn label="Refazer (Ctrl+Y)" onClick={redo} disabled={hIdx >= history.length - 1}><Redo2 className="h-3.5 w-3.5" /></IconBtn>
                  <div className="h-5 w-px bg-border" />
                  <button onClick={() => applyCrop(f.focal_x, f.focal_y, Math.max(1, +(f.zoom - 0.1).toFixed(2)))}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-border hover:bg-muted" aria-label="Diminuir zoom"><ZoomOut className="h-3.5 w-3.5" /></button>
                  <input type="range" min={1} max={3} step={0.01} value={f.zoom}
                    onChange={(e) => setF((p) => ({ ...p, zoom: Number(e.target.value) }))}
                    onPointerUp={() => pushHistory({ fx: f.focal_x, fy: f.focal_y, zoom: f.zoom })}
                    className="h-1 flex-1 min-w-[80px] max-w-[160px] cursor-pointer accent-primary" />
                  <button onClick={() => applyCrop(f.focal_x, f.focal_y, Math.min(3, +(f.zoom + 0.1).toFixed(2)))}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-border hover:bg-muted" aria-label="Aumentar zoom"><ZoomIn className="h-3.5 w-3.5" /></button>
                  <span className="text-[10px] font-bold text-muted-foreground tabular-nums">{f.zoom.toFixed(2)}×</span>
                  <div className="h-5 w-px bg-border" />
                  <button onClick={fitImage} className="rounded-full border border-border px-2.5 py-1 text-[11px] font-bold hover:bg-muted">Encaixar</button>
                  <button onClick={fillImage} className="rounded-full border border-border px-2.5 py-1 text-[11px] font-bold hover:bg-muted">Preencher</button>
                  <button onClick={resetCrop} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-bold hover:bg-muted">
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                </div>

                {/* Overlay toggles */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                  <label className="flex items-center gap-2 text-muted-foreground">
                    <input type="checkbox" checked={showSafe} onChange={(e) => setShowSafe(e.target.checked)} className="accent-primary" />
                    <Crop className="h-3.5 w-3.5" /> Área segura
                  </label>
                  <label className="flex items-center gap-2 text-muted-foreground">
                    <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} className="accent-primary" />
                    <Grid3x3 className="h-3.5 w-3.5" /> Grid
                  </label>
                  <button onClick={copyThis} className="ml-auto flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] hover:bg-muted">
                    <Copy className="h-3 w-3" /> Copiar
                  </button>
                  <button onClick={pasteThis} disabled={!clipboard} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] hover:bg-muted disabled:opacity-40">
                    <ClipboardPaste className="h-3 w-3" /> Colar
                  </button>
                </div>

                {warnOverlap && (
                  <div className="flex items-start gap-2 rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-2.5 text-xs text-yellow-500">
                    <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                    <span>Conteúdo importante pode ficar coberto pelo texto do site. Ajuste o foco ou reduza o zoom.</span>
                  </div>
                )}

                {/* Live previews */}
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Pré-visualização ao vivo</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <MiniPreview label="Desktop 16:9" device="desktop" src={currentImage} f={f} />
                    <MiniPreview label="Mobile 1:1" device="mobile" src={currentImage} f={f} />
                  </div>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    Este banner será exibido apenas em {isMobile ? "dispositivos móveis" : "telas desktop"}. A prévia do outro modo é ilustrativa.
                  </p>
                </div>
              </>
            ) : (
              <label className={`grid ${device === "desktop" ? "aspect-[16/9]" : "aspect-square"} w-full cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-border bg-muted/20 p-6 text-center hover:border-primary/60`}>
                <input type="file" accept={ACCEPTED_MIME.join(",")} className="hidden"
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadFile(file); }} />
                {uploading ? (
                  <div className="flex flex-col items-center gap-2"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="text-sm font-bold">Enviando…</span></div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="rounded-full bg-primary/10 p-3"><ImagePlus className="h-6 w-6 text-primary" /></div>
                    <div className="text-sm font-bold">Clique ou arraste uma imagem</div>
                    <div className="text-xs text-muted-foreground">PNG, JPG, WEBP · até 5MB</div>
                  </div>
                )}
              </label>
            )}
          </div>

          {/* Right: Fields */}
          <div className="flex flex-col gap-3">
            <L label="Título"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></L>
            <L label="Subtítulo"><textarea className="input min-h-[70px] resize-y" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></L>
            <div className="grid grid-cols-2 gap-3">
              <L label="Texto do botão"><input className="input" value={f.button_text} onChange={(e) => setF({ ...f, button_text: e.target.value })} /></L>
              <L label="Link do botão"><input className="input" value={f.button_link} onChange={(e) => setF({ ...f, button_link: e.target.value })} placeholder="/ofertas" /></L>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <L label="Prioridade"><input type="number" className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: Number(e.target.value) })} /></L>
              <label className="flex items-end gap-2 text-sm">
                <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Ativo
              </label>
            </div>
            <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
              <p className="mb-1 flex items-center gap-1.5 font-bold text-foreground"><Move className="h-3.5 w-3.5" /> Reposicionamento</p>
              <p>Arraste a imagem no editor à esquerda para escolher qual parte fica visível. Use pinça, scroll (Ctrl/⌘) ou o slider para zoom. Trocar a imagem <b>não apaga</b> título, subtítulo, botão, prioridade, status ou o crop. Alterações de posição são <b>salvas automaticamente</b>.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border p-4">
          <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold">Cancelar</button>
          <button onClick={save} disabled={saving || !currentImage}
            className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar banner
          </button>
        </div>
        <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:hsl(var(--primary))}`}</style>
      </div>

      {fullPreview && currentImage && (
        <FullPreview src={currentImage} device={device} f={f} onClose={() => setFullPreview(false)} />
      )}
    </div>
  );
}

/* ---------------- Crop Canvas ---------------- */

function CropCanvas({
  src, device, fx, fy, zoom, onChange, showSafe, showGrid, fields,
}: {
  src: string; device: Device;
  fx: number; fy: number; zoom: number;
  onChange: (fx: number, fy: number, zoom: number, commit: boolean) => void;
  showSafe: boolean; showGrid: boolean;
  fields: { title: string; subtitle: string; button_text: string };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const state = useRef({ fx, fy, startX: 0, startY: 0, w: 0, h: 0 });
  useEffect(() => { state.current.fx = fx; state.current.fy = fy; }, [fx, fy]);

  // Multi-pointer (pinch) tracking
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);

  const onDown = (e: React.PointerEvent) => {
    if (!ref.current) return;
    ref.current.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStart.current = { dist, zoom };
      setDragging(false);
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    state.current = { fx, fy, startX: e.clientX, startY: e.clientY, w: rect.width, h: rect.height };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nz = clamp(+(pinchStart.current.zoom * (dist / pinchStart.current.dist)).toFixed(2), 1, 3);
      onChange(fx, fy, nz, false);
      return;
    }
    if (!dragging) return;
    const { fx: sfx, fy: sfy, startX, startY, w, h } = state.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const nfx = clamp(sfx - dx / (w * Math.max(1, zoom)), 0, 1);
    const nfy = clamp(sfy - dy / (h * Math.max(1, zoom)), 0, 1);
    onChange(nfx, nfy, zoom, false);
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (dragging || pinchStart.current === null) onChange(fx, fy, zoom, true);
    setDragging(false);
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey) return;
    e.preventDefault();
    const nz = clamp(+(zoom - e.deltaY / 600).toFixed(2), 1, 3);
    onChange(fx, fy, nz, true);
  };

  return (
    <div
      ref={ref}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={onWheel}
      style={{ touchAction: "none" }}
      className={`relative w-full overflow-hidden rounded-2xl border border-border bg-black select-none ${device === "desktop" ? "aspect-[16/9]" : "aspect-square"} ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
    >
      <img
        src={src} alt="" draggable={false}
        className="absolute inset-0 h-full w-full object-cover pointer-events-none"
        style={{
          objectPosition: `${fx * 100}% ${fy * 100}%`,
          transform: zoom > 1 ? `scale(${zoom})` : undefined,
          transformOrigin: `${fx * 100}% ${fy * 100}%`,
        }}
      />
      {showGrid && <GridOverlay />}
      {showSafe && <SafeAreaOverlay device={device} fields={fields} />}
      <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
        <Move className="h-3 w-3" /> arraste · pinça · Ctrl+scroll
      </div>
    </div>
  );
}

function GridOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
      <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
      <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
      <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
    </div>
  );
}

function SafeAreaOverlay({ device, fields }: { device: Device; fields: { title: string; subtitle: string; button_text: string } }) {
  if (device === "mobile") {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-background via-background/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[42%] border-t-2 border-dashed border-primary/60" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-1.5 p-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/25 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-primary ring-1 ring-primary/50">
            <Zap className="h-3 w-3" /> Destaque
          </span>
          <div className="text-base font-black text-foreground line-clamp-1">{fields.title || "Título"}</div>
          <div className="text-xs text-muted-foreground line-clamp-1">{fields.subtitle || "Subtítulo"}</div>
          <div className="mt-1 rounded-full bg-primary px-3 py-1 text-[10px] font-black text-primary-foreground">
            {fields.button_text || "Botão"}
          </div>
        </div>
        <div className="absolute left-2 top-2 rounded-full bg-primary/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary ring-1 ring-primary/40">
          Área segura
        </div>
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-y-0 left-0 w-[55%] bg-gradient-to-r from-background via-background/85 to-transparent" />
      <div className="absolute inset-y-0 left-[55%] w-px border-l-2 border-dashed border-primary/60" />
      <div className="absolute inset-y-0 left-0 flex w-[55%] flex-col justify-center gap-2 p-6">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-primary ring-1 ring-primary/50">
          <Zap className="h-3 w-3" /> Destaque
        </span>
        <div className="text-2xl font-black text-foreground line-clamp-2">{fields.title || "Título do banner"}</div>
        <div className="text-sm text-muted-foreground line-clamp-2">{fields.subtitle || "Subtítulo aparece aqui"}</div>
        <div className="mt-1 w-fit rounded-full bg-primary px-4 py-1.5 text-xs font-black text-primary-foreground">
          {fields.button_text || "Botão"}
        </div>
      </div>
      <div className="absolute right-2 top-2 rounded-full bg-primary/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary ring-1 ring-primary/40">
        Área segura
      </div>
    </div>
  );
}

/* ---------------- Mini Preview ---------------- */

function MiniPreview({ label, device, src, f }: { label: string; device: Device; src: string; f: Fields }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className={`relative w-full overflow-hidden rounded-xl border border-border bg-black ${device === "desktop" ? "aspect-[16/9]" : "aspect-square"}`}>
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover"
          style={{
            objectPosition: `${f.focal_x * 100}% ${f.focal_y * 100}%`,
            transform: f.zoom > 1 ? `scale(${f.zoom})` : undefined,
            transformOrigin: `${f.focal_x * 100}% ${f.focal_y * 100}%`,
          }} />
        <SafeAreaOverlay device={device} fields={{ title: f.title, subtitle: f.subtitle, button_text: f.button_text }} />
      </div>
    </div>
  );
}

/* ---------------- Fullscreen Preview ---------------- */

function FullPreview({ src, device, f, onClose }: { src: string; device: Device; f: Fields; onClose: () => void }) {
  const [mode, setMode] = useState<Device>(device);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/95 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-6xl">
        <div className="absolute -top-12 left-0 right-0 flex items-center justify-between">
          <div className="inline-flex rounded-full border border-white/20 bg-white/5 p-1 text-xs">
            <button onClick={() => setMode("desktop")}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${mode === "desktop" ? "bg-primary text-primary-foreground" : "text-white/70"}`}>
              <Monitor className="h-3.5 w-3.5" /> Desktop
            </button>
            <button onClick={() => setMode("mobile")}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${mode === "mobile" ? "bg-primary text-primary-foreground" : "text-white/70"}`}>
              <Smartphone className="h-3.5 w-3.5" /> Mobile
            </button>
          </div>
          <button onClick={onClose} className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20">
            <X className="h-3.5 w-3.5" /> Fechar
          </button>
        </div>
        <div className={`relative w-full overflow-hidden rounded-2xl border border-border ${mode === "desktop" ? "aspect-[16/9]" : "aspect-square max-w-md mx-auto"}`}>
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover"
            style={{
              objectPosition: `${f.focal_x * 100}% ${f.focal_y * 100}%`,
              transform: f.zoom > 1 ? `scale(${f.zoom})` : undefined,
              transformOrigin: `${f.focal_x * 100}% ${f.focal_y * 100}%`,
            }} />
          {(f.title || f.subtitle || f.button_text) && (
            <>
              <div className={`absolute inset-0 ${mode === "desktop" ? "bg-gradient-to-r from-background via-background/85 to-transparent" : "bg-gradient-to-t from-background via-background/70 to-transparent"}`} />
              <div className={`absolute inset-0 flex ${mode === "desktop" ? "items-center p-12" : "items-end p-6"}`}>
                <div className="flex max-w-xl flex-col gap-2">
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary ring-1 ring-primary/30">
                    <Zap className="h-3 w-3" /> Destaque
                  </span>
                  {f.title && <h1 className={`${mode === "desktop" ? "text-5xl" : "text-2xl"} font-black leading-tight`}>{f.title}</h1>}
                  {f.subtitle && <p className={`${mode === "desktop" ? "text-base" : "text-sm"} max-w-md text-muted-foreground`}>{f.subtitle}</p>}
                  {f.button_text && (
                    <div className="mt-2">
                      <span className={`inline-flex items-center gap-2 rounded-full bg-primary ${mode === "desktop" ? "px-6 py-3 text-sm" : "px-4 py-2 text-xs"} font-bold text-primary-foreground shadow-glow`}>
                        {f.button_text}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- utils ---------------- */

function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }

function OverlaySettingsPreview({
  device, config, src, title, subtitle,
}: {
  device: Device;
  config: { opacity: number; coverage: number; direction: string };
  src: string;
  title: string;
  subtitle: string;
}) {
  const isMobile = device === "mobile";
  const gradientDirection = config.direction === "right" ? "270deg"
    : config.direction === "top" ? "180deg"
    : config.direction === "bottom" ? "0deg" : "90deg";
  const midpoint = Math.round(config.coverage * 0.48);
  const end = Math.min(100, config.coverage + Math.round((100 - config.coverage) * 0.45));
  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-border bg-slate-300 ${isMobile ? "aspect-square" : "aspect-[16/9]"}`}>
      {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" /> : (
        <div className="absolute inset-0 grid place-items-center bg-slate-200 text-sm font-semibold text-slate-500">Cadastre um banner ativo para visualizar a imagem</div>
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(${gradientDirection}, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.90) ${midpoint}%, rgba(255,255,255,0.52) ${config.coverage}%, rgba(255,255,255,0) ${end}%)`,
          opacity: config.opacity,
        }} />
      <div className={`absolute inset-0 flex ${isMobile ? "items-end p-4" : "items-center p-6 sm:p-8"}`}>
        <div className="max-w-[72%]">
          <span className="mb-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-800">Destaque</span>
          <div className={`font-black leading-tight text-slate-950 ${isMobile ? "text-lg" : "text-2xl"}`}>{title}</div>
          <div className={`mt-1 text-slate-700 ${isMobile ? "text-xs" : "text-sm"}`}>{subtitle}</div>
        </div>
      </div>
      <div className="absolute bottom-1.5 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-bold text-white">
        {Math.round(config.opacity * 100)}% branco · {config.coverage}% alcance
      </div>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
