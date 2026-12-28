import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { ImageUploader } from "@/components/ImageUploader";
import { MarketplaceIntegrations } from "@/components/admin/MarketplaceIntegrations";
import { defaultSite, fetchSiteSettings, type SiteSettings } from "@/lib/settings";

export const Route = createFileRoute("/admin/configuracoes")({
  component: AdminSettings,
});

type Contact = { whatsapp: string; instagram: string; facebook: string; tiktok: string; telegram: string; youtube: string; email: string; phone: string; address: string };
type Seo = { title: string; description: string; keywords: string };

async function loadKey<T>(key: string, fallback: T): Promise<T> {
  const { data } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

function AdminSettings() {
  const qc = useQueryClient();
  const { data: initialSite } = useQuery({ queryKey: ["settings-site"], queryFn: fetchSiteSettings });
  const { data: initialContact } = useQuery({
    queryKey: ["settings-contact"],
    queryFn: () => loadKey<Contact>("contact", { whatsapp: "", instagram: "", facebook: "", tiktok: "", telegram: "", youtube: "", email: "", phone: "", address: "" }),
  });
  const { data: initialSeo } = useQuery({
    queryKey: ["settings-seo"],
    queryFn: () => loadKey<Seo>("seo", { title: "", description: "", keywords: "" }),
  });

  const [site, setSite] = useState<SiteSettings | null>(null);
  const [contact, setContact] = useState<Contact | null>(null);
  const [seo, setSeo] = useState<Seo | null>(null);
  useEffect(() => { if (initialSite && !site) setSite(initialSite); }, [initialSite, site]);
  useEffect(() => { if (initialContact && !contact) setContact(initialContact); }, [initialContact, contact]);
  useEffect(() => { if (initialSeo && !seo) setSeo(initialSeo); }, [initialSeo, seo]);

  const [saving, setSaving] = useState(false);

  if (!site || !contact || !seo) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const persistSite = async (next: SiteSettings) => {
    setSite(next);
    const { error } = await supabase.from("settings").upsert([{ key: "site", value: next }], { onConflict: "key" });
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["settings-site"] });
  };

  const updateImage = (field: keyof SiteSettings) => (url: string | null) => {
    void persistSite({ ...(site as SiteSettings), [field]: url });
  };

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from("settings").upsert([
        { key: "site", value: site },
        { key: "contact", value: contact },
        { key: "seo", value: seo },
      ], { onConflict: "key" });
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["settings-site"] });
      toast.success("Configurações salvas");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">Configurações</h1>
          <p className="text-sm text-muted-foreground">Identidade visual, contatos e SEO</p>
        </div>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-black text-primary-foreground shadow-glow disabled:opacity-60">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar tudo
        </button>
      </div>

      <Card title="Mídias do site" subtitle="Envie as imagens da marca. Elas atualizam o site automaticamente.">
        <div className="grid gap-6 lg:grid-cols-2">
          <MediaBlock
            title="Logo"
            description="Aparece no cabeçalho e rodapé. PNG/SVG com fundo transparente recomendado."
          >
            <ImageUploader
              value={site.logo_url}
              onChange={updateImage("logo_url")}
              bucket="site-assets"
              folder="logo"
              aspect="wide"
              compressToMB={0.5}
              helperText="PNG, SVG, WEBP · até 5MB"
            />
          </MediaBlock>

          <MediaBlock
            title="Banner principal"
            description="Imagem de destaque exibida na home quando não há banners cadastrados."
          >
            <ImageUploader
              value={site.banner_url}
              onChange={updateImage("banner_url")}
              bucket="site-assets"
              folder="banner"
              aspect="wide"
              compressToMB={1.5}
              helperText="JPG, WEBP · 1920x1080 recomendado"
            />
          </MediaBlock>

          <MediaBlock
            title="Imagem social (Open Graph)"
            description="Exibida ao compartilhar o site em redes sociais. Ideal: 1200x630."
          >
            <ImageUploader
              value={site.social_image_url}
              onChange={updateImage("social_image_url")}
              bucket="site-assets"
              folder="social"
              aspect="wide"
              compressToMB={1}
              helperText="JPG, PNG, WEBP · 1200x630"
            />
          </MediaBlock>

          <MediaBlock
            title="Favicon"
            description="Ícone da aba do navegador. Use uma imagem quadrada."
          >
            <ImageUploader
              value={site.favicon_url}
              onChange={updateImage("favicon_url")}
              bucket="site-assets"
              folder="favicon"
              aspect="square"
              compressToMB={0.2}
              helperText="PNG, SVG · 512x512"
            />
          </MediaBlock>
        </div>
      </Card>

      <Card title="Identidade do site">
        <Grid>
          <F label="Nome"><input className="input" value={site.name} onChange={(e) => setSite({ ...site, name: e.target.value })} /></F>
          <F label="Slogan"><input className="input" value={site.slogan} onChange={(e) => setSite({ ...site, slogan: e.target.value })} /></F>
          <F label="Cor primária"><input type="color" className="h-10 w-full rounded-lg bg-background" value={site.primary_color} onChange={(e) => setSite({ ...site, primary_color: e.target.value })} /></F>
          <F label="Cor secundária"><input type="color" className="h-10 w-full rounded-lg bg-background" value={site.secondary_color} onChange={(e) => setSite({ ...site, secondary_color: e.target.value })} /></F>
        </Grid>
      </Card>

      <Card title="Contato & Redes sociais">
        <Grid>
          {(Object.keys(contact) as (keyof Contact)[]).map((k) => (
            <F key={k} label={k}><input className="input" value={contact[k]} onChange={(e) => setContact({ ...contact, [k]: e.target.value })} /></F>
          ))}
        </Grid>
      </Card>

      <Card title="SEO">
        <Grid>
          <F label="Título" full><input className="input" value={seo.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} /></F>
          <F label="Descrição" full><textarea rows={3} className="input" value={seo.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} /></F>
          <F label="Palavras-chave" full><input className="input" value={seo.keywords} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} /></F>
        </Grid>
      </Card>

      <Card
        title="Integrações de marketplace"
        subtitle="Conecte as APIs oficiais das lojas. Sem credenciais, a importação continua funcionando pelo método alternativo."
      >
        <MarketplaceIntegrations />
      </Card>



      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:0.5rem;padding:0.5rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:hsl(var(--primary))}`}</style>
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-4">
        <h2 className="text-lg font-black">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function MediaBlock({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <div className="mb-3">
        <h3 className="text-sm font-black">{title}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) { return <div className="grid gap-3 sm:grid-cols-2">{children}</div>; }
function F({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "col-span-full" : ""}`}>
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

// Ensure default site type is exported for consumers
export { defaultSite };
