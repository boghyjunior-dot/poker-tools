/**
 * A picture for each town.
 *
 * Imported rather than put in `public/`, and that is the whole point of this
 * file. Vite copies everything in `public/` into `dist` whether or not any
 * built page asks for it, so six banners there would be fourteen megabytes
 * added to every deploy of a site that does not serve this game — the
 * Circuit is held back by VITE_PUBLISH_CIRCUIT and `circuit.html` is not in
 * the production build at all. Imported from `src/`, they are emitted only
 * for a bundle that references them, so they ship exactly when the page
 * does.
 *
 * They are large: about 2.4 MB each, straight from the generator, because
 * there is no image tooling in this project to shrink them with. That is
 * fine for a page only the dev server serves and is the first thing to fix
 * if the Circuit is ever let out.
 */

import barcelona from '../../assets/circuit/barcelona.png'
import bucharest from '../../assets/circuit/bucharest.png'
import montecarlo from '../../assets/circuit/montecarlo.png'
import rozvadov from '../../assets/circuit/rozvadov.png'
import vegas from '../../assets/circuit/vegas.png'
import vienna from '../../assets/circuit/vienna.png'
import type { TownId } from '../../lib/circuit'

export const TOWN_ART: Record<TownId, string> = {
  bucharest,
  vienna,
  rozvadov,
  barcelona,
  montecarlo,
  vegas,
}

/** The art for a town, or nothing if the id is not one we have. */
export function artFor(town: string): string | undefined {
  return TOWN_ART[town as TownId]
}
