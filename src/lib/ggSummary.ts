/**
 * Reading GG Poker's tournament summaries into the results log.
 *
 * GG mails a short text file for every tournament and the client keeps a copy
 * on disk. It is the only record of what was actually paid and collected, and
 * typing a year of them into the Tracker by hand is how a results log quietly
 * stops being true — a few hundred rows in, the ROI on the page is whatever
 * somebody felt like entering at two in the morning.
 *
 * The whole file is eight lines:
 *
 *     Tournament #238597058, The Weekender Bounty Closer, $200K GTD [Stage 1D], Hold'em No Limit
 *     Buy-in: $13+$2+$10
 *     607 Players
 *     Total Prize Pool: $212,980
 *     Tournament started 2025/11/01 00:00:00
 *     496th : Hero, 0 chips
 *     You finished the tournament in 496th place.
 *     You received a total of 0 chips.
 *
 * Everything below was written against a real archive of 1,958 of them rather
 * than against that one file, which matters: the variants are not guessable.
 * Tickets, re-entries, six currencies, day-one flights that have no result yet
 * and a typo of GG's own all appear in the wild, and each one is a row that
 * would otherwise land in the log wrong rather than loudly.
 */

import { newEntryId, type Entry } from './tracker'

/** The room every one of these came from. */
export const GG_SITE = 'GGPoker'

/** What the log is kept in. Anything else is reported rather than converted. */
export const LOG_CURRENCY = '$'

export interface GgSummary {
  /** GG's own number for the tournament, and what makes a re-import a no-op. */
  tournamentId: string
  name: string
  /** The symbol GG wrote the money in: dollars, yuan, dong, baht and so on. */
  currency: string
  /** Seat price less rake. In a bounty event this includes the bounty half. */
  buyIn: number
  /** The room's cut, which is the middle term of the buy-in line. */
  fee: number
  /** True when the buy-in had a bounty term, so the return cannot be split. */
  bounty: boolean
  /** Extra entries bought after the first. Zero for nearly all of them. */
  reEntries: number
  players: number
  prizePool: number
  /** The day it started, as GG wrote it, in ISO form. */
  date: string
  /** Where it ended. Absent only when GG left the line out. */
  position?: number
  /** Money that came back. In a bounty event this is prize and bounty in one. */
  cashed: number
  /** Face value of a ticket won instead of cash, as satellites pay. */
  ticket: number
  /** Set when the summary ends in "advanced to DayN": there is no result yet. */
  advancedTo?: number
  /** Set only on a row whose money was converted. See {@link inLogCurrency}. */
  converted?: Converted
}

/**
 * What a converted row used to be.
 *
 * Kept on the summary so the rate is written into the row's note rather than
 * only into the figures. A buy-in of $16.46 says nothing about where it came
 * from; "converted from ¥110 at 6.6832 per $" can be checked, and corrected
 * by hand if the rate was wrong for that month.
 */
export interface Converted {
  /** The symbol the money was written in. */
  from: string
  /** How many of it one dollar bought, as actually used. */
  perUsd: number
  /** The seat price as GG wrote it, before conversion. */
  buyIn: number
}

/** Why a file did not become a row. The code is stable; the text is for people. */
export type SkipCode = 'not-a-summary' | 'no-buy-in' | 'no-date' | 'currency' | 'duplicate'

export type GgParse = { ok: true; summary: GgSummary } | { ok: false; code: SkipCode }

// ------------------------------------------------------------------ money --

/**
 * The currency symbols GG actually writes, longest first.
 *
 * The two-character ones have to be tried before the bare dollar or they
 * parse as dollars with a stray letter in front, which is the kind of bug
 * that turns a Canadian twelve into an American one and never says a word.
 */
const SYMBOL_PATTERN = '(?:C\\$|T\\$|[$¥₫฿€£])'
const AMOUNT_PATTERN = `(${SYMBOL_PATTERN})\\s*([\\d,]+(?:\\.\\d+)?)`

interface Money {
  currency: string
  amount: number
}

function readMoney(symbol: string, digits: string): Money {
  return { currency: symbol, amount: Number(digits.replace(/,/g, '')) }
}

/** Rounded the way money is, so 13.8 twice over is 27.6 and not 27.599999. */
function round2(value: number): number {
  return Math.round(value * 100) / 100
}

// ------------------------------------------------------------- the lines --

const TITLE = /^Tournament #(\d+), (.+), ([^,]+)$/
const BUY_IN = /^Buy-in: (.+)$/
const PLAYERS = /^(\d[\d,]*) Players$/
const POOL = new RegExp(`^Total Prize Pool: ${AMOUNT_PATTERN}$`)
const STARTED = /^Tournament started (\d{4})\/(\d{2})\/(\d{2})\b/
const HERO = /^(\d+)(?:st|nd|rd|th) : Hero, (.+)$/
const FINISHED = /^You finished the tournament in (\d+)(?:st|nd|rd|th) place\.$/
// GG writes "You made 1 re-entries"; twice in the archive it writes
// "You made 2-entries", missing the word. Both mean the same thing.
const RE_ENTRIES = /^You made (\d+)[ -](?:re-)?entries and received/
const ADVANCED = /\badvanced to Day(\d+)\b/

/** A game name, used only to tell the last comma of a title from the others. */
const GAME = /\b(?:Limit|Omaha|Stud|Hold'em)\b/

/**
 * What the Hero line says came back.
 *
 * Four shapes, all real:
 *
 *     0 chips          nothing, in a tournament that paid nothing
 *     $32.53           cash
 *     $150 Entry       a ticket, which is how satellites pay
 *     $0 Entry$12.5    a ticket and cash, in a bounty flight
 */
const CHIPS = /^\d[\d,]*\s+chips$/
const RETURN = new RegExp(`^${AMOUNT_PATTERN}( Entry)?(?:${AMOUNT_PATTERN})?$`)

interface Returned {
  cashed: number
  ticket: number
  currency?: string
}

export function parseReturn(tail: string): Returned | null {
  const text = tail.trim()
  if (CHIPS.test(text)) return { cashed: 0, ticket: 0 }

  const match = RETURN.exec(text)
  if (!match) return null

  const [, firstSymbol, firstDigits, entry, secondSymbol, secondDigits] = match
  const first = readMoney(firstSymbol, firstDigits)
  if (!entry) return { cashed: first.amount, ticket: 0, currency: first.currency }

  // "$0 Entry$12.5": the ticket is the term in front of the word.
  const second = secondSymbol ? readMoney(secondSymbol, secondDigits) : null
  return {
    cashed: second ? second.amount : 0,
    ticket: first.amount,
    currency: first.currency,
  }
}

export interface ParsedBuyIn {
  buyIn: number
  fee: number
  bounty: boolean
  currency: string
}

/**
 * The buy-in line, which carries the shape of the tournament.
 *
 * One term is a freeroll or a rake-free entry, two are stake and rake, three
 * are stake, rake and bounty — in that order, which an archive of 1,089
 * three-term files agrees on: 710 players at 51.2 + 8.8 + 50 is exactly the
 * 71,852 pool GG printed two lines later, so the bounty half is in the pool
 * and the rake is the middle term rather than the last.
 */
export function parseBuyIn(text: string): ParsedBuyIn | null {
  const terms = text.trim().split('+')
  const parsed: Money[] = []
  for (const term of terms) {
    const match = new RegExp(`^${AMOUNT_PATTERN}$`).exec(term.trim())
    if (!match) return null
    parsed.push(readMoney(match[1], match[2]))
  }
  if (parsed.length === 0 || parsed.length > 3) return null

  const currency = parsed[0].currency
  if (parsed.some((term) => term.currency !== currency)) return null

  if (parsed.length === 1) return { buyIn: parsed[0].amount, fee: 0, bounty: false, currency }
  if (parsed.length === 2) {
    return { buyIn: parsed[0].amount, fee: parsed[1].amount, bounty: false, currency }
  }
  return {
    buyIn: round2(parsed[0].amount + parsed[2].amount),
    fee: parsed[1].amount,
    bounty: true,
    currency,
  }
}

/** The name, with GG's trailing game type taken off but its commas kept. */
export function parseTitle(line: string): { tournamentId: string; name: string } | null {
  const match = TITLE.exec(line.trim())
  if (!match) return null
  const [, tournamentId, name, game] = match
  // "The Weekender Bounty Closer, $200K GTD [Stage 1D]" has commas of its own,
  // so the last one is only the game's if it looks like a game.
  const full = GAME.test(game) ? name : `${name}, ${game}`
  return { tournamentId, name: full.trim() }
}

/**
 * One summary, or the reason it is not one.
 *
 * Strict about the three lines a result cannot be rebuilt without — the
 * tournament, the price and the day — and forgiving about the rest, since a
 * missing player count costs nothing and a file GG writes a new line into next
 * year should still import.
 */
export function parseGgSummary(text: string): GgParse {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')

  const title = lines.map(parseTitle).find((found) => found !== null)
  if (!title) return { ok: false, code: 'not-a-summary' }

  const buyInLine = lines.map((line) => BUY_IN.exec(line)).find((found) => found !== null)
  const buyIn = buyInLine ? parseBuyIn(buyInLine[1]) : null
  if (!buyIn) return { ok: false, code: 'no-buy-in' }

  const started = lines.map((line) => STARTED.exec(line)).find((found) => found !== null)
  if (!started) return { ok: false, code: 'no-date' }
  const date = `${started[1]}-${started[2]}-${started[3]}`

  const hero = lines.map((line) => HERO.exec(line)).find((found) => found !== null)
  const finished = lines.map((line) => FINISHED.exec(line)).find((found) => found !== null)
  // The Hero line is in every one of the 1,958 files and the "You received"
  // line is in 1,935 of them, and where both appear they have never disagreed.
  // So the Hero line is the one read, and the other is left alone.
  const returned = hero ? parseReturn(hero[2]) : null

  const players = lines.map((line) => PLAYERS.exec(line)).find((found) => found !== null)
  const pool = lines.map((line) => POOL.exec(line)).find((found) => found !== null)
  const reEntries = lines.map((line) => RE_ENTRIES.exec(line)).find((found) => found !== null)
  const advanced = lines.map((line) => ADVANCED.exec(line)).find((found) => found !== null)

  const position = hero ? Number(hero[1]) : finished ? Number(finished[1]) : undefined

  return {
    ok: true,
    summary: {
      tournamentId: title.tournamentId,
      name: title.name,
      currency: buyIn.currency,
      buyIn: buyIn.buyIn,
      fee: buyIn.fee,
      bounty: buyIn.bounty,
      reEntries: reEntries ? Number(reEntries[1]) : 0,
      players: players ? Number(players[1].replace(/,/g, '')) : 0,
      prizePool: pool ? readMoney(pool[1], pool[2]).amount : 0,
      date,
      position: position && position > 0 ? position : undefined,
      cashed: returned ? returned.cashed : 0,
      ticket: returned ? returned.ticket : 0,
      advancedTo: advanced ? Number(advanced[1]) : undefined,
    },
  }
}

// ---------------------------------------------------------------- the row --

/**
 * What to write in the notes, which is everything the two money columns
 * cannot hold.
 */
export function summaryNote(summary: GgSummary): string | undefined {
  const parts: string[] = []
  if (summary.converted) {
    const { from, buyIn, perUsd } = summary.converted
    parts.push(`converted from ${from}${buyIn} at ${perUsd} per ${LOG_CURRENCY}`)
  }
  if (summary.reEntries > 0) {
    const label = summary.reEntries === 1 ? 're-entry' : 're-entries'
    parts.push(`${summary.reEntries} ${label} — entry counted ${summary.reEntries + 1} times`)
  }
  if (summary.ticket > 0) parts.push(`won a ${summary.currency}${summary.ticket} ticket`)
  if (summary.bounty) parts.push('bounty event — GG does not split bounty from prize money')
  if (summary.advancedTo !== undefined) {
    parts.push(`advanced to Day${summary.advancedTo} — the later stage repeats this buy-in`)
  }
  return parts.length > 0 ? `GG import: ${parts.join('; ')}` : undefined
}

/**
 * A summary as a row in the log.
 *
 * Two decisions worth knowing about, because neither is recoverable from the
 * row afterwards.
 *
 * Re-entries multiply the price. GG prints the seat price once however many
 * times it was bought, so a file saying "You made 2 re-entries" cost three
 * buy-ins and logging one would understate the year.
 *
 * Bounty money goes in the bounty column, including the part of it that was a
 * cash. GG reports one combined figure and nothing in the file splits it, so
 * the choice is which way to be wrong: put it all in `cashed` and every
 * knockout collected on the way out reads as a paid finish, which would show
 * an ITM near half across a PKO schedule. Profit and ROI are exact either way,
 * since both columns are money; only the ITM count moves, and the direction
 * chosen here is the one that never claims a cash that did not happen.
 */
/**
 * The same tournament, counted in the currency the log is kept in.
 *
 * Returns null rather than the summary unchanged when the rate is unusable,
 * because the two outcomes must not look alike: a row that silently kept its
 * yuan figures would read as a $110 buy-in and quietly wreck a year of ROI.
 * The caller leaves it out instead and says so.
 *
 * Every money field moves together — buy-in, fee, prize pool, cash and
 * ticket — and nothing else is touched. The rate is yuan per dollar, the way
 * the rate table carries it, so the conversion is a division.
 */
export function inLogCurrency(summary: GgSummary, perUsd: number): GgSummary | null {
  if (summary.currency === LOG_CURRENCY) return summary
  if (!Number.isFinite(perUsd) || perUsd <= 0) return null
  const inLog = (amount: number) => round2(amount / perUsd)
  return {
    ...summary,
    currency: LOG_CURRENCY,
    buyIn: inLog(summary.buyIn),
    fee: inLog(summary.fee),
    prizePool: inLog(summary.prizePool),
    cashed: inLog(summary.cashed),
    ticket: inLog(summary.ticket),
    converted: { from: summary.currency, perUsd, buyIn: summary.buyIn },
  }
}

export function entryFromSummary(summary: GgSummary, id: string = newEntryId()): Entry {
  const seats = 1 + summary.reEntries
  const money = round2(summary.cashed + summary.ticket)
  return {
    id,
    tournamentId: summary.tournamentId,
    bounty: summary.bounty,
    date: summary.date,
    name: summary.name,
    site: GG_SITE,
    buyIn: round2(summary.buyIn * seats),
    fee: round2(summary.fee * seats),
    cashed: summary.bounty ? 0 : money,
    bounties: summary.bounty ? money : 0,
    position: summary.position,
    notes: summaryNote(summary),
  }
}
