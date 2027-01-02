import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { useSiteSettings } from "@/lib/settings";
import { toast } from "sonner";
import { Mail, Lock, Loader2, ShoppingBag, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { session, isStaff, loading: authLoading } = useAuth();
  const { data: auth } = useContent("auth");
  const { data: site } = useSiteSettings();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Every authenticated account should leave the login page after OAuth/password
    // sign-in. Staff go to the admin panel; customers go to the public storefront.
    if (!authLoading && session) {
      navigate({ to: isStaff ? "/admin" : "/", replace: true });
    }
  }, [session, isStaff, authLoading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        toast.success("Bem-vindo(a) de volta!");
      } else {
        const { error } = await supabase.auth.signUp({
          email, password: pw,
          options: { emailRedirectTo: window.location.origin + "/" },
        });
        if (error) throw error;
        toast.success("Conta criada! Verifique seu e-mail se necessário.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao autenticar");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/auth",
      });
      if (result.error) throw new Error(String((result.error as Error).message ?? result.error));
      // Lovable OAuth can complete without a full-page redirect (tokens are
      // applied by the Lovable adapter). In that case, release the button
      // instead of leaving the user stuck in an infinite loading state.
      if (!result.redirected) setLoading(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro Google");
      setLoading(false);
    }
  };

  const logo = auth?.logo_url ?? site?.logo_url ?? null;
  const brand = auth?.brand_name || site?.name || "[NOME DA MARCA]";
  const title = mode === "in" ? auth?.signin_title ?? "Entrar" : auth?.signup_title ?? "Criar conta";
  const subtitle = mode === "in" ? auth?.signin_subtitle ?? "" : auth?.signup_subtitle ?? "";

  return (
    <div className="container-page flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md rounded-2xl border border-primary/15 bg-card p-6 shadow-card sm:rounded-3xl sm:p-8">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          {logo ? (
            <img src={logo} alt={brand} className="h-10 w-auto max-w-[160px] object-contain" />
          ) : (
            <>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-glow">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <span className="text-lg font-black tracking-[0.12em] text-primary">{brand}</span>
            </>
          )}
        </Link>

        <h1 className="text-center text-2xl font-black sm:text-3xl">{title}</h1>
        {subtitle && (
          <p className="mt-2 text-center text-sm text-muted-foreground">{subtitle}</p>
        )}

        <button
          onClick={google}
          disabled={loading}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-3 text-sm font-bold transition hover:border-primary disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          {auth?.google_button_text || "Continuar com Google"}
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> {auth?.divider_text || "ou"} <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">E-mail</span>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder={auth?.email_placeholder || "voce@email.com"} />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Senha</span>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5">
              <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input required minLength={6} type={showPassword ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} className="w-full min-w-0 bg-transparent text-sm outline-none" placeholder={auth?.password_placeholder || "••••••••"} />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-black text-primary-foreground shadow-glow transition hover:brightness-110 disabled:opacity-60">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "in"
              ? auth?.signin_button_text || "Entrar"
              : auth?.signup_button_text || "Criar conta"}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="mt-5 w-full text-center text-xs text-muted-foreground transition hover:text-primary"
        >
          {mode === "in"
            ? auth?.switch_to_signup_text || "Não tem conta? Criar agora"
            : auth?.switch_to_signin_text || "Já tem conta? Entrar"}
        </button>
      </div>
    </div>
  );
}
