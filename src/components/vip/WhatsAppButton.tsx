// The single most important element of the /vip page: the green WhatsApp CTA.
// Used in the hero, mid-page CTA, urgency block, final CTA and sticky bar so
// every conversion point looks and behaves identically.

import type { ReactNode } from "react";

const SIZES = {
  md: "min-h-12 px-6 text-sm sm:text-base",
  lg: "min-h-14 px-8 text-base sm:text-lg",
  xl: "min-h-16 px-10 text-lg sm:text-xl",
} as const;

/** Official WhatsApp glyph, inlined so it never costs a request. */
export function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.966 1.164-.199.199-.397.223-.694.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.05-.52-.099-.148-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export function WhatsAppButton({
  href,
  children,
  size = "lg",
  block = false,
  className = "",
  ariaLabel,
}: {
  href: string;
  children: ReactNode;
  size?: keyof typeof SIZES;
  /** Full width on every breakpoint (used by the mobile sticky bar). */
  block?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={ariaLabel}
      className={`cta-pulse inline-flex items-center justify-center gap-2.5 rounded-full bg-whatsapp font-black uppercase tracking-wide text-whatsapp-foreground shadow-[0_12px_40px_-12px_var(--whatsapp)] transition duration-300 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-whatsapp focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-0 motion-reduce:animate-none ${
        SIZES[size]
      } ${block ? "w-full" : "w-full sm:w-auto"} ${className}`}
    >
      <WhatsAppIcon className={size === "md" ? "h-5 w-5" : "h-6 w-6"} />
      <span className="truncate">{children}</span>
    </a>
  );
}
