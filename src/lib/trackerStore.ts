/**
 * The results log, in the account.
 *
 * Same shape as the schedule's store, and for the same reason: a log built
 * over a year is the thing in this app that cannot be reconstructed. The
 * cards can be loaded again, a schedule can be remade in an evening, but
 * nobody can remember what a hundred tournaments paid.
 *
 * Which is exactly why it no longer lives in this browser. IndexedDB is one
 * device deep and goes the moment site data is cleared; the account survives
 * the laptop. What is still read out of this browser is the copy left there
 * by the builds that kept everything locally — read once, handed up, and then
 * only ever written as a copy of what the account has confirmed.
 */

import { putInCloud, replaceInCloud } from './cloudDb'
import { readFromAccount } from './grindAccount'
import { claimLocalCopyIfAny, keepLocalCopy, keepOneLocally, readLocalCopy } from './grindLocal'
import { planLoad, type LoadPlan } from './persisted'
import { BANKROLL_KEY, loadEntries, parseStored, type Entry } from './tracker'
import { legacyStart, parseBankrolls, type SiteBankroll } from './siteBankrolls'

/** What the Tracker should open with, and whether it owes the account a write. */
export async function loadEntriesFromDb(): Promise<LoadPlan<Entry>> {
  const inBrowser = await readLocalCopy<Entry>('entries', parseStored)
  // Two generations of local storage behind this one: IndexedDB, and before
  // that a JSON string in localStorage. Whichever still has something.
  const fromBrowser = inBrowser.length > 0 ? inBrowser : loadEntries()
  claimLocalCopyIfAny(fromBrowser.length)

  const account = await readFromAccount<Entry>('entries', parseStored)

  // No seed: an empty results log is simply someone who has not logged
  // anything, and inventing rows there would be inventing a history.
  return {
    ...planLoad<Entry>({
      fromAccount: account.records,
      fromBrowser,
      offline: inBrowser,
    }),
    reason: account.reason,
  }
}

/**
 * Save, then report what is actually there.
 *
 * Not paranoia. A store can accept a write and keep nothing — and every one
 * of those looks identical to a working save until the next reload, which is
 * far too late to find out. The count comes back from the database counting
 * its own rows, which turns "it did not save" into a number on the screen.
 *
 * Throws if it cannot save at all.
 */
export async function saveEntriesToDb(entries: readonly Entry[]): Promise<number> {
  const stored = await replaceInCloud('entries', entries)
  // Only after the account has taken it. A copy of something that did not
  // save is worse than no copy, because it looks like it did.
  keepLocalCopy('entries', entries)
  return stored
}

/**
 * Add one result without touching the rest.
 *
 * This is what the Schedule calls when you bust out, and it writes a single
 * record rather than the whole list on purpose: the Schedule does not hold
 * the log and must not be the one to decide what else is in it. A Tracker
 * open in another tab still only learns about it on its next load, but it can
 * no longer overwrite it by saving a list this row was never in.
 */
export async function appendEntryToDb(entry: Entry): Promise<void> {
  await putInCloud('entries', entry)
  // One record into the copy as well, not the whole list: this is called from
  // the Schedule, which is not holding the log.
  keepOneLocally('entries', entry)
}

/**
 * The starting bankrolls, one per room.
 *
 * Small enough to have lived happily in localStorage, and it did — but it is
 * the figure every balance on the page is measured from, so losing it
 * silently would misreport every account at once. It goes where the results
 * went.
 */
export async function loadBankrollsFromDb(): Promise<LoadPlan<SiteBankroll>> {
  const inBrowser = await readLocalCopy<SiteBankroll>('bankrolls', parseBankrolls)

  let stored: string | null = null
  try {
    stored = typeof localStorage === 'undefined' ? null : localStorage.getItem(BANKROLL_KEY)
  } catch {
    // Private mode. There is nothing to migrate across, which is fine.
  }

  const fromBrowser = inBrowser.length > 0 ? inBrowser : legacyStart(stored)
  claimLocalCopyIfAny(fromBrowser.length)

  const account = await readFromAccount<SiteBankroll>('bankrolls', parseBankrolls)

  return {
    ...planLoad<SiteBankroll>({
      fromAccount: account.records,
      fromBrowser,
      offline: inBrowser,
    }),
    reason: account.reason,
  }
}

/** Replace the stored bankrolls, and report what the account kept. */
export async function saveBankrollsToDb(rolls: readonly SiteBankroll[]): Promise<number> {
  const stored = await replaceInCloud('bankrolls', rolls)
  keepLocalCopy('bankrolls', rolls)
  return stored
}
