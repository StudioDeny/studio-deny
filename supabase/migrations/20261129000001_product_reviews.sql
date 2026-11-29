-- Product reviews (verified buyers only) + public review-images storage bucket.

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_slug text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text NOT NULL,
  body text NOT NULL,
  images text[] NOT NULL DEFAULT '{}',
  verified_purchase boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_reviews_slug_idx ON public.product_reviews (product_slug, created_at DESC);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews: public read" ON public.product_reviews;
CREATE POLICY "reviews: public read" ON public.product_reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "reviews: verified buyer insert" ON public.product_reviews;
CREATE POLICY "reviews: verified buyer insert" ON public.product_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE lower(o.user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        AND o.status <> 'CANCELLED'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(o.items) AS item
          WHERE item ->> 'slug' = product_slug
        )
    )
  );

DROP POLICY IF EXISTS "reviews: owner or admin delete" ON public.product_reviews;
CREATE POLICY "reviews: owner or admin delete" ON public.product_reviews
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_or_staff());

-- Public bucket for customer review photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('review-images', 'review-images', true, 10485760, ARRAY['image/*'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "review-images: public read" ON storage.objects;
CREATE POLICY "review-images: public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'review-images');

DROP POLICY IF EXISTS "review-images: auth upload" ON storage.objects;
CREATE POLICY "review-images: auth upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'review-images');

