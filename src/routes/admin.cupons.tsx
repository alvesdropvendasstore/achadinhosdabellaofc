import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchStores } from "@/lib/db";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";

export const Route = createFileRoute("/admin/cupons")({
  component: AdminCoupons,
});

type Row = {
  id: string; code: string; title: string; description: string | null; discount_text: string | null;
  affiliate_url: string | null; store_id: string | null; active: boolean;
  stores: { name: string } | null;
};

function AdminCoupons() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery<Row[]>({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coupons").select("*, stores(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
  const { data: stores = [] } = useQuery({ queryKey: ["stores"], queryFn: fetchStores });
  const [editing, setEditing] = useState<Partial<Row> | null>(null);

  const del = async (id: string) => {
    if (!confirm("Remover?")) return;
    const { error } = await supabase.from("coupons").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    qc.invalidateQueries({ queryKey: ["coupons"] });
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">Cupons</h1>
          <p className="text-sm text-muted-foreground">{rows.length} cupons</p>
        </div>
        <button onClick={() => setEditing({ active: true })} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-black text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4" /> Novo cupom
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Código</th><th className="p-3">Título</th><th className="p-3">Loja</th><th className="p-3">Ativo</th><th className="p-3 text-right">Ações</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3 font-black text-primary">{r.code}</td>
                <td className="p-3">{r.title}</td>
                <td className="p-3 text-muted-foreground">{r.stores?.name ?? "—"}</td>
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

      {editing && (
        <Editor
          initial={editing}
          stores={stores.map((s) => ({ id: s.id, name: s.name }))}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["admin-coupons"] }); qc.invalidateQueries({ queryKey: ["coupons"] }); }}
        />
      )}
    </div>
  );
}

function Editor({ initial, stores, onClose, onSaved }: {
  initial: Partial<Row>; stores: { id: string; name: string }[]; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState({
    id: initial.id,
    code: initial.code ?? "",
    title: initial.title ?? "",
    description: initial.description ?? "",
    discount_text: initial.discount_text ?? "",
    affiliate_url: initial.affiliate_url ?? "",
    store_id: initial.store_id ?? "",
    active: initial.active ?? true,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const payload = {
      code: f.code, title: f.title,
      description: f.description || null,
      discount_text: f.discount_text || null,
      affiliate_url: f.affiliate_url || null,
      store_id: f.store_id || null,
      active: f.active,
    };
    const q = f.id
      ? supabase.from("coupons").update(payload).eq("id", f.id)
      : supabase.from("coupons").insert(payload);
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
          <h2 className="text-xl font-black">{f.id ? "Editar" : "Novo"} cupom</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <L label="Código*"><input className="input" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></L>
          <L label="Título*"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></L>
          <L label="Descrição"><textarea rows={2} className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></L>
          <L label="Texto de desconto"><input className="input" placeholder="10% OFF" value={f.discount_text} onChange={(e) => setF({ ...f, discount_text: e.target.value })} /></L>
          <L label="Link afiliado"><input className="input" value={f.affiliate_url} onChange={(e) => setF({ ...f, affiliate_url: e.target.value })} /></L>
          <L label="Loja">
            <select className="input" value={f.store_id} onChange={(e) => setF({ ...f, store_id: e.target.value })}>
              <option value="">—</option>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </L>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Ativo</label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm font-bold">Cancelar</button>
          <button onClick={save} disabled={saving || !f.code || !f.title} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground disabled:opacity-60">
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
