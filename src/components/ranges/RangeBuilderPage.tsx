import { useEffect, useMemo, useRef, useState } from 'react'
import { BackToMenu } from '../BackToMenu'
import { EquityMatrix } from '../equity/EquityMatrix'
import { useT } from '../../lib/i18n'
import { canSave } from '../../lib/persisted'
import { explainGrindError } from '../../lib/grindErrors'
import { loadRangesFromDb, saveRangesToDb } from '../../lib/rangeStore'
import {
  byNewest,
  freeName,
  newRange,
  percentOf,
  put,
  remove,
  updateRange,
  MAX_NAME,
  type SavedRange,
} from '../../lib/savedRanges'
import {
  labelAt,
  rangePercent,
  readRange,
  textFromCellStates,
  toCellStates,
} from '../../lib/rangeFormat'
import { PREDEFINED_RANGES, getPredefinedRangeCategories } from '../../lib/predefinedRanges'
import type { RankIndex } from '../../types/poker'

/**
 * The range builder.
 *
 * The one design decision worth stating: **the text is the state**, and the
 * grid is a view of it. Not the other way round, which is the obvious way and
 * the wrong one — deriving the text from the grid means re-canonicalising on
 * every keystroke, and the box rewrites what you are halfway through typing.
 * `AKs,` becomes `AKs` the moment you pause, the cursor jumps, and typing a
 * range by hand turns into a fight.
 *
 * So typing sets the text and the grid follows; painting rewrites the text
 * canonically. Both edit one value, and the two views never disagree.
 */
export function RangeBuilderPage() {
  const t = useT()

  const [saved, setSaved] = useState<SavedRange[]>([])
  const [ready, setReady] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)

  /** The range being worked on, as text. The single source of truth. */
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  /** The saved range this is an edit of, if any, so saving replaces it. */
  const [editingId, setEditingId] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState<string | null>(null)

  const read = useMemo(() => readRange(text), [text])
  const states = useMemo(() => toCellStates(read.weights), [read])
  const percent = useMemo(() => rangePercent(read.weights), [read])

  // One read on mount.
  useEffect(() => {
    let cancelled = false
    loadRangesFromDb()
      .then((plan) => {
        if (cancelled) return
        setSaved(byNewest(plan.records))
        // Not simply true: a page showing this browser's copy because the
        // account could not be reached must not save from it.
        setReady(canSave(plan.source))
        if (plan.reason !== null && plan.reason !== undefined) setDbError(plan.reason)
        if (plan.writeBack) void saveRangesToDb(plan.records)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        // Deliberately not `setReady(true)`: a load that threw says nothing
        // about what the account holds, and the one thing that must not
        // happen next is this page saving the empty list over it.
        setDbError(explainGrindError(error))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Not before the load has returned, or the first write would be the empty
  // list above, over everything somebody had built.
  useEffect(() => {
    if (!ready) return
    saveRangesToDb(saved)
      .then(() => setDbError(null))
      .catch((error: unknown) => setDbError(explainGrindError(error)))
  }, [saved, ready])

  const paint = (row: RankIndex, col: RankIndex, weight: number) => {
    const label = labelAt(row, col)
    if (!label) return
    const next = new Map(read.weights)
    if (weight <= 0) next.delete(label)
    else next.set(label, weight)
    // Painting is the one direction that rewrites the box, which is safe
    // because nobody is typing in it at the time.
    setText(textFromCellStates(toCellStates(next)))
  }

  const onSave = () => {
    const wanted = name.trim()
    if (!read.weights.size) return

    if (editingId) {
      const existing = saved.find((range) => range.id === editingId)
      if (existing) {
        const changed = updateRange(existing, { name: wanted || existing.name, text })
        setSaved(byNewest(put(saved, changed)))
        setName(changed.name)
        setJustSaved(changed.id)
        return
      }
    }

    const range = newRange(wanted || t('Untitled range'), text)
    setSaved(byNewest(put(saved, range)))
    setEditingId(range.id)
    setName(range.name)
    setJustSaved(range.id)
  }

  const onLoad = (range: SavedRange) => {
    setText(range.text)
    setName(range.name)
    setEditingId(range.id)
    setJustSaved(null)
  }

  const onDuplicate = (range: SavedRange) => {
    const copy = newRange(freeName(saved, range.name), range.text)
    setSaved(byNewest(put(saved, copy)))
    onLoad(copy)
  }

  const onDelete = (range: SavedRange) => {
    setSaved(remove(saved, range.id))
    if (editingId === range.id) setEditingId(null)
  }

  const onNew = () => {
    setText('')
    setName('')
    setEditingId(null)
    setJustSaved(null)
  }

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-6xl">
        <BackToMenu href="./grind.html" label="Grind" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Ranges')}</h1>
        <p className="mb-6 max-w-2xl text-sm text-slate-400">
          {t(
            'Build a range by painting it or by typing it, name it, and it is yours in every tool on the site that asks for one. The text is the range — paste it to anybody and they have exactly what you have.',
          )}
        </p>

        {dbError !== null && (
          <p className="mb-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-[13px] text-amber-200">
            {dbError}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-4">
            <Panel>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-200">{t('Paint it')}</h2>
                <p className="text-[13px] text-slate-400">
                  {t('{pct}% of hands · {combos} combos', {
                    pct: percent.toFixed(1),
                    combos: Math.round((percent / 100) * 1326),
                  })}
                </p>
              </div>
              <EquityMatrix cellStates={states} onSetWeight={paint} onClear={() => setText('')} />
            </Panel>

            <Panel>
              <h2 className="text-sm font-semibold text-slate-200">{t('Or type it')}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                {t(
                  'The notation every tool uses: 77+, AJs+, KQo, A5s-A2s, Ax. Add a frequency with a colon — AKs:50 is in half the time. Equilab’s AKs[50] and a solver’s AKs:0.5 read the same.',
                )}
              </p>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={4}
                spellCheck={false}
                placeholder="22+, A2s+, KTs+, AQo+"
                className="mt-3 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-[13px] text-slate-100 outline-none focus:border-emerald-700"
              />
              {read.errors.length > 0 && (
                <p className="mt-2 text-[13px] text-amber-300">
                  {t('Could not read: {tokens}', { tokens: read.errors.join(', ') })}
                </p>
              )}
            </Panel>

            <Panel>
              <h2 className="text-sm font-semibold text-slate-200">{t('Start from a built-in')}</h2>
              <p className="mt-1 text-[13px] text-slate-500">
                {t('Loads it into the grid and the box, where you can change it and save it as your own.')}
              </p>
              <div className="mt-3 flex flex-col gap-3">
                {getPredefinedRangeCategories().map((category) => (
                  <div key={category}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {category}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {PREDEFINED_RANGES.filter((range) => range.category === category).map(
                        (range) => (
                          <button
                            key={range.id}
                            type="button"
                            onClick={() => {
                              setText(range.tokens.join(', '))
                              setName('')
                              setEditingId(null)
                            }}
                            title={range.description}
                            className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[12px] text-slate-300 hover:border-emerald-800 hover:text-emerald-200"
                          >
                            {range.label}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="flex flex-col gap-4">
            <Panel>
              <h2 className="text-sm font-semibold text-slate-200">
                {editingId ? t('Save over it') : t('Save it')}
              </h2>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={MAX_NAME}
                placeholder={t('BTN open')}
                className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-700"
              />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={onSave}
                  disabled={read.weights.size === 0}
                  className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {editingId ? t('Save changes') : t('Save range')}
                </button>
                <button
                  type="button"
                  onClick={onNew}
                  className="rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-300 hover:border-slate-700"
                >
                  {t('New')}
                </button>
              </div>
              {read.weights.size === 0 && (
                <p className="mt-2 text-[13px] text-slate-500">
                  {t('Paint or type a range first.')}
                </p>
              )}
            </Panel>

            <Panel>
              <h2 className="text-sm font-semibold text-slate-200">
                {t('Your ranges ({n})', { n: saved.length })}
              </h2>
              {saved.length === 0 ? (
                <p className="mt-2 text-[13px] text-slate-500">
                  {t('Nothing saved yet. The ones you save show up here and in every range picker on the site.')}
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {saved.map((range) => (
                    <li
                      key={range.id}
                      className={`rounded-lg border px-2.5 py-2 ${
                        range.id === editingId
                          ? 'border-emerald-800 bg-emerald-950/30'
                          : 'border-slate-800 bg-slate-950/50'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onLoad(range)}
                          className="min-w-0 flex-1 text-left text-sm font-medium text-slate-200 hover:text-emerald-200"
                        >
                          <span className="block truncate">{range.name}</span>
                        </button>
                        <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
                          {percentOf(range).toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                        {range.text}
                      </p>
                      <div className="mt-1.5 flex gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => onLoad(range)}
                          className="text-slate-400 hover:text-emerald-300"
                        >
                          {t('Open')}
                        </button>
                        <CopyButton text={range.text} />
                        <button
                          type="button"
                          onClick={() => onDuplicate(range)}
                          className="text-slate-400 hover:text-emerald-300"
                        >
                          {t('Duplicate')}
                        </button>
                        <ConfirmDelete onConfirm={() => onDelete(range)} />
                      </div>
                      {justSaved === range.id && (
                        <p className="mt-1 text-[11px] text-emerald-400">{t('Saved')}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">{children}</section>
  )
}

/** Copy the text form, which is the whole point of there being a text form. */
function CopyButton({ text }: { text: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          timer.current = window.setTimeout(() => setDone(false), 1500)
        })
      }}
      className="text-slate-400 hover:text-emerald-300"
    >
      {done ? t('Copied') : t('Copy')}
    </button>
  )
}

/**
 * Delete, asking first.
 *
 * Two clicks rather than a dialog, and asking at all because a range is not
 * recoverable: the account holds one copy and there is no trash to fish it
 * out of.
 */
function ConfirmDelete({ onConfirm }: { onConfirm: () => void }) {
  const t = useT()
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), 4000)
    return () => window.clearTimeout(timer)
  }, [armed])

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className="text-slate-500 hover:text-rose-300"
      >
        {t('Delete')}
      </button>
    )
  }

  return (
    <button type="button" onClick={onConfirm} className="font-semibold text-rose-400">
      {t('Really delete?')}
    </button>
  )
}

