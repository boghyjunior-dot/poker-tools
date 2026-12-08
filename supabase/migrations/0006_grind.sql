-- ---------------------------------------------------------------------------
-- Grind: the schedule, the results log, the library and the bankrolls, in an
-- account rather than in one browser.
--
-- These four lists are the only things on the site that cannot be worked out
-- again. A calculator answers a question and forgets it; a year of results is
-- a year of evenings, and until now it lived in IndexedDB — which is to say
-- in one browser, on one device, gone the moment somebody clears site data or
-- changes laptop. That was said plainly on the page, and it was the reason
-- Grind was held back from the live site for as long as it was: shipping a
-- store you can lose in one click is a promise not worth making.
--
-- So Grind now asks you to sign in, and what you put in it goes here. That is
-- the whole of the trade: an account, in exchange for the list surviving the
-- device.
--
-- Why one table and not four
--   `entries`, `schedule`, `library` and `bankrolls` are four different
--   shapes, and all four have already changed shape twice. Columns would mean
--   a migration every time a field is added, and a browser running yesterday's
--   bundle writing rows today's schema rejects. The app has never trusted a
--   stored record anyway — every one of them comes back through a `parseStored`
--   that keeps what parses and drops what does not, because a row written by
--   an older version of this app is exactly as untrusted as one from anywhere
--   else. A jsonb payload is that same discipline, one layer down: Postgres
--   holds the document and the browser decides what it means.
--
--   It is also the shape `src/lib/localDb.ts` already has — four named stores,
--   each keyed by the `id` on its records, read all and write all. This is
--   that file with the network in the middle, which is why `cloudDb.ts` is
--   about as short as it is.
--
-- Why nobody may write a row directly
--   Same reasoning as 0004: there is no insert, update or delete policy on
--   the table, deliberately. Every write goes through one of the three
--   functions below, which is where the caps live — the most rows one list
--   may hold and the most one record may weigh. A policy cannot count rows,
--   and a store the browser could write without limit is a store one loop
--   can fill.
--
-- Needs nothing but auth. Run it in the SQL editor; safe to run again.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- The table.
-- ---------------------------------------------------------------------------

create table if not exists public.grind_records (
  user_id uuid not null references auth.users (id) on delete cascade,

  -- Which list. Named rather than free text so a typo in the browser cannot
  -- quietly open a fifth store nothing reads.
  store text not null,

  -- The record's own id, as the app generates it. Text, because these are
  -- the ids the app has always used — timestamps, slugs, GG's tournament
  -- numbers — and renumbering a year of results to fit a bigserial would
  -- break every reference to them.
  id text not null,

  -- The record. An object, always: an array or a bare number here would be a
  -- bug in the caller rather than a document worth keeping.
  payload jsonb not null,

  updated_at timestamptz not null default now(),

  primary key (user_id, store, id),

  constraint grind_records_store
    check (store in ('schedule', 'entries', 'library', 'bankrolls')),
  constraint grind_records_id
    check (length(id) between 1 and 128),
  constraint grind_records_payload
    check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 8192)
);

comment on table public.grind_records is
  'The four Grind lists, one row per record. Readable only by the account it belongs to; writable only through grind_replace, grind_restore and grind_put.';

comment on column public.grind_records.payload is
  'The record as the browser stores it. The shape is the app''s, not the database''s — see the note at the top of this file.';

-- ---------------------------------------------------------------------------
-- Who may read what.
-- ---------------------------------------------------------------------------

alter table public.grind_records enable row level security;

drop policy if exists "a grind record is readable by its owner" on public.grind_records;
create policy "a grind record is readable by its owner"
  on public.grind_records for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- No insert, update or delete policy, deliberately. See the note at the top.

-- ---------------------------------------------------------------------------
-- The caps.
-- ---------------------------------------------------------------------------

create schema if not exists private;

-- Generous enough that nobody playing poker will meet them, and small enough
-- that one account cannot be a hosting bill. Five thousand tournaments is
-- about fifteen years of playing every night.
create or replace function private.grind_limit(p_store text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_store
    when 'entries'   then 5000
    when 'schedule'  then 500
    when 'library'   then 500
    when 'bankrolls' then 64
    else 0
  end;
$$;

-- ---------------------------------------------------------------------------
-- Replacing a list.
-- ---------------------------------------------------------------------------

-- The validated replace, shared by the two callable functions below.
--
-- Private, and taking the account as an argument rather than reading
-- auth.uid() itself, which is the point: there is exactly one place that
-- decides what a well-formed list is and what the caps are, and the callers
-- differ only in how many lists they hand it. A second copy of these checks
-- is a second chance for them to drift.
--
-- Returns the number of rows the store ends up with — counted, not assumed.
-- A browser that thinks it saved forty results when the store kept none is
-- the failure worth catching, and counting what is actually there is the only
-- way to catch it.
create or replace function private.grind_write(
  p_user    uuid,
  p_store   text,
  p_records jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer := private.grind_limit(p_store);
  v_count integer;
begin
  if p_user is null then
    raise exception 'not_signed_in';
  end if;
  if v_limit = 0 then
    raise exception 'unknown_store';
  end if;
  if p_records is null or jsonb_typeof(p_records) <> 'array' then
    raise exception 'not_a_list';
  end if;
  if jsonb_array_length(p_records) > v_limit then
    raise exception 'too_many';
  end if;

  -- Checked before anything is written, so a list with one bad record in it
  -- leaves the stored one exactly as it was rather than half replaced.
  --
  -- The coalesce is load-bearing, and the first version of this file did not
  -- have it. A record with no `id` at all gives `jsonb_typeof(null)`, which
  -- is null rather than a type name, so `<> 'string'` was null rather than
  -- true and `exists` found nothing to complain about. The record then got as
  -- far as the not-null constraint on the column — safe, because the delete
  -- above and this insert are one transaction, but it reached the caller as a
  -- constraint name instead of a sentence.
  if exists (
    select 1
    from jsonb_array_elements(p_records) as e(value)
    where coalesce(jsonb_typeof(e.value), 'missing') <> 'object'
       or coalesce(jsonb_typeof(e.value -> 'id'), 'missing') <> 'string'
       or coalesce(length(e.value ->> 'id'), 0) not between 1 and 128
  ) then
    raise exception 'bad_record';
  end if;

  delete from public.grind_records r
  where r.user_id = p_user
    and r.store = p_store
    and not exists (
      select 1 from jsonb_array_elements(p_records) as e(value)
      where e.value ->> 'id' = r.id
    );

  -- `distinct on` because a list may arrive with the same id twice, and an
  -- upsert that touches one row twice in a statement is an error rather than
  -- a last-one-wins. Last one wins.
  insert into public.grind_records (user_id, store, id, payload)
  select p_user, p_store, s.id, s.payload
  from (
    select distinct on (e.value ->> 'id')
           e.value ->> 'id' as id,
           e.value          as payload
    from jsonb_array_elements(p_records) with ordinality as e(value, ord)
    order by e.value ->> 'id', e.ord desc
  ) s
  on conflict (user_id, store, id) do update
    set payload = excluded.payload,
        updated_at = now();

  select count(*) into v_count
  from public.grind_records r
  where r.user_id = p_user and r.store = p_store;

  return v_count;
end;
$$;

-- What a page calls when one of its lists changes: here is the list, make the
-- stored one match it.
create or replace function public.grind_replace(p_store text, p_records jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  return private.grind_write(auth.uid(), p_store, p_records);
end;
$$;

-- ---------------------------------------------------------------------------
-- Putting a backup back.
-- ---------------------------------------------------------------------------

-- All four lists, or none of them.
--
-- One function rather than four calls from the browser, and that is the whole
-- reason it exists. A restore that stops half way leaves the worst state this
-- app can be in: last week's results beside this week's schedule, with
-- nothing on screen admitting the two came from different days. Inside one
-- function it is inside one transaction, so a failure anywhere rolls the lot
-- back and the account is either the backup or exactly what it was before.
-- `writeStores` in src/lib/localDb.ts goes to the same trouble locally, for
-- the same reason and in nearly the same words.
--
-- A list left out of `p_stores` is left alone rather than emptied: a caller
-- saying nothing about a store is not a caller saying the store is empty. A
-- backup file always carries all four.
--
-- Returns the counts, one per store, for the page to show.
create or replace function public.grind_restore(p_stores jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  v_store  text;
  v_counts jsonb := '{}'::jsonb;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;
  if p_stores is null or jsonb_typeof(p_stores) <> 'object' then
    raise exception 'not_a_backup';
  end if;

  foreach v_store in array array['entries', 'schedule', 'library', 'bankrolls'] loop
    if p_stores ? v_store then
      v_counts := v_counts || jsonb_build_object(
        v_store,
        private.grind_write(v_user, v_store, p_stores -> v_store)
      );
    end if;
  end loop;

  return v_counts;
end;
$$;

-- ---------------------------------------------------------------------------
-- Adding one record without touching the rest.
-- ---------------------------------------------------------------------------

-- This is what the Schedule calls when you bust out of a tournament, and it
-- writes a single row on purpose: the Schedule does not hold the results log
-- and must not be the one to decide what else is in it. A Tracker open in
-- another tab still only learns about the row on its next load, but it can no
-- longer overwrite it by saving a list the row was never in.
create or replace function public.grind_put(p_store text, p_record jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_limit integer := private.grind_limit(p_store);
  v_id    text;
  v_count integer;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;
  if v_limit = 0 then
    raise exception 'unknown_store';
  end if;
  -- Same coalesce, for the same reason as in `private.grind_write`: a record
  -- with no `id` makes these comparisons null rather than true.
  if p_record is null
     or coalesce(jsonb_typeof(p_record), 'missing') <> 'object'
     or coalesce(jsonb_typeof(p_record -> 'id'), 'missing') <> 'string' then
    raise exception 'bad_record';
  end if;

  v_id := p_record ->> 'id';
  if coalesce(length(v_id), 0) not between 1 and 128 then
    raise exception 'bad_record';
  end if;

  select count(*) into v_count
  from public.grind_records r
  where r.user_id = v_user and r.store = p_store;

  -- A list at its limit may still have a record corrected, just not extended.
  if v_count >= v_limit
     and not exists (
       select 1 from public.grind_records r
       where r.user_id = v_user and r.store = p_store and r.id = v_id
     ) then
    raise exception 'too_many';
  end if;

  insert into public.grind_records (user_id, store, id, payload)
  values (v_user, p_store, v_id, p_record)
  on conflict (user_id, store, id) do update
    set payload = excluded.payload,
        updated_at = now();

  select count(*) into v_count
  from public.grind_records r
  where r.user_id = v_user and r.store = p_store;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what.
-- ---------------------------------------------------------------------------

grant usage on schema private to anon, authenticated;

revoke all on public.grind_records from anon, authenticated;
grant select on public.grind_records to authenticated;

revoke all on function public.grind_replace(text, jsonb) from public, anon;
revoke all on function public.grind_restore(jsonb) from public, anon;
revoke all on function public.grind_put(text, jsonb) from public, anon;

grant execute on function public.grind_replace(text, jsonb) to authenticated;
grant execute on function public.grind_restore(jsonb) to authenticated;
grant execute on function public.grind_put(text, jsonb) to authenticated;

revoke all on function private.grind_limit(text) from public, anon, authenticated;
revoke all on function private.grind_write(uuid, text, jsonb) from public, anon, authenticated;
