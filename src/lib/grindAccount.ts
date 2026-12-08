/**
 * Reading one of Grind's lists out of the account, failure included.
 *
 * One function, in a module of its own, because every store needs exactly the
 * same three lines and the shape of them is load-bearing: a read that failed
 * must come back as `null`, distinguishable from a read that found nothing.
 * Collapse those two and the next thing the page does is save its empty
 * starting state over somebody's results. See the note in `persisted.ts`.
 */

import { readAllFromCloud } from './cloudDb'
import type { StoreName } from './localDb'
import { explainGrindError } from './grindErrors'

export interface AccountRead<T> {
  /** The rows, or null when the account could not be read at all. */
  records: T[] | null
  /** Why not, in words a person can act on. Null when it worked. */
  reason: string | null
}

/**
 * One store, as the account holds it.
 *
 * Rows go through the caller's own parser, the same way rows out of this
 * browser do: the database keeps a document and this app decides what a
 * document means, so a record written by last month's bundle is read by the
 * same forgiving code as everything else.
 */
export async function readFromAccount<T>(
  store: StoreName,
  parse: (rows: unknown) => T[],
): Promise<AccountRead<T>> {
  try {
    return { records: parse(await readAllFromCloud<T>(store)), reason: null }
  } catch (error: unknown) {
    return { records: null, reason: explainGrindError(error) }
  }
}
