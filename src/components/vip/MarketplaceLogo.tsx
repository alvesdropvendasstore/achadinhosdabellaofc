// Default marketplace brand marks (inline, optimized SVG — no network cost).
// When an administrator uploads an official logo in Admin → VIP → Parceiros,
// that image is used instead and is lazy-loaded.

import { getMarketplace } from "@/lib/marketplaces";

function MercadoLivre() {
  return (
    <svg viewBox="0 0 200 64" role="img" aria-label="Mercado Livre" className="h-full w-auto">
      <rect width="200" height="64" rx="14" fill="#FFE600" />
      <path d="M40 40c8-14 22-22 34-22s20 6 26 14" stroke="#2D3277" strokeWidth="5" fill="none" strokeLinecap="round" />
      <text
        x="100"
        y="52"
        textAnchor="middle"
        fill="#2D3277"
        fontSize="19"
        fontWeight="800"
        fontFamily="Poppins, system-ui, sans-serif"
      >
        mercado livre
      </text>
    </svg>
  );
}

function Shopee() {
  return (
    <svg viewBox="0 0 200 64" role="img" aria-label="Shopee" className="h-full w-auto">
      <rect width="200" height="64" rx="14" fill="#EE4D2D" />
      <path
        d="M30 26h22l3 22H27l3-22Zm6-2a5 5 0 0 1 10 0"
        stroke="#fff"
        strokeWidth="3"
        fill="none"
        strokeLinejoin="round"
      />
      <text
        x="118"
        y="41"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="24"
        fontWeight="800"
        fontFamily="Poppins, system-ui, sans-serif"
      >
        Shopee
      </text>
    </svg>
  );
}

function Amazon() {
  return (
    <svg viewBox="0 0 200 64" role="img" aria-label="Amazon" className="h-full w-auto">
      <rect width="200" height="64" rx="14" fill="#FFFFFF" />
      <text
        x="100"
        y="36"
        textAnchor="middle"
        fill="#131921"
        fontSize="26"
        fontWeight="800"
        fontFamily="Poppins, system-ui, sans-serif"
      >
        amazon
      </text>
      <path d="M62 44c12 8 64 8 76 0" stroke="#FF9900" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const MARKS: Record<string, () => React.ReactElement> = {
  "mercado-livre": MercadoLivre,
  shopee: Shopee,
  amazon: Amazon,
};

export function MarketplaceLogo({
  name,
  logoUrl,
  marketplaceSlug,
  className = "h-12 sm:h-14",
}: {
  name: string;
  logoUrl?: string | null;
  marketplaceSlug?: string | null;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <div className={className}>
        <img
          src={logoUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          width={200}
          height={64}
          className="h-full w-auto max-w-[190px] object-contain"
        />
      </div>
    );
  }

  const mp = getMarketplace(marketplaceSlug ?? name);
  const Mark = mp ? MARKS[mp.slug] : undefined;
  if (Mark) {
    return (
      <div className={className}>
        <Mark />
      </div>
    );
  }

  return (
    <div className={className}>
      <span
        className="flex h-full items-center rounded-xl px-4 text-base font-black sm:text-lg"
        style={mp ? { backgroundColor: mp.bg, color: mp.fg } : undefined}
      >
        {name}
      </span>
    </div>
  );
}
