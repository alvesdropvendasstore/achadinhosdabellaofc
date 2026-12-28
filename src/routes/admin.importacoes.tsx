import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MARKETPLACES, type MarketplaceId } from "@/lib/importer/types";
import { CheckCircle2, XCircle, ExternalLink, RefreshCw, History } from "lucide-react";
import { useState } from "react";
import { ProductImporter } from "@/components/admin/ProductImporter";

export const Route = createFileRoute("/admin/importacoes")({
  component: ImportHistory,
  head: () => ({ meta: [{ title: "Histórico de importações · Clube dos Achados" }] }),
});

type Row = {
  id: string;
  url: string;
  marketplace: string | null;
  title: string | null;
  status: string;
  error: string | null;
  product_id: string | null;
  created_at: string;
  products: { slug: string; name: string } | null;
};

async function fetchHistory(): Promise<Row[]> {
  const { data, error } = await supabase
    .from("product_imports")
    .select("id,url,marketplace,title,status,error,product_id,created_at,products(slug,name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}

function ImportHistory() {
  const qc = useQueryClient();
  const { data: rows = [], isLoading } = useQuery({ queryKey: ["import-history"], queryFn: fetchHistory });
  const [retryUrl, setRetryUrl] = useState<string | null>(null);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-black"><History className="h-7 w-7 text-primary" /> Importações</h1>
          <p className="text-sm text-muted-foreground">{rows.length} registros de importação</p>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Marketplace</th>
              <th className="p-3">Produto</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Carregando...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Nenhuma importação ainda</td></tr>
            ) : rows.map((r) => {
              const mk = MARKETPLACES[(r.marketplace ?? "outro") as MarketplaceId] ?? MARKETPLACES.outro;
              const ok = r.status === "success";
              return (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="whitespace-nowrap p-3 text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleString("pt-BR")}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${mk.color}`}>{mk.emoji} {mk.name}</span>
                  </td>
                  <td className="max-w-xs p-3">
                    <p className="line-clamp-1 font-semibold">{r.products?.name ?? r.title ?? "—"}</p>
                    <p className="line-clamp-1 text-xs text-muted-foreground">{r.url}</p>
                    {r.error && <p className="mt-1 text-xs text-destructive">{r.error}</p>}
                  </td>
                  <td className="p-3">
                    <span className={`flex items-center gap-1.5 text-xs font-bold ${ok ? "text-success" : "text-destructive"}`}>
                      {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {ok ? "Sucesso" : "Falhou"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      {r.products?.slug && (
                        <a href={`/produto/${r.products.slug}`} target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><ExternalLink className="h-4 w-4" /></a>
                      )}
                      {!ok && (
                        <button onClick={() => setRetryUrl(r.url)} className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-bold hover:bg-muted">
                          <RefreshCw className="h-3.5 w-3.5" /> Repetir
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {retryUrl && (
        <ProductImporter
          key={retryUrl}
          initialUrls={retryUrl}
          onClose={() => { setRetryUrl(null); qc.invalidateQueries({ queryKey: ["import-history"] }); }}
          onSaved={() => qc.invalidateQueries({ queryKey: ["import-history"] })}
        />
      )}
    </div>
  );
}
