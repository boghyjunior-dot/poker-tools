/**
 * What a suit is, less how it is painted.
 *
 * The colours used to live here, one four-colour scheme for the whole site.
 * They moved to `lib/cardDeck.ts` when the deck became a setting: a suit's
 * identity does not change when somebody picks the classic deck, but every
 * colour it is drawn in does.
 */
export const SUITS = [
  { id: 's', symbol: '♠', label: 'Spades' },
  { id: 'h', symbol: '♥', label: 'Hearts' },
  { id: 'd', symbol: '♦', label: 'Diamonds' },
  { id: 'c', symbol: '♣', label: 'Clubs' },
] as const

export type SuitId = (typeof SUITS)[number]['id']

export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const

export type Rank = (typeof RANKS)[number]
export type RankIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12

export type HandType = 'pair' | 'suited' | 'offsuit'
export type CellState = 'out' | 'in' | 'call' | 'fold'
export type InteractionMode = 'paint' | 'call' | 'fold' | 'selectCombos' | 'erase'
export type ComboDisposition = 'fold' | 'call' | 'in'

export interface BoardCard {
  rank: RankIndex
  suit: SuitId
}

export type Street = 'preflop' | 'flop' | 'turn' | 'river'

export const STREET_LABELS: Record<Street, string> = {
  preflop: 'Preflop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
}

export interface HandCell {
  row: RankIndex
  col: RankIndex
  type: HandType
  label: string
  combos: number
}

export interface MdfBet {
  label: string
  foldPct: number
}

export const MDF_BETS: MdfBet[] = [
  { label: 'b25', foldPct: 20 },
  { label: 'b33', foldPct: 25 },
  { label: 'b40', foldPct: 28 },
  { label: 'b50', foldPct: 33 },
  { label: 'b67', foldPct: 40 },
  { label: 'b75', foldPct: 42 },
  { label: 'b100', foldPct: 50 },
  { label: 'b120', foldPct: 54 },
  { label: 'b150', foldPct: 60 },
  { label: 'b200', foldPct: 66 },
]

export interface FoldStats {
  folded: number
  defended: number
  untagged: number
  total: number
  currentPct: number
  targetPct: number
  delta: number
}

export function cellKey(row: RankIndex, col: RankIndex): string {
  return `${row}-${col}`
}
