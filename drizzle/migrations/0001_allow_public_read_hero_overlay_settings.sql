DROP POLICY IF EXISTS "public read published settings" ON public.settings;

CREATE POLICY "public read published settings"
ON public.settings
FOR SELECT
TO anon, authenticated
USING (
  key IN (
    'site',
    'geral',
    'hero',
    'newsletter',
    'footer',
    'parceiros',
    'sociais',
    'seo',
    'mobile',
    'hero_v',
    'newsletter_bg',
    'layout',
    'categories_v',
    'filters_v',
    'typography',
    'auth',
    'vip_page',
    'hero_overlay'
  )
);
