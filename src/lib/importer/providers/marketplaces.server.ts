// Independent marketplace modules. Each one is self-contained: disabling or
// editing one never affects the others. To support a new store, add a module
// here and register it in registry.server.ts — nothing else changes.

import { BaseProvider, FEED_FIELD, OAUTH_FIELDS, type ProviderProduct } from "./base.server";
import type { CredentialField, MarketplaceId } from "../types";

class AmazonProvider extends BaseProvider {
  readonly id: MarketplaceId = "amazon";
  readonly hosts = /(^|\.)(amazon\.[a-z.]+|amzn\.to|amzn\.com)$/i;
  readonly supportsWebhook = false;
  readonly hint = "Product Advertising API v5 (PA-API). Requer conta aprovada no Amazon Associates.";
  protected readonly implementsApi = true;
  readonly credentialFields: CredentialField[] = [
    { key: "api_key", label: "Access Key", secret: true },
    { key: "client_secret", label: "Secret Key", secret: true },
    { key: "partner_tag", label: "Partner Tag (associado)", secret: false },
    { key: "region", label: "Região (ex.: us-east-1)", secret: false },
  ];

  /** Keeps only the /dp/ASIN portion so the same product is never duplicated. */
  canonicalize(url: string): string {
    const base = super.canonicalize(url);
    const asin = base.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
    if (!asin) return base;
    try {
      const u = new URL(base);
      return `${u.origin}/dp/${asin.toUpperCase()}`;
    } catch {
      return base;
    }
  }

  normalize(product: ProviderProduct): ProviderProduct {
    const p = super.normalize(product);
    return { ...p, title: p.title.replace(/\s*[-–|]\s*Amazon\.com?\.?br?.*$/i, "").trim() };
  }
}

class MercadoLivreProvider extends BaseProvider {
  readonly id: MarketplaceId = "mercado-livre";
  readonly hosts = /(^|\.)(mercadolivre\.com(\.br)?|mercadolibre\.com(\.[a-z]+)?|mlb\.la|meli\.li)$/i;
  readonly supportsWebhook = true;
  readonly hint = "API de Afiliados/Items do Mercado Livre (OAuth2). Suporta notificações por webhook.";
  protected readonly implementsApi = true;
  readonly credentialFields: CredentialField[] = OAUTH_FIELDS;

  canonicalize(url: string): string {
    const base = super.canonicalize(url);
    const mlb = base.match(/(MLB-?\d{6,})/i)?.[1]?.replace("-", "");
    return mlb ? `https://www.mercadolivre.com.br/p/${mlb.toUpperCase()}` : base;
  }
}

class ShopeeProvider extends BaseProvider {
  readonly id: MarketplaceId = "shopee";
  readonly hosts = /(^|\.)(shopee\.[a-z.]+|shp\.ee)$/i;
  readonly supportsWebhook = false;
  readonly hint = "Shopee Affiliate Open API (App ID + Secret assinados por HMAC).";
  protected readonly implementsApi = true;
  readonly credentialFields: CredentialField[] = [
    { key: "client_id", label: "App ID", secret: false },
    { key: "client_secret", label: "App Secret", secret: true },
    { key: "access_token", label: "Access Token", secret: true },
  ];
}

class AliExpressProvider extends BaseProvider {
  readonly id: MarketplaceId = "aliexpress";
  readonly hosts = /(^|\.)(aliexpress\.[a-z.]+)$/i;
  readonly hint = "AliExpress Affiliate API (portais.aliexpress.com).";
  protected readonly implementsApi = true;
  readonly credentialFields: CredentialField[] = OAUTH_FIELDS;
}

class MagazineLuizaProvider extends BaseProvider {
  readonly id: MarketplaceId = "magazine-luiza";
  readonly hosts = /(^|\.)(magazineluiza\.com\.br|magazinevoce\.com\.br|magalu\.com)$/i;
  readonly hint = "Magalu Parceiros / feed de produtos do programa de afiliados.";
  protected readonly implementsApi = true;
  protected readonly implementsFeed = true;
  readonly credentialFields: CredentialField[] = [...OAUTH_FIELDS, FEED_FIELD];
}

class CasasBahiaProvider extends BaseProvider {
  readonly id: MarketplaceId = "casas-bahia";
  readonly hosts = /(^|\.)(casasbahia\.com\.br)$/i;
  readonly hint = "Feed de produtos Via / Casas Bahia.";
  protected readonly implementsFeed = true;
  readonly credentialFields: CredentialField[] = [{ key: "api_key", label: "Token do programa", secret: true }, FEED_FIELD];
}

class KabumProvider extends BaseProvider {
  readonly id: MarketplaceId = "kabum";
  readonly hosts = /(^|\.)(kabum\.com\.br)$/i;
  readonly hint = "Feed XML/CSV do programa de afiliados KaBuM!.";
  protected readonly implementsFeed = true;
  readonly credentialFields: CredentialField[] = [{ key: "api_key", label: "Token do programa", secret: true }, FEED_FIELD];
}

class AmericanasProvider extends BaseProvider {
  readonly id: MarketplaceId = "americanas";
  readonly hosts = /(^|\.)(americanas\.com\.br)$/i;
  readonly hint = "Feed de produtos Americanas / Lojas B2W.";
  protected readonly implementsFeed = true;
  readonly credentialFields: CredentialField[] = [{ key: "api_key", label: "Token do programa", secret: true }, FEED_FIELD];
}

class TemuProvider extends BaseProvider {
  readonly id: MarketplaceId = "temu";
  readonly hosts = /(^|\.)(temu\.com)$/i;
  readonly hint = "Temu Affiliate Open API.";
  protected readonly implementsApi = true;
  readonly credentialFields: CredentialField[] = [
    { key: "client_id", label: "App Key", secret: false },
    { key: "client_secret", label: "App Secret", secret: true },
    { key: "access_token", label: "Access Token", secret: true },
  ];
}

class SheinProvider extends BaseProvider {
  readonly id: MarketplaceId = "shein";
  readonly hosts = /(^|\.)(shein\.com(\.br)?)$/i;
  readonly hint = "SHEIN Affiliate API / feed de catálogo.";
  protected readonly implementsApi = true;
  protected readonly implementsFeed = true;
  readonly credentialFields: CredentialField[] = [...OAUTH_FIELDS, FEED_FIELD];
}

/** Fallback module for any other store: web import only. */
class GenericProvider extends BaseProvider {
  readonly id: MarketplaceId = "outro";
  readonly hosts = /.*/;
  readonly hint = "Qualquer outra loja: leitura da página pública.";
  detect(): boolean {
    return true;
  }
}

export const PROVIDER_MODULES = [
  new AmazonProvider(),
  new MercadoLivreProvider(),
  new ShopeeProvider(),
  new AliExpressProvider(),
  new MagazineLuizaProvider(),
  new CasasBahiaProvider(),
  new KabumProvider(),
  new AmericanasProvider(),
  new TemuProvider(),
  new SheinProvider(),
];

export const GENERIC_PROVIDER = new GenericProvider();
