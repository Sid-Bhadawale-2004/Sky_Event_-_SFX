-- Sky Events & SFX — Phase 3A Storage Policies for `event-videos`
-- Prerequisite: Run 0001_initial_schema.sql and create the public `event-videos` bucket.

-- 1. Public Read Access (for direct video & thumbnail playback)
drop policy if exists "event_videos_public_read" on storage.objects;
create policy "event_videos_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'event-videos');

-- 2. Authenticated Staff Upload Access
-- Owner and Admin can upload anywhere in `event-videos`.
-- Editor can only upload inside their own `<user_id>/...` folder.
drop policy if exists "event_videos_staff_insert" on storage.objects;
create policy "event_videos_staff_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'event-videos'
    and (
      public.get_my_role() in ('owner', 'admin')
      or (
        public.get_my_role() = 'editor'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    )
  );

-- 3. Staff Update Access
-- Owner and Admin can update any object in `event-videos`.
-- Editor can update only their own draft media (not linked to a published video).
drop policy if exists "event_videos_staff_update" on storage.objects;
create policy "event_videos_staff_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'event-videos'
    and (
      public.get_my_role() in ('owner', 'admin')
      or (
        public.get_my_role() = 'editor'
        and (storage.foldername(name))[1] = auth.uid()::text
        and not exists (
          select 1
          from public.videos v
          where v.is_published = true
            and (
              v.video_url like '%' || name
              or v.thumbnail_url like '%' || name
            )
        )
      )
    )
  )
  with check (
    bucket_id = 'event-videos'
    and (
      public.get_my_role() in ('owner', 'admin')
      or (
        public.get_my_role() = 'editor'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    )
  );

-- 4. Owner & Admin Delete Access (Editors cannot delete published content)
drop policy if exists "event_videos_admin_owner_delete" on storage.objects;
create policy "event_videos_admin_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'event-videos'
    and public.get_my_role() in ('owner', 'admin')
  );
