-- Chactivo / Supabase migration 036
-- OPIN media read policy.
-- Prepared locally. NOT executed by this task: run it manually in the
-- Supabase SQL Editor when you want OPIN photos to be visible to everyone.
--
-- Why this is needed:
--   `card-media` is a private bucket (public = false). Migration 032 already
--   grants signed-URL reads on it for the owner and for objects referenced by
--   a visible, non-expired Baul card. OPIN photos live in the same bucket, so
--   without this policy only the author could load their own photo and every
--   other visitor would see the "Sin foto de perfil" placeholder.
--
-- How it works:
--   A signed URL can be created when the requester is the owner of the folder,
--   OR when the exact object path is referenced by an OPIN post that is still
--   active and not deleted. Deleting or deactivating the post closes access.

drop policy if exists opin_media_visible_read on storage.objects;
create policy opin_media_visible_read on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'card-media'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
      from public.opin_posts p
      where p.is_active = true
        and p.deleted_at is null
        and p.image_url = name
    )
  )
);

-- The upload itself reuses the existing owner-write policy on `card-media`
-- (`card_media_owner_write`, migration 004): a user can only write inside
-- their own `<uid>/...` folder. No new write policy is required.
--
-- Note: OPIN photos are stored as the object PATH
-- (e.g. "<uid>/opin/<uuid>.webp") in `opin_posts.image_url`, following the
-- same convention as `baul_cards.foto_path`. The app turns that path into a
-- signed URL when it reads the feed (supabaseOpinService.hydrateOpinMedia).
