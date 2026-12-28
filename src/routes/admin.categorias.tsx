import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";

export const Route = createFileRoute("/admin/categorias")({
  component: AdminCategories,
});

type Row = { id: string; slug: string; name: string; icon: string | null; description: string | null; active: boolean; sort_order: number };

function AdminCategories() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery<Row[]>({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const [editing, setEditing] = useState<Partial<Row> | null>(null);

  const del = async (id: string) => {
    if (!confirm("Remover?")) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">Categorias</h1>
          <p className="text-sm text-muted-foreground">{rows.length} categorias</p>
        </div>
        <button onClick={() => setEditing({ active: true, sort_order: rows.length + 1 })} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-black text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4" /> Nova
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Nome</th><th className="p-3">Slug</th><th className="p-3">Ordem</th><th className="p-3">Ativa</th><th className="p-3 text-right">Ações</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3 font-semibold">{r.icon} {r.name}</td>
                <td className="p-3 text-muted-foreground">{r.slug}</td>
                <td className="p-3">{r.sort_order}</td>
                <td className="p-3">{r.active ? "Sim" : "Não"}</td>
                <td className="p-3 flex justify-end gap-2">
                  <button onClick={() => setEditing(r)} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => del(r.id)} className="grid h-8 w-8 place-items-center rounded-lg text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <Editor initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["admin-categories"] }); qc.invalidateQueries({ queryKey: ["categories"] }); }} />}
    </div>
  );
}

function Editor({ initial, onClose, onSaved }: { initial: Partial<Row>; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    id: initial.id, name: initial.name ?? "", slug: initial.slug ?? "", icon: initial.icon ?? "",
    description: initial.description ?? "", sort_order: initial.sort_order ?? 0, active: initial.active ?? true,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const payload = {
      name: f.name,
      slug: f.slug || f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      icon: f.icon || null,
      description: f.description || null,
      sort_order: Number(f.sort_order),
      active: f.active,
    };
    const q = f.id
      ? supabase.from("categories").update(payload).eq("id", f.id)
      : supabase.from("categories").insert(payload);
    const { error } = await q;
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Salvo");
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{f.id ? "Editar" : "Nova"} categoria</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <L label="Nome*"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></L>
          <L label="Slug"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} placeholder="auto" /></L>
          <L label="Ícone (emoji)"><input className="input" value={f.icon} onChange={(e) => setF({ ...f, icon: e.target.value })} placeholder="💻" /></L>
          <L label="Descrição"><textarea rows={2} className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></L>
          <div className="grid grid-cols-2 gap-3">
            <L label="Ordem"><input type="number" className="input" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} /></L>
            <label className="flex items-end gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Ativa</label>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold">Cancelar</button>
          <button onClick={save} disabled={saving || !f.name} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </button>
        </div>
      </div>
      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span><div className="mt-1">{children}</div></label>;
}
