import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { PokerTable } from './PokerTable'
import { deriveSpot, newSeat, seatsForTable, type Blinds, type Seat } from '../../lib/tableSpot'

/**
 * That the quick actions are hidden without being taken away.
 *
 * Hiding a control on hover is the kind of change that is right in a
 * screenshot and wrong everywhere else: a phone has no hover, a keyboard has
 * no pointer, and both failures are invisible to whoever made the change on
 * a laptop. So what is pinned here is not that the buttons are hidden — it
 * is the three ways back to them, and that they are still in the markup for
 * anything that reads the page rather than looks at it.
 */

const BLINDS: Blinds = { bigBlind: 1000, antePct: 0.1 }

function table(overrides: Partial<Record<string, Partial<Seat>>> = {}): Seat[] {
  return seatsForTable(8).map((position) => ({
    ...newSeat(position, 25_000),
    ...(overrides[position] ?? {}),
  }))
}

function render(selected = -1) {
  const spot = deriveSpot(table({ BB: { isHero: true } }), BLINDS, 100, 25_000)
  return renderToStaticMarkup(
    <PokerTable
      seats={spot.seats}
      selected={selected}
      onSelect={() => {}}
      onPatch={() => {}}
      onMakeHero={() => {}}
      onMoveHero={() => {}}
      onBigBlind={() => {}}
      onBigBlindCommit={() => {}}
      buyIn={100}
      onBuyIn={() => {}}
      startingStack={25_000}
      onStartingStack={() => {}}
      smallBlind={BLINDS.bigBlind / 2}
      onQuickAction={() => {}}
      potBeforeCall={spot.potBeforeCall}
      heroCallAmount={0}
      bigBlind={BLINDS.bigBlind}
      view="chips"
    />,
  )
}

describe('the quick actions on a seat', () => {
  it('are in the markup, so nothing reading the page loses them', () => {
    const html = render()
    for (const label of ['Fold', 'Call', 'Raise', 'All-in']) {
      expect(html).toContain(`>${label}</button>`)
    }
  })

  it('start hidden, to keep the felt readable', () => {
    expect(render()).toContain('hidden')
  })

  it('come back for a pointer, for focus and on a touch screen', () => {
    const html = render()
    // Each of the three is somebody who would otherwise never reach them.
    expect(html).toContain('group-hover:block')
    expect(html).toContain('group-focus-within:block')
    expect(html).toContain('pointer-coarse:block')
  })

  it('hang off a seat that is a hover group, or none of that fires', () => {
    // group-hover only means anything inside an element marked `group`.
    const html = render()
    expect(html).toContain('class="group absolute')
    const groups = html.match(/class="group absolute|class="group /g) ?? []
    // Eight seats, every one of them its own group.
    expect(groups.length).toBe(8)
  })

  it('does the same on the seat being edited, which is also a group', () => {
    const html = render(0)
    expect(html).toContain('group-hover:block')
    expect((html.match(/group-hover:block/g) ?? []).length).toBe(8)
  })
})

describe('the arrows that walk hero round the table', () => {
  it('are there, and say which way they go', () => {
    const html = render()
    expect(html).toContain('Move to the seat on the left')
    expect(html).toContain('Move to the seat on the right')
  })

  it('are one pair, not a pair per seat', () => {
    // One pair, on the one seat whose position is the player's to change.
    // Counted on the label rather than the text, since the button carries
    // the same words as a tooltip.
    const html = render()
    expect((html.match(/aria-label="Move to the seat on the left"/g) ?? []).length).toBe(1)
  })

  it('stay put when hero’s seat is the one being edited', () => {
    // The seat hero sits in opens for editing like any other, and the
    // arrows have to survive the swap or they vanish exactly when somebody
    // is looking at the seat.
    const heroSeat = 7
    expect(render(heroSeat)).toContain('Move to the seat on the left')
  })

  it('are buttons, so a keyboard reaches them', () => {
    expect(render()).toContain('aria-label="Move to the seat on the left"')
  })
})

describe('where the arrows sit', () => {
  it('is outside the seat card, on their own layer', () => {
    // Inside a seventy-four pixel card they were both hard to hit and easy
    // to hit by accident, and the card underneath hands the seat over on a
    // double click. Drawn after every seat, so they are over the felt.
    const html = render()
    expect(html.indexOf('Move to the seat on the left')).toBeGreaterThan(
      html.lastIndexOf('class="group absolute'),
    )
  })

  it('leaves hero’s card still saying which seat it is', () => {
    // The arrows moved out; the position they change did not.
    expect(render()).toContain('>BB</span>')
  })

  it('is one pair for the table, wherever hero happens to be', () => {
    for (const selected of [-1, 0, 7]) {
      const html = render(selected)
      expect((html.match(/aria-label="Move to the seat on the right"/g) ?? []).length).toBe(1)
    }
  })
})

describe('the three numbers on the felt', () => {
  it('puts the buy-in on top, where the reading starts', () => {
    const html = render()
    expect(html).toContain('>Buy-in</span>')
    // Buy-in, then blind, then the stack the blind is read against.
    expect(html.indexOf('>Buy-in</span>')).toBeLessThan(html.indexOf('>BB</span>'))
    expect(html.indexOf('>BB</span>')).toBeLessThan(html.indexOf('>Starting stack</span>'))
  })

  it('offers the big blind beside the pot', () => {
    const html = render()
    expect(html).toContain('>BB</span>')
    expect(html).toContain(`value="${BLINDS.bigBlind}"`)
  })

  it('spells out the starting stack, so it is not read as the seat stack', () => {
    const html = render()
    expect(html).toContain('>Starting stack</span>')
    expect(html).not.toContain('>Stack</span>')
  })

  it('sits in from the rail, clear of the chips the seat beside it pushes out', () => {
    // A third of the way across, not a quarter: at a quarter the column
    // landed on top of what UTG+1 had bet, which is a number to be read.
    expect(render()).toContain('absolute left-[35%] top-1/2')
  })

  it('says what the small blind is without making a field of it', () => {
    // Derived, so it is a hint on the one field that sets it.
    expect(render()).toContain('SB 500')
  })

  it('leaves the pot in the middle of the table', () => {
    // The fields are placed rather than stacked beside it: a sibling in the
    // pot's own column would push the pot off centre, and the pot is the
    // one thing here that has to be in the middle.
    const html = render()
    expect(html).toContain('absolute inset-0 flex flex-col items-center justify-center')
  })
})
