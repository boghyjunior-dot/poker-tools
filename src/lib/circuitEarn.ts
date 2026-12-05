/**
 * The one door between a drill and the game.
 *
 * A drill knows how it was played and nothing else. It calls
 * `reportDrillSession` with the figures it already has, and that is the whole
 * of its involvement: no drill imports the store, knows what a town is, or
 * cares whether anybody is signed in. If The Circuit were deleted tomorrow,
 * four call sites would go with it and nothing else would change.
 *
 * Two promises are kept here, in this order.
 *
 * Nothing a drill does may be broken by the game. Every path below swallows
 * its failures. A round of practice that cannot be reported is still a round
 * of practice, and a page that threw an exception at the end of it because a
 * server was down would be a worse bug than any amount of lost play money.
 *
 * Nothing studied is lost. A finished round is written to `localStorage`
 * before it is sent anywhere, and stays there until the server has taken it.
 * So drilling while signed out, or offline, or before the account service is
 * set up, is paid for later rather than thrown away — which matters because
 * the first thing a new player does is a drill, and asking them to sign in
 * first would be asking them to trust the game before it has shown them
 * anything.
 *
 * None of this makes a claim more trustworthy. A queued round is exactly as
 * forgeable as a live one, which is why the clamps and the daily caps are in
 * the database rather than here; see 0003.
 */

import { authIsConfigured } from './supabase'
import { FEATURE_CIRCUIT_ENABLED } from './featureFlags'
import { recordSession } from './circuitStore'

/** Which drills pay. Matches the check constraint on `circuit_sessions`. */
export const DRILL_NAMES = ['equity', 'pushfold', 'practice'] as const

export type DrillName = (typeof DRILL_NAMES)[number]

/** Where finished rounds wait. */
export const QUEUE_KEY = 'poker-tools:circuit:queue'

/**
 * How many rounds the queue holds.
 *
 * It is a backlog, not an archive. Twenty is more than the daily cap will
 * pay for anyway, so a longer one could only ever store rounds that are
 * going to be refused.
 */
export const QUEUE_LIMIT = 20

export interface DrillReport {
  drill: DrillName
  hands: number
  edge: number
  playedMs: number
}

/** What came of reporting a round. Null when it is waiting instead. */
export type ReportOutcome = { paid: number; reason: string } | null

function isDrillName(value: unknown): value is DrillName {
  return typeof value === 'string' && (DRILL_NAMES as readonly string[]).includes(value)
}

function finite(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/**
 * A stored queue, as a queue.
 *
 * Anything stored can be edited by hand, so this reads it the way the suite
 * reads every other stored document: what parses is kept, what does not is
 * dropped without comment.
 */
export function parseQueue(raw: unknown): DrillReport[] {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(value)) return []
  const reports: DrillReport[] = []
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue
    const row = entry as Record<string, unknown>
    if (!isDrillName(row.drill)) continue
    reports.push({
      drill: row.drill,
      hands: Math.max(0, Math.round(finite(row.hands))),
      edge: Math.max(0, finite(row.edge)),
      playedMs: Math.max(0, Math.round(finite(row.playedMs))),
    })
  }
  return reports.slice(-QUEUE_LIMIT)
}

/**
 * The queue with one more round on the end, oldest dropped if it is full.
 *
 * Oldest rather than newest, because the round somebody has just finished is
 * the one they are watching for.
 */
export function withReport(
  queue: readonly DrillReport[],
  report: DrillReport,
): DrillReport[] {
  return [...queue, report].slice(-QUEUE_LIMIT)
}

function readQueue(): DrillReport[] {
  try {
    return parseQueue(window.localStorage.getItem(QUEUE_KEY))
  } catch {
    return []
  }
}

function writeQueue(queue: readonly DrillReport[]): void {
  try {
    if (queue.length === 0) window.localStorage.removeItem(QUEUE_KEY)
    else window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // A browser with storage turned off still gets to drill. It just does
    // not get to be paid for the round it finished while signed out.
  }
}

/**
 * Send everything waiting, oldest first.
 *
 * Stops at the first failure and leaves the rest where they are: if one
 * round cannot be sent, the next one almost certainly cannot either, and
 * emptying the queue into a wall would lose it.
 *
 * Returns what the last round sent was paid, so the drill that has just
 * finished can say so. Earlier rounds in the queue were finished before
 * anybody was watching.
 */
export async function flushReports(): Promise<ReportOutcome> {
  if (!authIsConfigured()) return null

  let queue = readQueue()
  if (queue.length === 0) return null

  let last: ReportOutcome = null
  while (queue.length > 0) {
    const next = queue[0]
    try {
      last = await recordSession(next)
    } catch {
      writeQueue(queue)
      return null
    }
    queue = queue.slice(1)
    writeQueue(queue)
  }
  return last
}

/**
 * A finished round.
 *
 * Written down first and sent second, so that a round survives the tab being
 * closed between the two. Never rejects: a drill calling this is telling the
 * game something, not asking it for anything.
 */
export async function reportDrillSession(report: DrillReport): Promise<ReportOutcome> {
  if (report.hands <= 0) return null
  // On a build where the game is held back, a drill is just a drill: nothing
  // is queued, nothing is sent, and no page mentions a town.
  if (!FEATURE_CIRCUIT_ENABLED) return null
  try {
    writeQueue(withReport(readQueue(), report))
  } catch {
    // Carry on and try to send it anyway.
  }
  try {
    return await flushReports()
  } catch {
    return null
  }
}
