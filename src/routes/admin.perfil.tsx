import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Loader2, Save, UserRound } from "lucide-react";
import { ImageUploader } from "@/components/ImageUploader";

export const Route = createFileRoute("/admin/perfil")({
  component: AdminProfile,
});

type Profile = {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
};

function AdminProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: initial, isLoading } = useQuery({
    queryKey: ["admin-profile", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Profile> => {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .eq("user_id", user!.id)
        .maybeSingle();
      return data ?? { user_id: user!.id, display_name: null, avatar_url: null };
    },
  });

  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => { if (initial && !profile) setProfile(initial); }, [initial, profile]);

  const [saving, setSaving] = useState(false);

  if (!user || isLoading || !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const persist = async (next: Profile) => {
    const { error } = await supabase
      .from("profiles")
      .upsert({ user_id: user.id, display_name: next.display_name, avatar_url: next.avatar_url }, { onConflict: "user_id" });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["admin-profile", user.id] });
  };

  const onAvatarChange = async (url: string | null) => {
    const next = { ...profile, avatar_url: url };
    setProfile(next);
    try {
      await persist(next);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar avatar");
    }
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      await persist(profile);
      toast.success("Perfil atualizado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">Meu perfil</h1>
          <p className="text-sm text-muted-foreground">Foto e nome de exibição do administrador</p>
        </div>
        <button onClick={saveAll} disabled={saving} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-60">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-black">Foto de perfil</h2>
          <ImageUploader
            value={profile.avatar_url}
            onChange={onAvatarChange}
            bucket="avatars"
            aspect="square"
            compressToMB={0.3}
            helperText="PNG, JPG, WEBP · imagem quadrada"
          />
          <p className="mt-3 text-xs text-muted-foreground">A foto é enviada automaticamente e aparece no painel.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-black">Informações</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nome de exibição</span>
              <div className="mt-1">
                <input
                  className="input"
                  value={profile.display_name ?? ""}
                  onChange={(e) => setProfile({ ...profile, display_name: e.target.value || null })}
                  placeholder="Como você quer ser chamado"
                />
              </div>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">E-mail</span>
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm">
                <UserRound className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{user.email}</span>
              </div>
            </label>
          </div>
        </div>
      </div>

      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}
