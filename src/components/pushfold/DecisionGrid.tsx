import { Fragment } from 'react'
import { RANKS } from '../../types/poker'
import { useT } from '../../lib/i18n'

export interface DecisionCell {
  key: string
  label: string
  row: number
  col: number
  /** In the range this chart is drawing. */
  on: boolean
  /** The margin of the numbers behind it cannot separate it from the line. */
  marginal: boolean
  /** How far from the line, 0 to 3, for the shading only. */
  shade: 0 | 1 | 2 | 3
  /** The figure under the label, already formatted. */
  value: string
  title: string
}

const ON_SHADES = [
  'border-emerald-800 bg-emerald-900/70 text-emerald-100',
  'border-emerald-700 bg-emerald-800 text-emerald-50',
  'border-emerald-600 bg-emerald-700 text-emerald-50',
  'border-emerald-400 bg-emerald-600 text-white',
]

const OFF_SHADES = [
  'border-slate-700 bg-slate-800 text-slate-400',
  'border-red-950 bg-red-950/70 text-red-300/90',
  'border-red-900 bg-red-900/60 text-red-200/90',
  'border-red-800 bg-red-900 text-red-100',
]

/**
 * The 13x13, coloured by what to do rather than by what is in a range.
 *
 * Green shoves, red folds, and the shade is how clear the decision is — which
 * is the part a chart of ticks and crosses throws away. A hand worth a
 * twentieth of a blind and a hand worth four blinds are both shoves, and
 * knowing which is which is what tells you where it stops mattering that your
 * read on the caller is a guess.
 *
 * The amber ring is the honest bit: those hands sit inside the accuracy of
 * the equity table they were worked out from, so the chart is saying it
 * cannot tell, not that it is close.
 */
export function DecisionGrid({
  cells,
  selected,
  onSelect,
}: {
  cells: DecisionCell[]
  selected: string | null
  onSelect: (key: string) => void
}) {
  const byKey = new Map(cells.map((cell) => [`${cell.row}-${cell.col}`, cell]))

  return (
    <div className="overflow-x-auto">
      <div
        className="inline-grid gap-0.5"
        style={{ gridTemplateColumns: 'repeat(14, minmax(26px, 1fr))' }}
      >
        <div className="h-5 w-5" />
        {RANKS.map((rank) => (
          <div
            key={`col-${rank}`}
            className="flex h-5 items-center justify-center text-[10px] font-bold text-slate-500"
          >
            {rank}
          </div>
        ))}

        {RANKS.map((rowRank, row) => (
          <Fragment key={`row-${rowRank}`}>
            <div className="flex w-5 items-center justify-center text-[10px] font-bold text-slate-500">
              {rowRank}
            </div>
            {RANKS.map((_, col) => {
              const cell = byKey.get(`${row}-${col}`)
              if (!cell) return <div key={`${row}-${col}`} />
              const shades = cell.on ? ON_SHADES : OFF_SHADES
              return (
                <button
                  key={cell.key}
                  type="button"
                  title={cell.title}
                  onClick={() => onSelect(cell.key)}
                  className={`relative flex aspect-square w-full min-w-0 flex-col items-center justify-center overflow-hidden rounded-sm border leading-none transition-colors hover:brightness-125 ${
                    shades[cell.shade]
                  } ${cell.marginal ? 'ring-1 ring-inset ring-amber-500/70' : ''} ${
                    selected === cell.key ? 'outline outline-2 outline-white' : ''
                  }`}
                >
                  <span className="text-[9px] font-bold sm:text-[10px]">{cell.label}</span>
                  <span className="mt-px text-[7px] font-medium opacity-80 sm:text-[8px]">
                    {cell.value}
                  </span>
                </button>
              )
            })}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

/** The legend, which is the same wherever the grid is. */
export function DecisionLegend({
  onLabel,
  offLabel,
}: {
  onLabel: string
  offLabel: string
}) {
  const t = useT()
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-emerald-400 bg-emerald-600" />
        {onLabel}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-red-800 bg-red-900" />
        {offLabel}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm border border-slate-700 bg-slate-800 ring-1 ring-inset ring-amber-500/70" />
        {t('too close to call')}
      </span>
    </div>
  )
}
