/**
 * The account control, in the top right of every page.
 *
 * Mounted by `mount.tsx` rather than placed per page, for the reason that
 * file already gives: there are twenty-odd entry points, and anything added
 * to all of them by hand is twenty-odd chances to miss one. The badge then
 * cannot be missing from a page, including pages added later.
 *
 * Fixed, so it is still there after scrolling — the point of it is being
 * able to reach your profile or sign out from wherever you are, and a
 * control that scrolls away fails that on exactly the long pages where it
 * is most wanted.
 *
 * The strip across the top takes no pointer events and the badge inside it
 * takes them back. Without that, an invisible full-width bar would sit over
 * the top of every page swallowing clicks — on the back link, on the first
 * row of a chart — and it would be a hard thing to find afterwards.
 *
 * The balance sits to the left of the account control, so the pair reads as
 * one thing and the control people already know stays where it was.
 *
 * On a build with no Supabase project both badges render nothing, so this
 * adds an empty strip and no visible change at all.
 */

import { AccountBadge } from './AccountBadge'
import { EvBadge } from './EvBadge'

export function AccountCorner() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-end gap-2 p-3 sm:p-4">
      <EvBadge className="pointer-events-auto" />
      <AccountBadge className="pointer-events-auto" />
    </div>
  )
}
