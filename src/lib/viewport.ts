import { useEffect, useState } from "react";

export type Viewport = "desktop" | "mobile";

const BREAKPOINT = 768;
const PREVIEW_KEY = "cda_preview_viewport";

function readPreviewOverride(): Viewport | null {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const q = url.searchParams.get("preview");
    if (q === "desktop" || q === "mobile") {
      window.localStorage.setItem(PREVIEW_KEY, q);
      return q;
    }
    const stored = window.localStorage.getItem(PREVIEW_KEY);
    if (stored === "desktop" || stored === "mobile") return stored;
  } catch {
    // ignore
  }
  return null;
}

export function clearPreviewViewport() {
  try {
    window.localStorage.removeItem(PREVIEW_KEY);
  } catch {
    // ignore
  }
}

export function setPreviewViewport(v: Viewport) {
  try {
    window.localStorage.setItem(PREVIEW_KEY, v);
  } catch {
    // ignore
  }
}

/**
 * SSR-safe viewport detection.
 * Returns "desktop" on the server so SSR HTML stays stable; hydrates to the
 * real viewport on the client, honoring a `?preview=` override for admin previews.
 */
export function useViewport(): Viewport {
  const [v, setV] = useState<Viewport>("desktop");
  useEffect(() => {
    const detect = () => {
      const override = readPreviewOverride();
      if (override) {
        setV(override);
        return;
      }
      setV(window.innerWidth < BREAKPOINT ? "mobile" : "desktop");
    };
    detect();
    const mq = window.matchMedia(`(max-width: ${BREAKPOINT - 1}px)`);
    const onChange = () => detect();
    mq.addEventListener("change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);
  return v;
}
