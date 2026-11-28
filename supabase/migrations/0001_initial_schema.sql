-- Sky Events & SFX — Initial Database Schema & Row Level Security
-- Run this migration in your Supabase SQL Editor.

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'editor' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category_id uuid references public.categories (id) on delete set null,
  video_url text not null,
  thumbnail_url text,
  orientation text not null default 'portrait' check (orientation in ('portrait', 'landscape')),
  is_published boolean not null default false,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Indexes
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_categories_slug on public.categories (slug);
create index if not exists idx_videos_category_id on public.videos (category_id);
create index if not exists idx_videos_is_published on public.videos (is_published);
create index if not exists idx_videos_uploaded_by on public.videos (uploaded_by);
create index if not exists idx_videos_created_at on public.videos (created_at desc);

-- 4. Updated-at Trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_videos_updated_at on public.videos;
create trigger trg_videos_updated_at
  before update on public.videos
  for each row
  execute function public.set_updated_at();

-- 5. Security Helper (SECURITY DEFINER avoids recursive RLS checks on profiles)
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_my_role() from public;
grant execute on function public.get_my_role() to authenticated;

-- 6. Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.videos enable row level security;

-- 7. Profiles Policies
-- Authenticated admins can read their own profile; Owner can read all profiles.
drop policy if exists "profiles_select_self_or_owner" on public.profiles;
create policy "profiles_select_self_or_owner"
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or public.get_my_role() = 'owner'
  );

-- Only Owner can create, update, or delete profiles/roles (prevents self-escalation).
drop policy if exists "profiles_insert_owner_only" on public.profiles;
create policy "profiles_insert_owner_only"
  on public.profiles
  for insert
  to authenticated
  with check (public.get_my_role() = 'owner');

drop policy if exists "profiles_update_owner_only" on public.profiles;
create policy "profiles_update_owner_only"
  on public.profiles
  for update
  to authenticated
  using (public.get_my_role() = 'owner')
  with check (public.get_my_role() = 'owner');

drop policy if exists "profiles_delete_owner_only" on public.profiles;
create policy "profiles_delete_owner_only"
  on public.profiles
  for delete
  to authenticated
  using (public.get_my_role() = 'owner');

-- 8. Categories Policies
-- Public visitors can read categories.
drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public"
  on public.categories
  for select
  to anon, authenticated
  using (true);

-- Owner and Admin can manage categories.
drop policy if exists "categories_insert_admin_owner" on public.categories;
create policy "categories_insert_admin_owner"
  on public.categories
  for insert
  to authenticated
  with check (public.get_my_role() in ('owner', 'admin'));

drop policy if exists "categories_update_admin_owner" on public.categories;
create policy "categories_update_admin_owner"
  on public.categories
  for update
  to authenticated
  using (public.get_my_role() in ('owner', 'admin'))
  with check (public.get_my_role() in ('owner', 'admin'));

drop policy if exists "categories_delete_admin_owner" on public.categories;
create policy "categories_delete_admin_owner"
  on public.categories
  for delete
  to authenticated
  using (public.get_my_role() in ('owner', 'admin'));

-- 9. Videos Policies
-- Public visitors can read published videos; authenticated staff can read all videos.
drop policy if exists "videos_select_published_or_staff" on public.videos;
create policy "videos_select_published_or_staff"
  on public.videos
  for select
  to anon, authenticated
  using (
    is_published = true
    or public.get_my_role() in ('owner', 'admin', 'editor')
  );

-- Owner, Admin, and Editor can upload/insert videos.
drop policy if exists "videos_insert_staff" on public.videos;
create policy "videos_insert_staff"
  on public.videos
  for insert
  to authenticated
  with check (
    public.get_my_role() in ('owner', 'admin')
    or (
      public.get_my_role() = 'editor'
      and uploaded_by = auth.uid()
    )
  );

-- Owner, Admin, and Editor can edit videos.
drop policy if exists "videos_update_staff" on public.videos;
create policy "videos_update_staff"
  on public.videos
  for update
  to authenticated
  using (public.get_my_role() in ('owner', 'admin', 'editor'))
  with check (public.get_my_role() in ('owner', 'admin', 'editor'));

-- Owner and Admin can delete any video; Editor can only delete unpublished drafts.
drop policy if exists "videos_delete_admin_owner_or_editor_draft" on public.videos;
create policy "videos_delete_admin_owner_or_editor_draft"
  on public.videos
  for delete
  to authenticated
  using (
    public.get_my_role() in ('owner', 'admin')
    or (
      public.get_my_role() = 'editor'
      and is_published = false
    )
  );
