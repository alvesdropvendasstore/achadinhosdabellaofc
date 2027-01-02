import { Link, useNavigate } from "@tanstack/react-router";
import { Search, Menu, X, Heart, ShoppingBag, User, LayoutDashboard, LogIn, UserPlus, LogOut, UserCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth, signOut } from "@/lib/auth";
import { useSiteSettings } from "@/lib/settings";
import { supabase } from "@/integrations/supabase/client";
import { useVipContent } from "@/lib/vip-content";

const nav = [
  { to: "/", label: "Início" },
  { to: "/ofertas", label: "Ofertas Quentes", params: { filter: "hot" } },
  { to: "/ofertas", label: "Novidades", params: { filter: "new" } },
  { to: "/categorias", label: "Categorias" },
  { to: "/cupons", label: "Cupons" },
  { to: "/ofertas", label: "Mais Vendidos", params: { filter: "bestseller" } },
  { to: "/ofertas", label: "Em Alta", params: { filter: "trending" } },
  { to: "/vip", label: "💎 Grupo VIP" },
  { to: "/sobre", label: "Sobre" },
];

function useAvatarUrl(userId: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) { setUrl(null); return; }
    let cancelled = false;
    supabase
      .from("profiles")
      .select("avatar_url")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => { if (!cancelled) setUrl(data?.avatar_url ?? null); });
    return () => { cancelled = true; };
  }, [userId]);
  return url;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { user, isStaff, isAdmin } = useAuth();
  const { data: site } = useSiteSettings();
  const { data: vipContent } = useVipContent();
  const visibleNav = vipContent?.enabled === false ? nav.filter((item) => item.to !== "/vip") : nav;
  const logo = site?.logo_url ?? null;
  const brandName = site?.name ?? "[NOME DA MARCA]";
  const avatarUrl = useAvatarUrl(user?.id);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: "/ofertas", search: { q: q || undefined } as never });
    setOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate({ to: "/" });
  };

  const accountTarget = user ? (isStaff ? "/admin" : "/favoritos") : "/auth";
  const initial = (user?.email ?? "?").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky isabella-header top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-lg">
      <div className="container-page flex h-14 items-center gap-2 sm:h-20 sm:gap-3">
        <button
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-foreground hover:bg-muted sm:h-10 sm:w-10 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label={brandName}>
          {logo ? (
            <img src={logo} alt={brandName} className="h-8 w-auto max-w-[140px] object-contain sm:h-10 sm:max-w-[180px]" />

          ) : (
            <>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-glow">
                <ShoppingBag className="h-5 w-5" strokeWidth={2} />
              </span>
              <div className="hidden flex-col leading-tight sm:flex">
                <span className="text-sm font-black uppercase tracking-[0.18em] text-foreground">{brandName}</span>
              </div>
            </>
          )}
        </Link>

        <form
          onSubmit={submitSearch}
          className="ml-auto flex min-w-0 flex-1 items-center gap-2 rounded-full border border-primary/20 bg-secondary/50 px-3 py-1.5 shadow-sm sm:ml-6 sm:max-w-xl sm:px-4 sm:py-2"
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar produtos, lojas, categorias..."
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="hidden rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:brightness-110 sm:block"
          >
            Buscar
          </button>
        </form>

        <Link to="/favoritos" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted sm:h-10 sm:w-10" aria-label="Favoritos">
          <Heart className="h-5 w-5" />
        </Link>

        {/* Mobile account button */}
        <Link
          to={accountTarget}
          className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full hover:bg-muted sm:hidden"
          aria-label={user ? "Minha conta" : "Entrar"}
        >
          {user ? (
            avatarUrl ? (
              <img src={avatarUrl} alt="" className="h-9 w-9 object-cover" />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-xs font-black text-primary ring-1 ring-primary/30">
                {initial}
              </span>
            )
          ) : (
            <User className="h-5 w-5" />
          )}
        </Link>

        {user ? (
          <>
            <Link to={isStaff ? "/admin" : "/favoritos"} className="hidden shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:brightness-110 sm:flex" aria-label={isStaff ? "Painel" : "Minha conta"}>
              {isStaff ? <><LayoutDashboard className="h-4 w-4" /> Painel</> : <><UserCircle className="h-4 w-4" /> Minha conta</>}
            </Link>
            <button onClick={handleSignOut} className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:border-primary hover:text-primary sm:flex" aria-label="Sair">
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </>
        ) : (
          <Link to="/auth" className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:border-primary hover:text-primary sm:flex" aria-label="Entrar">
            <User className="h-4 w-4" /> Entrar
          </Link>
        )}
      </div>

      <nav className="hidden border-t border-border/60 lg:block">
        <div className="container-page flex h-12 items-center gap-1 overflow-x-auto">
          {visibleNav.map((n, i) => (
            <Link
              key={i}
              to={n.to}
              search={n.params as never}
              className="whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium text-foreground/70 transition hover:bg-secondary hover:text-primary [&.active]:bg-secondary [&.active]:text-primary"
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </div>
      </nav>

      {open && (
        <nav className="border-t border-border/60 bg-card lg:hidden">
          <div className="container-page flex flex-col py-2">
            {/* Auth section */}
            <div className="mb-2 border-b border-border/60 pb-2">
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/15 text-sm font-black text-primary ring-1 ring-primary/30">
                        {initial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">Conta</p>
                      <p className="truncate text-sm font-semibold">{user.email}</p>
                    </div>
                  </div>
                  <Link
                    to={isStaff ? "/admin/perfil" : "/favoritos"}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    <UserCircle className="h-4 w-4" /> Minha conta
                  </Link>
                  <Link
                    to="/favoritos"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    <Heart className="h-4 w-4" /> Meus favoritos
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2.5 text-sm font-bold text-primary hover:bg-primary/15"
                    >
                      <LayoutDashboard className="h-4 w-4" /> Painel Administrativo
                    </Link>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" /> Sair
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    <LogIn className="h-4 w-4" /> Entrar
                  </Link>
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
                  >
                    <UserPlus className="h-4 w-4" /> Criar conta
                  </Link>
                </>
              )}
            </div>

            {visibleNav.map((n, i) => (
              <Link
                key={i}
                to={n.to}
                search={n.params as never}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
