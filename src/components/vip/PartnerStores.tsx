// Minimal trust-focused partner logos ("Lojas parceiras").
//
// The section shows only the three official marketplace logos inside compact
// brand-colored blocks, plus a title and a short subtitle. No cards, counters,
// stats, badges or CTAs — the goal is to reinforce credibility without
// distracting from the WhatsApp VIP CTA.

import { Link } from "@tanstack/react-router";
import { Reveal } from "./Reveal";
import mercadoLivreLogo from "@/assets/logos/mercado-livre-wide.png";
import shopeeLogo from "@/assets/logos/shopee-wide.png";
import amazonLogo from "@/assets/logos/amazon-wide.png";
import type { VipPageContent } from "@/lib/vip-content";

type PartnersData = VipPageContent["partners"];

const PARTNERS = [
  {
    id: "mercado-livre",
    name: "Mercado Livre",
    slug: "mercado-livre",
    logo: mercadoLivreLogo,
    style: { backgroundColor: "#FFE600", borderRadius: 16 },
    logoClass: "h-8 sm:h-9",
  },
  {
    id: "shopee",
    name: "Shopee",
    slug: "shopee",
    logo: shopeeLogo,
    style: { backgroundColor: "#EE4D2D", borderRadius: 16 },
    logoClass: "h-7 sm:h-8",
  },
  {
    id: "amazon",
    name: "Amazon",
    slug: "amazon",
    logo: amazonLogo,
    style: { backgroundColor: "#0D0D0D", border: "2px solid #FF9900", borderRadius: 16 },
    logoClass: "h-6 sm:h-7",
  },
];


export function PartnerStores({ data }: { data: PartnersData }) {
  if (data.visible === false) return null;

  return (
    <section
      aria-label={data.title || "Lojas Parceiras"}
      className="border-y border-border bg-card/30 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1200px] px-4 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground sm:text-xs">
          {data.title || "Lojas Parceiras"}
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Encontre ofertas verificadas das maiores lojas do Brasil.
        </p>

        <ul
          role="list"
          className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:mt-8 sm:gap-6"
        >
          {PARTNERS.map((partner, i) => (
            <Reveal as="li" key={partner.id} delay={i * 80}>
              <Link
                to="/loja/$slug"
                params={{ slug: partner.slug }}
                aria-label={`Ver ofertas ${partner.name}`}
                style={partner.style}
                className="flex h-16 w-[150px] cursor-pointer items-center justify-center px-4 transition-[filter] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-[168px] md:hover:brightness-110 motion-reduce:transition-none"
              >
                <img
                  src={partner.logo}
                  alt={partner.name}
                  loading="lazy"
                  decoding="async"
                  className={`w-auto object-contain ${partner.logoClass}`}
                />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
