// Premium auto-scrolling carousel.
// - continuous infinite loop driven by requestAnimationFrame + scrollLeft
//   (GPU-composited scrolling, no React re-render per frame)
// - pointer drag (mouse + touch) with momentum and smooth deceleration
// - desktop prev/next arrows that move exactly one card
// - any interaction pauses autoplay, which resumes ~4s after it ends
// - respects prefers-reduced-motion

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Autoplay is ~18% slower than the previous implementation for a calmer feel. */
const SPEED_FACTOR = 1.18;
/** How long autoplay stays paused after the last user interaction. */
const RESUME_DELAY = 4000;

export function AutoCarousel({
  items,
  /** Seconds for one full loop. Give each section a slightly different value. */
  duration = 48,
  reverse = false,
  ariaLabel,
  autoplay = true,
  loop = true,
}: {
  items: { key: string; node: ReactNode }[];
  duration?: number;
  reverse?: boolean;
  ariaLabel: string;
  /** When false the track stands still and becomes a plain scroller. */
  autoplay?: boolean;
  /** When false the items are not duplicated, so the strip has a real end. */
  loop?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLUListElement | null>(null);

  // All motion state lives in refs so frames never trigger a React render.
  const pausedUntil = useRef(0);
  const hovering = useRef(false);
  const dragging = useRef(false);
  const velocity = useRef(0); // px/frame, from drag momentum
  const lastX = useRef(0);
  const pointerDown = useRef(false);
  const moved = useRef(false);

  const holdInteraction = useCallback(() => {
    pausedUntil.current = Date.now() + RESUME_DELAY;
  }, []);

  /** Keeps scrollLeft inside the first copy so the loop is seamless. */
  const wrap = useCallback(
    (el: HTMLElement) => {
      if (!loop) return;
      const half = el.scrollWidth / 2;
      if (half <= 0) return;
      if (el.scrollLeft >= half) el.scrollLeft -= half;
      else if (el.scrollLeft < 0) el.scrollLeft += half;
    },
    [loop],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(now - last, 64);
      last = now;

      if (dragging.current) return;

      // Momentum from the last drag decays smoothly before autoplay takes over.
      if (Math.abs(velocity.current) > 0.05) {
        el.scrollLeft += velocity.current * (dt / 16.67);
        velocity.current *= 0.94;
        wrap(el);
        return;
      }
      velocity.current = 0;

      if (!autoplay || !loop || reduced) return;
      if (hovering.current) return;
      if (Date.now() < pausedUntil.current) return;

      const half = el.scrollWidth / 2;
      if (half <= 0) return;
      const pxPerMs = half / (duration * SPEED_FACTOR * 1000);
      el.scrollLeft += (reverse ? -1 : 1) * pxPerMs * dt;
      wrap(el);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [autoplay, loop, duration, reverse, wrap]);

  // Manual wheel / native scrolling also counts as interaction.
  const onScrollLike = () => holdInteraction();

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = viewportRef.current;
    if (!el) return;
    pointerDown.current = true;
    dragging.current = true;
    moved.current = false;
    velocity.current = 0;
    lastX.current = e.clientX;
    holdInteraction();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointerDown.current) return;
    const el = viewportRef.current;
    if (!el) return;
    const dx = e.clientX - lastX.current;
    if (Math.abs(dx) > 2) moved.current = true;
    lastX.current = e.clientX;
    el.scrollLeft -= dx;
    // Blend velocity so the release feels natural instead of jumpy.
    velocity.current = velocity.current * 0.7 + -dx * 0.3;
    wrap(el);
    holdInteraction();
  };

  const endDrag = (e?: React.PointerEvent) => {
    if (!pointerDown.current) return;
    pointerDown.current = false;
    dragging.current = false;
    holdInteraction();
    if (e && moved.current) {
      // Prevent the drag from also triggering the card link.
      e.preventDefault();
    }
  };

  const step = (dir: 1 | -1) => {
    const el = viewportRef.current;
    const card = trackRef.current?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = 16;
    velocity.current = 0;
    holdInteraction();
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: "smooth" });
    window.setTimeout(() => wrap(el), 400);
  };

  if (!items.length) return null;

  // Duplicated once so wrapping at half the scroll width is invisible.
  const track = loop ? [...items, ...items] : items;

  return (
    <div
      className="group/mq relative"
      role="region"
      aria-label={ariaLabel}
      onMouseEnter={() => {
        hovering.current = true;
      }}
      onMouseLeave={() => {
        hovering.current = false;
        endDrag();
      }}
      onFocusCapture={holdInteraction}
      onWheel={onScrollLike}
    >
      {/* Soft edge fades keep the loop feeling endless. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-background to-transparent sm:w-20" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-background to-transparent sm:w-20" />

      {/* Desktop-only navigation arrows. */}
      <button
        type="button"
        aria-label="Anterior"
        onClick={() => step(-1)}
        className="absolute left-2 top-1/2 z-20 hidden -translate-y-1/2 items-center justify-center rounded-full border border-primary/60 bg-background/80 p-2 text-primary shadow-lg shadow-black/40 backdrop-blur transition-transform duration-200 hover:scale-110 hover:border-primary hover:bg-background md:flex"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="Próximo"
        onClick={() => step(1)}
        className="absolute right-2 top-1/2 z-20 hidden -translate-y-1/2 items-center justify-center rounded-full border border-primary/60 bg-background/80 p-2 text-primary shadow-lg shadow-black/40 backdrop-blur transition-transform duration-200 hover:scale-110 hover:border-primary hover:bg-background md:flex"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div
        ref={viewportRef}
        className="cursor-grab overflow-x-auto overscroll-x-contain touch-pan-y select-none active:cursor-grabbing [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={() => endDrag()}
        onClickCapture={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <ul
          ref={trackRef}
          className="flex w-max gap-4 py-2 [transform:translateZ(0)] [will-change:transform]"
        >
          {track.map((item, i) => (
            <li
              key={`${item.key}-${i}`}
              aria-hidden={loop && i >= items.length}
              className="w-[210px] shrink-0 sm:w-[240px]"
            >
              {item.node}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
