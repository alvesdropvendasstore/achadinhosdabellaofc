import { Link } from "@tanstack/react-router";
import {
  ShoppingBag, Instagram, Youtube, Send, Facebook, Twitter, Linkedin, Music2, AtSign, Mail, Phone,
} from "lucide-react";
import { useSiteSettings } from "@/lib/settings";
import { useContent } from "@/lib/content";
import type { SocialLinks } from "@/lib/content";

function WhatsAppOutlineIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M12 21a9 9 0 1 0-7.8-4.5L3 21l4.6-1.2A9 9 0 0 0 12 21Z" />
      <path d="M9.2 8.4c.3 0 .5.2.6.4l.6 1.4c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3-.1.5.3.7 1.3 1.9 2.5 2.4.2.1.4 0 .5-.1l.6-.6c.2-.2.4-.2.6-.1l1.4.6c.2.1.4.3.4.6 0 .8-.6 1.5-1.4 1.6-.4 0-.8 0-1.3-.1-2.6-.7-4.7-3-5.3-5.2-.2-.5-.2-1-.2-1.4.1-.8.8-1.4 1.6-1.4h.1Z" />
    </svg>
  );
}

const SOCIAL_ICONS: Record<keyof SocialLinks, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  tiktok: Music2,
  facebook: Facebook,
  youtube: Youtube,
  telegram: Send,
  whatsapp: WhatsAppOutlineIcon,
  threads: AtSign,
  linkedin: Linkedin,
  twitter: Twitter,
};


export function Footer() {
  const { data: site } = useSiteSettings();
  const { data: general } = useContent("geral");
  const { data: footer } = useContent("footer");
  const { data: partners } = useContent("parceiros");
  const { data: social } = useContent("sociais");
  const { data: newsletter } = useContent("newsletter");

  const brandName = site?.name ?? general?.site_name ?? "ISABELLA STORE";
  const description = general?.footer_description ?? "";
  const copyright = (general?.copyright ?? "© {year} Clube dos Achados.").replace("{year}", String(new Date().getFullYear()));
  const activePartners = (partners ?? []).filter((p) => p.enabled).sort((a, b) => a.order - b.order);
  const socialKeys = social ? (Object.keys(social) as (keyof SocialLinks)[]).filter((k) => social[k].enabled && social[k].url) : [];

  return (
    <footer className="mt-20 border-t border-primary/15 bg-secondary/30">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            {site?.logo_url ? (
              <img src={site.logo_url} alt={brandName} className="h-10 w-auto max-w-[160px] object-contain" />
            ) : (
              <>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <ShoppingBag className="h-5 w-5" strokeWidth={2} />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-black uppercase tracking-[0.16em] text-primary">{brandName}</span>
                </div>
              </>
            )}
          </div>
          {description && <p className="mt-4 max-w-xs text-sm text-muted-foreground">{description}</p>}
          {socialKeys.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socialKeys.map((k) => {
                const Icon = SOCIAL_ICONS[k];
                return (
                  <a
                    key={k}
                    href={social![k].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={k}
                    className="grid h-9 w-9 place-items-center rounded-full border border-border hover:bg-primary hover:text-primary-foreground"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          )}
          {(general?.contact_email || general?.contact_phone) && (
            <div className="mt-4 space-y-1 text-xs text-muted-foreground">
              {general.contact_email && (
                <a href={`mailto:${general.contact_email}`} className="flex items-center gap-2 hover:text-foreground">
                  <Mail className="h-3.5 w-3.5" /> {general.contact_email}
                </a>
              )}
              {general.contact_phone && (
                <span className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {general.contact_phone}</span>
              )}
            </div>
          )}
        </div>

        {(footer?.columns ?? []).map((col) => {
          const links = col.links.filter((l) => l.visible);
          if (links.length === 0) return null;
          return (
            <div key={col.id}>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-primary">{col.title}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {links.map((l) => (
                  <li key={l.id}>
                    {l.new_tab || /^https?:/i.test(l.url) ? (
                      <a href={l.url} target={l.new_tab ? "_blank" : undefined} rel={l.new_tab ? "noopener noreferrer" : undefined} className="hover:text-foreground">
                        {l.title}
                      </a>
                    ) : (
                      <Link to={l.url} className="hover:text-foreground">{l.title}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        {activePartners.length > 0 && (
          <div>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-primary">Lojas Parceiras</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {activePartners.map((p) => (
                <li key={p.id}>
                  <a
                    href={p.affiliate_url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="flex items-center gap-2 hover:text-foreground"
                  >
                    {p.logo_url && <img src={p.logo_url} alt="" className="h-5 w-5 rounded object-contain" />}
                    <span>{p.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-primary">{newsletter?.title ?? "Newsletter"}</h4>
          <p className="text-sm text-muted-foreground">{newsletter?.subtitle ?? ""}</p>
          <form className="mt-3 flex overflow-hidden rounded-full border border-border bg-card">
            <input
              type="email"
              placeholder={newsletter?.placeholder ?? "seu@email.com"}
              className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm outline-none"
            />
            <button
              type="button"
              className="bg-primary px-4 text-xs font-bold text-primary-foreground hover:brightness-110"
            >
              {newsletter?.button_text ?? "Assinar"}
            </button>
          </form>
        </div>
      </div>
      <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        {copyright}
      </div>
    </footer>
  );
}
