import { useT } from '../../lib/i18n'
import type { PushFoldSpot } from '../../lib/pushFold'

/**
 * The spot as a table rather than as a sentence.
 *
 * "BTN, 8bb, 3-handed" is the same information and reads like a database
 * row. At a table you see who folded, who is left and what is already in the
 * middle before you see anything else, so the drill draws it: the seats in
 * order, the ones in front of you greyed out because they are gone, the ones
 * behind you live, and the blinds and antes sitting on the felt.
 *
 * Read-only on purpose. The one next door in the equity calculator is a
 * control surface — seats to claim, stacks to type, actions to set — and
 * none of that belongs in a drill, where changing the spot would be changing
 * the question.
 */

/**
 * Where a seat sits on the felt.
 *
 * Hero goes to the bottom, where every poker client puts the player it
 * belongs to, so the spot reads the same whichever seat was dealt.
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
  return { x: 50 + radiusX * Math.cos(radians), y: 50 + radiusY * Math.sin(radians) }
}

/** Which edge of a seat faces the middle, so its chips sit in front of it. */
function chipAnchor(x: number, y: number): React.CSSProperties {
  if (y > 46 && y < 54) {
    return x > 50
      ? { right: '100%', top: '50%', transform: 'translate(-4px, -50%)' }
      : { left: '100%', top: '50%', transform: 'translate(4px, -50%)' }
  }
  return y > 50
    ? { bottom: '100%', left: '50%', transform: 'translate(-50%, -3px)' }
    : { top: '100%', left: '50%', transform: 'translate(-50%, 3px)' }
}

/** Big blinds without the trailing zeros nobody says out loud. */
function bb(value: number): string {
  return `${Number(value.toFixed(2))}bb`
}

export function DrillTable({ spot }: { spot: PushFoldSpot }) {
  const t = useT()
  const seats = spot.seats ?? []
  const heroIndex = spot.heroIndex ?? -1
  if (seats.length === 0 || heroIndex < 0) return null

  const pot = seats.reduce((sum, seat) => sum + seat.posted, 0)

  return (
    <div className="relative mx-auto aspect-[3/2] w-full min-w-[280px] max-w-[460px]">
      {/* The felt. Nothing here is a control; the whole thing is a picture. */}
      <div
        aria-hidden
        className="absolute inset-[15%] rounded-[50%] border-2 border-emerald-950 bg-emerald-900/25 shadow-inner"
      />

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[9px] uppercase tracking-wider text-slate-400">{t('Pot')}</p>
        <p className="text-base font-bold tabular-nums text-white sm:text-lg">{bb(pot)}</p>
      </div>

      {seats.map((seat, index) => {
        const { x, y } = ringPosition(index, seats.length, heroIndex, 40, 39)
        const isHero = index === heroIndex
        // Push/fold means everyone in front of hero has already passed, and
        // everyone behind is still live. That is the spot, not a guess.
        const folded = index < heroIndex

        return (
          <div
            key={seat.label}
            style={{ left: `${x}%`, top: `${y}%` }}
            className={`absolute w-[64px] -translate-x-1/2 -translate-y-1/2 rounded-lg border px-1.5 py-1 text-center sm:w-[76px] ${
              isHero
                ? 'border-indigo-500 bg-slate-800 ring-2 ring-indigo-500/40'
                : folded
                  ? 'border-slate-800 bg-slate-950/70 opacity-60'
                  : 'border-slate-700 bg-slate-900'
            }`}
          >
            {/* The dealer button, on the seat rather than on the felt in
                front of it: a disc out there lands on top of that seat's
                blind at a three-handed table, and the seats are labelled, so
                the only one worth drawing is the one no label gives. */}
            {seat.label === 'BTN' && (
              <span
                aria-hidden
                className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-[8px] font-bold text-slate-900 shadow"
              >
                D
              </span>
            )}
            <span
              className={`block text-[10px] font-semibold uppercase leading-tight sm:text-[11px] ${
                isHero ? 'text-indigo-300' : 'text-slate-100'
              }`}
            >
              {isHero ? t('You') : seat.label}
            </span>
            {isHero && (
              <span className="block text-[9px] leading-tight text-slate-400">{seat.label}</span>
            )}
            <span
              className={`block text-[10px] font-semibold tabular-nums leading-tight sm:text-[11px] ${
                folded ? 'text-slate-500' : 'text-slate-200'
              }`}
            >
              {bb(seat.stack)}
            </span>
            {!isHero && (
              <span
                className={`mt-0.5 block rounded px-1 py-px text-[9px] font-semibold leading-tight ${
                  folded ? 'bg-slate-900 text-slate-500' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {folded ? t('Fold') : t('to act')}
              </span>
            )}
            {seat.posted > 0 && (
              <>
                <span
                  aria-hidden
                  style={chipAnchor(x, y)}
                  className="absolute !mt-0 flex items-center gap-0.5 whitespace-nowrap rounded-full border border-amber-600/60 bg-amber-950 px-1.5 py-px text-[9px] font-bold tabular-nums text-amber-200 shadow-md"
                >
                  <span className="text-amber-400">●</span>
                  {bb(seat.posted)}
                </span>
                <span className="sr-only">{t('{n} in front', { n: bb(seat.posted) })}</span>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
