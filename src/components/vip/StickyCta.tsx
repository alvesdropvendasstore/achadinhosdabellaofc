// Sticky conversion bar. Desktop: compact pill bottom-right.
// Mobile: full-width bar pinned to the bottom of the viewport.

import { WhatsAppButton } from "./WhatsAppButton";

export function StickyCta({ text, url, enabled }: { text: string; url: string; enabled: boolean }) {
  if (!enabled) return null;

  return (
    <>
      {/* Mobile: full-width bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/90 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        <WhatsAppButton href={url} size="md" block ariaLabel={text}>
          {text}
        </WhatsAppButton>
      </div>

      {/* Desktop / tablet: floating pill */}
      <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
        <WhatsAppButton href={url} size="md" ariaLabel={text}>
          {text}
        </WhatsAppButton>
      </div>
    </>
  );
}
