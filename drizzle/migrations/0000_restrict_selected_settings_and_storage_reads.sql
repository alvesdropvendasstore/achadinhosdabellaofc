DROP POLICY IF EXISTS "public read settings" ON public.settings;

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
    'vip_page'
  )
);

DROP POLICY IF EXISTS "read_products" ON storage.objects;
CREATE POLICY "read_products"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'products'
  AND public.is_staff((select auth.uid()))
);

DROP POLICY IF EXISTS "public read media" ON storage.objects;
CREATE POLICY "public read media"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'media'
  AND public.is_staff((select auth.uid()))
);

DROP POLICY IF EXISTS "read_avatars" ON storage.objects;
CREATE POLICY "read_avatars"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    owner_id = (select auth.uid()::text)
    OR public.is_staff((select auth.uid()))
  )
);

DROP POLICY IF EXISTS "read_site-assets" ON storage.objects;
CREATE POLICY "read_site-assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'site-assets'
  AND public.is_staff((select auth.uid()))
);