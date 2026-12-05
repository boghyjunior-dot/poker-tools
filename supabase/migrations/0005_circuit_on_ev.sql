-- ---------------------------------------------------------------------------
-- 0005 — The Circuit spends EV.
--
-- 0003 gave the game a purse of its own: `circuit_players.cash`, minted by
-- `circuit_record` and spent on businesses. 0004 then made EV the site's
-- currency, earned on every drill whether or not this game ships. Two purses
-- is one too many — the drills would pay into one and the only place to
-- spend would hold the other — so this file retires the game's purse and
-- points it at the wallet.
--
-- After this:
--
--   * Buying a business spends EV, through the one debit there is.
--   * The drip pays EV, capped per day like every other source, through a
--     helper no browser can call.
--   * Net worth, rank, hands and form are read from the EV ledger rather
--     than from the game's own bookkeeping, so a player's standing in the
--     game is their record across the whole site.
--   * `circuit_record` is gone. It was the second way to mint, uncalled
--     since the drills moved to `ev_award`, and an uncalled mint that is
--     still granted to every signed-in browser is not harmless.
--
-- Needs 0003 and 0004. Safe to run twice.
--
-- `circuit_sessions` is left exactly as it is. Nothing writes it now and
-- nothing reads it, but it holds whatever history a project already has and
-- dropping somebody's records to tidy a schema is not a trade worth making.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- A third kind of source.
-- ---------------------------------------------------------------------------

-- 'drip' is a source the game prices itself: an idle rate out of businesses
-- already bought, not a round somebody played. `unit` and `min_ms_per_item`
-- mean nothing to it. `daily_cap` and `enabled` mean everything, because an
-- uncapped idle faucet is the one shape of this currency worth farming.
alter table public.ev_rates drop constraint if exists ev_rates_mode;
alter table public.ev_rates add constraint ev_rates_mode
  check (mode in ('edge', 'count', 'drip'));

insert into public.ev_rates (source, mode, unit, daily_cap, min_ms_per_item, max_items)
values ('circuit', 'drip', 1, 400, 0, 1)
on conflict (source) do nothing;

comment on constraint ev_rates_mode on public.ev_rates is
  'edge and count are priced from what was played; drip is priced by the game and only capped here.';

-- ---------------------------------------------------------------------------
-- Paying in.
-- ---------------------------------------------------------------------------

-- The credit side of `private.ev_take`, and the only other way EV is made.
--
-- Not callable by a browser, and it must not become so: it takes an amount,
-- which is exactly what `ev_award` refuses to do. The caller is trusted to
-- have computed that amount from state the player cannot write — in this
-- file, from businesses they bought and a clock they do not set.
--
-- Returns what was actually paid, which is less than asked once the day's
-- cap is reached and zero once the source is switched off. A capped payment
-- still writes its ledger row, so the cap can be read back off the ledger
-- the same way earning can.
create or replace function private.ev_give(
  p_user   uuid,
  p_amount numeric,
  p_source text,
  p_note   text
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate   public.ev_rates%rowtype;
  v_want   numeric := round(greatest(0, coalesce(p_amount, 0)), 2);
  v_room   numeric;
  v_paid   numeric;
  v_reason text := '';
begin
  if p_user is null then
    raise exception 'not_signed_in';
  end if;

  select * into v_rate from public.ev_rates r where r.source = p_source;
  if not found or not v_rate.enabled then
    insert into public.ev_ledger (user_id, kind, source, amount, refused, note)
    values (p_user, 'earn', p_source, 0, 'source_off', coalesce(p_note, ''));
    return 0;
  end if;

  v_room := greatest(0, v_rate.daily_cap - private.ev_paid_today(p_user, p_source));
  v_paid := least(v_want, v_room);

  if v_want = 0 then
    v_reason := 'empty';
  elsif v_paid < v_want then
    v_reason := case when v_paid = 0 then 'daily_cap' else 'capped' end;
  end if;

  if v_paid > 0 then
    insert into public.ev_wallets (user_id) values (p_user)
    on conflict (user_id) do nothing;

    update public.ev_wallets w
    set balance = w.balance + v_paid,
        lifetime_earned = w.lifetime_earned + v_paid,
        updated_at = now()
    where w.user_id = p_user;
  end if;

  insert into public.ev_ledger (user_id, kind, source, amount, refused, note)
  values (p_user, 'earn', p_source, v_paid, v_reason, coalesce(p_note, ''));

  return v_paid;
end;
$$;

-- ---------------------------------------------------------------------------
-- What the game now reads instead of its own columns.
-- ---------------------------------------------------------------------------

-- Hands played across the whole site, from the ledger.
--
-- Drill sources only: the drip's own rows have no items, and a game paying
-- itself credit for hands nobody played would make rank a function of time.
create or replace function private.circuit_hands(p_user uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(l.items), 0)::bigint
  from public.ev_ledger l
  join public.ev_rates r on r.source = l.source
  where l.user_id = p_user
    and l.kind = 'earn'
    and l.refused = ''
    and r.mode in ('edge', 'count')
$$;

-- Everything ever earned, which the wallet already keeps.
create or replace function private.circuit_earned(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select w.lifetime_earned from public.ev_wallets w where w.user_id = p_user), 0)
$$;

-- Rank, worked out rather than stored.
--
-- 0003 kept it in a column and wrote it on every payout, which meant two
-- places could disagree about it. There is nothing to disagree about now:
-- it is a function of what the ledger says.
create or replace function private.circuit_rank_of(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select private.circuit_rank(private.circuit_earned(p_user), private.circuit_hands(p_user))
$$;

-- Form, from the same ledger the drills write to.
--
-- Only sources priced on edge carry one, so a quiz cannot flatter or ruin a
-- player's form: it pays, and it says nothing about how they are running.
create or replace function private.circuit_rolling_edge(p_user uuid, p_sessions integer)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(avg(recent.edge), 0)
  from (
    select l.edge
    from public.ev_ledger l
    join public.ev_rates r on r.source = l.source
    where l.user_id = p_user
      and l.kind = 'earn'
      and l.refused = ''
      and r.mode = 'edge'
      and l.edge is not null
      and coalesce(l.items, 0) > 0
      and l.created_at >= now() - interval '14 days'
    order by l.created_at desc
    limit greatest(1, p_sessions)
  ) recent
$$;

-- Net worth: what is in the wallet, plus what has been spent out of it here.
create or replace function private.circuit_net_worth(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select w.balance from public.ev_wallets w where w.user_id = p_user), 0)
    + coalesce((select sum(h.spent) from public.circuit_holdings h where h.user_id = p_user), 0)
$$;

-- The two that read the stored rank now read the derived one.
create or replace function private.circuit_cap_hours(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select 8
    + private.circuit_rank_of(p_user)
    + coalesce(
        (
          select sum(c.cap_hours_per_level * h.level)
          from public.circuit_holdings h
          join public.circuit_catalogue c on c.asset_id = h.asset_id
          where h.user_id = p_user
        ),
        0
      )
$$;

create or replace function private.circuit_rank_bonus(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select 1 + 0.05 * private.circuit_rank_of(p_user)
$$;

-- ---------------------------------------------------------------------------
-- The purse itself.
-- ---------------------------------------------------------------------------

-- Anything still in the old purse goes to the wallet before the column goes.
--
-- This is the only place it is swept, and it runs immediately before the
-- column is dropped, so the same money cannot be counted a second time.
-- An earlier 0004 swept it as well, which paid it twice on a project that
-- ran them in order; if yours is one of those, the note at the end of this
-- file says how to tell and what to correct.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'circuit_players'
      and column_name = 'cash'
  ) then
    insert into public.ev_wallets (user_id, balance, lifetime_earned)
    select p.user_id, p.cash, p.cash
    from public.circuit_players p
    where p.cash > 0
    on conflict (user_id) do update
    set balance = public.ev_wallets.balance + excluded.balance,
        lifetime_earned = public.ev_wallets.lifetime_earned + excluded.lifetime_earned,
        updated_at = now();

    insert into public.ev_ledger (user_id, kind, source, amount, note)
    select p.user_id, 'earn', 'circuit', p.cash, 'swept from the circuit purse by 0005'
    from public.circuit_players p
    where p.cash > 0;
  end if;
end;
$$;

-- `circuit_record` first: it writes three of the columns below.
drop function if exists public.circuit_record(text, integer, numeric, integer);

alter table public.circuit_players drop constraint if exists circuit_players_cash;
alter table public.circuit_players drop constraint if exists circuit_players_lifetime;
alter table public.circuit_players drop constraint if exists circuit_players_rank;

alter table public.circuit_players drop column if exists cash;
alter table public.circuit_players drop column if exists lifetime_earned;
alter table public.circuit_players drop column if exists lifetime_hands;
alter table public.circuit_players drop column if exists rank;

comment on table public.circuit_players is
  'Where a player is on the road and when the till was last swept. The money is in ev_wallets.';

-- ---------------------------------------------------------------------------
-- What the client may call.
-- ---------------------------------------------------------------------------

-- Dropped rather than replaced: the first column has a different name now,
-- and a returned column cannot be renamed in place.
drop function if exists public.circuit_state();

create or replace function public.circuit_state()
returns table (
  balance numeric,
  lifetime_earned numeric,
  lifetime_hands bigint,
  town text,
  rank integer,
  bb_value numeric,
  income numeric,
  form numeric,
  rank_bonus numeric,
  rate numeric,
  cap_hours numeric,
  pending numeric,
  net_worth numeric,
  rolling_edge numeric,
  last_collected_at timestamptz,
  holdings jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_wallet public.ev_wallets%rowtype := private.ev_ensure();
  v_income numeric := private.circuit_income(v_player.user_id, false);
  v_form   numeric := private.circuit_form(v_player.user_id);
  v_bonus  numeric := private.circuit_rank_bonus(v_player.user_id);
begin
  return query
  select
    v_wallet.balance,
    v_wallet.lifetime_earned,
    private.circuit_hands(v_player.user_id),
    v_player.town,
    private.circuit_rank_of(v_player.user_id),
    (select t.bb_value from public.circuit_towns t where t.town = v_player.town),
    v_income,
    v_form,
    v_bonus,
    round(v_income * v_form * v_bonus, 2),
    private.circuit_cap_hours(v_player.user_id),
    private.circuit_pending(v_player.user_id, false),
    private.circuit_net_worth(v_player.user_id),
    round(private.circuit_rolling_edge(v_player.user_id, 10), 2),
    v_player.last_collected_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('assetId', h.asset_id, 'level', h.level, 'spent', h.spent)
          order by h.asset_id
        )
        from public.circuit_holdings h
        where h.user_id = v_player.user_id
      ),
      '[]'::jsonb
    );
end;
$$;

-- Sweep up the drip, into the wallet.
--
-- The clock is moved whatever the cap paid. Letting a capped sweep leave the
-- clock where it was would bank the unpaid hours against tomorrow, which is
-- a cap that only delays rather than limits.
create or replace function public.circuit_collect()
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_wanted numeric;
  v_paid   numeric;
begin
  perform private.ev_ensure();

  v_wanted := greatest(0, private.circuit_pending(v_player.user_id, true));
  v_paid := private.ev_give(v_player.user_id, v_wanted, 'circuit', 'the circuit drip');

  update public.circuit_players p
  set last_collected_at = now(),
      updated_at = now()
  where p.user_id = v_player.user_id;

  return v_paid;
end;
$$;

-- Buy a business, or the next level of one already owned. Spends EV.
create or replace function public.circuit_buy(p_asset text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_wallet public.ev_wallets%rowtype := private.ev_ensure();
  v_asset  public.circuit_catalogue%rowtype;
  v_level  integer;
  v_cost   numeric;
begin
  select * into v_asset from public.circuit_catalogue c where c.asset_id = p_asset;
  if not found then
    raise exception 'unknown_asset';
  end if;

  -- You can keep a business in a town you have left, but you cannot buy into
  -- one you have not reached.
  if (select t.sort from public.circuit_towns t where t.town = v_asset.town)
     > (select t.sort from public.circuit_towns t where t.town = v_player.town) then
    raise exception 'asset_locked';
  end if;

  select h.level into v_level
  from public.circuit_holdings h
  where h.user_id = v_player.user_id and h.asset_id = p_asset;
  v_level := coalesce(v_level, 0);

  if v_level >= v_asset.max_level then
    raise exception 'max_level';
  end if;

  v_cost := round(v_asset.base_cost * power(v_asset.cost_step, v_level), 2);

  -- Checked here for the error the page knows how to say, and checked again
  -- inside the debit, which is the one that actually guards the balance.
  if v_wallet.balance < v_cost then
    raise exception 'insufficient_ev';
  end if;

  perform private.ev_take(v_player.user_id, v_cost, 'circuit: ' || p_asset);

  insert into public.circuit_holdings (user_id, asset_id, level, spent)
  values (v_player.user_id, p_asset, 1, v_cost)
  on conflict (user_id, asset_id) do update
  set level = public.circuit_holdings.level + 1,
      spent = public.circuit_holdings.spent + v_cost,
      updated_at = now();

  return v_level + 1;
end;
$$;

-- The board, on wallet balances.
drop function if exists public.circuit_board(integer);

create or replace function public.circuit_board(p_limit integer default 25)
returns table (
  user_id uuid,
  name text,
  net_worth numeric,
  town text,
  rank integer,
  quote text,
  avatar_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.user_id,
    coalesce(
      (
        select cm.display_name
        from public.challenge_members cm
        where cm.user_id = p.user_id
        order by cm.joined_at desc
        limit 1
      ),
      ''
    ) as name,
    private.circuit_net_worth(p.user_id) as net_worth,
    p.town,
    private.circuit_rank_of(p.user_id) as rank,
    coalesce(pr.quote, ''),
    coalesce(pr.avatar_path, '')
  from public.circuit_players p
  left join public.profiles pr on pr.user_id = p.user_id
  order by net_worth desc, p.user_id
  limit least(100, greatest(1, coalesce(p_limit, 25)))
$$;

-- ---------------------------------------------------------------------------
-- Grants. The dropped and recreated functions lost theirs with them.
-- ---------------------------------------------------------------------------

revoke all on function public.circuit_state() from public, anon;
revoke all on function public.circuit_collect() from public, anon;
revoke all on function public.circuit_buy(text) from public, anon;
revoke all on function public.circuit_board(integer) from public;

grant execute on function public.circuit_state() to authenticated;
grant execute on function public.circuit_collect() to authenticated;
grant execute on function public.circuit_buy(text) to authenticated;
grant execute on function public.circuit_board(integer) to anon, authenticated;

-- The new helpers are helpers. None of them is an API, and `ev_give` least
-- of all: it takes an amount and credits a wallet, which is the one
-- combination no browser may ever reach.
revoke all on function private.ev_give(uuid, numeric, text, text) from public, anon, authenticated;
revoke all on function private.circuit_hands(uuid) from public, anon, authenticated;
revoke all on function private.circuit_earned(uuid) from public, anon, authenticated;
revoke all on function private.circuit_rank_of(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- If you ran an early 0004, which swept the purse too.
--
-- That version added the purse to the wallet and left the column full, so
-- this file's sweep added it again. The ledger shows one sweep row and the
-- wallet holds two, which is how to tell: a balance larger than
-- lifetime_earned on an account that has never spent anything.
--
--   select w.user_id, w.balance, w.lifetime_earned
--   from public.ev_wallets w
--   where w.lifetime_spent = 0 and w.balance > w.lifetime_earned;
--
-- The ledger is right and the balance is not, so bring the balance back to
-- what was actually earned:
--
--   update public.ev_wallets w
--   set balance = w.lifetime_earned, updated_at = now()
--   where w.lifetime_spent = 0 and w.balance > w.lifetime_earned;
--
-- Left as a comment rather than run here, because on a project that never
-- saw that version this would be a correction with nothing to correct, and
-- a migration that silently rewrites balances is worse than one that asks.
-- ---------------------------------------------------------------------------
