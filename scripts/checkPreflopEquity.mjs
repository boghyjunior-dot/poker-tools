/**
 * Check the shipped table against exactly enumerated equities.
 *
 * `buildPreflopEquity.mjs` samples, so something has to say whether what it
 * sampled is right. This enumerates: for a named matchup it plays every board
 * in the deck, all 1,712,304 of them, and reports the equity with no error
 * bars at all. That is the number the table's tests assert against, so they
 * check the generator rather than restate it.
 *
 * One combo of the first hand is enough. Relabelling suits maps any combo of
 * a cell to any other and carries the compatible combos of the second cell
 * along with it, so fixing the first hand and averaging over the second gives
 * the same answer as averaging over both — in a fraction of the work.
 *
 *     node scripts/checkPreflopEquity.mjs AA KK AKs,22 ...
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { evaluate } from '../src/lib/handEvaluator.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']

const card = (rank, suit) => (12 - rank) * 4 + suit

/** Every combo of a hand written the way the grid labels it, e.g. `AKs`. */
function combosFor(label) {
  const match = label.match(/^([AKQJT98765432])([AKQJT98765432])([so])?$/)
  if (!match) throw new Error(`Not a hand: ${label}`)
  const a = RANKS.indexOf(match[1])
  const b = RANKS.indexOf(match[2])
  if (a === b) {
    const combos = []
    for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) combos.push([card(a, x), card(a, y)])
    return combos
  }
  if (!match[3]) throw new Error(`${label} needs an s or an o`)
  const hi = Math.min(a, b)
  const lo = Math.max(a, b)
  if (match[3] === 's') {
    return [0, 1, 2, 3].map((suit) => [card(hi, suit), card(lo, suit)])
  }
  const combos = []
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if (x !== y) combos.push([card(hi, x), card(lo, y)])
  return combos
}

/** Exact equity of `heroLabel` against `villainLabel`, every board played. */
function exactEquity(heroLabel, villainLabel) {
  const hero = combosFor(heroLabel)[0]
  const villains = combosFor(villainLabel).filter(
    (combo) => !combo.includes(hero[0]) && !combo.includes(hero[1]),
  )
  if (villains.length === 0) return null

  let wins = 0
  let total = 0

  for (const villain of villains) {
    const dead = new Set([hero[0], hero[1], villain[0], villain[1]])
    const deck = []
    for (let c = 0; c < 52; c++) if (!dead.has(c)) deck.push(c)

    const heroSeven = [hero[0], hero[1], 0, 0, 0, 0, 0]
    const villainSeven = [villain[0], villain[1], 0, 0, 0, 0, 0]

    for (let a = 0; a < deck.length - 4; a++) {
      heroSeven[2] = villainSeven[2] = deck[a]
      for (let b = a + 1; b < deck.length - 3; b++) {
        heroSeven[3] = villainSeven[3] = deck[b]
        for (let c = b + 1; c < deck.length - 2; c++) {
          heroSeven[4] = villainSeven[4] = deck[c]
          for (let d = c + 1; d < deck.length - 1; d++) {
            heroSeven[5] = villainSeven[5] = deck[d]
            for (let e = d + 1; e < deck.length; e++) {
              heroSeven[6] = villainSeven[6] = deck[e]
              const heroScore = evaluate(heroSeven)
              const villainScore = evaluate(villainSeven)
              total++
              if (heroScore > villainScore) wins++
              else if (heroScore === villainScore) wins += 0.5
            }
          }
        }
      }
    }
  }

  return (wins / total) * 100
}

/** The shipped table, for comparison. */
function shippedTable() {
  const file = JSON.parse(
    readFileSync(resolve(HERE, '../src/content/preflopEquity.json'), 'utf8'),
  )
  const bytes = Buffer.from(file.data, 'base64')
  const cells = file.cells
  const rowStart = new Int32Array(cells)
  for (let i = 0, at = 0; i < cells; i++) {
    rowStart[i] = at - i - 1
    at += cells - i - 1
  }
  const value = (at) => bytes.readUInt16LE(at * 2) / 100
  return {
    margin: file.worstMarginPct,
    equity(a, b) {
      if (a === b) return 50
      return a < b ? value(rowStart[a] + b) : 100 - value(rowStart[b] + a)
    },
  }
}

function indexFor(label) {
  const match = label.match(/^([AKQJT98765432])([AKQJT98765432])([so])?$/)
  const a = RANKS.indexOf(match[1])
  const b = RANKS.indexOf(match[2])
  if (a === b) return a * 13 + b
  const hi = Math.min(a, b)
  const lo = Math.max(a, b)
  return match[3] === 's' ? hi * 13 + lo : lo * 13 + hi
}

const matchups = (
  process.argv.length > 2
    ? process.argv.slice(2)
    : [
        'AA,KK',
        'AA,22',
        'AA,AKs',
        'AA,AKo',
        'KK,AKo',
        'KK,AKs',
        'QQ,AKs',
        'QQ,AKo',
        'JJ,AQo',
        'AKs,22',
        'AKo,22',
        '99,AJs',
      ]
).map((pair) => pair.split(','))

const table = shippedTable()
let worst = 0
console.log('matchup            exact      table      diff')
for (const [hero, villain] of matchups) {
  const exact = exactEquity(hero, villain)
  const shipped = table.equity(indexFor(hero), indexFor(villain))
  const diff = shipped - exact
  if (Math.abs(diff) > Math.abs(worst)) worst = diff
  console.log(
    `${`${hero} vs ${villain}`.padEnd(16)} ${exact.toFixed(3).padStart(8)}% ${shipped
      .toFixed(2)
      .padStart(9)}% ${`${diff >= 0 ? '+' : ''}${diff.toFixed(3)}`.padStart(9)}`,
  )
}
console.log(`\nworst difference: ${worst.toFixed(3)} points (table claims ±${table.margin})`)
