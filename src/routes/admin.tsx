import { createFileRoute, Outlet, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth, signOut } from "@/lib/auth";
import {
  LayoutDashboard, Package, Image as ImageIcon, Settings, LogOut, Loader2, Ticket, FolderTree, UserRound, FileText, Mail, DownloadCloud, Gem,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/produtos", label: "Produtos", icon: Package },
  { to: "/admin/importacoes", label: "Importações", icon: DownloadCloud },
  { to: "/admin/categorias", label: "Categorias", icon: FolderTree },
  { to: "/admin/cupons", label: "Cupons", icon: Ticket },
  { to: "/admin/banners", label: "Banners", icon: ImageIcon },
  { to: "/admin/conteudo", label: "Conteúdo", icon: FileText },
  { to: "/admin/vip", label: "VIP Landing Page", icon: Gem },
  { to: "/admin/newsletter", label: "Newsletter", icon: Mail },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
  { to: "/admin/perfil", label: "Meu perfil", icon: UserRound },
];

function AdminLayout() {
  const { user, isStaff, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  if (loading) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return null;
  if (!isStaff) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-black">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sua conta ainda não tem permissão de administrador.
        </p>
        <button onClick={() => { signOut(); navigate({ to: "/auth" }); }} className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="container-page mt-4 grid gap-4 lg:mt-6 lg:grid-cols-[240px_1fr] lg:gap-6">
      <aside className="rounded-2xl border border-border bg-card p-3 lg:sticky lg:top-24 lg:self-start">
        <AdminIdentity email={user.email ?? ""} userId={user.id} />
        <nav className="-mx-1 flex gap-1 overflow-x-auto lg:mx-0 lg:flex-col lg:space-y-1 lg:overflow-visible">
          {nav.map((n) => {
            const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition lg:w-full ${
                  active ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                <n.icon className="h-4 w-4" /> <span className="whitespace-nowrap">{n.label}</span>
              </Link>
            );
          })}
          <button
            onClick={async () => { await signOut(); navigate({ to: "/" }); }}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 lg:mt-2 lg:w-full"
          >
            <LogOut className="h-4 w-4" /> <span className="whitespace-nowrap">Sair</span>
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

function AdminIdentity({ email, userId }: { email: string; userId: string }) {
  const { data } = useQuery({
    queryKey: ["admin-profile", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("user_id", userId)
        .maybeSingle();
      return data ?? { display_name: null, avatar_url: null };
    },
  });
  const initial = (data?.display_name || email || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="mb-3 flex items-center gap-3 px-2 py-2">
      <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/15 text-sm font-black text-primary ring-1 ring-primary/30">
        {data?.avatar_url ? (
          <img src={data.avatar_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span>{initial}</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Painel</p>
        <p className="truncate text-sm font-semibold">{data?.display_name || email}</p>
      </div>
    </div>
  );
}
