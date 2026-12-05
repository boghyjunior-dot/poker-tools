-- Player profiles: the face and the one line beside a name on a leaderboard.
--
-- Run this in the Supabase dashboard after 0001_mtt_leaderboard.sql:
-- SQL Editor -> New query -> paste -> Run. Once. Safe to run again.
--
-- What it sets up
--   profiles        one row per account: a quote, and the path of an avatar
--   storage bucket  "avatars", public, images only, 512 KB a file
--
-- Why a table of its own rather than two more columns on challenge_members
--   A profile belongs to the person, not to a leaderboard. Set it once and
--   it follows you into every leaderboard you join, including ones that did
--   not exist when you wrote it. Columns on the membership would mean
--   writing the same quote again for each board, and four boards drifting
--   out of step with each other.
--
-- Why anybody may read one
--   A public leaderboard already shows its players to anyone who opens the
--   page, signed in or not, so a profile readable only by members would be
--   a blank where the name of a public board's player should be. These are
--   two fields a person wrote about themselves in order to be seen. Nothing
--   private goes here, and the privacy page says so.
--
--   What that does mean: the user ids of accounts that have set a profile
--   can be listed by anybody with the site's public key. A public
--   leaderboard's membership is already readable in the same way, and an id
--   on its own opens nothing — every policy in 0001 asks who you are, not
--   which ids you can name.

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  -- Their line. Empty is normal and renders as no line at all, rather than
  -- as a prompt nagging them to write one.
  quote       text not null default '',
  -- Where their picture is in the "avatars" bucket, or '' for none, which
  -- falls back to the initials the table has always drawn.
  avatar_path text not null default '',
  updated_at  timestamptz not null default now(),

  -- One line on a card. Long enough for a joke, short enough that it cannot
  -- push the row it sits in off the screen.
  constraint profiles_quote_length check (char_length(quote) <= 120),
  -- The picture has to live in this player's own folder.
  constraint profiles_avatar_folder check (
    avatar_path = ''
    or split_part(avatar_path, '/', 1) = user_id::text
  )
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- Readable by everyone, writable only by its owner. There is no insert path
-- other than your own row, so a function is not needed here the way it is
-- for joining a challenge: there is nothing to check across two tables.
drop policy if exists "profiles are readable by anyone" on public.profiles;
create policy "profiles are readable by anyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "a profile is written by its owner" on public.profiles;
create policy "a profile is written by its owner"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "a profile is changed by its owner" on public.profiles;
create policy "a profile is changed by its owner"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "a profile is removed by its owner" on public.profiles;
create policy "a profile is removed by its owner"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
-- Row-level security decides which rows a role may touch. A grant decides
-- whether it may touch the table at all, and the two are separate: a table
-- with perfect policies and no grant answers every request with
--
--   42501  permission denied for table profiles
--
-- which is what this table did until these lines existed. 0001 grants the
-- same way for its three tables; this one was written without them.
grant select                 on public.profiles to anon, authenticated;
grant insert, update, delete on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- The avatars bucket
-- ---------------------------------------------------------------------------
-- Public, unlike "proofs". A leaderboard draws every player's face at once,
-- and signing a URL per row would be a round trip per row. A proof
-- screenshot can carry a username and a balance; an avatar is a picture
-- somebody chose in order to be recognised by strangers.
--
-- 512 KB because the site downscales to 256px before uploading, so anything
-- larger than this arrived some other way.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  524288,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A public bucket is readable over its public URL regardless; this makes the
-- API agree with that rather than leaving listing to depend on the service
-- key.
drop policy if exists "avatars are readable by anyone" on storage.objects;
create policy "avatars are readable by anyone"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "an avatar is uploaded to its own folder" on storage.objects;
create policy "an avatar is uploaded to its own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Replacing a picture overwrites the row for that object, so update needs the
-- same check as insert.
drop policy if exists "an avatar is replaced by its owner" on storage.objects;
create policy "an avatar is replaced by its owner"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "an avatar is deleted by its owner" on storage.objects;
create policy "an avatar is deleted by its owner"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
