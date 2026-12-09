/**
 * Every town has a picture.
 *
 * The backdrop and the road thumbnails both go through `artFor`, and both
 * quietly render nothing when it misses. A seventh town added to
 * `TOWN_ORDER` without a picture would therefore not break anything — it
 * would just be the one stop on the road that looks like a bug, and only
 * for whoever got far enough to stand in it. This is the test that says so
 * at the time the town is added instead.
 */

import { describe, expect, it } from 'vitest'
import { TOWN_ORDER } from '../../lib/circuit'
import { TOWN_ART, artFor } from './townArt'

describe('the town art', () => {
  it('covers every town on the road', () => {
    expect(Object.keys(TOWN_ART).sort()).toEqual([...TOWN_ORDER].sort())
  })

  it('gives each town a picture of its own', () => {
    const seen = new Set(TOWN_ORDER.map((town) => artFor(town)))
    expect(seen.size).toBe(TOWN_ORDER.length)
    expect(seen.has(undefined)).toBe(false)
  })

  it('has nothing for a town that is not on the road', () => {
    expect(artFor('atlantis')).toBeUndefined()
  })
})
