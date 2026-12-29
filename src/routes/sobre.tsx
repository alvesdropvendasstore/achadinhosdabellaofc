import { createFileRoute } from "@tanstack/react-router";
import { Flame, Target, Handshake, ShieldCheck } from "lucide-react";
import { useSiteSettings } from "@/lib/settings";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre — [NOME DA MARCA]" },
      { name: "description", content: "Conheça [NOME DA MARCA]: garimpamos as melhores ofertas da internet para você economizar." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { data: site } = useSiteSettings();
  const brandName = site?.name ?? "[NOME DA MARCA]";

  return (
    <div className="container-page mt-10 max-w-4xl">
      <span className="inline-block rounded-full bg-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary">
        Nossa história
      </span>
      <h1 className="mt-4 text-4xl font-black sm:text-5xl">
        Achados que fazem <span className="text-primary">diferença</span> no seu bolso.
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        {brandName} nasceu para acabar com aquela sensação de "será que valeu a pena?".
        Garimpamos, comparamos e testamos as melhores ofertas das principais lojas do Brasil
        para trazer apenas descontos que economizam de verdade.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {[
          { icon: Flame, title: "Ofertas quentes o tempo todo", desc: "Nosso time garimpa promoções 24h por dia em Amazon, Mercado Livre, Shopee, Magalu e AliExpress." },
          { icon: Target, title: "Descontos reais", desc: "Nada de preço inflado antes da promoção. Comparamos históricos para mostrar só o que economiza." },
          { icon: Handshake, title: "Parceria com você", desc: "Somos gratuitos. Ganhamos uma pequena comissão nas lojas — sem custo extra pra você." },
          { icon: ShieldCheck, title: "Transparência total", desc: "Marcamos claramente cupons, lojas e preços originais. Sem letrinhas miúdas." },
        ].map((v, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
              <v.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-black">{v.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{v.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card p-8 text-center">
        <h2 className="text-2xl font-black sm:text-3xl">Faz parte do clube.</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Milhares de brasileiros já economizam com a gente todos os dias.
        </p>
      </div>
    </div>
  );
}
