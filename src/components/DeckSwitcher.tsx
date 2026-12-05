/**
 * Which deck the cards are drawn from.
 *
 * Three tiny decks rather than three words: the setting is about what
 * something looks like, so the control shows it. Each option is the four
 * suits painted exactly as that deck paints them, which is both the label
 * and the preview — and it needs no translating.
 *
 * In the footer, beside the language switcher, because that is where this
 * site keeps the handful of things a reader chooses for themselves, and
 * because the footer is on every page: somebody who finds a deck hard to
 * read should not have to go looking for the screen that fixes it.
 */

import { DECKS, DECK_BLURBS, DECK_LABELS, DECK_STYLES, setDeck, useDeck } from '../lib/cardDeck'
import { useT } from '../lib/i18n'
import { SUITS } from '../types/poker'
import type { DeckStyle } from '../lib/cardDeck'

/**
 * The four suits of one deck, at the size of a thumbnail.
 *
 * Big enough to read the pips, which is the whole trick: at the size of the
 * language switcher beside it the classic and four-colour samples were two
 * identical rows of white, and a preview you cannot tell apart from the
 * next one is just three buttons with no labels.
 */
function DeckSample({ style }: { style: DeckStyle }) {
  const paint = DECKS[style]

  return (
    <span className="flex items-center gap-0.5">
      {SUITS.map((suit) => {
        const suitPaint = paint[suit.id]
        return (
          <span
            key={suit.id}
            className={`flex h-5 w-4 items-center justify-center rounded-[2px] border text-[11px] leading-none ${suitPaint.face} ${suitPaint.border} ${suitPaint.text}`}
          >
            {suit.symbol}
          </span>
        )
      })}
    </span>
  )
}

export function DeckSwitcher({ className = '' }: { className?: string }) {
  const deck = useDeck()
  const t = useT()

  return (
    <div
      className={`inline-flex items-center gap-2 ${className}`}
      role="group"
      aria-label={t('Card deck')}
    >
      <span className="text-[11px] text-slate-600">{t('Cards')}</span>
      {DECK_STYLES.map((style) => {
        const active = style === deck
        return (
          <button
            key={style}
            type="button"
            onClick={() => setDeck(style)}
            aria-pressed={active}
            aria-label={t(DECK_LABELS[style])}
            title={`${t(DECK_LABELS[style])} — ${t(DECK_BLURBS[style])}`}
            className={`rounded p-1 transition-colors ${
              active ? 'bg-slate-700 ring-1 ring-slate-500' : 'opacity-60 hover:bg-slate-800 hover:opacity-100'
            }`}
          >
            <DeckSample style={style} />
          </button>
        )
      })}
    </div>
  )
}
