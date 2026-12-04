/**
 * Build the 169x169 preflop equity table the push/fold tool reads.
 *
 * Push/fold is not one equity question, it is thousands of them: every hand
 * against every calling range, recomputed each time a stack or a range moves,
 * and recomputed again on every round of a Nash solve. Simulating that in the
 * browser is what makes the existing free tools slow enough that nobody
 * iterates. So the simulation happens once, here, and ships as a table: the
 * page then answers any range question as a weighted average, instantly.
 *
 * The trick that makes the table affordable is sharing boards. One deal gives
 * every one of the 169 hands a score, and those 169 scores settle all 14,196
 * pairings at once — so a board costs 169 evaluations rather than 14,196.
 *
 * Conflicts are handled by throwing the pairing away for that board, never by
 * redrawing a combo that dodges the board. Redrawing would quietly deal each
 * hand boards that cannot contain its own cards, which is a different game:
 * the same trap `callingRange.ts` documents, and it is worth repeating here
 * because at this scale it would be invisible.
 *
 *     node scripts/buildPreflopEquity.mjs [boards]
 */

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { evaluate } from '../src/lib/handEvaluator.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(HERE, '../src/content/preflopEquity.json')

const CELLS = 169
const PAIRS = (CELLS * (CELLS - 1)) / 2

/** Mulberry32, so a given board count always produces the same table. */
function mulberry32(seed) {
  let a = seed >>> 0
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Card index, matching `cardToIndex` in src/lib/cards.ts.
 *
 * Rank 0 is the ace and 12 the deuce, so the index puts the ace highest —
 * which is also what the evaluator reads back out of `index >> 2`.
 */
function cardIndex(rankIdx, suitIdx) {
  return (12 - rankIdx) * 4 + suitIdx
}

/**
 * Every cell's combos, in the order `ALL_CELLS` walks the grid.
 *
 * Row-major over the 13x13: row below col is suited, above it is offsuit,
 * on the diagonal a pair. The index of a cell in this array is its index in
 * the table, so this ordering is the file format.
 */
function buildCellCombos() {
  const cells = []
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const combos = []
      if (row === col) {
        for (let a = 0; a < 4; a++) {
          for (let b = a + 1; b < 4; b++) combos.push([cardIndex(row, a), cardIndex(row, b)])
        }
      } else if (row < col) {
        for (let s = 0; s < 4; s++) combos.push([cardIndex(row, s), cardIndex(col, s)])
      } else {
        for (let a = 0; a < 4; a++) {
          for (let b = 0; b < 4; b++) {
            if (a !== b) combos.push([cardIndex(col, a), cardIndex(row, b)])
          }
        }
      }
      cells.push(combos)
    }
  }
  return cells
}

const boards = Number(process.argv[2] ?? 200_000)
if (!Number.isFinite(boards) || boards < 1) {
  console.error('Usage: node scripts/buildPreflopEquity.mjs [boards]')
  process.exit(1)
}

const cellCombos = buildCellCombos()
const random = mulberry32(0x5eed)

// Where row i's pairings start, so the pair index is two reads and an add.
const rowStart = new Int32Array(CELLS)
for (let i = 0, at = 0; i < CELLS; i++) {
  rowStart[i] = at - i - 1
  at += CELLS - i - 1
}

const wins = new Float64Array(PAIRS)
const trials = new Float64Array(PAIRS)

const onBoard = new Uint8Array(52)
const board = new Int32Array(5)
const seven = new Array(7)
// Scores run to 8e10 — `pack` in the evaluator shifts the category by 1e10 —
// so these do not fit an Int32Array, and truncating them silently turned
// every comparison into noise.
const scores = new Float64Array(CELLS)
const cardA = new Int32Array(CELLS)
const cardB = new Int32Array(CELLS)
const live = new Int32Array(CELLS)

const started = Date.now()

for (let deal = 0; deal < boards; deal++) {
  onBoard.fill(0)
  for (let i = 0; i < 5; i++) {
    let card = (random() * 52) | 0
    while (onBoard[card] === 1) card = (random() * 52) | 0
    onBoard[card] = 1
    board[i] = card
  }
  for (let i = 0; i < 5; i++) seven[i + 2] = board[i]

  // One combo per hand, kept only if the board did not take its cards.
  let liveCount = 0
  for (let cell = 0; cell < CELLS; cell++) {
    const combos = cellCombos[cell]
    const combo = combos[(random() * combos.length) | 0]
    const a = combo[0]
    const b = combo[1]
    if (onBoard[a] === 1 || onBoard[b] === 1) continue
    seven[0] = a
    seven[1] = b
    cardA[cell] = a
    cardB[cell] = b
    scores[cell] = evaluate(seven)
    live[liveCount++] = cell
  }

  for (let x = 0; x < liveCount; x++) {
    const i = live[x]
    const ai = cardA[i]
    const bi = cardB[i]
    const si = scores[i]
    const base = rowStart[i]
    for (let y = x + 1; y < liveCount; y++) {
      const j = live[y]
      const aj = cardA[j]
      const bj = cardB[j]
      if (ai === aj || ai === bj || bi === aj || bi === bj) continue
      const at = base + j
      trials[at]++
      const sj = scores[j]
      if (si > sj) wins[at]++
      else if (si === sj) wins[at] += 0.5
    }
  }

  if ((deal + 1) % 25_000 === 0) {
    const elapsed = (Date.now() - started) / 1000
    process.stdout.write(`  ${deal + 1}/${boards} boards  ${elapsed.toFixed(1)}s\n`)
  }
}

// Equity for the lower-indexed hand, hundredths of a percent. The other side
// is 100 minus this, exactly, so only the upper triangle is stored.
const packed = new Uint16Array(PAIRS)
let minTrials = Infinity
for (let at = 0; at < PAIRS; at++) {
  const sample = trials[at]
  if (sample < minTrials) minTrials = sample
  const equity = sample > 0 ? (wins[at] / sample) * 10_000 : 5_000
  packed[at] = Math.min(10_000, Math.max(0, Math.round(equity)))
}

const data = Buffer.from(packed.buffer).toString('base64')
const worstMargin = (1.96 * Math.sqrt(0.25 / minTrials) * 100).toFixed(3)

writeFileSync(
  OUT,
  `${JSON.stringify(
    {
      note: 'Generated by scripts/buildPreflopEquity.mjs — do not edit by hand.',
      version: 1,
      cells: CELLS,
      boards,
      minSamplesPerPairing: minTrials,
      worstMarginPct: Number(worstMargin),
      encoding: 'base64 Uint16LE, hundredths of a percent, upper triangle row-major',
      data,
    },
    null,
    2,
  )}\n`,
)

const seconds = ((Date.now() - started) / 1000).toFixed(1)
console.log(`\n${PAIRS} pairings from ${boards} boards in ${seconds}s`)
console.log(`least-sampled pairing: ${minTrials} deals (worst case ±${worstMargin}%)`)
console.log(`wrote ${OUT}`)
