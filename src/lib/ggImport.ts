/**
 * A folder of GG summaries, weighed up before any of it is written.
 *
 * The archive this was built against holds 1,958 files across thirteen
 * folders, so the import is a bulk one by nature, and a bulk import that
 * simply appends is a bad trade: the Tracker's own comment calls the log the
 * one thing in this app that cannot be reconstructed. So nothing is added
 * until the whole batch has been read and counted, and the count is shown
 * first — how many rows, how many already there, and every file that will not
 * become a row, with the reason next to it.
 *
 * What it will not do is quietly fix things. Three of the findings below
 * could each be "handled" by a rule that is right most of the time, and a
 * rule that is right most of the time is exactly what you cannot audit a year
 * later. They are reported instead.
 */

import { entryFromSummary, parseGgSummary, LOG_CURRENCY, type GgSummary, type SkipCode } from './ggSummary'
import type { Entry } from './tracker'

export interface SourceFile {
  /** For the report only — the parser never reads it. */
  name: string
  text: string
}

export interface Skipped {
  file: string
  code: SkipCode
  /** What to put on the screen next to the file name. */
  reason: string
}

/**
 * A day-one flight that advanced, next to the later stage of the same event
 * in the same batch.
 *
 * GG reprints the full buy-in on the final stage even though the seat was
 * paid for in the flight, so importing both charges it twice. Which of the
 * two is the mistake depends on whether the player also bought in to the
 * final stage directly, and the files do not say — so both rows go in at what
 * GG wrote and the pair is named here for someone to settle.
 */
export interface DoubleCharge {
  flight: string
  later: string
  amount: number
}

export interface ImportPlan {
  /** Files handed in. */
  read: number
  /** Rows ready to add, oldest first. */
  entries: Entry[]
  skipped: Skipped[]
  /** Rows whose tournament is already in the log, or twice in this batch. */
  duplicates: number
  /** Of the ready rows, how many are bounty events with a combined return. */
  bountyRows: number
  /** Of the ready rows, how many cost more than one buy-in. */
  reEntryRows: number
  doubleCharges: DoubleCharge[]
}

const REASONS: Record<SkipCode, string> = {
  'not-a-summary': 'not a GG tournament summary',
  'no-buy-in': 'no buy-in line to price it from',
  'no-date': 'no start date to file it under',
  currency: 'not in the log’s currency',
  duplicate: 'already in the log',
}

/** The event behind a flight: the name without its trailing bracket. */
export function baseName(name: string): string {
  return name.replace(/\s*\[[^\]]*\]\s*$/, '').trim()
}

const DAY = 24 * 60 * 60 * 1000

/** Whole days from one ISO day to another, or null if either is unreadable. */
function daysBetween(from: string, to: string): number | null {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / DAY)
}

/**
 * Pair every advanced flight with a later stage of the same event.
 *
 * Within three days, because a multi-flight weekend runs Friday to Sunday and
 * nothing legitimately pairs across a fortnight.
 */
export function findDoubleCharges(summaries: readonly GgSummary[]): DoubleCharge[] {
  const out: DoubleCharge[] = []
  for (const flight of summaries) {
    if (flight.advancedTo === undefined) continue
    for (const later of summaries) {
      if (later === flight || later.tournamentId === flight.tournamentId) continue
      if (baseName(later.name) !== baseName(flight.name)) continue
      const gap = daysBetween(flight.date, later.date)
      if (gap === null || gap < 0 || gap > 3) continue
      out.push({
        flight: flight.name,
        later: later.name,
        amount: later.buyIn + later.fee,
      })
    }
  }
  return out
}

/**
 * Read a batch and say what adding it would do.
 *
 * `existing` is the log as it stands, so a folder imported last month comes
 * back as duplicates rather than as a second copy of the year.
 */
export function planImport(
  files: readonly SourceFile[],
  existing: readonly Entry[] = [],
  makeId: (index: number) => string = (index) => `gg-${Date.now().toString(36)}-${index}`,
): ImportPlan {
  const already = new Set(
    existing.map((entry) => entry.tournamentId).filter((id): id is string => Boolean(id)),
  )

  const accepted: GgSummary[] = []
  const skipped: Skipped[] = []
  let duplicates = 0

  for (const file of files) {
    const parsed = parseGgSummary(file.text)
    if (!parsed.ok) {
      skipped.push({ file: file.name, code: parsed.code, reason: REASONS[parsed.code] })
      continue
    }
    const summary = parsed.summary

    if (summary.currency !== LOG_CURRENCY) {
      skipped.push({
        file: file.name,
        code: 'currency',
        // Named rather than converted: the rates this app carries are a
        // dated snapshot of three currencies, and the archive holds six.
        // A wrong rate on an old result is a wrong bankroll forever.
        reason: `${summary.currency} — ${REASONS.currency}`,
      })
      continue
    }

    if (already.has(summary.tournamentId)) {
      duplicates += 1
      skipped.push({ file: file.name, code: 'duplicate', reason: REASONS.duplicate })
      continue
    }

    already.add(summary.tournamentId)
    accepted.push(summary)
  }

  // Oldest first, so the rows land in the log the way the log is read.
  accepted.sort((a, b) => a.date.localeCompare(b.date) || a.tournamentId.localeCompare(b.tournamentId))

  return {
    read: files.length,
    // Indexed ids: a bulk import runs inside one millisecond, and the log's
    // usual id is a timestamp with five random characters, which over two
    // thousand rows collides often enough to lose results.
    entries: accepted.map((summary, index) => entryFromSummary(summary, makeId(index))),
    skipped,
    duplicates,
    bountyRows: accepted.filter((summary) => summary.bounty).length,
    reEntryRows: accepted.filter((summary) => summary.reEntries > 0).length,
    doubleCharges: findDoubleCharges(accepted),
  }
}

/** The skipped files grouped by reason, for a report that stays short. */
export function skipCounts(plan: ImportPlan): { reason: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const skip of plan.skipped) counts.set(skip.reason, (counts.get(skip.reason) ?? 0) + 1)
  return [...counts].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count)
}
