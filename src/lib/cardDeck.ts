/**
 * Which deck the site deals, and what each suit is painted in.
 *
 * Three decks, because reading a card is not the same job for everybody. The
 * classic two-colour deck is what a live room deals and what most people
 * learned on; the four-colour deck is what every online client offers,
 * because at six tables you read suits by colour and not by shape; and the
 * full-colour deck takes that further for anybody who wants the suit
 * readable from across the desk. None is more correct than the others, so it
 * is a setting rather than a decision taken for everybody.
 *
 * The paint is Tailwind classes rather than hex, so a deck inherits whatever
 * the page's stylesheet means by `slate` — on the Grind pages that is green,
 * and a card there should look like it belongs to that room too. The classes
 * are written out in full and never built by concatenation, because Tailwind
 * only emits what it can see in the source.
 *
 * The choice is kept in this browser, like the language, and read through
 * `useDeck` the same way: a module store rather than context, so a card deep
 * inside a drill repaints without every page having to thread a provider
 * through to it.
 */

import { useSyncExternalStore } from 'react'
import type { SuitId } from '../types/poker'

export const DECK_STYLES = ['classic', 'four-colour', 'four-full-colour'] as const
export type DeckStyle = (typeof DECK_STYLES)[number]

export const DECK_LABELS: Record<DeckStyle, string> = {
  classic: 'Classic',
  'four-colour': 'Four colour',
  'four-full-colour': 'Four full colour',
}

/** What each deck is for, for the setting's tooltip. */
export const DECK_BLURBS: Record<DeckStyle, string> = {
  classic: 'Two colours, as a live room deals: spades and clubs black, hearts and diamonds red.',
  'four-colour': 'A colour per suit on a white card: spades black, hearts red, diamonds blue, clubs green.',
  'four-full-colour': 'The whole card takes the suit colour, with the rank and pip in white.',
}

/** Everything a suit needs to be painted, in one deck. */
export interface SuitPaint {
  /** The rank and the pip on a card face. */
  text: string
  /** The face of a single card — a board card, a hole card, a dealt card. */
  face: string
  /** That card's edge. */
  border: string
  /**
   * The face in a 52-card grid, where four suits sit side by side.
   *
   * Its own pair of classes rather than the plain face, because a grid is
   * the one place a tint earns its keep: you are scanning for a card, not
   * reading one that has been dealt to you. In the classic deck it is the
   * same white face, which is the point of that deck.
   */
  gridFace: string
  gridBorder: string
  /** The suit's label cell at the head of a row of thirteen. */
  rowBg: string
  rowText: string
  /**
   * The suit mark away from any card, on the site's own dark panels — the
   * combo lists, the suit locks. Never white-on-white, so it does not
   * follow the face.
   */
  onDark: string
}

export type DeckPaint = Record<SuitId, SuitPaint>

/** Black for spades and clubs, red for hearts and diamonds. */
const CLASSIC_BLACK = {
  text: 'text-slate-900',
  face: 'bg-white',
  border: 'border-slate-300',
  gridFace: 'bg-white',
  gridBorder: 'border-slate-300',
  rowBg: 'bg-slate-800',
  rowText: 'text-white',
  onDark: 'text-slate-200',
} as const

const CLASSIC_RED = {
  text: 'text-red-700',
  face: 'bg-white',
  border: 'border-slate-300',
  gridFace: 'bg-white',
  gridBorder: 'border-red-200',
  rowBg: 'bg-red-600',
  rowText: 'text-white',
  onDark: 'text-red-400',
} as const

export const DECKS: Record<DeckStyle, DeckPaint> = {
  classic: {
    s: CLASSIC_BLACK,
    h: CLASSIC_RED,
    d: CLASSIC_RED,
    c: CLASSIC_BLACK,
  },

  // The deck the site dealt before there was a choice, kept to the class
  // for class so that choosing it changes nothing anybody was looking at.
  'four-colour': {
    s: {
      text: 'text-slate-900',
      face: 'bg-white',
      border: 'border-slate-300',
      gridFace: 'bg-slate-100',
      gridBorder: 'border-slate-400',
      rowBg: 'bg-slate-300',
      rowText: 'text-slate-900',
      onDark: 'text-slate-200',
    },
    h: {
      text: 'text-red-700',
      face: 'bg-white',
      border: 'border-slate-300',
      gridFace: 'bg-red-200',
      gridBorder: 'border-red-400',
      rowBg: 'bg-red-400',
      rowText: 'text-white',
      onDark: 'text-red-400',
    },
    d: {
      text: 'text-blue-700',
      face: 'bg-white',
      border: 'border-slate-300',
      gridFace: 'bg-blue-200',
      gridBorder: 'border-blue-400',
      rowBg: 'bg-blue-400',
      rowText: 'text-white',
      onDark: 'text-blue-400',
    },
    c: {
      text: 'text-emerald-800',
      face: 'bg-white',
      border: 'border-slate-300',
      gridFace: 'bg-emerald-200',
      gridBorder: 'border-emerald-500',
      rowBg: 'bg-emerald-500',
      rowText: 'text-white',
      onDark: 'text-emerald-400',
    },
  },

  // Spades go slate rather than true black: on a dark page a black card
  // reads as a hole cut in the screen rather than as a card.
  'four-full-colour': {
    s: {
      text: 'text-white',
      face: 'bg-slate-800',
      border: 'border-slate-600',
      gridFace: 'bg-slate-800',
      gridBorder: 'border-slate-600',
      rowBg: 'bg-slate-800',
      rowText: 'text-white',
      onDark: 'text-slate-200',
    },
    h: {
      text: 'text-white',
      face: 'bg-rose-700',
      border: 'border-rose-800',
      gridFace: 'bg-rose-700',
      gridBorder: 'border-rose-800',
      rowBg: 'bg-rose-800',
      rowText: 'text-white',
      onDark: 'text-rose-400',
    },
    d: {
      text: 'text-white',
      face: 'bg-blue-700',
      border: 'border-blue-800',
      gridFace: 'bg-blue-700',
      gridBorder: 'border-blue-800',
      rowBg: 'bg-blue-800',
      rowText: 'text-white',
      onDark: 'text-blue-400',
    },
    c: {
      text: 'text-white',
      face: 'bg-emerald-700',
      border: 'border-emerald-800',
      gridFace: 'bg-emerald-700',
      gridBorder: 'border-emerald-800',
      rowBg: 'bg-emerald-800',
      rowText: 'text-white',
      onDark: 'text-emerald-400',
    },
  },
}

/**
 * The deck everybody gets until they say otherwise.
 *
 * Four colour, because it is what the site dealt before this setting
 * existed: a preference nobody has expressed is not a reason to change what
 * they were already looking at.
 */
export const DEFAULT_DECK: DeckStyle = 'four-colour'

const STORAGE_KEY = 'poker-tools:deck'

export function isDeckStyle(value: unknown): value is DeckStyle {
  return typeof value === 'string' && (DECK_STYLES as readonly string[]).includes(value)
}

function readStored(): DeckStyle {
  if (typeof localStorage === 'undefined') return DEFAULT_DECK
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isDeckStyle(stored)) return stored
  } catch {
    // Private mode. The session still works, it just will not be remembered.
  }
  return DEFAULT_DECK
}

let current: DeckStyle = readStored()
const listeners = new Set<() => void>()

export function getDeck(): DeckStyle {
  return current
}

export function setDeck(style: DeckStyle): void {
  if (!isDeckStyle(style) || style === current) return
  current = style
  try {
    localStorage.setItem(STORAGE_KEY, style)
  } catch {
    // Not persisting is survivable; this session still switches.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Subscribe a component to the chosen deck.
 *
 * The third argument is the same reader as the second, where other stores
 * in this suite hand back a fixed default: nothing here is server-rendered
 * or hydrated, so there is no mismatch to guard against, and the only thing
 * that renders to a string is the test suite — which is asking what the
 * chosen deck draws, and should be told.
 */
export function useDeck(): DeckStyle {
  return useSyncExternalStore(subscribe, getDeck, getDeck)
}

/** The paint for the chosen deck: `const paint = useDeckPaint()`, then `paint.h.text`. */
export function useDeckPaint(): DeckPaint {
  return DECKS[useDeck()]
}
