-- ---------------------------------------------------------------------------
-- EV: the one thing the site pays you, and the only thing it charges you.
--
-- Every drill, game and exercise here grades you and then throws the number
-- away. 0003 fixed that for three drills by paying them into a game. This
-- makes the currency itself the site's, rather than that game's: one wallet,
-- earned anywhere, spent wherever something costs. The Circuit becomes a
-- place to spend EV instead of the only place EV exists, which also means EV
-- works on builds where that page is held back.
--
-- EV is not money and cannot become money. There is no function here that
-- pays it out, converts it, or moves it between accounts, and that is not an
-- omission to be filled in later: every function below reads the caller from
-- auth.uid() and writes only to the caller's own wallet, so there is no
-- expressible way to send EV to somebody else. A balance can go up by
-- playing and down by spending, and that is the whole of it.
--
-- Where the numbers live. Nothing that decides an amount is in the browser.
-- `ev_rates` holds what each source pays and what it is capped at, one row
-- per source, readable by anybody and writable by nobody — so retuning the
-- economy is an update to those rows rather than a deploy. The page may
-- quote a figure from the same table to show what a round was worth; where
-- the two disagree the database is right and the page was stale.
--
-- Needs 0001 for auth and nothing else. 0003 is optional: if it has been run,
-- any purse it created is swept into the wallet below, once.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- What each source pays.
-- ---------------------------------------------------------------------------

create table if not exists public.ev_rates (
  source text primary key,

  -- 'edge'  — a drill that knows what a mistake cost, in bb/100. Pays
  --           (edge / 100) * items * unit, so a hundred hands played
  --           flawlessly at the drill's perfect edge pays `unit` times that
  --           edge. One EV to one big blind of edge, by default.
  -- 'count' — a quiz or exercise that only knows right from wrong. Pays
  --           `unit` for each one right.
  mode text not null,

  -- The multiplier above. The only number worth turning first.
  unit numeric(10,4) not null default 1,

  -- The most this source can pay one player in a day. Nothing is paid past
  -- it; the round still counts and still says why.
  daily_cap numeric(12,2) not null default 250,

  -- The least time a genuine item takes. Faster than this for the whole
  -- round and it pays nothing, which is what stops a held-down key.
  min_ms_per_item integer not null default 900,

  -- The most items one round may claim, so a single call cannot claim a year.
  max_items integer not null default 400,

  -- Off switches a source without a deploy and without losing its history.
  enabled boolean not null default true,

  updated_at timestamptz not null default now(),

  constraint ev_rates_mode check (mode in ('edge', 'count')),
  constraint ev_rates_unit check (unit >= 0 and unit <= 1000),
  constraint ev_rates_cap check (daily_cap >= 0 and daily_cap <= 1e9),
  constraint ev_rates_ms check (min_ms_per_item between 0 and 600000),
  constraint ev_rates_items check (max_items between 1 and 100000)
);

comment on table public.ev_rates is
  'What each drill, game or exercise pays in EV. Edit these rows to retune; the browser never sends an amount.';

-- The sources that pay today. `unit` of 1 in edge mode means a round of a
-- hundred hands played at 10 bb/100 is worth 10 EV, which keeps the currency
-- readable as "big blinds of edge earned" rather than as a score.
insert into public.ev_rates (source, mode, unit, daily_cap, min_ms_per_item, max_items) values
  ('equity',   'edge',  1, 250, 1200, 400),
  ('pushfold', 'edge',  1, 250,  700, 400),
  ('practice', 'edge',  1, 250, 1200, 400),
  ('quiz',     'count', 1, 100, 1500, 100)
on conflict (source) do nothing;

-- ---------------------------------------------------------------------------
-- The wallet, and the ledger behind it.
-- ---------------------------------------------------------------------------

create table if not exists public.ev_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,

  -- Nothing to start with. EV is the thing you are paid for playing, so a
  -- free opening balance would be the one EV nobody earned.
  balance numeric(16,2) not null default 0,
  lifetime_earned numeric(18,2) not null default 0,
  lifetime_spent numeric(18,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint ev_wallets_balance check (balance >= 0 and balance <= 1e12),
  constraint ev_wallets_lifetime check (lifetime_earned >= 0 and lifetime_spent >= 0)
);

comment on column public.ev_wallets.balance is
  'Spendable EV. Cannot be withdrawn, converted or transferred; there is no function that does any of those.';

-- Every movement, and every refusal. A refused round is kept because the
-- reason is the only honest answer to "why did that pay nothing", and
-- because the daily cap has to count what has already been claimed.
create table if not exists public.ev_ledger (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,

  kind text not null,
  source text not null,

  -- What moved. Positive for both kinds; `kind` carries the direction.
  amount numeric(14,2) not null default 0,

  -- What was claimed, for an earn. Null for a spend.
  items integer,
  edge numeric(8,2),
  played_ms integer,

  -- Empty when it went through, otherwise why it did not.
  refused text not null default '',

  note text not null default '',
  created_at timestamptz not null default now(),

  constraint ev_ledger_kind check (kind in ('earn', 'spend')),
  constraint ev_ledger_amount check (amount >= 0),
  constraint ev_ledger_items check (items is null or items >= 0)
);

create index if not exists ev_ledger_by_user
  on public.ev_ledger (user_id, created_at desc);

-- The cap is a per-source, per-day sum, so that is the index it wants.
create index if not exists ev_ledger_by_source_day
  on public.ev_ledger (user_id, source, created_at);

-- ---------------------------------------------------------------------------
-- Who may read what. Nobody may write anything except through the functions.
-- ---------------------------------------------------------------------------

alter table public.ev_rates enable row level security;
alter table public.ev_wallets enable row level security;
alter table public.ev_ledger enable row level security;

drop policy if exists "the rates are readable by anyone" on public.ev_rates;
create policy "the rates are readable by anyone"
  on public.ev_rates for select
  to anon, authenticated
  using (true);

drop policy if exists "a wallet is readable by its owner" on public.ev_wallets;
create policy "a wallet is readable by its owner"
  on public.ev_wallets for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "a ledger is readable by its owner" on public.ev_ledger;
create policy "a ledger is readable by its owner"
  on public.ev_ledger for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- No insert, update or delete policy on any of the three, deliberately. A
-- balance that the browser holding it could write would not be worth showing.

-- ---------------------------------------------------------------------------
-- The rules.
-- ---------------------------------------------------------------------------

create schema if not exists private;

-- The caller's wallet, made if this is their first round.
create or replace function private.ev_ensure()
returns public.ev_wallets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_wallet public.ev_wallets%rowtype;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  insert into public.ev_wallets (user_id)
  values (v_user)
  on conflict (user_id) do nothing;

  select * into v_wallet from public.ev_wallets w where w.user_id = v_user;
  return v_wallet;
end;
$$;

-- What this source has already paid today, refusals included at zero.
create or replace function private.ev_paid_today(p_user uuid, p_source text)
returns numeric
language sql
security definer
set search_path = ''
as $$
  select coalesce(sum(l.amount), 0)
  from public.ev_ledger l
  where l.user_id = p_user
    and l.source = p_source
    and l.kind = 'earn'
    and l.created_at >= date_trunc('day', now());
$$;

-- ---------------------------------------------------------------------------
-- Earning.
-- ---------------------------------------------------------------------------

-- One way in, for every source. The caller says what it did; the server says
-- what that was worth. `p_edge` is bb/100 for an edge source and ignored by a
-- count one; `p_correct` the other way round.
create or replace function public.ev_award(
  p_source    text,
  p_items     integer,
  p_edge      numeric default 0,
  p_correct   integer default 0,
  p_played_ms integer default 0
)
returns table (awarded numeric, balance numeric, reason text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet  public.ev_wallets%rowtype := private.ev_ensure();
  v_rate    public.ev_rates%rowtype;
  v_items   integer;
  v_correct integer;
  v_edge    numeric;
  v_played  integer := greatest(0, coalesce(p_played_ms, 0));
  v_amount  numeric := 0;
  v_reason  text := '';
  v_today   numeric;
  v_balance numeric;
  v_room    numeric;
begin
  select * into v_rate from public.ev_rates r where r.source = p_source;
  if v_rate.source is null then
    raise exception 'unknown_source';
  end if;
  if not v_rate.enabled then
    v_reason := 'source_off';
  end if;

  -- Clamp rather than refuse. A claim past the possible is not worth an
  -- argument; it is worth the most it could honestly have been.
  v_items := least(v_rate.max_items, greatest(0, coalesce(p_items, 0)));
  v_correct := least(v_items, greatest(0, coalesce(p_correct, 0)));
  v_edge := greatest(0, coalesce(p_edge, 0));

  if v_reason = '' and v_items = 0 then
    v_reason := 'empty';
  end if;

  if v_reason = '' and v_played < v_items * v_rate.min_ms_per_item then
    v_reason := 'too_fast';
  end if;

  if v_reason = '' then
    v_amount := case v_rate.mode
      when 'edge' then round((v_edge / 100) * v_items * v_rate.unit, 2)
      else round(v_correct * v_rate.unit, 2)
    end;

    v_today := private.ev_paid_today(v_wallet.user_id, p_source);
    v_room := greatest(0, v_rate.daily_cap - v_today);
    if v_room <= 0 then
      v_amount := 0;
      v_reason := 'daily_cap';
    elsif v_amount > v_room then
      v_amount := v_room;
      v_reason := 'capped';
    end if;
  end if;

  insert into public.ev_ledger (user_id, kind, source, amount, items, edge, played_ms, refused)
  values (v_wallet.user_id, 'earn', p_source, v_amount, v_items, least(999999, v_edge), v_played,
          case when v_reason in ('', 'capped') then '' else v_reason end);

  if v_amount > 0 then
    update public.ev_wallets w
    set balance = w.balance + v_amount,
        lifetime_earned = w.lifetime_earned + v_amount,
        updated_at = now()
    where w.user_id = v_wallet.user_id
    returning w.balance into v_balance;
  else
    v_balance := v_wallet.balance;
  end if;

  return query select v_amount, v_balance, v_reason;
end;
$$;

-- ---------------------------------------------------------------------------
-- Spending.
-- ---------------------------------------------------------------------------

-- Takes EV off the caller's own wallet and nobody else's. Used by anything
-- on the site that charges, the Circuit included.
create or replace function private.ev_take(p_user uuid, p_amount numeric, p_note text)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount numeric := round(greatest(0, coalesce(p_amount, 0)), 2);
  v_left   numeric;
begin
  if v_amount = 0 then
    return (select w.balance from public.ev_wallets w where w.user_id = p_user);
  end if;

  update public.ev_wallets w
  set balance = w.balance - v_amount,
      lifetime_spent = w.lifetime_spent + v_amount,
      updated_at = now()
  where w.user_id = p_user
    and w.balance >= v_amount
  returning w.balance into v_left;

  if v_left is null then
    raise exception 'insufficient_ev';
  end if;

  insert into public.ev_ledger (user_id, kind, source, amount, note)
  values (p_user, 'spend', 'spend', v_amount, coalesce(p_note, ''));

  return v_left;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reading your own wallet.
-- ---------------------------------------------------------------------------

create or replace function public.ev_wallet()
returns table (
  balance numeric,
  lifetime_earned numeric,
  lifetime_spent numeric
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet public.ev_wallets%rowtype := private.ev_ensure();
begin
  return query select v_wallet.balance, v_wallet.lifetime_earned, v_wallet.lifetime_spent;
end;
$$;

-- ---------------------------------------------------------------------------
-- The Circuit's purse is not swept here.
--
-- An earlier version of this file did sweep it, and that was wrong twice
-- over. A project on 0003 is still spending out of that purse when this
-- migration runs, so draining it empties a game that has not been converted
-- yet; and leaving the column full afterwards let 0005 sweep the same money
-- a second time, which paid it twice.
--
-- 0005 is where the purse is retired. It sweeps once, reading the column
-- immediately before dropping it, so there is nothing left to sweep again.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Who may call what.
-- ---------------------------------------------------------------------------

grant usage on schema private to anon, authenticated;

revoke all on public.ev_rates from anon, authenticated;
revoke all on public.ev_wallets from anon, authenticated;
revoke all on public.ev_ledger from anon, authenticated;

grant select on public.ev_rates to anon, authenticated;
grant select on public.ev_wallets to authenticated;
grant select on public.ev_ledger to authenticated;

revoke all on function public.ev_award(text, integer, numeric, integer, integer) from public, anon;
revoke all on function public.ev_wallet() from public, anon;

grant execute on function public.ev_award(text, integer, numeric, integer, integer) to authenticated;
grant execute on function public.ev_wallet() to authenticated;

revoke all on function private.ev_ensure() from public, anon, authenticated;
revoke all on function private.ev_paid_today(uuid, text) from public, anon, authenticated;
revoke all on function private.ev_take(uuid, numeric, text) from public, anon, authenticated;
