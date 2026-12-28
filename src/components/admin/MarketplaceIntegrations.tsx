// Admin → Configurações → Integrações de marketplace.
// Credentials are write-only: the server returns masked hints, never secrets.

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Loader2, PlugZap, RefreshCw, Save, Webhook } from "lucide-react";
import {
  IMPORT_METHODS,
  STATUS_INDICATOR,
  type IntegrationSummary,
  type ProviderDescriptor,
} from "@/lib/importer/types";
import {
  listMarketplaceIntegrations,
  saveMarketplaceIntegration,
  testMarketplaceIntegration,
} from "@/lib/importer.functions";

export function MarketplaceIntegrations() {
  const qc = useQueryClient();
  const load = useServerFn(listMarketplaceIntegrations);
  const { data, isLoading } = useQuery({ queryKey: ["marketplace-integrations"], queryFn: () => load({}) });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/40 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando integrações…
      </div>
    );
  }

  const providers = data?.providers ?? [];
  const integrations = data?.integrations ?? [];

  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-border/60 bg-background/40 p-3 text-xs text-muted-foreground">
        Cada loja é um módulo independente. Enquanto a API oficial não estiver conectada, o importador usa
        automaticamente o melhor método disponível — nada deixa de funcionar.
      </p>
      {providers.map((provider) => (
        <IntegrationCard
          key={provider.id}
          provider={provider}
          state={integrations.find((i) => i.marketplace === provider.id)!}
          onSaved={() => qc.invalidateQueries({ queryKey: ["marketplace-integrations"] })}
        />
      ))}
    </div>
  );
}

function IntegrationCard({
  provider,
  state,
  onSaved,
}: {
  provider: ProviderDescriptor;
  state: IntegrationSummary;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(state.enabled);
  const [webhook, setWebhook] = useState(state.webhook_url ?? "");
  const [creds, setCreds] = useState<Record<string, string>>({});

  const save = useServerFn(saveMarketplaceIntegration);
  const test = useServerFn(testMarketplaceIntegration);

  const saving = useMutation({
    mutationFn: () =>
      save({ data: { marketplace: provider.id, enabled, webhook_url: webhook || null, credentials: creds } }),
    onSuccess: () => {
      setCreds({});
      toast.success(`${provider.name}: integração salva.`);
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const testing = useMutation({
    mutationFn: () => test({ data: { marketplace: provider.id } }),
    onSuccess: (r) => (r.status === "connected" ? toast.success(r.message) : toast.info(r.message)),
    onError: (e: Error) => toast.error(e.message),
  });

  const indicator = STATUS_INDICATOR[state.status];
  const method = IMPORT_METHODS[state.activeMethod];
  const configured = useMemo(() => Object.keys(state.filled).length, [state.filled]);

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-card/50"
      >
        <span className="text-xl">{provider.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black">{provider.name}</span>
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${indicator.text}`}>
              <span className={`h-2 w-2 rounded-full ${indicator.dot}`} />
              {indicator.label}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            Importando via {method.label}
            {configured > 0 && ` · ${configured} credencial(is) salva(s)`}
          </span>
        </span>
        <span className={`rounded-md px-2 py-1 text-[10px] font-black uppercase ${method.tone}`}>{method.short}</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-border/60 p-4">
          <p className="text-xs text-muted-foreground">{provider.hint}</p>

          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Ativar integração oficial desta loja
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            {provider.credentialFields.map((field) => (
              <label key={field.key} className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{field.label}</span>
                <input
                  type={field.secret ? "password" : "text"}
                  autoComplete="off"
                  value={creds[field.key] ?? ""}
                  onChange={(e) => setCreds((c) => ({ ...c, [field.key]: e.target.value }))}
                  placeholder={state.filled[field.key] ? `Salvo (${state.filled[field.key]})` : "Não configurado"}
                  className="mt-1 w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            ))}
            {provider.supportsWebhook && (
              <label className="col-span-full block">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Webhook className="h-3 w-3" /> URL de webhook (opcional)
                </span>
                <input
                  value={webhook}
                  onChange={(e) => setWebhook(e.target.value)}
                  placeholder="https://…/api/public/marketplace-webhook"
                  className="mt-1 w-full rounded-lg border border-border/60 bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            )}
          </div>

          {state.last_error && <p className="text-xs font-bold text-destructive">{state.last_error}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => saving.mutate()}
              disabled={saving.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-black text-primary-foreground disabled:opacity-60"
            >
              {saving.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar
            </button>
            <button
              type="button"
              onClick={() => testing.mutate()}
              disabled={testing.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-border/60 px-4 py-2 text-sm font-bold disabled:opacity-60"
            >
              {testing.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
              Testar conexão
            </button>
          </div>

          <div className="rounded-lg border border-border/60 bg-card/40 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
              <RefreshCw className="h-3 w-3" /> Ordem de importação
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {provider.supportedMethods.map((m, i) => (
                <span key={m} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-muted-foreground">→</span>}
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                      m === state.activeMethod ? IMPORT_METHODS[m].tone : "bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    {IMPORT_METHODS[m].short}
                    {m === state.activeMethod && <CheckCircle2 className="ml-1 inline h-3 w-3" />}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
