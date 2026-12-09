/**
 * The account's saved ranges, for any tool that asks for a range.
 *
 * Read-only on purpose. The builder owns these — it is the one screen that
 * writes them, and a tool that loaded a range should not be able to change it
 * from under the builder as a side effect of using it. Pages outside Grind
 * get a list to pick from and nothing more.
 *
 * Silent when there is no account, which is most of the site: the Equity
 * Calculator works perfectly well signed out, and a picker that is simply
 * empty says that better than an error nobody can act on.
 */

import { useEffect, useState } from 'react'
import { loadRangesFromDb } from './rangeStore'
import { byName, type SavedRange } from './savedRanges'

export function useSavedRanges(): { ranges: SavedRange[]; loading: boolean } {
  const [ranges, setRanges] = useState<SavedRange[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    loadRangesFromDb()
      .then((plan) => {
        if (cancelled) return
        // By name rather than by date: this is a list to find something in,
        // not a list of what happened lately.
        setRanges(byName(plan.records))
      })
      .catch(() => {
        // Signed out, or no project configured. Both are normal here, and
        // both mean the same thing to the picker: nothing to offer.
        if (!cancelled) setRanges([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { ranges, loading }
}
