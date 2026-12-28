import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCoupons } from "@/lib/db";
import { Copy, Check, ExternalLink, Tag } from "lucide-react";

export const Route = createFileRoute("/cupons")({
  component: CouponsPage,
});

function CouponsPage() {
  const { data: coupons = [], isLoading } = useQuery({ queryKey: ["coupons"], queryFn: fetchCoupons });

  return (
    <div className="container-page mt-10">
      <h1 className="text-3xl font-black sm:text-4xl">Cupons</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Códigos testados diariamente. Copie e cole no checkout para economizar de verdade.
      </p>

      <div className="mt-8 grid gap-3 md:grid-cols-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-card" />)
        ) : coupons.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            Nenhum cupom ativo no momento. Volte em breve!
          </div>
        ) : coupons.map((c) => (
          <CouponRow key={c.id} code={c.code} store={c.store?.name ?? "Loja"} desc={c.description ?? c.title} discount={c.discount_text ?? ""} url={c.affiliate_url ?? undefined} />
        ))}
      </div>
    </div>
  );
}

function CouponRow({ code, store, desc, discount, url }: { code: string; store: string; desc: string; discount: string; url?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Tag className="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          {store} {discount && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px]">{discount}</span>}
        </div>
        <p className="line-clamp-1 text-sm font-semibold">{desc}</p>
      </div>
      <button onClick={copy} className="flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-primary bg-primary/5 px-4 py-2 text-xs font-black text-primary hover:bg-primary hover:text-primary-foreground">
        {copied ? <><Check className="h-3.5 w-3.5" /> Copiado</> : <><Copy className="h-3.5 w-3.5" /> {code}</>}
      </button>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer sponsored" className="hidden shrink-0 items-center gap-1 rounded-full bg-success px-3 py-2 text-xs font-bold text-success-foreground hover:brightness-110 sm:flex">
          Usar <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
