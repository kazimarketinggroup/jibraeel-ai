-- =============================================================================
-- Chat attachments — storage bucket policies
-- =============================================================================
-- FIRST, create the bucket in the dashboard (the bucket itself can't be made in
-- plain SQL reliably across projects):
--   Dashboard → Storage → New bucket
--     Name:   chat-attachments
--     Public: OFF  (private — we serve via signed URLs)
--   Create it, then run this WHOLE file to attach the access policies.
--
-- Path convention the app uses:
--   chat-attachments/{org_id}/{conversation_id}/{messageId}-{filename}
-- so the first path segment is the org id — that's what these policies check.
--
-- Access: a signed-in user may read/write objects under their OWN org's folder.
-- (Finer per-conversation-membership control can be layered later; org scoping
-- already prevents cross-tenant access, which is the critical boundary.)
-- =============================================================================

-- Uploads: the object's first path segment must be the caller's org.
drop policy if exists "chat upload to my org" on storage.objects;
create policy "chat upload to my org"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

-- Reads (used when creating signed URLs): same org scoping.
drop policy if exists "chat read my org" on storage.objects;
create policy "chat read my org"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

-- Allow a sender to remove their own upload (e.g. a failed/aborted one).
drop policy if exists "chat delete my org" on storage.objects;
create policy "chat delete my org"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and owner = auth.uid()
  );

select 'chat-attachments storage policies applied' as status;
