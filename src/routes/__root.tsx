import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VipFloatingButton } from "@/components/VipFloatingButton";
import { useSiteSettings } from "@/lib/settings";
import { useContent } from "@/lib/content";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-black text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O achado que você procura não existe ou saiu do ar.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-110"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tente atualizar a página ou voltar ao início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-110"
          >
            Tentar novamente
          </button>
          <a href="/" className="rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-muted">
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Achados da Bella | Ofertas, Cupons e Descontos" },
      {
        name: "description",
        content:
          "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil com a curadoria da Achados da Bella.",
      },
      { name: "author", content: "Achados da Bella" },
      { property: "og:title", content: "Achados da Bella | Ofertas, Cupons e Descontos" },
      { property: "og:site_name", content: "Achados da Bella" },
      { property: "og:description", content: "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil com a curadoria da Achados da Bella." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#E83E78" },
      { name: "twitter:title", content: "Achados da Bella | Ofertas, Cupons e Descontos" },
      { name: "twitter:description", content: "Descubra ofertas verificadas, cupons e promoções das maiores lojas do Brasil com a curadoria da Achados da Bella." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/Pxx0boiZH8d5VEGshkLUA7VOXjn2/social-images/social-1784346190998-Social_Image.webp" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/Pxx0boiZH8d5VEGshkLUA7VOXjn2/social-images/social-1784346190998-Social_Image.webp" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <SiteHeadSync />
      <TypographyInjector />

      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
      <VipFloatingButton />
      <Toaster theme="dark" position="top-right" richColors />
    </QueryClientProvider>
  );
}

function SiteHeadSync() {
  const { data: site } = useSiteSettings();
  const { data: seo } = useContent("seo");
  const { data: general } = useContent("geral");
  useEffect(() => {
    if (typeof document === "undefined") return;
    // /vip manages its own SEO through Admin -> VIP Landing Page.
    const isVip = window.location.pathname.startsWith("/vip");

    if (site?.favicon_url) {
      const setIcon = (rel: string) => {
        let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
        if (!link) {
          link = document.createElement("link");
          link.rel = rel;
          document.head.appendChild(link);
        }
        link.href = site.favicon_url!;
      };
      setIcon("icon");
      setIcon("shortcut icon");
      setIcon("apple-touch-icon");
    }

    const setMeta = (selector: string, value: string | null | undefined, create?: { name?: string; property?: string }) => {
      if (!value) return;
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el && create) {
        el = document.createElement("meta");
        if (create.name) el.setAttribute("name", create.name);
        if (create.property) el.setAttribute("property", create.property);
        document.head.appendChild(el);
      }
      if (el) el.setAttribute("content", value);
    };

    if (isVip) return;

    if (site?.social_image_url) {
      setMeta('meta[property="og:image"]', site.social_image_url);
      setMeta('meta[name="twitter:image"]', site.social_image_url);
    }

    const title = seo?.meta_title || (site?.name ? (site.slogan ? `${site.name} | ${site.slogan}` : site.name) : (general?.site_name ?? null));
    if (title) document.title = title;

    setMeta('meta[name="description"]', seo?.meta_description);
    setMeta('meta[name="keywords"]', seo?.keywords, { name: "keywords" });
    setMeta('meta[name="author"]', seo?.author, { name: "author" });
    setMeta('meta[name="robots"]', seo?.robots, { name: "robots" });
    setMeta('meta[property="og:site_name"]', "Achados da Bella", { property: "og:site_name" });
    setMeta('meta[property="og:title"]', seo?.og_title || title || undefined);
    setMeta('meta[property="og:description"]', seo?.og_description || seo?.meta_description);
    setMeta('meta[name="twitter:title"]', seo?.twitter_title || title || undefined);
    setMeta('meta[name="twitter:description"]', seo?.twitter_description || seo?.meta_description);

    if (seo?.canonical_url) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = seo.canonical_url;
    }
  }, [site?.favicon_url, site?.social_image_url, site?.name, site?.slogan, seo, general?.site_name]);
  return null;
}

function TypographyInjector() {
  const { data: typo } = useContent("typography");
  if (!typo) return null;
  const css = `
    :root { font-size: ${typo.desktop.base_px}px; --responsive-spacing: ${typo.desktop.spacing_px}px; }
    @media (max-width: 767px) {
      :root { font-size: ${typo.mobile.base_px}px; --responsive-spacing: ${typo.mobile.spacing_px}px; }
    }
  `;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}


