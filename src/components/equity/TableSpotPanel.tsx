import { useMemo, useRef, useState } from 'react'
import { EquityMatrix } from './EquityMatrix'
import { HoleCardPicker } from './HoleCardPicker'
import { PokerTable } from './PokerTable'
import { CallingRangeSection } from './CallingRangeSection'
import { RangeDialog } from './RangeDialog'
import { RequiredRangeSection } from './RequiredRangeSection'
import { EQUITY_PRESET_CATEGORIES, EQUITY_PRESET_RANGES, parsePredefinedRange } from '../../lib/predefinedRanges'
import {
  ACCURACY_LEVELS,
  accuracyLevel,
  calculateEquity,
  callVerdict,
  marginOfErrorForEquity,
  worstCaseMarginOfError,
  type EquityResult,
} from '../../lib/equity'
import { handEquities, type HandEquityGrid } from '../../lib/callingRange'
import { heroVsCells, type VillainCellGrid } from '../../lib/requiredRange'
import { countRangeCombosFromStates, holeCardsToCombo, type RangeCellStates } from '../../lib/equityRange'
import { formatMoney } from '../../lib/formatNumber'
import { useNumberField } from '../../lib/numberField'
import { useT } from '../../lib/i18n'
import { cellKey, type BoardCard, type RankIndex } from '../../types/poker'
import {
  ANTE_OPTIONS,
  anteOf,
  clearActions,
  defaultBounty,
  deriveSpot,
  formatAmount,
  newSeat,
  rescaleToBlind,
  seatsForTable,
  settleSeatsBefore,
  smallBlindOf,
  type AmountView,
  type Blinds,
  type Seat,
  type SeatAction,
  type TableSize,
} from '../../lib/tableSpot'

const VERDICT_LABEL = { call: 'Call', fold: 'Fold', tooClose: 'Too close' } as const
const VERDICT_TONE = {
  call: 'text-emerald-400',
  fold: 'text-red-400',
  tooClose: 'text-amber-400',
} as const

/** Ordered the way a solver lists them: fold, then passive, then aggressive. */
const ACTIONS: SeatAction[] = ['fold', 'call', 'raise', 'shove']
const ACTION_LABEL: Record<SeatAction, string> = {
  fold: 'Fold',
  call: 'Call',
  raise: 'Raise',
  shove: 'Shove',
}


const DEFAULT_BLINDS: Blinds = { bigBlind: 1000, antePct: 0.1 }
/**
 * Seats start on the tournament's starting stack.
 *
 * It matches the starting-stack field on purpose. Bounties are priced through
 * that field — bounty x (starting stack / buy-in) — so a table whose seats
 * began somewhere else quietly valued every bounty against the wrong stack.
 */
const DEFAULT_STACK = 10_000

/**
 * An opening table: everyone folded to the big blind, who is you, and every
 * seat carrying the bounty the buy-in implies.
 */
function startingSeats(size: TableSize, buyIn: number): Seat[] {
  const seats = seatsForTable(size).map((position) =>
    newSeat(position, DEFAULT_STACK, defaultBounty(buyIn)),
  )
  seats[seats.length - 1].isHero = true
  return seats
}

function Num({
  label,
  value,
  onChange,
  onCommit,
  hint,
  scale = 1,
  className = '',
}: {
  label: string
  value: number
  onChange: (value: number) => void
  /**
   * Called when the field is finished with, rather than on every keystroke.
   *
   * Typing "2000" passes through 0, 2, 20 and 200 on the way, so anything
   * that reacts to a value by rewriting other values has to wait for the end
   * of the number or it will apply itself four times.
   */
  onCommit?: () => void
  hint?: string
  /** Chips per typed unit: the big blind when typing in big blinds. */
  scale?: number
  className?: string
}) {
  const t = useT()
  const field = useNumberField(value, onChange, scale)
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
        {t(label)}
      </span>
      <input
        type="number"
        {...field}
        onBlur={() => {
          field.onBlur()
          onCommit?.()
        }}
        className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm tabular-nums text-slate-200 focus:border-indigo-600 focus:outline-none"
      />
      {hint && <span className="mt-0.5 block text-[10px] text-slate-600">{t(hint)}</span>}
    </label>
  )
}

function Stat({ label, value, tone = 'text-white', hint }: { label: string; value: string; tone?: string; hint?: string }) {
  const t = useT()
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{t(label)}</p>
      <p className={`text-lg font-bold tabular-nums ${tone}`}>{value}</p>
      {hint && <p className="text-[10px] text-slate-500">{hint}</p>}
    </div>
  )
}

/**
 * One line of shown working: the name of the step, the sum, and its answer.
 *
 * The sum is spelled out with the actual numbers substituted rather than as
 * symbols, because the point is to let someone check the figure on the card
 * above — a formula they still have to fill in themselves proves nothing.
 */
function Work({
  label,
  sum,
  result,
  tone = 'text-slate-100',
}: {
  label: string
  sum: string
  result: string
  tone?: string
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-slate-800/60 py-1 last:border-0">
      <span className="w-full text-[10px] uppercase tracking-wider text-slate-500 sm:w-40 sm:shrink-0">
        {label}
      </span>
      <span className="font-mono text-[11px] text-slate-400">{sum}</span>
      <span className={`ml-auto font-mono text-xs font-semibold tabular-nums ${tone}`}>
        {result}
      </span>
    </div>
  )
}

/**
 * Build the spot from the table, then price it.
 *
 * The seats are the only input. Pot, dead money, what it costs hero to call
 * and the equity that call needs all fall out of the actions, so the price can
 * never drift out of step with the story of the hand.
 */
export function TableSpotPanel({
  buyIn,
  startingStack,
  onBuyIn,
  onStartingStack,
}: {
  buyIn: number
  startingStack: number
  onBuyIn: (value: number) => void
  onStartingStack: (value: number) => void
}) {
  const t = useT()
  const [size, setSize] = useState<TableSize>(8)
  const [seats, setSeats] = useState<Seat[]>(() => startingSeats(8, buyIn))
  const [blinds, setBlinds] = useState<Blinds>(DEFAULT_BLINDS)
  const [view, setView] = useState<AmountView>('chips')
  const [bounties, setBounties] = useState(true)
  const [accuracy, setAccuracy] = useState('normal')
  const [selected, setSelected] = useState(() => seatsForTable(8).length - 1)
  const [result, setResult] = useState<EquityResult | null>(null)
  /** The bar the last run was measured against, and the table it ran on. */
  const [snapshot, setSnapshot] = useState<{
    needed: number
    /** The same bar without bounties, so the discount can be shown later. */
    neededNoBounty: number
    key: string
  } | null>(null)
  const [grid, setGrid] = useState<HandEquityGrid | null>(null)
  const [villainGrid, setVillainGrid] = useState<VillainCellGrid | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)

  /**
   * One switch turns the whole bounty side of the spot off.
   *
   * A bounty is priced as bounty × (starting stack ÷ buy-in), so a buy-in of
   * zero makes every head worth nothing in chips, and the required equity with
   * bounties collapses onto plain pot odds by itself. Everything downstream —
   * the grid's second threshold, the simulation's bounty EV — falls out of
   * that rather than needing a flag of its own. Seats keep the bounties they
   * were given, so switching back finds them where you left them.
   */
  const bountyBuyIn = bounties ? buyIn : 0

  const spot = useMemo(
    () => deriveSpot(seats, blinds, bountyBuyIn, startingStack),
    [seats, blinds, bountyBuyIn, startingStack],
  )

  const seat = seats[Math.min(selected, seats.length - 1)]
  const heroIndex = seats.findIndex((item) => item.isHero)

  const patch = (index: number, change: Partial<Seat>) =>
    setSeats((prev) => prev.map((item, i) => (i === index ? { ...item, ...change } : item)))

  const changeSize = (next: TableSize) => {
    setSize(next)
    setSeats(startingSeats(next, buyIn))
    setSelected(seatsForTable(next).length - 1)
    setResult(null)
    setGrid(null)
  }

  /**
   * A new buy-in re-derives the bounty on every seat still carrying the old
   * default. A bounty someone typed by hand is theirs and stays put.
   */
  const changeBuyIn = (value: number) => {
    const previous = defaultBounty(buyIn)
    const next = defaultBounty(value)
    setSeats((prev) =>
      prev.map((item) => (item.bountyAmount === previous ? { ...item, bountyAmount: next } : item)),
    )
    onBuyIn(value)
  }

  /**
   * A new level moves the chips, not the depth.
   *
   * Only once the blind is finished being typed: the field reports 0, 2, 20
   * and 200 on the way to 2,000, and scaling on each of those would multiply
   * every stack by a thousand. The last settled blind is what the next scale
   * measures from.
   */
  const settledBigBlindRef = useRef(DEFAULT_BLINDS.bigBlind)
  const commitBigBlind = () => {
    const from = settledBigBlindRef.current
    const to = blinds.bigBlind
    if (to > 0) settledBigBlindRef.current = to
    if (from <= 0 || to <= 0 || from === to) return
    setSeats((prev) =>
      prev.map((item) => ({
        ...item,
        stack: rescaleToBlind(item.stack, from, to),
        committed:
          item.committed === null ? null : rescaleToBlind(item.committed, from, to),
      })),
    )
  }

  /**
   * Hand a seat to the player.
   *
   * Whatever that seat did as a villain does not come with it. Hero has no
   * action in this model, so a seat that was shoving would arrive already all
   * in — nothing left to call, and the whole spot priced at nothing. The seat
   * handed back loses its chips for the same reason: they were hero's blind or
   * hero's raise, not a villain's. Both end up unspoken for, and the raise
   * shortcut is there to put chips in again on purpose.
   */
  const makeHero = (index: number) =>
    setSeats((prev) =>
      prev.map((item, i) =>
        i === index || item.isHero
          ? { ...item, isHero: i === index, action: 'fold' as const, committed: null, acted: false }
          : item,
      ),
    )

  /**
   * The all-in shortcut on a seat is only half an instruction — a shove
   * without a range prices nothing — so pressing it also puts the cursor on
   * the range chooser.
   *
   * It used to scroll to the editor at the bottom of the page to find one.
   * Now the chooser sits under the table, so the cursor moves and the view
   * does not: the seat you just named is still in front of you, and so is
   * the button that works the spot out.
   */
  const [rangeFor, setRangeFor] = useState<number | null>(null)

  /**
   * What a raise on this seat would be going to.
   *
   * Two and a half times the bet it is facing, which lands on an ordinary
   * open in an unopened pot, an ordinary 3-bet over an open, and an ordinary
   * 4-bet over that — one rule that happens to be right three times. A seat's
   * own chips are left out of what it is facing, so pressing raise twice
   * re-sizes rather than compounding.
   */
  const raiseTargetFor = (index: number) => {
    const facing = spot.seats.reduce(
      // Only the seats that act before this one. A raise answers the betting
      // that has happened by the time it is made, so going back to an earlier
      // seat has to size off what was in front of it then — otherwise setting
      // the CO and then the UTG turns UTG's open into a 4-bet of the CO.
      (most, other, i) => (i >= index ? most : Math.max(most, other.inFront)),
      blinds.bigBlind,
    )
    return Math.round(facing * 2.5)
  }

  /**
   * Name a seat's action, which is the one way a line gets built.
   *
   * Called from both the chip on the felt and the button in the editor, so the
   * two cannot come to differ. Calling and shoving re-derive what is in front
   * from the action itself and clear any typed number; raising and folding
   * write one, for opposite reasons — a raise needs a size, and a fold needs
   * the chips it is walking away from pinned where they are.
   */
  const setAction = (index: number, action: SeatAction) => {
    const change: Partial<Seat> = { action, committed: null, acted: true }
    if (action === 'fold') {
      // Folding does not take the chips back. Whatever this seat has out is
      // pinned to the number it is now, so it stays put while the bet in front
      // of it goes on rising: that is how a seat that opened and folded to a
      // 3-bet, or called and folded to a shove, leaves its money behind.
      change.committed = spot.seats[index]?.inFront ?? null
    }
    if (action === 'raise') {
      // A raise without a number is only its blind, which is not a raise. The
      // field stays editable; this is the size you would have typed anyway.
      change.committed = raiseTargetFor(index)
    }
    // Settling first, then patching, so the seat being named is not caught by
    // its own rule and loses the action it was just given.
    setSeats((prev) =>
      settleSeatsBefore(prev, index).map((item, i) => (i === index ? { ...item, ...change } : item)),
    )
  }

  const quickAction = (index: number, action: 'fold' | 'call' | 'raise' | 'shove') => {
    const seat = seats[index]
    if (!seat.isHero) {
      // One route for both ways of naming an action, so the chip on the felt
      // and the button in the editor cannot come to differ about what folding
      // does with the chips a seat has already pushed out.
      setAction(index, action)
      setSelected(index)
      // Folding settles a seat rather than opening a question, so it is the one
      // shortcut that does not go looking for a range.
      if (action !== 'fold') setRangeFor(index)
      return
    }

    // Hero has no action to set — the chips in front are the whole statement —
    // so the shortcut writes the amount and nothing else. A shove is capped to
    // the stack behind the ante on the way through.
    const committed = action === 'shove' ? seat.stack : raiseTargetFor(index)
    setSeats((prev) =>
      settleSeatsBefore(prev, index).map((item, i) =>
        i === index ? { ...item, committed } : item,
      ),
    )
    setSelected(index)
  }

  const setCellWeight = (row: RankIndex, col: RankIndex, weight: number) => {
    const key = cellKey(row, col)
    const range = { ...seat.range }
    if (weight <= 0) delete range[key]
    else range[key] = weight
    patch(selected, { range })
  }

  const run = () => {
    setError(null)
    setRunning(true)
    // A result is a photograph of one table, so the bar it was measured
    // against is taken with it. Reading today's required equity next to
    // yesterday's simulated equity is how you get a verdict neither number
    // supports, and the table goes on being edited after the run.
    setSnapshot({
      needed: spot.requiredEquityWithBountyPct,
      neededNoBounty: spot.requiredEquityPct,
      key: spotKey,
    })
    setTimeout(() => {
      try {
        const hero = spot.hero
        if (!hero) throw new Error('Pick which seat is yours.')
        if (spot.activeVillains.length === 0) throw new Error('Nobody is in the hand with you.')
        const heroCards = hero.hand
        const hasHand = Boolean(heroCards?.[0] && heroCards?.[1])

        // Without a hand there is no hero equity to measure, but the grid —
        // which hands could call at this price — never depended on hero's
        // cards. So the run stops short rather than refusing.
        if (!hasHand) {
          setResult(null)
          setVillainGrid(null)
          setGrid(
            spot.activeVillains.length === 1
              ? handEquities(spot.activeVillains[0].range, {
                  iterations: level.gridIterations,
                })
              : null,
          )
          return
        }

        const players = [
          {
            type: 'hand' as const,
            name: t('You'),
            cards: [heroCards![0]!, heroCards![1]!] as [BoardCard, BoardCard],
          },
          ...spot.activeVillains.map((villain) => ({
            type: 'range' as const,
            name: villain.position,
            cellStates: villain.range,
          })),
        ]
        const effectiveStack = Math.min(
          hero.stack,
          ...spot.activeVillains.map((villain) => villain.stack),
        )
        const matched =
          spot.heroCallAmount +
          spot.activeVillains.reduce(
            (sum, villain) => sum + Math.min(villain.stack, effectiveStack),
            0,
          )

        setResult(
          calculateEquity(players, {
            iterations: level.equityIterations,
            buyIn: bountyBuyIn,
            startingStack,
            existingPot: Math.max(0, spot.finalPot - matched),
            callAmount: spot.heroCallAmount,
            stacks: [
              { stack: hero.stack },
              ...spot.activeVillains.map((villain) => ({
                stack: villain.stack,
                bountyAmount: villain.bountyAmount,
              })),
            ],
          }),
        )
        setGrid(
          spot.activeVillains.length === 1
            ? handEquities(spot.activeVillains[0].range, { iterations: level.gridIterations })
            : null,
        )
        // The mirror of that grid: hero held still, villain's range the
        // unknown. It reads hero's two cards and never looks at the range
        // they are facing — the question is what range would have to be
        // there, so the one they painted is beside the point.
        setVillainGrid(
          spot.activeVillains.length === 1
            ? heroVsCells(holeCardsToCombo([heroCards![0]!, heroCards![1]!]), {
                iterations: level.gridIterations,
              })
            : null,
        )
      } catch (err) {
        setResult(null)
        setGrid(null)
        setVillainGrid(null)
        setError(err instanceof Error ? err.message : 'Calculation failed')
      } finally {
        setRunning(false)
      }
    }, 0)
  }

  const level = accuracyLevel(accuracy)

  const runButton = (className: string) => (
    <button
      type="button"
      onClick={run}
      disabled={!ready || running}
      className={`rounded-lg bg-indigo-600 font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500 ${className}`}
    >
      {running ? t('Running…') : t('Work out the equity')}
    </button>
  )
  /**
   * The preset list, wherever it is needed.
   *
   * One definition rendered twice: beside the range it edits, and up by the
   * table, where pressing All-in on a seat leaves your eyes. Picking the
   * villain's range is the next thing you do after naming their action, and
   * it should not cost a scroll to the bottom of the page to do it.
   */
  const presetPicker = (ref?: React.Ref<HTMLSelectElement>) => (
    <select
      ref={ref}
      value=""
      aria-label={t('Load preset range…')}
      onChange={(event) => {
        const preset = EQUITY_PRESET_RANGES.find((item) => item.id === event.target.value)
        if (preset) patch(selected, { range: parsePredefinedRange(preset) as RangeCellStates })
      }}
      className="rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1 text-xs text-slate-300 focus:outline-none"
    >
      <option value="">{t('Load preset range…')}</option>
      {EQUITY_PRESET_CATEGORIES.map((category) => (
        <optgroup key={category} label={t(category)}>
          {EQUITY_PRESET_RANGES.filter((preset) => preset.category === category).map((preset) => (
            <option key={preset.id} value={preset.id} title={preset.description}>
              {preset.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )

  /** A range is only meaningful on a villain who is still in the hand. */
  const seatWantsRange = !seat.isHero && seat.action !== 'fold'

  const heroHandComplete = Boolean(spot.hero?.hand?.[0] && spot.hero?.hand?.[1])

  /**
   * Everything a run depends on, in one string.
   *
   * Compared against the copy taken when the run started, it says whether the
   * table has moved underneath the answer. Cheap enough at eight seats, and
   * cheaper than being wrong about whether a verdict still holds.
   */
  // Left unmemoized on purpose: the React Compiler caches it off the same
  // inputs, and wrapping it by hand makes the compiler give up on the whole
  // component, which costs far more than one stringify of eight seats.
  const spotKey = JSON.stringify({ seats, blinds, accuracy, bounties })
  const stale = snapshot !== null && snapshot.key !== spotKey

  /**
   * The headline: what hero's hand is worth against what it has to beat.
   *
   * The reading of it — what beats what, and how much of that is sampling
   * noise — is `callVerdict`, so the rule can be tested without a browser.
   */
  const heroEquity = useMemo(() => {
    const player = result?.players[0]
    if (!result || !player || !snapshot) return null
    const margin = marginOfErrorForEquity(player.equity, result.iterations)
    const needed = snapshot.needed
    const evChips = result.callEv ? result.callEv.evChips : null
    return {
      equity: player.equity,
      margin,
      needed,
      evChips,
      verdict: callVerdict(player.equity, needed, margin, evChips),
    }
  }, [result, snapshot])
  // A hand is what hero's own equity needs, not what the spot needs.
  const ready = spot.problems.length === 0
  const amount = (chips: number) => formatAmount(chips, blinds.bigBlind, view)
  // Chip fields are typed in whatever unit they are read in. The big blind
  // itself is exempt: it is the unit, so it can only be stated in chips.
  const chipScale = view === 'bb' && blinds.bigBlind > 0 ? blinds.bigBlind : 1
  const chipUnit = view === 'bb' ? t('in big blinds') : t('in chips')

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">{t('The table')}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1" role="group" aria-label={t('Bounties')}>
              {([true, false] as const).map((option) => (
                <button
                  key={String(option)}
                  type="button"
                  onClick={() => setBounties(option)}
                  aria-pressed={bounties === option}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    bounties === option
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {option ? t('Bounties') : t('No bounties')}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label={t('Show amounts as')}>
              {(['chips', 'bb'] as AmountView[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setView(option)}
                  aria-pressed={view === option}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    view === option
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {option === 'chips' ? t('Chips') : 'BB'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
            {([6, 8, 9] as TableSize[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => changeSize(option)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  size === option
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {option}-max
              </button>
            ))}
            </div>
          </div>
        </div>

        <PokerTable
          seats={spot.seats}
          selected={selected}
          onSelect={setSelected}
          onPatch={patch}
          onMakeHero={makeHero}
          onQuickAction={quickAction}
          potBeforeCall={spot.potBeforeCall}
          heroCallAmount={spot.heroCallAmount}
          bigBlind={blinds.bigBlind}
          view={view}
          bounties={bounties}
        />

        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <p className="text-[11px] text-slate-500">
            {t('Click a seat to edit it. Double-click to make it yours.')}
          </p>
          {/* Only once there is something to undo. A reset on an empty table
              is a button that does nothing, sitting where you have to read it
              every time you set a hand up. */}
          {seats.some((seat) => seat.acted || seat.committed !== null) && (
            <button
              type="button"
              onClick={() => setSeats(clearActions)}
              className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
            >
              {t('Reset actions')}
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-3">
          {heroIndex >= 0 && (
            <div>
              <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
                {t('Your hand')}
              </span>
              <HoleCardPicker
                cards={seats[heroIndex].hand ?? [null, null]}
                onChange={(cards) => patch(heroIndex, { hand: cards })}
              />
            </div>
          )}
          {/* Only for a seat that has an action and so needs a range. On a
              table nobody has acted on there is nothing for it to set. */}
          {seatWantsRange && (
            <div className="flex flex-col gap-1 pb-1">
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('{position} range', { position: seat.position })}
              </span>
              {presetPicker()}
              <span className="text-[10px] text-slate-500">
                {t('{n} combos', { n: countRangeCombosFromStates(seat.range) })}
              </span>
            </div>
          )}
          <label className="flex flex-col gap-1 pb-1">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('Accuracy')}
            </span>
            <select
              value={accuracy}
              onChange={(event) => setAccuracy(event.target.value)}
              className="rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-200 focus:border-indigo-600 focus:outline-none"
            >
              {ACCURACY_LEVELS.map((option) => (
                <option key={option.id} value={option.id}>
                  {t(option.label)} · ±{worstCaseMarginOfError(option.equityIterations).toFixed(2)}%
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-1 pb-1">
            {runButton('px-4 py-2 text-sm')}
            {error && <p className="text-xs text-red-400">{t(error)}</p>}
            <span className="text-[10px] text-slate-500">
              {t('{n} hands simulated', {
                n: level.equityIterations.toLocaleString(),
              })}
            </span>
          </div>
        </div>

        {/* The answer, next to the cards it is about. The full breakdown is
            still further down; this is the one line you came for, put where
            you were looking when you pressed the button rather than a scroll
            away at the bottom of the page. */}
        {heroEquity && (
          <div
            className={`mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border px-3 py-2 ${
              stale
                ? 'border-slate-800 bg-slate-950/30 opacity-50'
                : 'border-slate-800 bg-slate-950/50'
            }`}
          >
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('Your equity')}
              </p>
              <p className="text-2xl font-bold tabular-nums text-white">
                {heroEquity.equity.toFixed(1)}%
                <span className="ml-1 text-[11px] font-normal text-slate-500">
                  ±{heroEquity.margin.toFixed(1)}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('You need')}
              </p>
              <p className="text-2xl font-bold tabular-nums text-slate-400">
                {heroEquity.needed.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('Verdict')}
              </p>
              <p className={`text-2xl font-bold ${VERDICT_TONE[heroEquity.verdict]}`}>
                {t(VERDICT_LABEL[heroEquity.verdict])}
              </p>
            </div>
            {heroEquity.evChips !== null && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  {t('Calling is worth')}
                </p>
                <p
                  className={`text-2xl font-bold tabular-nums ${
                    heroEquity.evChips >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {heroEquity.evChips >= 0 ? '+' : ''}
                  {amount(heroEquity.evChips)}
                </p>
              </div>
            )}
            {/* A verdict is a stronger claim than a chart, so when the table
                has moved under it the whole strip dims and says so rather
                than quietly going on being read. */}
            {stale && (
              <p className="basis-full text-[11px] text-amber-400">
                {t('The table has changed since this ran. Work it out again.')}
              </p>
            )}
          </div>
        )}

        {/* Whatever is stopping the run, said next to the button that runs. */}
        {spot.problems.length > 0 && (
          <ul className="mt-2 space-y-1">
            {spot.problems.map((problem) => (
              <li key={problem} className="text-xs text-amber-400">
                {t(problem)}
              </li>
            ))}
          </ul>
        )}
        {spot.problems.length === 0 && !heroHandComplete && (
          <p className="mt-2 text-xs text-slate-500">
            {t('No cards picked, so this gives the range that can call, not your own equity.')}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Num
            label="Big blind"
            value={blinds.bigBlind}
            onChange={(v) => setBlinds({ ...blinds, bigBlind: v })}
            onCommit={commitBigBlind}
            hint={t('SB {n} · stacks keep their depth', {
              n: formatMoney(smallBlindOf(blinds.bigBlind)),
            })}
          />
          <label className="block">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
              {t('Ante')}
            </span>
            <select
              value={blinds.antePct}
              onChange={(event) =>
                setBlinds({ ...blinds, antePct: Number(event.target.value) })
              }
              className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-200 focus:border-indigo-600 focus:outline-none"
            >
              {ANTE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option * 100}% {t('of the big blind')}
                </option>
              ))}
            </select>
            <span className="mt-0.5 block text-[10px] text-slate-600">
              {t('{n} from every seat', { n: formatMoney(anteOf(blinds)) })}
            </span>
          </label>
        </div>

        {/* Both fields exist only to price a bounty in chips, so without
            bounties there is nothing for them to do. */}
        {bounties && (
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Num
              label="Buy-in"
              value={buyIn}
              onChange={changeBuyIn}
              hint="Prices bounties in chips"
            />
            <Num
              label="Starting stack"
              value={startingStack}
              onChange={onStartingStack}
              hint="Chips at buy-in"
            />
          </div>
        )}
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            {seat.isHero ? t('You — {position}', { position: seat.position }) : seat.position}
          </h2>
          {!seat.isHero && (
            <button
              type="button"
              onClick={() => makeHero(selected)}
              className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
            >
              {t('This seat is mine')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Num
            label="Stack"
            value={seat.stack}
            onChange={(v) => patch(selected, { stack: v })}
            scale={chipScale}
            hint={chipUnit}
          />
          {bounties && !seat.isHero && (
            <Num label="Bounty" value={seat.bountyAmount} onChange={(v) => patch(selected, { bountyAmount: v })} hint="What the knockout pays you" />
          )}
          {/* Hero gets this as well: opening and then facing a 3-bet is the
              reason a seat can hold chips beyond its blind. */}
          <Num
            label="Chips in"
            value={spot.seats[selected]?.inFront ?? 0}
            onChange={(v) => patch(selected, { committed: v })}
            scale={chipScale}
            hint={chipUnit}
          />
        </div>

        {!seat.isHero && (
          <div className="mt-3">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
              {t('Action')}
            </span>
            <div className="flex flex-wrap gap-1">
              {ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => setAction(selected, action)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    seat.acted && seat.action === action
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {t(ACTION_LABEL[action])}
                </button>
              ))}
            </div>
          </div>
        )}

        {!seat.isHero && seat.action !== 'fold' && (
          <div className="mt-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {presetPicker()}
              <span className="text-xs text-slate-500">
                {t('{n} combos', { n: countRangeCombosFromStates(seat.range) })}
              </span>
              {runButton('ml-auto px-3 py-1 text-xs')}
            </div>
            <EquityMatrix
              cellStates={seat.range}
              onSetWeight={setCellWeight}
              onClear={() => patch(selected, { range: {} })}
            />
          </div>
        )}
      </section>

      {!result && grid && (
        <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <CallingRangeSection
            grid={grid}
            thresholdPct={spot.requiredEquityWithBountyPct}
            noBountyThresholdPct={spot.requiredEquityPct}
          />
        </section>
      )}

      {result && villainGrid && snapshot && (
        <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          {/*
            The bar comes off the snapshot, not off the table as it stands.
            The grid was simulated against the price at the moment Run was
            pressed, and the table goes on being edited afterwards — pairing
            today's price with yesterday's equities is how you get a verdict
            neither number supports.
          */}
          <RequiredRangeSection
            grid={villainGrid}
            thresholdPct={snapshot.needed}
            noBountyThresholdPct={snapshot.neededNoBounty}
          />
        </section>
      )}

      {result && (
        <section className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <h2 className="text-sm font-semibold text-white">{t('Equity')}</h2>
          <div className="space-y-1.5">
            {result.players.map((player) => (
              <div key={player.name} className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs font-medium text-slate-300">
                  {player.name}
                </span>
                <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-indigo-500"
                    style={{ width: `${Math.min(100, Math.max(0, player.equity))}%` }}
                  />
                  {player.bountyEquityAdd !== undefined && player.bountyEquityAdd > 0 && (
                    <div
                      className="h-full bg-amber-500/80"
                      style={{
                        width: `${Math.min(player.bountyEquityAdd, Math.max(0, 100 - player.equity))}%`,
                      }}
                    />
                  )}
                </div>
                <span className="w-28 shrink-0 text-right text-sm font-semibold tabular-nums text-white">
                  {player.equity.toFixed(1)}%
                  <span className="ml-1 text-[10px] font-normal text-slate-500">
                    ±{marginOfErrorForEquity(player.equity, result.iterations).toFixed(1)}
                  </span>
                </span>
              </div>
            ))}
            {result.players[0]?.bountyEquityAdd !== undefined &&
              result.players[0].bountyEquityAdd > 0 && (
                <p className="pt-1 text-xs text-amber-400">
                  {t('Bounties are worth another {pct}% of this pot to you', {
                    pct: result.players[0].bountyEquityAdd.toFixed(1),
                  })}
                </p>
              )}
          </div>
          {result.callEv && (
            <p className="text-sm text-slate-300">
              {t('Calling is')}{' '}
              <span
                className={`font-bold tabular-nums ${
                  result.callEv.evChips >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {result.callEv.evChips >= 0 ? '+' : ''}
                {amount(result.callEv.evChips)}
                {view === 'chips' ? ` ${t('chips')}` : ''}
              </span>
            </p>
          )}
          {result.callEv && result.potChips !== undefined && (
            <div className="rounded-md border border-slate-800 bg-slate-950/40 px-3 py-2">
              <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">
                {t('How that is worked out')}
              </p>
              <Work
                label={t('Share of the pot')}
                sum={`${result.players[0].equity.toFixed(1)}% × ${formatMoney(result.potChips)}`}
                result={formatMoney((result.players[0].equity / 100) * result.potChips)}
              />
              <Work
                label={t('Less what you call')}
                sum={`− ${formatMoney(result.callEv.callAmount)}`}
                result={`${result.callEv.chipEvChips >= 0 ? '+' : ''}${formatMoney(result.callEv.chipEvChips)}`}
                tone={result.callEv.chipEvChips >= 0 ? 'text-emerald-400' : 'text-red-400'}
              />
              {result.callEv.bountyEvChips > 0 && (
                <Work
                  label={t('Bounty, when you win it')}
                  sum={`${result.players[0].winPct.toFixed(1)}% × ${formatMoney(spot.capturableBountyChips)}`}
                  result={`+${formatMoney(result.callEv.bountyEvChips)}`}
                  tone="text-amber-400"
                />
              )}
              <Work
                label={t('Calling is worth')}
                sum={
                  result.callEv.bountyEvChips > 0
                    ? `${formatMoney(result.callEv.chipEvChips)} + ${formatMoney(result.callEv.bountyEvChips)}`
                    : t('chips won, less the call')
                }
                result={`${result.callEv.evChips >= 0 ? '+' : ''}${amount(result.callEv.evChips)}`}
                tone={result.callEv.evChips >= 0 ? 'text-emerald-400' : 'text-red-400'}
              />
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                {bounties
                  ? t(
                      'Your equity is the share of the pot you win on average, measured by dealing this spot {n} times. The bounty is added only on the runs you win outright, which is why it is multiplied by how often that happens rather than by your equity.',
                      { n: result.iterations.toLocaleString() },
                    )
                  : t(
                      'Your equity is the share of the pot you win on average, measured by dealing this spot {n} times.',
                      { n: result.iterations.toLocaleString() },
                    )}
              </p>
            </div>
          )}
          {grid && (
            <CallingRangeSection
              grid={grid}
              thresholdPct={spot.requiredEquityWithBountyPct}
              noBountyThresholdPct={spot.requiredEquityPct}
            />
          )}
        </section>
      )}
      {/*
        Last, because it is working rather than news. The price falls out of
        the table above it, and what you came for is the verdict and the
        ranges — so the arithmetic behind the bar sits under them, where you
        go when you want to check it rather than reading it on the way past.
      */}
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">{t('The price')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Pot" value={amount(spot.finalPot)} hint={t('{n} dead', { n: amount(spot.deadChips) })} />
          <Stat label="To call" value={amount(spot.heroCallAmount)} tone="text-amber-300" hint={spot.potOdds} />
          <Stat
            label="Equity you need"
            value={`${spot.requiredEquityPct.toFixed(1)}%`}
            hint={bounties ? t('on pot odds alone') : t('to break even on this call')}
          />
          {bounties && (
            <Stat
              label="With the bounty"
              value={`${spot.requiredEquityWithBountyPct.toFixed(1)}%`}
              tone={spot.capturableBountyChips > 0 ? 'text-emerald-400' : 'text-slate-500'}
              hint={
                spot.capturableBountyChips > 0
                  ? t('{n} capturable', { n: amount(spot.capturableBountyChips) })
                  : t('no bounty you can win')
              }
            />
          )}
        </div>

        <div className="mt-3 rounded-md border border-slate-800 bg-slate-950/40 px-3 py-2">
          <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">
            {t('How that is worked out')}
          </p>

          {/* The chips, not the cash: a head nobody can price — bounties
              switched off, or no starting stack given — works out to nothing,
              and "2.31 × (10,000 ÷ 0) = 0 chips" explains nothing. */}
          {spot.capturableBountyChips > 0 && (
            <>
              <Work
                label={t('Knockout pays')}
                sum={`${spot.capturableBountyAmount} × (${formatMoney(startingStack)} ÷ ${buyIn})`}
                result={`${formatMoney(spot.capturableBountyChips)} ${t('chips')}`}
              />
              <Work
                label={t('Bounty in big blinds')}
                sum={`${formatMoney(spot.capturableBountyChips)} ÷ ${formatMoney(blinds.bigBlind)}`}
                result={`${spot.capturableBountyBB.toFixed(1)} BB`}
                tone="text-emerald-400"
              />
            </>
          )}

          <Work
            label={t('Equity you need')}
            sum={`${formatMoney(spot.heroCallAmount)} ÷ ${formatMoney(spot.finalPot)}`}
            result={`${spot.requiredEquityPct.toFixed(1)}%`}
          />
          {spot.capturableBountyChips > 0 && (
            <Work
              label={t('With the bounty')}
              sum={`${formatMoney(spot.heroCallAmount)} ÷ (${formatMoney(spot.finalPot)} + ${formatMoney(spot.capturableBountyChips)})`}
              result={`${spot.requiredEquityWithBountyPct.toFixed(1)}%`}
              tone="text-emerald-400"
            />
          )}
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {bounties
              ? t(
                  'A call breaks even when your share of the pot covers what you put in, so the bar is what you call divided by what the pot pays. A bounty is extra reward on exactly the branch where you win, so it joins the pot on the bottom of that fraction and pulls the bar down.',
                )
              : t(
                  'A call breaks even when your share of the pot covers what you put in, so the bar is what you call divided by what the pot pays. Nothing but chips is at stake here, which is the whole of the price.',
                )}
          </p>
        </div>
      </section>

      {/*
        The range for a seat you just gave an action to. It edits the selected
        seat rather than carrying an index of its own, which is safe because a
        modal makes the rest of the page inert: nothing can move the selection
        out from under it while it is open.
      */}
      <RangeDialog
        seat={
          rangeFor !== null && seats[rangeFor] && !seats[rangeFor].isHero
            ? { position: seats[rangeFor].position, action: seats[rangeFor].action }
            : null
        }
        range={seat.range}
        presetPicker={presetPicker()}
        onSetWeight={setCellWeight}
        onClear={() => patch(selected, { range: {} })}
        onClose={() => setRangeFor(null)}
      />
    </div>
  )
}
