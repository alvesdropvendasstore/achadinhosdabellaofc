# Responsive CMS — Desktop and Mobile as independent layouts

One website, one database, one set of products/categories/banners. Only the **presentation layer** becomes independent per viewport. All new settings live inside the existing `settings` table as JSON blobs — no schema changes to content tables.

## 1. Content model (single source of truth, per-viewport presentation)

Extend `src/lib/content.ts` with viewport-scoped settings. Every new key stores `{ desktop, mobile }` shape so content is shared, presentation is not.

New/updated `settings` keys:

- `hero` → `{ desktop: HeroConfig, mobile: HeroConfig }` (image, title, subtitle, badge, primary/secondary CTA, height, padding, font sizes, alignment). Existing single-hero data is migrated into `desktop` and cloned as a starting point for `mobile`.
- `newsletter` → adds `desktop.background_url`, `mobile.background_url` alongside the existing shared text fields.
- `layout` (new) → per-viewport homepage section order + visibility:
  ```
  {
    desktop: { sections: [{ id: "hero"|"categories"|"hot"|"trending"|"new"|"newsletter", visible: true }, ...] },
    mobile:  { sections: [...] }
  }
  ```
- `mobile` (existing) is superseded by two new keys:
  - `categories_layout` → `{ desktop: {...}, mobile: {...} }` (count on home, card size, spacing, show "view all").
  - `filters` → `{ desktop: {...}, mobile: {...} }` (which filter blocks appear: category / store / price).
- `typography` (new) → two global scales: `{ desktop: { baseFontPx, spacingUnitPx }, mobile: { baseFontPx, spacingUnitPx } }`. Applied as CSS variables on `<html>` per viewport via a `<style>` block in `__root.tsx`.

Products, categories, stores, coupons, banners, posts, pages remain untouched — they are the shared content.

## 2. Viewport detection and rendering

- Keep `useIsMobile()` and add a small `useViewport()` hook returning `"desktop" | "mobile"` (SSR-safe, defaults to `desktop` on server so SEO/OG is unchanged).
- Home renders one section list, chosen by `useViewport()`, iterating `layout[viewport].sections` in order. Each section id maps to an existing component (Hero, CategoryGrid, ProductGrid strip, NewsletterSection).
- `Hero` reads `hero.desktop` or `hero.mobile`. Only the active variant's image URL is rendered — the other is never referenced, so the browser never downloads the unused one. Images use `loading="eager"` on the first section and `loading="lazy"` on the rest.
- `CategoryGrid` reads `categories_layout[viewport]`.
- `ofertas.tsx` filters read `filters[viewport]` to decide which blocks to render.

## 3. Admin — Responsive editor

Rework `admin.conteudo.tsx` around a top-level viewport switch:

```text
[ Desktop | Mobile ]    ← global switch, persists in URL (?device=desktop)
────────────────────────────────────────
Tabs: Geral · Hero · Newsletter · Layout · Categorias · Filtros · Rodapé · Parceiros · Sociais · SEO · Tipografia
```

- Shared tabs (Geral, Rodapé, Parceiros, Sociais, SEO) ignore the switch — they edit shared content.
- Viewport-specific tabs (Hero, Newsletter background, Layout order, Categorias, Filtros, Tipografia) write into the `desktop` or `mobile` branch of their setting.
- Layout tab: drag-and-drop list of sections with visibility toggle, per viewport. Uses `@dnd-kit` (already common in this stack; will install if missing).
- Preview switch in Admin toolbar: buttons "Preview Desktop" / "Preview Mobile" open `/` in a new tab with `?preview=desktop|mobile` query, which forces `useViewport()` for that session (localStorage flag). This lets the admin preview either layout regardless of their real device.

## 4. Mobile admin experience

- Admin shell (`admin.tsx`): on mobile, sidebar collapses into a bottom sheet nav + hamburger drawer. Sidebar items become large touch targets. Forms across admin routes get `space-y` bumps, full-width inputs, and larger buttons at `< sm`.
- The device switch inside Admin → Conteúdo is independent of the real device, so an administrator on a phone can still edit the desktop layout, and vice versa.
- No behavior change on desktop.

## 5. Image uploads (already responsive-capable)

`ImageUploader` stays as-is. Two uploaders appear side by side in the Hero tab (Desktop image, Mobile image) and in the Newsletter tab (Desktop bg, Mobile bg). Each writes to its own field in the appropriate viewport branch. Uploads still go to the `site-assets` bucket.

## 6. Performance

- Only the active viewport's Hero/Newsletter image URL is emitted into the DOM.
- Category and product data queries are unchanged and shared.
- `layout.sections` is read once from the `settings` cache — no extra queries.

## 7. Backward compatibility

- All existing routes, URLs, and SEO tags unchanged.
- On first load, a small migration helper in `content.ts` reads the current `hero` / `mobile` / `newsletter` values and shapes them into `{ desktop, mobile }` in memory if the DB still holds the legacy shape. Saving from admin persists the new shape. No SQL migration required.
- Stores, products, categories, coupons, banners, auth, RLS: unchanged.

## Technical notes

- New file: `src/lib/viewport.ts` (hook + `?preview=` override).
- Updated: `src/lib/content.ts` (types + defaults + shape migrator).
- Updated: `src/components/Hero.tsx`, `src/components/CategoryGrid.tsx`, `src/routes/index.tsx`, `src/routes/ofertas.tsx`.
- Updated: `src/routes/admin.tsx` (mobile nav), `src/routes/admin.conteudo.tsx` (viewport switch, new tabs, DnD layout editor, dual uploaders).
- New: `src/components/admin/LayoutOrderEditor.tsx`, `src/components/admin/ViewportSwitch.tsx`.
- Package add: `@dnd-kit/core`, `@dnd-kit/sortable` (if not already present).
- Typography variables applied via inline `<style>` injected from `__root.tsx` reading the `typography` setting; falls back to current Tailwind defaults if unset.

## Out of scope for this pass

- Per-section (not global) typography overrides — the global scale answer covers this.
- Menu builder changes — the existing footer/menu system stays.
- Blog and posts layout — unchanged.

Approve to build.
