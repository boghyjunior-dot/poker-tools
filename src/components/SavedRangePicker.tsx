import { useSavedRanges } from '../lib/useSavedRanges'
import { useT } from '../lib/i18n'

/**
 * Pick one of your own ranges, in any tool that takes a range.
 *
 * Hands back the text rather than a parsed grid, because the text is the
 * interchange form and every tool reads it differently: the MDF tool wants
 * hands in or out, the Equity Calculator wants weights. Giving each one the
 * text lets it take what it can use, and keeps this component out of the
 * business of knowing what they are.
 *
 * Renders nothing at all when there is nothing saved — on most of the site
 * there is no account, and an empty dropdown beside the preset one would just
 * be a question nobody asked.
 */
export function SavedRangePicker({
  onPick,
  label,
}: {
  onPick: (text: string) => void
  /** What to call it here, since "yours" reads oddly next to "Preset". */
  label?: string
}) {
  const t = useT()
  const { ranges, loading } = useSavedRanges()

  if (loading || ranges.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-slate-400">{label ?? t('Yours:')}</span>
      <select
        defaultValue=""
        onChange={(event) => {
          const picked = ranges.find((range) => range.id === event.target.value)
          if (picked) onPick(picked.text)
          event.target.value = ''
        }}
        className="min-w-[11rem] rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
      >
        <option value="">{t('Load a saved range…')}</option>
        {ranges.map((range) => (
          <option key={range.id} value={range.id} title={range.text}>
            {range.name}
          </option>
        ))}
      </select>
    </div>
  )
}
