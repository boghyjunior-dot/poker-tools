-- ---------------------------------------------------------------------------
-- The Circuit: a road that can actually be walked.
--
-- The game had six towns and businesses in two of them, and the four empty
-- ones could not be reached anyway. Both facts came from the same number.
--
-- 0005 moved the game onto the EV wallet and priced the drip as a source
-- capped at 400 a day. That cap, not the shop, was the economy: the first
-- three businesses pay 63 an hour between them, which over eight hours is
-- 504 — already past it. Everything after that was income nobody could
-- collect. And since `net_worth` is the wallet plus what has been spent out
-- of it, buying a business does not move it either, so the 22,000 of shop
-- beyond the third purchase bought precisely nothing.
--
-- With earning pinned near 900 a day, the gates said: Barcelona in a hundred
-- days, Monte Carlo in a year and a half, Las Vegas in nine years. Those are
-- not difficulty settings, they are a closed door with a number painted on
-- it.
--
-- So the fix is the cap, and the gates mostly stand as they were. A drip
-- that grows with rank turns the shop back into the thing that decides how
-- fast the game moves, which is what a shop in an idle game is for, and the
-- existing gates fall into place behind it. Simulated day by day against
-- these numbers, somebody playing daily reaches Vienna around day 4,
-- Rozvadov day 11, Barcelona day 26, Monte Carlo day 57 and Las Vegas day
-- 120 — and the last of those is set by the 120,000 hands rank 4 asks for
-- rather than by any amount of idling, which is the right thing to be
-- waiting on. Playing badly costs about a week over the whole run: form 0.6
-- rather than 1.0 moves Las Vegas from day 120 to day 124.
--
-- Two gates do move, and only to make the last one mean something: Las Vegas
-- now opens at exactly the two million that makes you Governor, so the last
-- town and the last rank are the same achievement rather than two numbers
-- that happen to be near each other.
--
-- The Circuit is not on the live site — see VITE_PUBLISH_CIRCUIT in
-- src/lib/featureFlags.ts — so this changes a game only the dev server
-- serves. It touches no other EV source: the 'circuit' row in `ev_rates` is
-- the only one written, and the drills keep the caps they had.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- A drip that grows with rank.
-- ---------------------------------------------------------------------------

-- What the businesses may pay in a day, by rank.
--
-- Five steps, each roughly four times the last, because the asset prices in
-- the catalogue below climb at about that rate and a cap that fell behind
-- them would put the game straight back where it was. The numbers are the
-- ceiling, not a promise: a board that cannot earn them still earns what it
-- earns.
create or replace function private.circuit_drip_cap(p_user uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  -- Rank is not a column. 0005 moved the counters onto the EV ledger, so it
  -- is worked out from what has been earned and played instead. Reading it
  -- off circuit_players fails in a way worth knowing about: with no such
  -- column, Postgres reads the field selection as a call to the ordered-set
  -- aggregate of the same name and asks for a WITHIN GROUP clause.
  select case private.circuit_rank_of(p_user)
    when 0 then 400
    when 1 then 1500
    when 2 then 6000
    when 3 then 25000
    else        100000
  end::numeric;
$$;

revoke all on function private.circuit_drip_cap(uuid) from public, anon, authenticated;

-- The hard ceiling stays in `ev_rates`, as the backstop it is: the per-rank
-- cap above is what actually bites, and this is what stops a bug in it from
-- minting without limit.
update public.ev_rates
set daily_cap = 100000
where source = 'circuit';

-- Collect, against the rank's cap rather than the flat one.
create or replace function public.circuit_collect()
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.circuit_players%rowtype := private.circuit_ensure();
  v_cap    numeric;
  v_room   numeric;
  v_wanted numeric;
  v_paid   numeric;
begin
  perform private.ev_ensure();

  v_cap := private.circuit_drip_cap(v_player.user_id);
  -- What is left of today's allowance, read off the ledger the same way
  -- `ev_give` reads it, so the two cannot disagree about what day it is.
  v_room := greatest(0, v_cap - private.ev_paid_today(v_player.user_id, 'circuit'));
  v_wanted := least(greatest(0, private.circuit_pending(v_player.user_id, true)), v_room);

  v_paid := private.ev_give(v_player.user_id, v_wanted, 'circuit', 'the circuit drip');

  update public.circuit_players p
  set last_collected_at = now(),
      updated_at = now()
  where p.user_id = v_player.user_id;

  return v_paid;
end;
$$;

revoke all on function public.circuit_collect() from public, anon;
grant execute on function public.circuit_collect() to authenticated;

-- ---------------------------------------------------------------------------
-- The gates.
-- ---------------------------------------------------------------------------

-- Only the last two move. Monte Carlo comes down because a fifth town that
-- lands after the fourth rank has nothing left to gate, and Las Vegas lands
-- on the two million that makes you Governor.
update public.circuit_towns set unlock_net_worth =  400000 where town = 'montecarlo';
update public.circuit_towns set unlock_net_worth = 2000000 where town = 'vegas';

-- ---------------------------------------------------------------------------
-- Something to buy in the other four towns.
-- ---------------------------------------------------------------------------

-- Three apiece, on the shape the first two towns already use: one plain
-- earner, one that swings, and one that carries a perk. Prices are about
-- three to ten days of income at the rank the town opens at, and the incomes
-- add up to a little more than that rank's cap, so a town can be finished
-- rather than merely entered.
insert into public.circuit_catalogue (
  asset_id, town, base_cost, base_income,
  cap_hours_per_level, form_floor_per_level, volatility, sort
)
values
  -- Rozvadov: a border town that is almost entirely poker.
  ('border-hotel',      'rozvadov',      9000.00,    120.00, 0, 0.00, 0.00, 7),
  ('rake-desk',         'rozvadov',     20000.00,    260.00, 1, 0.00, 0.00, 8),
  ('munich-bus',        'rozvadov',     38000.00,    420.00, 0, 0.00, 0.25, 9),

  -- Barcelona: a festival, a beach, and a field that will not end.
  ('beach-bar',         'barcelona',    55000.00,    700.00, 0, 0.00, 0.00, 10),
  ('ept-stable',        'barcelona',   110000.00,   1300.00, 0, 0.00, 0.35, 11),
  ('hospitality-suite', 'barcelona',   200000.00,   2100.00, 0, 0.04, 0.00, 12),

  -- Monte Carlo: where the buy-ins stop being a number.
  ('high-roller-piece', 'montecarlo',  320000.00,   3000.00, 0, 0.00, 0.45, 13),
  ('yacht-game',        'montecarlo',  650000.00,   5200.00, 0, 0.00, 0.00, 14),
  ('junket-desk',       'montecarlo', 1100000.00,   8000.00, 1, 0.00, 0.00, 15),

  -- Las Vegas: six weeks and the only summer that counts.
  ('series-stable',     'vegas',      1800000.00,  12000.00, 0, 0.00, 0.30, 16),
  ('bracelet-book',     'vegas',      3200000.00,  20000.00, 0, 0.00, 0.00, 17),
  ('the-room',          'vegas',      6000000.00,  34000.00, 0, 0.05, 0.00, 18)
on conflict (asset_id) do update
set town = excluded.town,
    base_cost = excluded.base_cost,
    base_income = excluded.base_income,
    cap_hours_per_level = excluded.cap_hours_per_level,
    form_floor_per_level = excluded.form_floor_per_level,
    volatility = excluded.volatility,
    sort = excluded.sort;
