import { afterEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PlayingCard } from './PlayingCard'
import { DEFAULT_DECK, setDeck } from '../lib/cardDeck'
import type { BoardCard } from '../types/poker'

/**
 * That a card is actually dealt from the chosen deck.
 *
 * The paint itself is tested in `lib/cardDeck.test.ts`; what this pins is
 * the join between the two — a card that reads the table but hands the
 * classes to the wrong element, or keeps the old four-colour scheme because
 * a component was missed, type-checks perfectly and is only visible in a
 * screenshot.
 */

const ACE_OF_HEARTS: BoardCard = { rank: 0, suit: 'h' }
const ACE_OF_SPADES: BoardCard = { rank: 0, suit: 's' }
const ACE_OF_DIAMONDS: BoardCard = { rank: 0, suit: 'd' }

afterEach(() => {
  setDeck(DEFAULT_DECK)
})

describe('a card', () => {
  it('is dealt in red from the classic deck, with a white face', () => {
    setDeck('classic')
    const html = renderToStaticMarkup(<PlayingCard card={ACE_OF_HEARTS} />)
    expect(html).toContain('text-red-700')
    expect(html).toContain('bg-white')
    expect(html).toContain('♥')
  })

  it('tells diamonds from hearts in four colour, and not in classic', () => {
    setDeck('four-colour')
    const hearts = renderToStaticMarkup(<PlayingCard card={ACE_OF_HEARTS} />)
    const diamonds = renderToStaticMarkup(<PlayingCard card={ACE_OF_DIAMONDS} />)
    expect(hearts).toContain('text-red-700')
    expect(diamonds).toContain('text-blue-700')

    setDeck('classic')
    const classicHearts = renderToStaticMarkup(<PlayingCard card={ACE_OF_HEARTS} />)
    const classicDiamonds = renderToStaticMarkup(<PlayingCard card={ACE_OF_DIAMONDS} />)
    expect(classicDiamonds.replaceAll('♦', '♥')).toBe(classicHearts)
  })

  it('takes the suit colour across the whole face in full colour', () => {
    setDeck('four-full-colour')
    const html = renderToStaticMarkup(<PlayingCard card={ACE_OF_HEARTS} />)
    expect(html).toContain('bg-rose-700')
    expect(html).toContain('text-white')
    expect(html).not.toContain('bg-white')
  })

  it('tints the 52-card grid only where the deck says to', () => {
    // The grid is the one place the four-colour deck tints the face.
    setDeck('four-colour')
    expect(renderToStaticMarkup(<PlayingCard card={ACE_OF_SPADES} variant="deck" />)).toContain(
      'bg-slate-100',
    )
    setDeck('classic')
    expect(renderToStaticMarkup(<PlayingCard card={ACE_OF_SPADES} variant="deck" />)).toContain(
      'bg-white',
    )
  })

  it('repaints when the setting changes, rather than at the next page load', () => {
    setDeck('classic')
    const before = renderToStaticMarkup(<PlayingCard card={ACE_OF_DIAMONDS} />)
    setDeck('four-full-colour')
    const after = renderToStaticMarkup(<PlayingCard card={ACE_OF_DIAMONDS} />)
    expect(before).not.toBe(after)
  })

  it('draws an empty slot the same in every deck: there is no suit yet', () => {
    const drawn = new Set(
      (['classic', 'four-colour', 'four-full-colour'] as const).map((style) => {
        setDeck(style)
        return renderToStaticMarkup(<PlayingCard emptyLabel="+" />)
      }),
    )
    expect(drawn.size).toBe(1)
  })
})
