// Compact trust strip rendered right below the hero CTA.
// Content is derived from the CMS partner list so admins stay in control,
// with two fixed reassurance items around it. Icons only, no paragraphs.

import { BadgeCheck, RefreshCw, ShoppingBag } from "lucide-react";
import type { VipPageContent } from "@/lib/vip-content";

export function TrustStrip({ data }: { data: VipPageContent["partners"] }) {
  const stores = data.items.slice(0, 3);

  const items = [
    { key: "verified", icon: BadgeCheck, label: "Ofertas verificadas" },
    ...stores.map((s) => ({ key: s.id, icon: ShoppingBag, label: s.name })),
    { key: "daily", icon: RefreshCw, label: "Atualizado diariamente" },
  ];

  return (
    <ul className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
      {items.map(({ key, icon: Icon, label }) => (
        <li
          key={key}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-[11px] font-bold text-muted-foreground backdrop-blur sm:text-xs"
        >
          <Icon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate">{label}</span>
        </li>
      ))}
    </ul>
  );
}
