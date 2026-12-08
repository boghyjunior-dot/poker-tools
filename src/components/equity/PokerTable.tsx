import { useRef } from 'react'
import { useT } from '../../lib/i18n'
import { useNumberField } from '../../lib/numberField'
import { RANKS, type BoardCard, type SuitId } from '../../types/poker'
import {
  formatAmount,
  type AmountView,
  type Position,
  type Seat,
  type SeatAction,
  type SeatView,
} from '../../lib/tableSpot'

const ACTION_STYLE: Record<SeatAction, string> = {
  fold: 'bg-slate-800 text-slate-500',
  call: 'bg-sky-900/70 text-sky-200',
  raise: 'bg-amber-900/70 text-amber-200',
  shove: 'bg-rose-900/70 text-rose-200',
}

const SUIT_GLYPH: Record<SuitId, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }

/**
 * The discs a dealer puts in front of a seat.
 *
 * The button is white and the blinds are not, the way they look on a real
 * table. They are worth drawing even though the seats are already labelled,
 * because the seat that is yours reads "You" — so without these the one spot
 * where you most need to know whether you are in the blinds is the one spot
 * that does not say.
 */
const DISCS: Partial<Record<Position, { text: string; className: string }>> = {
  BTN: { text: 'D', className: 'border-slate-300 bg-slate-100 text-slate-900' },
  SB: { text: 'SB', className: 'border-slate-500 bg-slate-700 text-slate-100' },
  BB: { text: 'BB', className: 'border-indigo-500 bg-indigo-800 text-indigo-50' },
}

/** Hero's cards on the seat card — A♠ K♥, red suits in red. */
function HandGlyphs({ hand }: { hand?: [BoardCard | null, BoardCard | null] | null }) {
  if (!hand?.[0] || !hand?.[1]) return null
  return (
    <span className="block text-[10px] font-bold leading-tight sm:text-[11px]">
      {[hand[0], hand[1]].map((card, slot) => (
        <span
          key={slot}
          className={
            card.suit === 'h' || card.suit === 'd' ? 'text-rose-300' : 'text-slate-100'
          }
        >
          {slot === 1 ? ' ' : ''}
          {RANKS[card.rank]}
          {SUIT_GLYPH[card.suit]}
        </span>
      ))}
    </span>
  )
}

const ACTION_LABEL: Record<SeatAction, string> = {
  fold: 'Fold',
  call: 'Call',
  raise: 'Raise',
  shove: 'Shove',
}

/**
 * Where something sits on the felt, at a chosen distance from the centre.
 *
 * Hero is rotated to the bottom of the table, the way every poker client puts
 * the player they belong to, so the spot reads the same whichever seat you
 * pick. Without the rotation you have to find yourself before you can read
 * the action, which is exactly the wrong order.
 */
function ringPosition(
  index: number,
  count: number,
  heroIndex: number,
  radiusX: number,
  radiusY: number,
): { x: number; y: number } {
  const anchor = heroIndex >= 0 ? heroIndex : count - 1
  const degrees = 90 + ((index - anchor) * 360) / count
  const radians = (degrees * Math.PI) / 180
  return {
    x: 50 + radiusX * Math.cos(radians),
    y: 50 + radiusY * Math.sin(radians),
  }
}

/**
 * Which edge of a seat card faces the middle, so its chips sit in front of it.
 *
 * Hung off the card rather than placed on its own ring: the felt is fluid and
 * the cards are a fixed width, so at a narrow table any ring close enough to
 * read as "in front of that seat" is already underneath it. An edge cannot
 * collide with the thing it is an edge of.
 */
function betAnchor(x: number, y: number): React.CSSProperties {
  // The two seats level with the middle have nothing above or below them to
  // aim at, so their chips go beside the card, on the side the pot is.
  if (y > 46 && y < 54) {
    return x > 50
      ? { right: '100%', top: '50%', transform: 'translate(-4px, -50%)' }
      : { left: '100%', top: '50%', transform: 'translate(4px, -50%)' }
  }
  return y > 50
    ? { bottom: '100%', left: '50%', transform: 'translate(-50%, -3px)' }
    : { top: '100%', left: '50%', transform: 'translate(-50%, 3px)' }
}

const CHIP_STYLE: Record<'fold' | 'call' | 'raise' | 'shove', string> = {
  fold: 'border-slate-700 bg-slate-950/40 text-slate-400 hover:bg-slate-800',
  call: 'border-sky-700/70 bg-sky-950/40 text-sky-300 hover:bg-sky-900/60',
  raise: 'border-amber-700/70 bg-amber-950/40 text-amber-300 hover:bg-amber-900/60',
  shove: 'border-rose-700/70 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60',
}

/**
 * The one-press version of an action.
 *
 * Stops the click where it lands, so pressing it never doubles as selecting
 * or claiming the seat underneath. Coloured like the action chip it produces,
 * so pressing one and reading the result are the same colour.
 */
function ActionChip({
  label,
  action,
  onPress,
}: {
  label: string
  action: 'fold' | 'call' | 'raise' | 'shove'
  onPress: () => void
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onPress()
      }}
      // Nowrap: sharing a row halves the width, and left to itself the browser
      // breaks "All-in" at its hyphen into two lines taller than the seat.
      className={`w-full whitespace-nowrap rounded border px-1 py-px text-[9px] font-semibold uppercase leading-tight transition-colors ${CHIP_STYLE[action]}`}
    >
      {label}
    </button>
  )
}

/**
 * A tiny number field that lives on a seat card.
 *
 * Carries a tag and a colour, because a selected seat holds up to three of
 * these and they are otherwise identical boxes of digits. The colours are the
 * ones the seat already uses when it is not being edited — white behind,
 * amber in front, fuchsia for the bounty — so editing a seat looks like the
 * seat it was rather than a form that replaced it.
 *
 * Chip amounts follow the chips/BB toggle, so the unit you read a stack in is
 * the unit you type it in. A bounty is money rather than chips and keeps its
 * own scale of 1 whatever the toggle says.
 */
function SeatInput({
  label,
  tag,
  tone,
  value,
  onChange,
  scale = 1,
}: {
  label: string
  /** Two or three characters, shown beside the box. */
  tag: string
  tone: string
  value: number
  onChange: (value: number) => void
  scale?: number
}) {
  const field = useNumberField(value, onChange, scale)
  return (
    <span className="flex items-center gap-0.5">
      <span
        aria-hidden
        className={`w-[15px] shrink-0 text-left text-[8px] font-bold uppercase leading-none ${tone}`}
      >
        {tag}
      </span>
      <input
        type="number"
        aria-label={label}
        {...field}
        className={`w-full min-w-0 rounded border border-slate-600 bg-slate-950/70 px-1 py-0.5 text-center text-[10px] font-semibold tabular-nums [appearance:textfield] focus:border-indigo-500 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${tone}`}
      />
    </span>
  )
}

/**
 * One of the two arrows that walk hero round the table.
 *
 * Outside the seat rather than in it, and sized to be hit rather than
 * found. A seat card is seventy-four pixels of six stacked readings, and an
 * arrow squeezed in among them is both hard to press and easy to press by
 * accident — the card underneath selects on one click and hands the seat
 * over on two, so a near miss does something else entirely. Out here it has
 * nothing to collide with.
 */
/**
 * One of the two numbers that set the shape of the spot, written on the felt.
 *
 * Small on purpose. These belong next to the pot because the pot is what
 * they are read against — a 2,300 pot means nothing without the blind — but
 * they are settings rather than readings, and a field the size of the pot
 * would say they were the thing to look at.
 */
function FeltNum({
  label,
  value,
  onChange,
  onCommit,
  title,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  onCommit?: () => void
  title?: string
}) {
  const field = useNumberField(value, onChange)
  return (
    <label className="block" title={title}>
      <span className="block w-14 text-[8px] uppercase leading-tight tracking-wider text-slate-400">
        {label}
      </span>
      <input
        type="number"
        {...field}
        onBlur={() => {
          field.onBlur()
          onCommit?.()
        }}
        className="w-14 rounded border border-slate-700 bg-slate-950/80 px-1 py-0.5 text-[11px] tabular-nums text-slate-200 focus:border-indigo-500 focus:outline-none"
      />
    </label>
  )
}

function MoveSeat({
  label,
  back,
  onPress,
}: {
  label: string
  /** True for the left-hand arrow, which points back along the row. */
  back: boolean
  onPress: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onPress}
      className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-slate-300 shadow-lg transition-colors hover:border-indigo-500 hover:bg-slate-800 hover:text-indigo-200 focus-visible:border-indigo-500 focus-visible:text-indigo-200 sm:h-11 sm:w-11"
    >
      {/*
        Drawn rather than typed. A text chevron is centred by its advance
        width and sat on a baseline, and neither of those is where the ink
        is: ‹ carries uneven side bearings and rides high in the line box,
        so it lands visibly off-centre in a circle and the amount it is off
        by changes with the font. This path is symmetric about the middle of
        its own box in both directions, so centring the box centres the mark.
      */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 sm:h-6 sm:w-6"
      >
        <path d={back ? 'M15.5 5 L8.5 12 L15.5 19' : 'M8.5 5 L15.5 12 L8.5 19'} />
      </svg>
    </button>
  )
}

export function PokerTable({
  seats,
  selected,
  onSelect,
  onPatch,
  onMakeHero,
  onMoveHero,
  onQuickAction,
  potBeforeCall,
  heroCallAmount,
  bigBlind,
  onBigBlind,
  onBigBlindCommit,
  buyIn,
  onBuyIn,
  startingStack,
  onStartingStack,
  smallBlind,
  view,
  bounties = true,
}: {
  seats: SeatView[]
  selected: number
  onSelect: (index: number) => void
  onPatch: (index: number, change: Partial<Seat>) => void
  onMakeHero: (index: number) => void
  /** Walk hero one seat round the table, taking their stack with them. */
  onMoveHero: (step: number) => void
  /** Set a seat's action and carry the eye to where its range gets chosen. */
  onQuickAction: (index: number, action: 'fold' | 'call' | 'raise' | 'shove') => void
  potBeforeCall: number
  heroCallAmount: number
  bigBlind: number
  onBigBlind: (value: number) => void
  /** Settles the blind once, after the typing: it rescales every stack. */
  onBigBlindCommit: () => void
  buyIn: number
  onBuyIn: (value: number) => void
  startingStack: number
  onStartingStack: (value: number) => void
  /** Shown as a hint, since it is derived rather than typed. */
  smallBlind: number
  view: AmountView
  /** False in a tournament without them: no heads to collect, so no field. */
  bounties?: boolean
}) {
  const t = useT()

  /**
   * Double-click is detected by hand, because the DOM one cannot work here:
   * the first click selects the seat, which swaps the button for the editing
   * card, so the second click lands on a freshly mounted element — usually
   * the stack field that appeared under the pointer. Pairing clicks by seat
   * and time survives the swap. A pair that starts inside a field is left
   * alone: that is someone selecting a number to retype, not a claim.
   */
  const lastClickRef = useRef<{ index: number; time: number } | null>(null)
  const handleSeatClick = (index: number, event: React.MouseEvent) => {
    const previous = lastClickRef.current
    // The event's own clock, so the pairing window never touches render purity.
    const now = event.timeStamp
    lastClickRef.current = null
    if (previous !== null && previous.index === index && now - previous.time < 400) {
      onMakeHero(index)
      return
    }
    if (!(event.target instanceof HTMLInputElement)) {
      lastClickRef.current = { index, time: now }
    }
    onSelect(index)
  }

  const heroIndex = seats.findIndex((seat) => seat.isHero)
  const amount = (chips: number) => formatAmount(chips, bigBlind, view)
  // What one typed unit is worth in chips, so the fields match the readouts.
  const chipScale = view === 'bb' && bigBlind > 0 ? bigBlind : 1

  return (
    <div className="relative mx-auto aspect-[3/2] w-full min-w-[300px] max-w-[560px]">
      {/* The felt. Purely decorative — every control is a seat. */}
      <div
        aria-hidden
        className="absolute inset-[14%] rounded-[50%] border-2 border-emerald-950 bg-emerald-900/25 shadow-inner"
      />

      {/*
        The buy-in, the blind and the starting stack, on the felt to the
        left of the pot — far enough in that they clear the chips the seat
        over there pushes out in front of it, which is a number to read.
        Absolutely placed rather than put in the pot's own column, because a
        sibling there would push the pot off centre — and the pot is the one
        thing on this table that has to sit in the middle of it.
      */}
      <div className="absolute left-[35%] top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 space-y-1">
        {/* Only prices bounties, so it has nothing to do without them. */}
        {bounties && (
          <FeltNum
            label={t('Buy-in')}
            value={buyIn}
            onChange={onBuyIn}
            title={t('Buy-in: what a bounty is priced against')}
          />
        )}
        <FeltNum
          label={t('BB')}
          value={bigBlind}
          onChange={onBigBlind}
          onCommit={onBigBlindCommit}
          title={t('Big blind. SB {n} · stacks keep their depth', { n: String(smallBlind) })}
        />
        {bounties && (
          <FeltNum
            label={t('Starting stack')}
            value={startingStack}
            onChange={onStartingStack}
            title={t('Starting stack: chips at buy-in')}
          />
        )}
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[9px] uppercase tracking-wider text-slate-400">{t('Pot')}</p>
        <p className="text-lg font-bold tabular-nums text-white sm:text-xl">
          {amount(potBeforeCall)}
        </p>
        {heroCallAmount > 0 && (
          <p className="mt-0.5 rounded bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
            {t('{n} to call', { n: amount(heroCallAmount) })}
          </p>
        )}
      </div>

      {/* Button and blinds, on the felt in front of the seats that hold them. */}
      {seats.map((seat, index) => {
        const disc = DISCS[seat.position]
        if (!disc) return null
        const { x, y } = ringPosition(index, seats.length, heroIndex, 26, 24)
        return (
          <span
            key={`disc-${seat.position}`}
            aria-hidden
            style={{ left: `${x}%`, top: `${y}%` }}
            className={`absolute flex h-5 min-w-[20px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border px-1 text-[9px] font-bold shadow ${disc.className}`}
          >
            {disc.text}
          </span>
        )
      })}

      {seats.map((seat, index) => {
        const { x, y } = ringPosition(index, seats.length, heroIndex, 40, 39)
        const dimmed = !seat.isActive

        // Call and raise share a row; the shove gets its own, being the one
        // that ends the hand.
        /**
         * Hero gets raise and all-in but no call.
         *
         * A villain's call is a fact about the hand; hero's is the question
         * the page exists to answer, and a hero who has already called has
         * nothing left to price. Raise and all-in say what hero did on the
         * way in, which is exactly what the chips in front of them mean.
         */
        /*
         * Out of sight until the pointer is on the seat.
         *
         * Nine seats carrying four buttons each is thirty-six controls on a
         * felt the size of a postcard, and all of them shout as loudly as
         * the stacks and the bets, which are what the table is for reading.
         * They are one keystroke or one pointer away, which is as close as
         * they need to be.
         *
         * `hidden` rather than invisible, so the seat card is actually
         * smaller when it is not being used rather than carrying a hole
         * where the buttons would be. The card grows on hover and, being
         * centred on its place in the ring, grows evenly up and down: the
         * pointer that opened it stays inside it, so there is no flicker.
         *
         * Three ways in, because hover is the one that excludes people:
         *   group-hover       — a pointer on the seat.
         *   group-focus-within — the card itself takes focus (it is the
         *     button that selects the seat), which reveals the chips before
         *     the next Tab reaches them. Without this a keyboard could
         *     never get to them at all: display:none cannot take focus, so
         *     nothing inside could ever trigger the reveal.
         *   pointer-coarse    — a touch screen, where hovering is not a
         *     thing that happens. Tailwind compiles group-hover behind
         *     `@media (hover: hover)`, so without this the buttons would be
         *     unreachable on a phone rather than merely hidden.
         */
        const quickActions = (seatIndex: number, isHero: boolean) => (
          <span className="mt-0.5 hidden space-y-0.5 group-hover:block group-focus-within:block pointer-coarse:block">
            <span className="flex gap-0.5">
              {!isHero && (
                <ActionChip
                  label={t('Call')}
                  action="call"
                  onPress={() => onQuickAction(seatIndex, 'call')}
                />
              )}
              <ActionChip
                label={t('Raise')}
                action="raise"
                onPress={() => onQuickAction(seatIndex, 'raise')}
              />
            </span>
            <span className="flex gap-0.5">
              {/* Hero is the seat being asked, so hero never folds here. */}
              {!isHero && (
                <ActionChip
                  label={t('Fold')}
                  action="fold"
                  onPress={() => onQuickAction(seatIndex, 'fold')}
                />
              )}
              <ActionChip
                label={t('All-in')}
                action="shove"
                onPress={() => onQuickAction(seatIndex, 'shove')}
              />
            </span>
          </span>
        )

        const positionLabel = (
          <span
            className={`block text-[10px] font-semibold uppercase leading-tight sm:text-[11px] ${
              seat.isHero ? 'text-indigo-300' : 'text-slate-100'
            }`}
          >
            {seat.isHero ? t('You') : seat.position}
          </span>
        )

        // A seat nobody has spoken for is folded as far as the pot is
        // concerned, but saying "Fold" would claim a decision that has not
        // been made. The dash is the difference you watch close up when
        // naming a seat's action settles everyone in front of it.
        const heroSeatLine = seat.isHero && (
          <span className="block text-[9px] leading-tight text-slate-400">{seat.position}</span>
        )

        const actionChip = !seat.isHero && (
          <span
            title={seat.acted ? undefined : t('No action yet — counts as a fold')}
            className={`mt-0.5 block rounded px-1 py-px text-[9px] font-semibold leading-tight ${
              seat.acted ? ACTION_STYLE[seat.action] : 'bg-slate-900 text-slate-600'
            }`}
          >
            {seat.acted ? t(ACTION_LABEL[seat.action]) : '—'}
          </span>
        )

        // What this seat has in the middle, drawn the way a client draws it:
        // chips pushed out in front of the player rather than a number written
        // on them. A seat that folded keeps its money there — it is in the pot
        // whether or not the seat still is — so it stays, struck through.
        //
        // The screen-reader copy is the same number for anyone reading the
        // seat rather than looking at it: a seat that announced a stack and an
        // action but not what it bet would be missing the half that matters.
        const inFront = seat.inFront > 0 && (
          <>
            <span
              aria-hidden
              style={betAnchor(x, y)}
              className={`absolute !mt-0 flex items-center gap-0.5 whitespace-nowrap rounded-full border px-1.5 py-px text-[9px] font-bold tabular-nums shadow-md ${
                seat.isActive
                  ? 'border-amber-600/60 bg-amber-950 text-amber-200'
                  : 'border-slate-700 bg-slate-950 text-slate-500 line-through'
              }`}
            >
              <span className={seat.isActive ? 'text-amber-400' : 'text-slate-600'}>●</span>
              {amount(seat.inFront)}
            </span>
            <span className="sr-only">
              {seat.isActive
                ? t('{n} in front', { n: amount(seat.inFront) })
                : t('{n} left in the pot', { n: amount(seat.inFront) })}
            </span>
          </>
        )

        // The seat you have picked edits in place: its stack and bounty turn
        // into fields where the numbers were. Every other seat stays a button,
        // so one click is still all it takes to move the editing somewhere
        // else.
        if (index === selected) {
          return (
            <div
              key={seat.position}
              style={{ left: `${x}%`, top: `${y}%` }}
              onClick={(event) => handleSeatClick(index, event)}
              className="group absolute w-[74px] -translate-x-1/2 -translate-y-1/2 space-y-0.5 rounded-lg border border-indigo-500 bg-slate-800 px-1.5 py-1 text-center ring-2 ring-indigo-500/40 hover:z-10 focus-within:z-10 sm:w-[86px]"
            >
              {positionLabel}
              {heroSeatLine}
              {seat.isHero && <HandGlyphs hand={seat.hand} />}
              {inFront}
              <SeatInput
                label={t('Stack')}
                tag={t('Stk')}
                tone="text-slate-100"
                value={seat.stack}
                onChange={(value) => onPatch(index, { stack: value })}
                scale={chipScale}
              />
              {actionChip}
              {/* Hero edits this too: an open that gets 3-bet is the spot the
                  field exists for. */}
              <SeatInput
                label={t('Chips in')}
                tag={t('Bet')}
                tone="text-amber-300"
                value={seat.inFront}
                onChange={(value) => onPatch(index, { committed: value })}
                scale={chipScale}
              />
              {bounties && !seat.isHero && (
                <SeatInput
                  label={t('Bounty')}
                  tag="🎯"
                  tone="text-fuchsia-300"
                  value={seat.bountyAmount}
                  onChange={(value) => onPatch(index, { bountyAmount: value })}
                />
              )}
              {quickActions(index, seat.isHero)}
            </div>
          )
        }

        return (
          <div
            key={seat.position}
            role="button"
            tabIndex={0}
            onClick={(event) => handleSeatClick(index, event)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onSelect(index)
              }
            }}
            style={{ left: `${x}%`, top: `${y}%` }}
            className={`group absolute w-[74px] -translate-x-1/2 -translate-y-1/2 cursor-pointer select-none rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-center transition-colors hover:z-10 hover:border-slate-500 focus-within:z-10 sm:w-[86px] ${
              dimmed ? 'opacity-80' : ''
            }`}
          >
            {positionLabel}
            {heroSeatLine}
            {seat.isHero && <HandGlyphs hand={seat.hand} />}
            <span
              className={`block text-[10px] font-semibold tabular-nums leading-tight sm:text-[11px] ${
                dimmed ? 'text-slate-300' : 'text-slate-100'
              }`}
            >
              {amount(seat.stack)}
            </span>
            {actionChip}
            {inFront}
            {bounties && seat.bountyAmount > 0 && !seat.isHero && (
              <span className="mt-0.5 block text-[9px] font-medium leading-tight text-fuchsia-300">
                🎯{' '}
                {/* Money reads as money: 2.50, not 2.5 — but 50 stays 50. */}
                {seat.bountyAmount % 1 === 0 ? seat.bountyAmount : seat.bountyAmount.toFixed(2)}
              </span>
            )}
            {quickActions(index, seat.isHero)}
          </div>
        )
      })}

      {/*
        The arrows that walk hero round the table, drawn last so they sit
        over the felt and over any seat that lifts itself on hover.

        Laid out as a row centred on hero's own seat, with a spacer the
        width of a card between them: the card is 74 pixels and 86 on a wide
        screen, and hanging each arrow off its own offset would mean keeping
        two numbers in step with a class somewhere else. A spacer that is
        the card's width cannot drift from it.

        The next seat to act is drawn to hero's left, so the left arrow
        steps forward through the order and the right one steps back toward
        the button.
      */}
      {heroIndex >= 0 &&
        (() => {
          const { x, y } = ringPosition(heroIndex, seats.length, heroIndex, 40, 39)
          return (
            <div
              style={{ left: `${x}%`, top: `${y}%` }}
              className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5"
            >
              <MoveSeat
                label={t('Move to the seat on the left')}
                back
                onPress={() => onMoveHero(1)}
              />
              <span aria-hidden className="w-[74px] sm:w-[86px]" />
              <MoveSeat
                label={t('Move to the seat on the right')}
                back={false}
                onPress={() => onMoveHero(-1)}
              />
            </div>
          )
        })()}
    </div>
  )
}
