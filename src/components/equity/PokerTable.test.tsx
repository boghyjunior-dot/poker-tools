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
