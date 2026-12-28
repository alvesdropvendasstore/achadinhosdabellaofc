// Scarcity block: editable spot counter + auto-restarting countdown.
// Everything is CMS-driven and the timer never causes layout shift because the
// digits use tabular numerals inside a fixed-height row.

import { useEffect, useRef, useState } from "react";
import { Check, Timer, Users } from "lucide-react";
import { Reveal } from "./Reveal";
import { WhatsAppButton } from "./WhatsAppButton";
import type { VipPageContent } from "@/lib/vip-content";

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** New random countdown length between 3 and 8 minutes. */
const randomDuration = () => 180 + Math.floor(Math.random() * 301);

const TRUST = ["Grátis para entrar", "Sem spam", "Saia quando quiser"] as const;

export function UrgencyBlock({
  data,
  url,
}: {
  data: VipPageContent["urgency"];
  url: string;
}) {
  const total = Math.max(1, data.spots_total || 25);
  const baseTaken = Math.min(total, Math.max(0, data.spots_taken || 0));
  const duration = Math.max(10, data.countdown_seconds || 299);

  const [left, setLeft] = useState(duration);

  useEffect(() => {
    setLeft(duration);
    const t = window.setInterval(() => {
      setLeft((v) => (v <= 1 ? randomDuration() : v - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [duration]);

  // Slowly, believably fills the remaining spots (never above the maximum).
  const [taken, setTaken] = useState(baseTaken);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    setTaken(baseTaken);
    const schedule = () => {
      timer.current = window.setTimeout(() => {
        setTaken((v) => (v < total ? v + 1 : v));
        schedule();
      }, 25000 + Math.random() * 35000);
    };
    schedule();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [baseTaken, total]);

  const remaining = Math.max(0, total - taken);

  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setGrown(true), 120);
    return () => window.clearTimeout(t);
  }, []);

  if (!data.visible) return null;

  return (
    <section aria-labelledby="vip-urgencia" className="border-t border-border py-16 sm:py-24">
      <Reveal className="mx-auto max-w-[700px] px-4">
        <div className="relative overflow-hidden rounded-3xl border border-primary/40 bg-card p-6 text-center shadow-card sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />

          <span className="relative mb-4 inline-flex items-center gap-1.5 rounded-full border border-primary/50 bg-background px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-primary">
            🟡 Acesso VIP grátis
          </span>

          <h2 id="vip-urgencia" className="relative text-2xl font-black leading-tight sm:text-4xl">
            {data.heading}
          </h2>

          <div className="relative mt-7 text-left">
            <div className="mb-2.5 flex items-center justify-between gap-3 text-xs font-black uppercase tracking-wider">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <Users className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span className="truncate">Vagas</span>
              </span>
              <span className="shrink-0 text-primary">
                {taken} / {total} preenchidas
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={taken}
              aria-label="Vagas preenchidas"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary/60 via-primary to-primary shadow-[0_0_18px_-2px_var(--primary)] transition-[width] duration-[1400ms] ease-out motion-reduce:transition-none"
                style={{ width: grown ? `${(taken / total) * 100}%` : "0%" }}
              />
            </div>
            <p className="mt-2.5 text-sm text-muted-foreground">
              {(data.remaining_text || "Restam {n} vagas hoje").replace("{n}", String(remaining))}
            </p>
          </div>

          <div className="relative mt-8 inline-flex min-h-16 items-center gap-3 rounded-full border border-primary/40 bg-background px-8 soft-breathe motion-reduce:animate-none">
            <Timer className="h-5 w-5 text-primary" aria-hidden />
            <span className="text-3xl font-black tabular-nums tracking-tight sm:text-4xl">{fmt(left)}</span>
          </div>

          {data.note && <p className="relative mt-4 text-xs text-muted-foreground">{data.note}</p>}

          <ul className="relative mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {TRUST.map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                {t}
              </li>
            ))}
          </ul>

          <div className="relative mt-5 flex justify-center">
            <WhatsAppButton href={data.button_url || url} size="xl">
              {data.button_text}
            </WhatsAppButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}


