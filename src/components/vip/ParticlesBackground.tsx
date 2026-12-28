// Lightweight animated hero background: CSS-only floating particles,
// glow blobs and a subtle grid. No canvas, no per-frame JavaScript.

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 137) % 100,
  size: 2 + (i % 4),
  delay: (i % 9) * 1.4,
  duration: 14 + (i % 7) * 3,
  opacity: 0.25 + (i % 5) * 0.12,
}));

export function ParticlesBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes vipFloat {
          0%   { transform: translate3d(0, 110%, 0) scale(0.6); opacity: 0; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { transform: translate3d(0, -20%, 0) scale(1.1); opacity: 0; }
        }
        @keyframes vipDrift {
          0%, 100% { transform: translate3d(0,0,0) scale(1); }
          50%      { transform: translate3d(4%, -6%, 0) scale(1.12); }
        }
        @media (prefers-reduced-motion: reduce) {
          .vip-particle, .vip-glow { animation: none !important; }
        }
      `}</style>

      {/* Glowing lights */}
      <div
        className="vip-glow absolute -left-24 top-0 h-[26rem] w-[26rem] rounded-full bg-primary/20 blur-[110px]"
        style={{ animation: "vipDrift 18s ease-in-out infinite" }}
      />
      <div
        className="vip-glow absolute -right-20 bottom-[-6rem] h-[22rem] w-[22rem] rounded-full bg-primary/10 blur-[120px]"
        style={{ animation: "vipDrift 24s ease-in-out infinite reverse" }}
      />

      {/* Subtle geometric grid */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 20%, black 10%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 20%, black 10%, transparent 72%)",
        }}
      />

      {/* Floating particles */}
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className="vip-particle absolute bottom-0 rounded-full bg-primary"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animation: `vipFloat ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
