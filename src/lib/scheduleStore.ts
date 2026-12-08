/**
 * The schedule, in the account.
 *
 * This browser's own copies stay readable so that a schedule saved by an
 * older build is found and moved up once, but they are not written to as a
 * source any more: two copies of the same list, one of them stale, is how you
 * lose the newer one. What is written locally afterwards is only ever a copy
 * of what the account confirmed, for the evenings the network is not there.
 */

import { replaceInCloud } from './cloudDb'
import { readFromAccount } from './grindAccount'
import { claimLocalCopyIfAny, keepLocalCopy, readLocalCopy } from './grindLocal'
import { planLoad, type LoadPlan } from './persisted'
import { loadSchedule, parseStored, type Tournament } from './schedule'
import { defaultSchedule, SEEDED_KEY } from './scheduleTemplate'

function seeded(): boolean {
  if (typeof localStorage === 'undefined') return false
  try {
    return localStorage.getItem(SEEDED_KEY) !== null
  } catch {
    return false
  }
}

function markSeeded(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(SEEDED_KEY, '1')
  } catch {
    // Private mode. The cards reappear next time, which is the mild failure.
  }
}

/**
 * What the Schedule should open with, and whether it owes the account a write.
 *
 * Records come back through `parseStored` even from the account, because a row
 * written by an older version of this app is exactly as untrusted as one from
 * anywhere else — the shape has already changed twice.
 */
export async function loadScheduleFromDb(): Promise<LoadPlan<Tournament>> {
  const inBrowser = await readLocalCopy<Tournament>('schedule', parseStored)
  const fromBrowser = inBrowser.length > 0 ? inBrowser : loadSchedule()
  claimLocalCopyIfAny(fromBrowser.length)

  const account = await readFromAccount<Tournament>('schedule', parseStored)

  const plan = planLoad<Tournament>({
    fromAccount: account.records,
    fromBrowser,
    offline: inBrowser,
    seed: () => defaultSchedule(),
    seeded: seeded(),
  })

  if (plan.source === 'seeded') markSeeded()
  return { ...plan, reason: account.reason }
}

/**
 * Replace the stored schedule.
 *
 * Throws if it cannot. Swallowing this was a mistake: a write that fails
 * silently leaves the row on screen and gone after a reload, which is
 * indistinguishable from the app working until the moment it matters.
 */
export async function saveScheduleToDb(tournaments: readonly Tournament[]): Promise<void> {
  await replaceInCloud('schedule', tournaments)
  keepLocalCopy('schedule', tournaments)
}
