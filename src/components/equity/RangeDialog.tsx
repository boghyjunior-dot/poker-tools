import { useEffect, useRef } from 'react'
import { EquityMatrix } from './EquityMatrix'
import type { RangeCellStates } from '../../lib/equityRange'
import { useT } from '../../lib/i18n'
import type { RankIndex } from '../../types/poker'

/**
 * The range for the seat you just gave an action to, in front of the table.
 *
 * Naming an action asks a question — what are they doing it with — and the
 * answer used to be somewhere else on the page. Even focused rather than
 * scrolled to, that is a detour: you are looking at the felt, you want to
 * say what the button is shoving, and you want to be back on the felt
 * afterwards without having lost the table you were building.
 *
 * Built on the native <dialog>, which brings the things a hand-rolled
 * overlay always forgets: focus moves in and is trapped, Escape closes, the
 * page behind goes inert, and focus returns to whatever opened it. That last
 * one matters most here — it puts the cursor back on the seat you clicked.
 *
 * The page behind being inert is also what lets this edit the selected seat
 * rather than carrying its own index: nothing can change the selection while
 * the dialog is up.
 */
export function RangeDialog({
  seat,
  range,
  presetPicker,
  onSetWeight,
  onClear,
  onClose,
}: {
  /** Whose range this is, or null for no dialog open. */
  seat: { position: string; action: string } | null
  range: RangeCellStates
  /** The page's own preset chooser, so there is one list and one loader. */
  presetPicker: React.ReactNode
  onSetWeight: (row: RankIndex, col: RankIndex, weight: number) => void
  onClear: () => void
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (seat && !dialog.open) dialog.showModal()
    if (!seat && dialog.open) dialog.close()
  }, [seat])

  /**
   * Escape closes the dialog itself, without asking the page first, and
   * neither event it fires bubbles. Listening on the element is what keeps
   * the page's idea of what is open in step with the dialog's: miss this and
   * the page goes on believing a dialog nobody can see is still up, which
   * quietly makes it unopenable — asking for the same seat again sets the
   * state to what it already is, so nothing re-renders and nothing shows.
   *
   * Both events, because a dismissed dialog does not reliably report the
   * same one: here Escape fires cancel and then closes without a close at
   * all. Either way the page is told once, and telling it twice would cost
   * nothing — it is being set to the state it is already heading for.
   */
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const closed = () => onClose()
    dialog.addEventListener('close', closed)
    dialog.addEventListener('cancel', closed)
    return () => {
      dialog.removeEventListener('close', closed)
      dialog.removeEventListener('cancel', closed)
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      onClick={(event) => {
        // The backdrop is the dialog element itself; anything inside is a
        // child, so this closes on a click outside the card and nowhere else.
        if (event.target === ref.current) onClose()
      }}
      aria-label={seat ? t('{position} range', { position: seat.position }) : undefined}
      className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[34rem] rounded-xl border border-slate-700 bg-slate-900 p-0 text-slate-300 shadow-2xl backdrop:bg-slate-950/80 open:backdrop:backdrop-blur-sm"
    >
      {seat && (
        <div className="max-h-[85vh] overflow-y-auto p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white">
                {t('{position} range', { position: seat.position })}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {t('What are they doing it with? Pick a preset or paint the grid.')}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close')}
              className="-mr-1 -mt-1 shrink-0 rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-4 w-4"
              >
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>

          {/* No combo count here: the grid carries its own, and two of the
              same number a centimetre apart reads as two different numbers
              you have to check against each other. */}
          <div className="mt-3">{presetPicker}</div>

          <div className="mt-3">
            <EquityMatrix cellStates={range} onSetWeight={onSetWeight} onClear={onClear} />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              {t('Done')}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
