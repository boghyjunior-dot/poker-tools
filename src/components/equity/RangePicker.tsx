import type { Ref } from 'react'
import { useT } from '../../lib/i18n'
import { useSavedRanges } from '../../lib/useSavedRanges'
import { cellStatesFromText } from '../../lib/rangeFormat'
import {
  EQUITY_PRESET_CATEGORIES,
  EQUITY_PRESET_RANGES,
  parsePredefinedRange,
} from '../../lib/predefinedRanges'
import type { RangeCellStates } from '../../lib/equityRange'

/** Marks an option as one of the player's own, so the two id spaces cannot collide. */
const SAVED = 'saved:'

/**
 * Every range this page can load, in one list: yours first, then the built-ins.
 *
 * One component rather than one per view, because the Equity Calculator asks
 * this same question in three places — the ranges-only screen, beside a seat
 * at the table, and in the dialog that opens off a seat — and they had each
 * grown their own copy of the list. Which is how the table view ended up
 * still offering only the presets after the saved ranges arrived: there was
 * never one list to add them to.
 *
 * Hands back cell states rather than whichever kind of thing was picked, so
 * a caller does not have to know that there are two kinds.
 */
export function RangePicker({
  onPick,
  className,
  ref,
}: {
  onPick: (states: RangeCellStates) => void
  className?: string
  ref?: Ref<HTMLSelectElement>
}) {
  const t = useT()
  const { ranges } = useSavedRanges()

  return (
    <select
      ref={ref}
      value=""
      aria-label={t('Load a range…')}
      onChange={(event) => {
        const value = event.target.value
        if (value.startsWith(SAVED)) {
          const picked = ranges.find((range) => range.id === value.slice(SAVED.length))
          if (picked) onPick(cellStatesFromText(picked.text).states)
          return
        }
        const preset = EQUITY_PRESET_RANGES.find((item) => item.id === value)
        if (preset) onPick(parsePredefinedRange(preset) as RangeCellStates)
      }}
      className={
        className ??
        'w-full rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-xs text-slate-200'
      }
    >
      <option value="">
        {ranges.length > 0 ? t('Load a range…') : t('Load preset range…')}
      </option>
      {/* Yours first: a range you built yourself is the one you came for. */}
      {ranges.length > 0 && (
        <optgroup label={t('Your ranges')}>
          {ranges.map((range) => (
            <option key={range.id} value={`${SAVED}${range.id}`} title={range.text}>
              {range.name}
            </option>
          ))}
        </optgroup>
      )}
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
}
