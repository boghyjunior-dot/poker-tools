import { describe, expect, it } from 'vitest'
import {
  findSaved,
  libraryFromEntries,
  parseStoredLibrary,
  recordPlay,
  removeSaved,
  savedTournament,
  sortLibrary,
  tournamentKey,
  type SavedTournament,
} from './tournamentLibrary'
import type { Entry } from './tracker'

let seq = 0
const entry = (over: Partial<Entry> = {}): Entry => ({
  id: `e${(seq += 1)}`,
  date: '2026-11-20',
  name: 'Bounty Hunters',
  site: 'GGPoker',
  buyIn: 21.6,
  fee: 0,
  cashed: 0,
  bounties: 0,
  ...over,
})

describe('what makes two tournaments the same one', () => {
  it('ignores case and surrounding space', () => {
    expect(tournamentKey(' Bounty Hunters ', 'GGPoker')).toBe(tournamentKey('bounty hunters', 'ggpoker'))
  })

  it('keeps the same name on two rooms apart', () => {
    expect(tournamentKey('Daily Main', 'GGPoker')).not.toBe(tournamentKey('Daily Main', 'PokerStars'))
  })

  it('does not split a tournament when its price changes', () => {
    // The documented reason: "Bounty Hunters $21.60" going up to $22 is the
    // same tournament, and splitting it would lose the history exactly when
    // it starts being worth something.
    const library = recordPlay([], entry({ buyIn: 21.6 }))
    const after = recordPlay(library, entry({ buyIn: 22 }))
    expect(after).toHaveLength(1)
    expect(after[0].played).toBe(2)
  })
})

describe('learning from the log', () => {
  it('adds a tournament the first time it is logged', () => {
    const library = recordPlay([], entry())
    expect(library).toHaveLength(1)
    expect(library[0]).toMatchObject({ name: 'Bounty Hunters', site: 'GGPoker', played: 1 })
  })

  it('counts the second one against the first', () => {
    const library = recordPlay(recordPlay([], entry()), entry({ date: '2026-11-21' }))
    expect(library).toHaveLength(1)
    expect(library[0].played).toBe(2)
    expect(library[0].lastPlayed).toBe('2026-11-21')
  })

  it('takes the newer price, because the entry is the better record of it', () => {
    const library = recordPlay(recordPlay([], entry({ buyIn: 21.6 })), entry({ buyIn: 33 }))
    expect(library[0].buyIn).toBe(33)
  })

  it('keeps the price when a later entry has none', () => {
    const library = recordPlay(recordPlay([], entry({ buyIn: 21.6 })), entry({ buyIn: 0 }))
    expect(library[0].buyIn).toBe(21.6)
  })

  it('does not move lastPlayed backwards when an old result is logged late', () => {
    const library = recordPlay(
      recordPlay([], entry({ date: '2026-11-21' })),
      entry({ date: '2026-11-02' }),
    )
    expect(library[0].lastPlayed).toBe('2026-11-21')
  })

  it('keeps two rooms apart', () => {
    const library = recordPlay(recordPlay([], entry()), entry({ site: 'PokerStars' }))
    expect(library).toHaveLength(2)
  })
})

describe('building the list out of a log that already exists', () => {
  it('reads every tournament once, with its count', () => {
    const library = libraryFromEntries([
      entry(),
      entry(),
      entry({ name: 'Daily Main', buyIn: 54 }),
    ])
    expect(library.map((item) => [item.name, item.played])).toEqual([
      ['Bounty Hunters', 2],
      ['Daily Main', 1],
    ])
  })

  it('leaves out the ones that were never named', () => {
    // "Untitled" is what the form writes when the name box was left empty.
    // It is not a tournament, and a chip saying Untitled is worse than no
    // chip at all.
    const library = libraryFromEntries([entry({ name: 'Untitled' }), entry({ name: '  ' })])
    expect(library).toEqual([])
  })

  it('gives an empty log an empty list rather than inventing one', () => {
    expect(libraryFromEntries([])).toEqual([])
  })
})

describe('the order they are offered in', () => {
  const made = (over: Partial<SavedTournament>) =>
    savedTournament({ name: 'x', ...over } as Partial<SavedTournament> & { name: string })

  it('puts what you play most within reach first', () => {
    const sorted = sortLibrary([
      made({ name: 'Rare', played: 1, lastPlayed: '2026-11-26' }),
      made({ name: 'Nightly', played: 40, lastPlayed: '2026-11-01' }),
    ])
    expect(sorted[0].name).toBe('Nightly')
  })

  it('breaks a tie on how recent it is', () => {
    const sorted = sortLibrary([
      made({ name: 'Older', played: 3, lastPlayed: '2026-10-01' }),
      made({ name: 'Newer', played: 3, lastPlayed: '2026-11-25' }),
    ])
    expect(sorted[0].name).toBe('Newer')
  })

  it('falls back to the name, so the order never wobbles', () => {
    const sorted = sortLibrary([
      made({ name: 'Beta', played: 2, lastPlayed: '2026-11-01' }),
      made({ name: 'Alpha', played: 2, lastPlayed: '2026-11-01' }),
    ])
    expect(sorted.map((item) => item.name)).toEqual(['Alpha', 'Beta'])
  })

  it('leaves the list it was given alone', () => {
    const library = [made({ name: 'B', played: 1 }), made({ name: 'A', played: 9 })]
    sortLibrary(library)
    expect(library[0].name).toBe('B')
  })
})

describe('finding and removing', () => {
  it('finds one however it was typed', () => {
    const library = recordPlay([], entry())
    expect(findSaved(library, 'bounty hunters', 'ggpoker')?.played).toBe(1)
  })

  it('finds nothing when there is nothing', () => {
    expect(findSaved([], 'Anything', 'Anywhere')).toBeUndefined()
  })

  it('drops the one asked for and nothing else', () => {
    const library = recordPlay(recordPlay([], entry()), entry({ name: 'Daily Main' }))
    const after = removeSaved(library, library[0].id)
    expect(after.map((item) => item.name)).toEqual(['Daily Main'])
  })

  it('ignores an id it does not hold', () => {
    const library = recordPlay([], entry())
    expect(removeSaved(library, 'nope')).toHaveLength(1)
  })
})

describe('reading the stored list back', () => {
  it('keeps a good record', () => {
    const stored = parseStoredLibrary([
      { id: 'lib-1', name: 'Nightly', site: 'GGPoker', buyIn: 22, fee: 2, played: 5, lastPlayed: '2026-11-20' },
    ])
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ name: 'Nightly', buyIn: 22, played: 5 })
  })

  it('drops anything without an id or a name', () => {
    expect(parseStoredLibrary([{ id: 'lib-1' }, { name: 'No id' }, { id: 'lib-2', name: '  ' }])).toEqual([])
  })

  it('drops rows that are not records at all', () => {
    expect(parseStoredLibrary(['nope', null, 7, [], undefined])).toEqual([])
  })

  it('reads anything that is not a list as nothing', () => {
    expect(parseStoredLibrary({ not: 'an array' })).toEqual([])
    expect(parseStoredLibrary(null)).toEqual([])
  })

  it('repairs a row with rubbish in its numbers rather than dropping it', () => {
    const stored = parseStoredLibrary([{ id: 'lib-1', name: 'Nightly', buyIn: 'lots', played: -3 }])
    expect(stored[0]).toMatchObject({ buyIn: 0, played: 0, site: '' })
  })
})
