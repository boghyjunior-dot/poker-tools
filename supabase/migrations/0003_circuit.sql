-- The Circuit: a play-money game paid for by how well the drills are played.
--
-- Nothing here trusts the browser, for the same reason 0001 does not: the anon
-- key ships in the site's JavaScript, so anybody can call this API with any
-- payload they like. What is different here is that the payload is a *claim
-- about a game the browser ran*. No database can check a hand it never dealt.
--
-- So this does the next best thing, and the only thing worth doing for play
-- money: it owns every number that decides what a claim is worth. Prices,
-- incomes, blind values and unlock thresholds are rows in here that clients
-- may read and never write. Time comes from now(), never from the browser.
-- Cash is moved only by the functions at the bottom, and no role is granted
-- insert or update on any table that holds a balance. A forged session is
-- still bounded: there is a floor on how long a decision can have taken, a
-- ceiling on the win rate a session may claim, and a cap on the day.
--
-- Safe to run more than once, like 0001 and 0002.

-- ---------------------------------------------------------------------------
-- The world: rows the client reads and never writes.
-- ---------------------------------------------------------------------------

-- The circuit itself, in order. A town sets the stake a session is paid at,
-- and what it takes to get there.
create table if not exists public.circuit_towns (
  town text primary key,
  -- Position on the road. Everything about "have I been here yet" is this.
  sort integer not null,
  -- What a big blind is worth here, in game dollars. This is the whole of
  -- why travelling matters: the drills do not change, the stake does.
  bb_value numeric(10,2) not null,
  -- The money gate.
  unlock_net_worth numeric(14,2) not null default 0,
  -- The skill gate: the rolling win rate, over this many recent sessions,
  -- that the player has to be holding to be let in. Money alone never opens
  -- a town — otherwise the game could be idled all the way to Vegas.
  gate_edge numeric(5,2) not null default 0,
  gate_sessions integer not null default 0,

  constraint circuit_towns_sort check (sort between 1 and 100),
  constraint circuit_towns_bb_value check (bb_value > 0 and bb_value <= 100000),
  constraint circuit_towns_gate_edge check (gate_edge >= 0 and gate_edge <= 20)
);

-- What there is to buy. Prices live here rather than in the bundle so that a
-- rebalance is a migration somebody has to run, not a number the client can
-- send.
create table if not exists public.circuit_catalogue (
  asset_id text primary key,
  town text not null references public.circuit_towns (town) on delete cascade,
  base_cost numeric(14,2) not null,
  base_income numeric(12,2) not null,
  max_level integer not null default 5,
  -- What the next level costs and pays, as multiples of the last. Cost
  -- climbs faster than income on purpose: levels get worse value as they go,
  -- so breadth beats depth and the next town is always the better buy.
  cost_step numeric(5,2) not null default 1.6,
  income_step numeric(5,2) not null default 1.5,
  -- Per-level perks, so an asset can be worth owning for something other
  -- than its income.
  cap_hours_per_level integer not null default 0,
  form_floor_per_level numeric(4,2) not null default 0,
  -- How much this one's income swings when it is collected, as a share. A
  -- staking deal does not pay the same every week.
  volatility numeric(4,2) not null default 0,
  sort integer not null default 0,

  constraint circuit_catalogue_base_cost check (base_cost > 0 and base_cost <= 1e11),
  constraint circuit_catalogue_base_income check (base_income > 0 and base_income <= 1e9),
  constraint circuit_catalogue_max_level check (max_level between 1 and 20),
  constraint circuit_catalogue_cost_step check (cost_step >= 1 and cost_step <= 5),
  constraint circuit_catalogue_income_step check (income_step >= 1 and income_step <= 5),
  constraint circuit_catalogue_cap_hours check (cap_hours_per_level between 0 and 12),
  constraint circuit_catalogue_form_floor check (form_floor_per_level >= 0 and form_floor_per_level <= 0.2),
  constraint circuit_catalogue_volatility check (volatility >= 0 and volatility < 1)
);

-- ---------------------------------------------------------------------------
-- The player.
-- ---------------------------------------------------------------------------

create table if not exists public.circuit_players (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Spendable money. A hundred to start with, which is not enough for the
  -- cheapest thing on the board, so the first move is always a drill.
  cash numeric(14,2) not null default 100,
  lifetime_earned numeric(16,2) not null default 0,
  lifetime_hands bigint not null default 0,
  town text not null default 'bucharest' references public.circuit_towns (town),
  -- 0 Rail, 1 Reg, 2 Crusher, 3 Pro, 4 Governor. Derived, never sent.
  rank integer not null default 0,
  -- When the drip was last swept up. The only clock the game believes.
  last_collected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint circuit_players_cash check (cash >= 0 and cash <= 1e12),
  constraint circuit_players_lifetime check (lifetime_earned >= 0 and lifetime_hands >= 0),
  constraint circuit_players_rank check (rank between 0 and 4)
);

create table if not exists public.circuit_holdings (
  user_id uuid not null references auth.users (id) on delete cascade,
  asset_id text not null references public.circuit_catalogue (asset_id) on delete cascade,
  level integer not null default 1,
  -- Everything ever paid for this holding. Net worth is cash plus this, which
  -- is both the honest definition and much simpler than re-deriving a
  -- geometric series every time somebody asks.
  spent numeric(14,2) not null default 0,
  bought_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (user_id, asset_id),
  constraint circuit_holdings_level check (level between 1 and 20),
  constraint circuit_holdings_spent check (spent >= 0)
);

-- Every session ever claimed, paid or not. This is the ledger the passive
-- rate is computed from, so it is also the record of what the game thought
-- of a player's last fortnight.
create table if not exists public.circuit_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Which drill. Checked against a list rather than an enum, the way 0001
  -- checks visibility.
  drill text not null,
  hands integer not null,
  edge numeric(6,2) not null,
  paid numeric(12,2) not null default 0,
  played_ms integer not null default 0,
  -- '' when it counted. Otherwise why it did not, kept rather than thrown
  -- away: a player who was refused deserves to see it, and so does anybody
  -- wondering whether the caps are set sensibly.
  rejected text not null default '',
  created_at timestamptz not null default now(),

  constraint circuit_sessions_drill check (drill in ('equity', 'pushfold', 'practice')),
  constraint circuit_sessions_hands check (hands between 0 and 4000),
  constraint circuit_sessions_edge check (edge >= 0 and edge <= 20),
  constraint circuit_sessions_paid check (paid >= 0 and paid <= 1e9),
  constraint circuit_sessions_played_ms check (played_ms >= 0),
  constraint circuit_sessions_rejected check (char_length(rejected) <= 40)
);

create index if not exists circuit_sessions_by_player
  on public.circuit_sessions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security.
--
-- A player sees their own game and the world, and nothing of anybody else's.
-- The leaderboard is the one place other people's figures appear, and it
-- comes out of a function below rather than a policy, so what it shows is a
-- decision written down once instead of a table anybody can page through.
-- ---------------------------------------------------------------------------

alter table public.circuit_towns enable row level security;
alter table public.circuit_catalogue enable row level security;
alter table public.circuit_players enable row level security;
alter table public.circuit_holdings enable row level security;
alter table public.circuit_sessions enable row level security;

drop policy if exists "the circuit is readable by anyone" on public.circuit_towns;
create policy "the circuit is readable by anyone"
  on public.circuit_towns for select
  to anon, authenticated
  using (true);

drop policy if exists "the catalogue is readable by anyone" on public.circuit_catalogue;
create policy "the catalogue is readable by anyone"
  on public.circuit_catalogue for select
  to anon, authenticated
  using (true);

drop policy if exists "a game is readable by its player" on public.circuit_players;
create policy "a game is readable by its player"
  on public.circuit_players for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "holdings are readable by their owner" on public.circuit_holdings;
create policy "holdings are readable by their owner"
  on public.circuit_holdings for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sessions are readable by their player" on public.circuit_sessions;
create policy "sessions are readable by their player"
  on public.circuit_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- There is deliberately no insert, update or delete policy on any of the
-- three player tables. Everything that moves money goes through the
-- functions below, which is the only way the server can be the one deciding
-- what a drill session was worth.

-- ---------------------------------------------------------------------------
-- The rules, in one place.
-- ---------------------------------------------------------------------------

create schema if not exists private;

-- What a flawless session is worth, in bb/100. Mirrors PERFECT_EDGE in
-- src/lib/drillEv.ts; the two have to agree or the page will quote a figure
-- the server then refuses to pay.
create or replace function private.circuit_perfect_edge()
returns numeric
language sql
immutable
set search_path = ''
as $$ select 10::numeric $$;

-- How many hands one drill decision stands for: DECISION_WEIGHT.
create or replace function private.circuit_decision_weight()
returns integer
language sql
immutable
set search_path = ''
as $$ select 4 $$;

-- The least time a round can have taken and still be paid.
create or replace function private.circuit_min_ms(p_hands integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select greatest(0, (p_hands / private.circuit_decision_weight()) * 1500)
$$;

-- Rank, from what a player has earned and how much they have played. Both
-- have to be true: a rank is meant to say "this person has put the hours in",
-- which an afternoon of good luck should not buy.
create or replace function private.circuit_rank(p_earned numeric, p_hands bigint)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_earned >= 2000000 and p_hands >= 120000 then 4
    when p_earned >= 250000  and p_hands >= 40000  then 3
    when p_earned >= 25000   and p_hands >= 10000  then 2
    when p_earned >= 2000    and p_hands >= 2000   then 1
    else 0
  end
$$;

-- Make sure a player exists, and hand their row back. Called by everything
-- else, so the game starts on whatever the first thing they do happens to be.
create or replace function private.circuit_ensure()
returns public.circuit_players
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  v_player public.circuit_players%rowtype;
begin
  if v_user is null then
    raise exception 'not_signed_in';
  end if;

  insert into public.circuit_players (user_id)
  values (v_user)
  on conflict (user_id) do nothing;

  select * into v_player from public.circuit_players p where p.user_id = v_user;
  return v_player;
end;
$$;

-- The rolling win rate: the mean edge of the last `p_sessions` paid sessions
-- inside the last fortnight.
--
-- Both halves of that matter. Only paid sessions count, so a refused claim
-- cannot drag an average down; and only recent ones, so form is something a
-- player holds rather than something they once had.
create or replace function private.circuit_rolling_edge(p_user uuid, p_sessions integer)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(avg(recent.edge), 0)
  from (
    select s.edge
    from public.circuit_sessions s
    where s.user_id = p_user
      and s.rejected = ''
      and s.hands > 0
      and s.created_at >= now() - interval '14 days'
    order by s.created_at desc
    limit greatest(1, p_sessions)
  ) recent
$$;

-- The floor under form, raised by anything bought for that purpose.
create or replace function private.circuit_form_floor(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select least(
    0.6,
    0.25 + coalesce(
      (
        select sum(c.form_floor_per_level * h.level)
        from public.circuit_holdings h
        join public.circuit_catalogue c on c.asset_id = h.asset_id
        where h.user_id = p_user
      ),
      0
    )
  )
$$;

-- Form: the multiplier recent play puts on the passive rate.
--
-- A fortnight away leaves the businesses running at the floor, which is the
-- whole point of having one. The ceiling above 1 is there so that a player
-- genuinely at the top of the scale is worth more than a perfect score,
-- rather than exactly as much.
create or replace function private.circuit_form(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select least(
    1.5,
    greatest(
      private.circuit_form_floor(p_user),
      private.circuit_rolling_edge(p_user, 10) / private.circuit_perfect_edge()
    )
  )
$$;

-- How long the drip keeps running unattended, in hours.
create or replace function private.circuit_cap_hours(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select 8
    + coalesce((select p.rank from public.circuit_players p where p.user_id = p_user), 0)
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

-- What the businesses pay an hour, before form and rank.
--
-- With p_swing, every asset that has any volatility pays somewhere inside its
-- band instead of exactly its average. Used when money is actually collected;
-- the figure the page shows is the steady one, and the page says so.
create or replace function private.circuit_income(p_user uuid, p_swing boolean)
returns numeric
language sql
volatile
security definer
set search_path = ''
as $$
  select coalesce(
    sum(
      c.base_income
      * power(c.income_step, h.level - 1)
      * case when p_swing then 1 + c.volatility * (random() * 2 - 1) else 1 end
    ),
    0
  )
  from public.circuit_holdings h
  join public.circuit_catalogue c on c.asset_id = h.asset_id
  where h.user_id = p_user
$$;

-- Rank is worth five per cent of everything, per rank.
create or replace function private.circuit_rank_bonus(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select 1 + 0.05 * coalesce(
    (select p.rank from public.circuit_players p where p.user_id = p_user),
    0
  )
$$;

create or replace function private.circuit_net_worth(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.cash from public.circuit_players p where p.user_id = p_user), 0)
    + coalesce((select sum(h.spent) from public.circuit_holdings h where h.user_id = p_user), 0)
$$;

-- What is sitting in the till right now.
create or replace function private.circuit_pending(p_user uuid, p_swing boolean)
returns numeric
language sql
volatile
security definer
set search_path = ''
as $$
  select round(
    private.circuit_income(p_user, p_swing)
    * private.circuit_form(p_user)
    * private.circuit_rank_bonus(p_user)
    * (
        extract(epoch from least(
          now() - coalesce(
            (select p.last_collected_at from public.circuit_players p where p.user_id = p_user),
            now()
          ),
          private.circuit_cap_hours(p_user) * interval '1 hour'
        )) / 3600
      ),
    2
  )
$$;

-- ---------------------------------------------------------------------------
-- What the client may call.
-- ---------------------------------------------------------------------------

-- Everything the page needs, in one round trip.
create or replace function public.circuit_state()
returns table (
  cash numeric,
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
  v_income numeric := private.circuit_income(v_player.user_id, false);
  v_form   numeric := private.circuit_form(v_player.user_id);
  v_bonus  numeric := private.circuit_rank_bonus(v_player.user_id);
begin
  return query
  select
    v_player.cash,
    v_player.lifetime_earned,
    v_player.lifetime_hands,
    v_player.town,
    v_player.rank,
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

-- Record a drill session, and pay for it.
--
-- This returns a reason rather than raising one, which is the opposite of how
-- the rest of the suite reports a refusal. The reason is that a refused
-- session is still worth keeping, and raising would roll the row back along
-- with everything else. So: raise when there is nothing to record, report
-- when there is.
create or replace function public.circuit_record(
  p_drill     text,
  p_hands     integer,
  p_edge      numeric,
  p_played_ms integer
)
returns table (paid numeric, reason text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player      public.circuit_players%rowtype := private.circuit_ensure();
  v_hands       integer;
  v_edge        numeric;
  v_played      integer := greatest(0, coalesce(p_played_ms, 0));
  v_bb          numeric;
  v_paid        numeric := 0;
  v_reason      text := '';
  v_today_count integer;
  v_today_hands integer;
begin
  if p_drill is null or p_drill not in ('equity', 'pushfold', 'practice') then
    raise exception 'unknown_drill';
  end if;

  -- Clamp rather than refuse. A claim outside the possible is not worth an
  -- argument; it is worth the most it could have been.
  v_hands := least(4000, greatest(0, coalesce(p_hands, 0)));
  v_edge := least(private.circuit_perfect_edge(), greatest(0, coalesce(p_edge, 0)));

  if v_hands = 0 then
    v_reason := 'empty';
  elsif v_played < private.circuit_min_ms(v_hands) then
    v_reason := 'too_fast';
  else
    select count(*), coalesce(sum(s.hands), 0)
      into v_today_count, v_today_hands
    from public.circuit_sessions s
    where s.user_id = v_player.user_id
      and s.rejected = ''
      and s.created_at >= date_trunc('day', now());

    if v_today_count >= 20 or v_today_hands + v_hands > 4000 then
      v_reason := 'daily_cap';
    end if;
  end if;

  if v_reason = '' then
    select t.bb_value into v_bb from public.circuit_towns t where t.town = v_player.town;
    v_paid := round((v_edge / 100) * v_hands * coalesce(v_bb, 0), 2);
  end if;

  insert into public.circuit_sessions (user_id, drill, hands, edge, paid, played_ms, rejected)
  values (v_player.user_id, p_drill, v_hands, v_edge, v_paid, v_played, v_reason);

  if v_paid > 0 then
    update public.circuit_players p
    set cash = p.cash + v_paid,
        lifetime_earned = p.lifetime_earned + v_paid,
        lifetime_hands = p.lifetime_hands + v_hands,
        rank = private.circuit_rank(p.lifetime_earned + v_paid, p.lifetime_hands + v_hands),
        updated_at = now()
    where p.user_id = v_player.user_id;
  end if;

  return query select v_paid, v_reason;
end;
$$;

-- Sweep up the drip.
create or replace function public.circuit_collect()
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_amount numeric;
begin
  v_amount := greatest(0, private.circuit_pending(v_player.user_id, true));

  update public.circuit_players p
  set cash = p.cash + v_amount,
      lifetime_earned = p.lifetime_earned + v_amount,
      rank = private.circuit_rank(p.lifetime_earned + v_amount, p.lifetime_hands),
      last_collected_at = now(),
      updated_at = now()
  where p.user_id = v_player.user_id;

  return v_amount;
end;
$$;

-- Buy a business, or the next level of one already owned.
create or replace function public.circuit_buy(p_asset text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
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

  if v_player.cash < v_cost then
    raise exception 'insufficient_funds';
  end if;

  update public.circuit_players p
  set cash = p.cash - v_cost,
      updated_at = now()
  where p.user_id = v_player.user_id;

  insert into public.circuit_holdings (user_id, asset_id, level, spent)
  values (v_player.user_id, p_asset, 1, v_cost)
  on conflict (user_id, asset_id) do update
  set level = public.circuit_holdings.level + 1,
      spent = public.circuit_holdings.spent + v_cost,
      updated_at = now();

  return v_level + 1;
end;
$$;

-- Move down the road.
create or replace function public.circuit_travel(p_town text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_town   public.circuit_towns%rowtype;
  v_here   integer;
begin
  select * into v_town from public.circuit_towns t where t.town = p_town;
  if not found then
    raise exception 'unknown_town';
  end if;

  select t.sort into v_here from public.circuit_towns t where t.town = v_player.town;

  -- Going back is always allowed, and costs nothing but the stake you play
  -- for. Only the road forward has gates on it.
  if v_town.sort > v_here then
    if private.circuit_net_worth(v_player.user_id) < v_town.unlock_net_worth then
      raise exception 'town_locked';
    end if;

    if v_town.gate_sessions > 0
       and private.circuit_rolling_edge(v_player.user_id, v_town.gate_sessions) < v_town.gate_edge
    then
      raise exception 'skill_gate';
    end if;
  end if;

  update public.circuit_players p
  set town = v_town.town,
      updated_at = now()
  where p.user_id = v_player.user_id;

  return v_town.town;
end;
$$;

-- The board. Other people's figures, and nothing else of theirs: this is the
-- only way a row of circuit_players is ever seen by somebody who does not own
-- it, which is why it is a function and not a policy.
--
-- The name is the one the player picked for a leaderboard, not the one their
-- Google account carries. This function is security definer, so it could read
-- auth.users and put real names on a public board; it does not, because
-- signing in to study is not consent to be listed. A player who has never
-- joined a leaderboard has chosen no public name and gets none here.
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
    p.cash + coalesce(
      (select sum(h.spent) from public.circuit_holdings h where h.user_id = p.user_id),
      0
    ) as net_worth,
    p.town,
    p.rank,
    coalesce(pr.quote, ''),
    coalesce(pr.avatar_path, '')
  from public.circuit_players p
  left join public.profiles pr on pr.user_id = p.user_id
  order by net_worth desc, p.user_id
  limit least(100, greatest(1, coalesce(p_limit, 25)))
$$;

-- ---------------------------------------------------------------------------
-- Grants.
--
-- Row-level security decides which rows a role may touch; a grant decides
-- whether it may touch the table at all. 0002 shipped without these once and
-- answered every request with 42501, so they are spelled out here.
-- ---------------------------------------------------------------------------

grant usage on schema private to anon, authenticated;

revoke all on public.circuit_towns from anon, authenticated;
revoke all on public.circuit_catalogue from anon, authenticated;
revoke all on public.circuit_players from anon, authenticated;
revoke all on public.circuit_holdings from anon, authenticated;
revoke all on public.circuit_sessions from anon, authenticated;

-- The world is public reading. A player's own game is readable so the page
-- can show it without a round trip through a function; nothing is writable,
-- by anybody, ever.
grant select on public.circuit_towns to anon, authenticated;
grant select on public.circuit_catalogue to anon, authenticated;
grant select on public.circuit_players to authenticated;
grant select on public.circuit_holdings to authenticated;
grant select on public.circuit_sessions to authenticated;

revoke all on function public.circuit_state() from public, anon;
revoke all on function public.circuit_record(text, integer, numeric, integer) from public, anon;
revoke all on function public.circuit_collect() from public, anon;
revoke all on function public.circuit_buy(text) from public, anon;
revoke all on function public.circuit_travel(text) from public, anon;
revoke all on function public.circuit_board(integer) from public;

grant execute on function public.circuit_state() to authenticated;
grant execute on function public.circuit_record(text, integer, numeric, integer) to authenticated;
grant execute on function public.circuit_collect() to authenticated;
grant execute on function public.circuit_buy(text) to authenticated;
grant execute on function public.circuit_travel(text) to authenticated;
grant execute on function public.circuit_board(integer) to anon, authenticated;

-- The helpers are not an API. They are security definer and they take a user
-- id, so nothing outside this file should be able to call them.
revoke all on function private.circuit_ensure() from public, anon, authenticated;
revoke all on function private.circuit_rolling_edge(uuid, integer) from public, anon, authenticated;
revoke all on function private.circuit_form_floor(uuid) from public, anon, authenticated;
revoke all on function private.circuit_form(uuid) from public, anon, authenticated;
revoke all on function private.circuit_cap_hours(uuid) from public, anon, authenticated;
revoke all on function private.circuit_income(uuid, boolean) from public, anon, authenticated;
revoke all on function private.circuit_rank_bonus(uuid) from public, anon, authenticated;
revoke all on function private.circuit_net_worth(uuid) from public, anon, authenticated;
revoke all on function private.circuit_pending(uuid, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The world, seeded.
--
-- `do update` rather than `do nothing`, so that rebalancing is this file
-- again rather than a migration that has to undo it.
-- ---------------------------------------------------------------------------

insert into public.circuit_towns (town, sort, bb_value, unlock_net_worth, gate_edge, gate_sessions)
values
  ('bucharest',  1,   2.00,       0,  0.0,  0),
  ('vienna',     2,   5.00,    2500,  5.0,  5),
  ('rozvadov',   3,  12.50,   15000,  6.0,  8),
  ('barcelona',  4,  31.00,   90000,  7.0, 10),
  ('montecarlo', 5,  78.00,  500000,  8.0, 10),
  ('vegas',      6, 195.00, 3000000,  8.5, 12)
on conflict (town) do update
set sort = excluded.sort,
    bb_value = excluded.bb_value,
    unlock_net_worth = excluded.unlock_net_worth,
    gate_edge = excluded.gate_edge,
    gate_sessions = excluded.gate_sessions;

insert into public.circuit_catalogue (
  asset_id, town, base_cost, base_income,
  cap_hours_per_level, form_floor_per_level, volatility, sort
)
values
  ('home-game-rake',  'bucharest',   120.00,    6.00, 0, 0.00, 0.00, 1),
  ('snack-table',     'bucharest',   400.00,   17.00, 0, 0.00, 0.00, 2),
  ('dealer-school',   'bucharest',  1100.00,   40.00, 1, 0.00, 0.00, 3),
  ('staking-a-reg',   'bucharest',  2000.00,   55.00, 0, 0.00, 0.40, 4),
  ('montesino-float', 'vienna',     6000.00,  190.00, 0, 0.00, 0.00, 5),
  ('satellite-mill',  'vienna',    14000.00,  380.00, 0, 0.05, 0.00, 6)
on conflict (asset_id) do update
set town = excluded.town,
    base_cost = excluded.base_cost,
    base_income = excluded.base_income,
    cap_hours_per_level = excluded.cap_hours_per_level,
    form_floor_per_level = excluded.form_floor_per_level,
    volatility = excluded.volatility,
    sort = excluded.sort;
