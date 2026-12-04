-- MTT Leaderboard: user-created challenges, self-reported results, proof screenshots.
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: every statement either checks first or replaces.
--
-- What it sets up
--   challenges          one row per leaderboard, public or private
--   challenge_members   who is in it, and the name they play under there
--   challenge_results   one tournament result each, with the path of its proof
--   storage bucket      "proofs", private, images only, 3 MB a file
--
-- The rule everything below enforces
--   Nothing here trusts the browser. The anon key ships in the site's
--   JavaScript, so anybody can call this API with any payload they like.
--   What they are allowed to read or write is decided here, by row-level
--   security, and nowhere else:
--
--     * a public challenge can be read by anyone, signed in or not
--     * a private one can be read only by its members
--     * proof screenshots can be opened only by members, even when the
--       challenge is public
--     * a result can be added only by a member, only as themselves, and only
--       with a proof path inside their own folder
--     * a result can be removed by whoever submitted it, or by the organiser
--     * creating and joining go through functions, so the checks that need
--       more than one table (the invite code, the caps) cannot be skipped

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.challenges (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  description text not null default '',
  visibility  text not null default 'public',
  -- What an invite link carries. Only ever checked for private challenges.
  invite_code text not null default replace(gen_random_uuid()::text, '-', ''),
  created_at  timestamptz not null default now(),

  constraint challenges_name_length        check (char_length(btrim(name)) between 3 and 60),
  constraint challenges_description_length check (char_length(description) <= 500),
  constraint challenges_visibility         check (visibility in ('public', 'private'))
);

create table if not exists public.challenge_members (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  -- The name this player goes by in this challenge. Chosen on joining rather
  -- than copied from Google, so nobody's real name is published by default.
  display_name text not null,
  joined_at    timestamptz not null default now(),

  primary key (challenge_id, user_id),
  constraint challenge_members_name_length check (char_length(btrim(display_name)) between 2 and 24)
);

-- The standings key players by name, so two members of one challenge must
-- never share one, whatever the capitals or the spaces around it.
create unique index if not exists challenge_members_unique_name
  on public.challenge_members (challenge_id, lower(btrim(display_name)));

create index if not exists challenge_members_by_user
  on public.challenge_members (user_id);

create table if not exists public.challenge_results (
  id           uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  user_id      uuid not null,
  played_on    date not null,
  event        text not null,
  site         text not null default '',
  entrants     integer not null,
  place        integer not null,
  buy_in       numeric(10, 2) not null,
  bounties     numeric(12, 2) not null default 0,
  cashed       numeric(12, 2) not null default 0,
  -- Where the screenshot is in the "proofs" bucket. Required: a result with
  -- no proof is not a result this table will hold.
  proof_path   text not null,
  created_at   timestamptz not null default now(),

  -- Leaving a challenge, or being removed from it, takes your results along.
  constraint challenge_results_member
    foreign key (challenge_id, user_id)
    references public.challenge_members (challenge_id, user_id)
    on delete cascade,

  constraint challenge_results_event_length check (char_length(btrim(event)) between 1 and 80),
  constraint challenge_results_site_length  check (char_length(site) <= 40),
  constraint challenge_results_entrants     check (entrants between 2 and 1000000),
  constraint challenge_results_place        check (place between 1 and entrants),
  constraint challenge_results_buy_in       check (buy_in > 0 and buy_in <= 100000),
  constraint challenge_results_bounties     check (bounties >= 0 and bounties <= 10000000),
  constraint challenge_results_cashed       check (cashed >= 0 and cashed <= 100000000),
  constraint challenge_results_not_future   check (played_on <= (now() at time zone 'utc')::date + 1),
  -- The proof has to live in this player's own folder of this challenge.
  constraint challenge_results_proof_folder check (
    proof_path like challenge_id::text || '/' || user_id::text || '/%'
    and char_length(proof_path) <= 200
  )
);

create index if not exists challenge_results_by_challenge
  on public.challenge_results (challenge_id, played_on desc);

-- ---------------------------------------------------------------------------
-- Helpers the policies lean on
-- ---------------------------------------------------------------------------
-- In their own schema, which the API does not expose, so they cannot be called
-- as endpoints. SECURITY DEFINER because a policy on one table that queried
-- another table's policies, which queried the first, would recurse forever.

create schema if not exists private;

create or replace function private.is_challenge_member(p_challenge uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.challenge_members m
    where m.challenge_id = p_challenge
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_challenge_owner(p_challenge uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.challenges c
    where c.id = p_challenge
      and c.owner_id = (select auth.uid())
  );
$$;

create or replace function private.can_view_challenge(p_challenge uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.challenges c
    where c.id = p_challenge
      and (
        c.visibility = 'public'
        or c.owner_id = (select auth.uid())
        or exists (
          select 1
          from public.challenge_members m
          where m.challenge_id = c.id
            and m.user_id = (select auth.uid())
        )
      )
  );
$$;

-- A storage path is text somebody typed. Casting junk to uuid raises, and a
-- policy that raises is a policy that errors instead of saying no.
create or replace function private.try_uuid(p_text text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_text::uuid;
exception when others then
  return null;
end;
$$;

grant usage on schema private to anon, authenticated;
grant execute on all functions in schema private to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.challenges        enable row level security;
alter table public.challenge_members enable row level security;
alter table public.challenge_results enable row level security;

-- challenges: read if you may see it; rows are made by create_challenge();
-- only the organiser deletes one.
drop policy if exists "challenges are readable by those who may see them" on public.challenges;
create policy "challenges are readable by those who may see them"
  on public.challenges for select
  to anon, authenticated
  using (
    visibility = 'public'
    or owner_id = (select auth.uid())
    or private.is_challenge_member(id)
  );

drop policy if exists "organisers delete their own challenges" on public.challenges;
create policy "organisers delete their own challenges"
  on public.challenges for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- members: read if you may see the challenge; rows are made by
-- join_challenge(); you may leave, and the organiser may remove you, but the
-- organiser cannot leave their own challenge — they delete it instead.
drop policy if exists "members are readable with their challenge" on public.challenge_members;
create policy "members are readable with their challenge"
  on public.challenge_members for select
  to anon, authenticated
  using (private.can_view_challenge(challenge_id));

drop policy if exists "members leave, organisers remove" on public.challenge_members;
create policy "members leave, organisers remove"
  on public.challenge_members for delete
  to authenticated
  using (
    (user_id = (select auth.uid()) and not private.is_challenge_owner(challenge_id))
    or (user_id <> (select auth.uid()) and private.is_challenge_owner(challenge_id))
  );

-- results: read if you may see the challenge; add only as yourself, only as a
-- member; remove your own, or any of them if you are the organiser. There is
-- no update policy on purpose: a result is corrected by removing it and
-- submitting it again, so the numbers and the screenshot can never drift apart.
drop policy if exists "results are readable with their challenge" on public.challenge_results;
create policy "results are readable with their challenge"
  on public.challenge_results for select
  to anon, authenticated
  using (private.can_view_challenge(challenge_id));

drop policy if exists "members submit their own results" on public.challenge_results;
create policy "members submit their own results"
  on public.challenge_results for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and private.is_challenge_member(challenge_id)
  );

drop policy if exists "results are removed by their player or the organiser" on public.challenge_results;
create policy "results are removed by their player or the organiser"
  on public.challenge_results for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_challenge_owner(challenge_id)
  );

-- Table privileges. Row-level security decides which rows; these decide which
-- verbs exist at all. Nobody gets insert or update on challenges or members.
revoke all on public.challenges, public.challenge_members, public.challenge_results
  from anon, authenticated;

grant select         on public.challenges        to anon, authenticated;
grant delete         on public.challenges        to authenticated;
grant select         on public.challenge_members to anon, authenticated;
grant delete         on public.challenge_members to authenticated;
grant select         on public.challenge_results to anon, authenticated;
grant insert, delete on public.challenge_results to authenticated;

-- ---------------------------------------------------------------------------
-- Creating and joining
-- ---------------------------------------------------------------------------
-- Functions, because each needs to do two things as one: make the challenge
-- and seat its organiser, or check an invite code and seat a player. The
-- error messages are short codes the site translates; they are not prose.

create or replace function public.create_challenge(
  p_name         text,
  p_description  text,
  p_visibility   text,
  p_display_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  -- A cap, so one account cannot fill the public list on its own.
  if (select count(*) from public.challenges c where c.owner_id = v_user) >= 10 then
    raise exception 'too_many_challenges';
  end if;

  insert into public.challenges (owner_id, name, description, visibility)
  values (
    v_user,
    btrim(p_name),
    coalesce(btrim(p_description), ''),
    coalesce(p_visibility, 'public')
  )
  returning id into v_id;

  insert into public.challenge_members (challenge_id, user_id, display_name)
  values (v_id, v_user, btrim(p_display_name));

  return v_id;
end;
$$;

create or replace function public.join_challenge(
  p_challenge    uuid,
  p_display_name text,
  p_invite_code  text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user      uuid := auth.uid();
  v_challenge public.challenges%rowtype;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  select * into v_challenge from public.challenges c where c.id = p_challenge;
  if not found then
    raise exception 'challenge_not_found';
  end if;

  -- The same answer for a wrong code as for a challenge that is not there, so
  -- an invite link cannot be used to find out which private ones exist.
  if v_challenge.visibility = 'private'
     and v_challenge.owner_id <> v_user
     and (p_invite_code is null or p_invite_code <> v_challenge.invite_code) then
    raise exception 'challenge_not_found';
  end if;

  if exists (
    select 1 from public.challenge_members m
    where m.challenge_id = p_challenge and m.user_id = v_user
  ) then
    return; -- Already in. Joining twice is not an error.
  end if;

  if (select count(*) from public.challenge_members m where m.challenge_id = p_challenge) >= 500 then
    raise exception 'challenge_full';
  end if;

  begin
    insert into public.challenge_members (challenge_id, user_id, display_name)
    values (p_challenge, v_user, btrim(p_display_name));
  exception when unique_violation then
    raise exception 'name_taken';
  end;
end;
$$;

-- What an invite link is allowed to show somebody who is not in yet: enough
-- to know what they are being asked to join, and only with the right code.
create or replace function public.challenge_invite(
  p_challenge   uuid,
  p_invite_code text
)
returns table (id uuid, name text, description text, visibility text, members bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.name,
    c.description,
    c.visibility,
    (select count(*) from public.challenge_members m where m.challenge_id = c.id)
  from public.challenges c
  where c.id = p_challenge
    and c.invite_code = p_invite_code;
$$;

revoke all on function public.create_challenge(text, text, text, text) from public, anon;
revoke all on function public.join_challenge(uuid, text, text)         from public, anon;
revoke all on function public.challenge_invite(uuid, text)             from public;

grant execute on function public.create_challenge(text, text, text, text) to authenticated;
grant execute on function public.join_challenge(uuid, text, text)         to authenticated;
grant execute on function public.challenge_invite(uuid, text)             to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Proof screenshots
-- ---------------------------------------------------------------------------
-- A private bucket: nothing in it has a public address. Files are stored as
--   <challenge id>/<user id>/<file>
-- and the policies read the first two folders of that path.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proofs',
  'proofs',
  false,
  3145728,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Members only, even in a public challenge: a screenshot of a poker client
-- usually carries a username and sometimes a balance.
drop policy if exists "proofs are opened by members" on storage.objects;
create policy "proofs are opened by members"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'proofs'
    and private.is_challenge_member(private.try_uuid((storage.foldername(name))[1]))
  );

drop policy if exists "members upload proofs to their own folder" on storage.objects;
create policy "members upload proofs to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'proofs'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and private.is_challenge_member(private.try_uuid((storage.foldername(name))[1]))
  );

drop policy if exists "proofs are deleted by their player or the organiser" on storage.objects;
create policy "proofs are deleted by their player or the organiser"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'proofs'
    and (
      (storage.foldername(name))[2] = (select auth.uid())::text
      or private.is_challenge_owner(private.try_uuid((storage.foldername(name))[1]))
    )
  );
