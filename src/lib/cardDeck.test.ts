import { afterEach, describe, expect, it } from 'vitest'
import {
  DECKS,
  DECK_BLURBS,
  DECK_LABELS,
  DECK_STYLES,
  DEFAULT_DECK,
  getDeck,
  isDeckStyle,
  setDeck,
  type DeckStyle,
} from './cardDeck'
import { SUITS, type SuitId } from '../types/poker'

const SUIT_IDS = SUITS.map((suit) => suit.id)
const FIELDS = ['text', 'face', 'border', 'gridFace', 'gridBorder', 'rowBg', 'rowText', 'onDark'] as const

afterEach(() => {
  setDeck(DEFAULT_DECK)
})

describe('the three decks', () => {
  it('are the three on offer, and each one is named and explained', () => {
    expect(DECK_STYLES).toEqual(['classic', 'four-colour', 'four-full-colour'])
    for (const style of DECK_STYLES) {
      expect(DECK_LABELS[style]).not.toBe('')
      expect(DECK_BLURBS[style]).not.toBe('')
    }
  })

  it('paint all four suits, leaving no class empty', () => {
    // A missing class is not a type error — it is a card that renders with
    // no face at all, which is the sort of thing only a screenshot finds.
    for (const style of DECK_STYLES) {
      for (const suit of SUIT_IDS) {
        for (const field of FIELDS) {
          expect(DECKS[style][suit][field], `${style}.${suit}.${field}`).toMatch(/\S/)
        }
      }
    }
  })

  it('name whole Tailwind classes, never pieces to be joined up', () => {
    // Tailwind only emits classes it can read in the source, so a class
    // built as `bg-${hue}-200` would be absent from the stylesheet and the
    // card would come out unpainted.
    for (const style of DECK_STYLES) {
      for (const suit of SUIT_IDS) {
        for (const field of FIELDS) {
          const value = DECKS[style][suit][field]
          expect(value).not.toContain('$')
          expect(value).toMatch(/^[a-z0-9/[\]-]+(\s[a-z0-9/[\]-]+)*$/)
        }
      }
    }
  })
})

describe('the classic deck', () => {
  const deck = DECKS.classic

  it('deals in two colours: spades with clubs, hearts with diamonds', () => {
    expect(deck.s.text).toBe(deck.c.text)
    expect(deck.h.text).toBe(deck.d.text)
    expect(deck.s.text).not.toBe(deck.h.text)
  })

  it('keeps every face white, since the suit is the pip and nothing else', () => {
    for (const suit of SUIT_IDS) {
      expect(deck[suit].face).toBe('bg-white')
      // Including in a 52-card grid: a tint per suit there would be a
      // four-colour deck by the back door.
      expect(deck[suit].gridFace).toBe('bg-white')
    }
  })
})

describe('the four-colour deck', () => {
  const deck = DECKS['four-colour']

  it('gives each suit a colour of its own', () => {
    const colours = new Set(SUIT_IDS.map((suit) => deck[suit].text))
    expect(colours.size).toBe(4)
  })

  it('leaves the face white and colours the ink', () => {
    for (const suit of SUIT_IDS) {
      expect(deck[suit].face).toBe('bg-white')
      expect(deck[suit].text).not.toBe('text-white')
    }
  })
})

describe('the full-colour deck', () => {
  const deck = DECKS['four-full-colour']

  it('colours the whole face and knocks the rank out in white', () => {
    const faces = new Set(SUIT_IDS.map((suit) => deck[suit].face))
    expect(faces.size).toBe(4)
    for (const suit of SUIT_IDS) {
      expect(deck[suit].face).not.toBe('bg-white')
      expect(deck[suit].text).toBe('text-white')
    }
  })

  it('reads the same dealt as it does in the grid', () => {
    for (const suit of SUIT_IDS) {
      expect(deck[suit].gridFace).toBe(deck[suit].face)
    }
  })
})

describe('every deck', () => {
  it('marks a suit on a dark panel without using the face colour', () => {
    // The combo lists and the suit locks sit on the site's own dark panels,
    // where a white pip on a white card would be nothing at all.
    for (const style of DECK_STYLES) {
      for (const suit of SUIT_IDS) {
        expect(DECKS[style][suit].onDark).not.toBe('text-white')
      }
    }
  })

  it('tells hearts from clubs on a dark panel, whichever deck is in play', () => {
    for (const style of DECK_STYLES) {
      expect(DECKS[style].h.onDark).not.toBe(DECKS[style].c.onDark)
    }
  })
})

describe('the setting', () => {
  it('starts on the deck the site dealt before there was a choice', () => {
    expect(DEFAULT_DECK).toBe('four-colour')
    expect(getDeck()).toBe(DEFAULT_DECK)
  })

  it('switches', () => {
    setDeck('classic')
    expect(getDeck()).toBe('classic')
    setDeck('four-full-colour')
    expect(getDeck()).toBe('four-full-colour')
  })

  it('ignores anything that is not one of the three', () => {
    setDeck('classic')
    setDeck('rainbow' as DeckStyle)
    setDeck('' as DeckStyle)
    setDeck(undefined as unknown as DeckStyle)
    expect(getDeck()).toBe('classic')
  })

  it('recognises a stored value, and only a real one', () => {
    for (const style of DECK_STYLES) expect(isDeckStyle(style)).toBe(true)
    for (const junk of ['Classic', 'four colour', '', null, undefined, 2, {}]) {
      expect(isDeckStyle(junk)).toBe(false)
    }
  })

  it('survives a browser with no storage, which is how the suite runs', () => {
    // `localStorage` is undefined under Node, so reaching for it must not
    // throw — this test passing at all is the assertion.
    expect(SUIT_IDS).toHaveLength(4)
    expect(() => setDeck('classic')).not.toThrow()
  })
})

describe('a suit', () => {
  it('no longer carries a colour of its own', () => {
    // The colour moved to the deck. A `color` left on the suit would be a
    // second source of truth, and the one that does not follow the setting.
    for (const suit of SUITS) {
      expect(suit).not.toHaveProperty('color')
      expect(suit.id).toMatch(/^[shdc]$/)
    }
    expect(SUIT_IDS as SuitId[]).toEqual(['s', 'h', 'd', 'c'])
  })
})
