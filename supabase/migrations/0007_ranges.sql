-- ---------------------------------------------------------------------------
-- Saved ranges, in the account.
--
-- A fifth Grind list, holding the ranges somebody has built for themselves:
-- one row per range, the range itself kept as the text form every tool in the
-- app now reads and writes. Text rather than a grid of 169 weights, because
-- the text IS the shareable thing — a row that cannot be pasted into a
-- message is a row that has to be rebuilt by hand at the other end.
--
-- Three changes, and all three are needed or nothing works:
--
--   * the store name has to pass the check constraint,
--   * it needs a row limit, because `grind_limit` returns 0 for a store it
--     has not heard of and a limit of 0 rejects every write — which looks
--     exactly like a save that silently did nothing,
--   * and `grind_restore` has to carry it, or a backup taken today restores
--     everything except the ranges.
--
-- Nothing here touches an existing row. The constraint is re-added rather
-- than altered because Postgres has no "extend a check"; every row already
-- in the table satisfies the wider version by construction.
-- ---------------------------------------------------------------------------

alter table public.grind_records
  drop constraint if exists grind_records_store;

alter table public.grind_records
  add constraint grind_records_store
  check (store in ('schedule', 'entries', 'library', 'bankrolls', 'ranges'));

comment on table public.grind_records is
  'The Grind lists, one row per record: schedule, entries, library, bankrolls and ranges. Readable only by the account it belongs to; writable only through grind_replace, grind_restore and grind_put.';

-- Two hundred ranges is more than anybody will build by hand, and small
-- enough that the whole set still loads in one read.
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
    when 'ranges'    then 200
    else 0
  end;
$$;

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

  -- A store missing from the backup is left exactly as it is, which is what
  -- lets an older backup be restored without wiping the ranges.
  foreach v_store in array array['entries', 'schedule', 'library', 'bankrolls', 'ranges'] loop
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
