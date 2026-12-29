import { Link, useRouterState } from "@tanstack/react-router";
import { useVipContent } from "@/lib/vip-content";

function WhatsAppOutlineIcon({ className = "h-5 w-5" }: { className?: string }) {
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

/** Site-wide floating shortcut to the VIP landing page. Hidden on /vip itself. */
export function VipFloatingButton() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: vipContent } = useVipContent();
  if (pathname.startsWith("/vip") || pathname.startsWith("/admin") || vipContent?.enabled === false) return null;

  return (
    <Link
      to="/vip" search={{ preview: undefined }}
      aria-label="Entrar no Grupo VIP"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-black text-primary-foreground shadow-glow transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <WhatsAppOutlineIcon className="h-5 w-5 shrink-0" aria-hidden />
      Grupo VIP
    </Link>
  );
}
