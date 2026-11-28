# Sky Events & SFX — Phase 2 Supabase Setup Guide

This guide explains how to connect the React + Vite frontend to Supabase Auth and PostgreSQL.

> **Security Note:** Never commit `.env` or place a Supabase `service_role` / secret key in frontend code. Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the public anon/publishable key) belong in `.env`.

---

## 1. Create a Supabase Project

1. Sign in at [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Click **New project**.
3. Choose your organization, enter a project name (e.g. `sky-events-sfx`), set a strong database password, and select a region close to your users.
4. Wait for the project provisioning to complete.

---

## 2. Find Your Project URL and Anon / Publishable Key

1. In your Supabase project dashboard, open **Project Settings** (gear icon in the left sidebar).
2. Navigate to **API** (or **Data API** / **API Keys**).
3. Copy:
   - **Project URL** (`https://<your-project-ref>.supabase.co`)
   - **anon / public** (or **Publishable**) key

---

## 3. Configure Your Local `.env` File

1. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
2. Fill in your values in `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
   ```
3. Restart the Vite dev server (`npm run dev`) if it is already running so Vite picks up the new environment variables.

---

## 4. Run the SQL Migration

1. In the Supabase dashboard, open **SQL Editor** from the left sidebar.
2. Click **New query**.
3. Copy the full contents of `supabase/migrations/0001_initial_schema.sql` and paste it into the editor.
4. Click **Run** to create:
   - `public.profiles` (`owner`, `admin`, `editor` roles)
   - `public.categories`
   - `public.videos`
   - Indexes, `updated_at` trigger, `public.get_my_role()` helper, and Row Level Security (RLS) policies.

---

## 5. Securely Provision the First Owner Account

Because RLS prevents self-registration or role self-escalation, the first `owner` account must be created from the Supabase Dashboard:

1. In Supabase Dashboard, go to **Authentication → Users**.
2. Click **Add user → Create new user**.
3. Enter the Owner's email address and a strong password, and keep **Auto Confirm User** enabled.
4. Copy the newly created user's **User UID** (`uuid`).
5. Open **SQL Editor** and run:
   ```sql
   insert into public.profiles (id, full_name, role)
   values ('PASTE-USER-UUID-HERE', 'Owner Name', 'owner');
   ```
6. Visit `/admin/login` in the app and sign in with those credentials. You will be redirected to `/admin` with the `owner` role badge.

---

## 6. Create the `event-videos` Storage Bucket (Phase 3A)

1. In the Supabase Dashboard, open **Storage** from the left sidebar.
2. Click **New bucket**.
3. Configure the bucket with these required settings:
   - **Name**: `event-videos`
   - **Public bucket**: **Enabled (ON)** — allows direct public video playback via public URLs while keeping upload, update, and delete protected by RLS.
   - **File size limit**: `100 MB` (or match your Supabase plan limit, e.g., `50 MB` on Free tier).
   - **Allowed MIME types**: `video/mp4`, `video/webm`, `image/jpeg`, `image/png`, `image/webp`.
4. Click **Create bucket**.

---

## 7. Run the Storage Policy Migration

1. Open **SQL Editor** in the Supabase Dashboard and click **New query**.
2. Copy the contents of `supabase/migrations/0002_storage_policies.sql` and paste it into the editor.
3. Click **Run** to apply the `storage.objects` policies for `bucket_id = 'event-videos'`:
   - Public read access for video playback (`anon` and `authenticated`).
   - Authenticated `owner`, `admin`, and `editor` upload access (editors scoped to their own `<user_id>/...` folder).
   - `owner` and `admin` update/delete access; `editor` restricted to updating only their own unpublished draft media.

---

## 8. Test an Upload with the Owner Account

1. Sign in at `/admin/login` using your provisioned **Owner** account so an active authenticated session exists in the browser.
2. You can verify the storage bucket and policies directly in the Supabase Dashboard (**Storage → `event-videos` → Upload file**) or by calling `uploadEventVideo(...)` from `src/lib/videoUpload.js` while signed in as the Owner.
3. Confirm that:
   - The uploaded `.mp4` appears under `event-videos/<owner-uuid>/videos/...`.
   - Its public URL loads directly in a browser tab.
   - A matching metadata row is created in **Table Editor → `videos`**.

---

## 9. Migrate Local Background and Effect Videos

The local background/effect videos can be copied to the existing public `event-videos` bucket without changing database schema or Storage policies. After a successful migration, source originals are retained in the non-public `video-originals/` archive and are excluded from Vite's production output.

1. Confirm the bucket is public, allows `video/mp4` and `video/webm`, and has a file size limit above the largest source (about 13 MB). The local source files are read from `video-originals/`.
2. From the project root, inspect the planned files and destinations:
   ```bash
   npm run migrate:videos -- --dry-run
   ```
3. Run the migration from an interactive terminal:
   ```bash
   npm run migrate:videos
   ```
4. Sign in at the prompt with an existing **Owner** or **Admin** account. The password is entered locally with terminal echo disabled. Do not provide a service-role key; the command uses the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configuration.
5. The migration uploads one file at a time, never overwrites an existing object, compares SHA-256 hashes, and checks public HEAD, byte-range, MIME and cache headers. Transient upload errors are retried; after each error the command checks whether Storage accepted the upload before retrying.
6. Review the newest `reports/supabase-video-migration-<timestamp>.json`. Each run keeps its own report. Only after all files verify does the command write `src/data/migrated-video-assets.json`; rebuild with `npm run build` and deploy that build to activate the Supabase URLs.

Files are grouped under `hero/`, `about/`, `sfx-machines/`, and `effects/`. There are no local gallery videos; the existing database-backed public gallery remains at its existing object paths. Editors cannot upload to these top-level folders under the existing policy, so an Owner/Admin login is required. Do not change SQL policies or schema for this migration.

