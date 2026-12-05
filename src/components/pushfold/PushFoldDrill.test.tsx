import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { PushFoldDrill } from './PushFoldDrill'
import { DRILL_SIZE } from '../../lib/pushFoldDrill'
import { SUITS } from '../../types/poker'

/**
 * The drill as it first draws.
 *
 * There is no DOM in the suite, so nothing here can click a button — the
 * answering, the marking and the summary are tested through
 * `pushFoldDrill.ts`, where they live. What this pins is that the panel
 * really does ask a question rather than show one: the first spot, the two
 * answers, and no verdict anywhere on screen before one has been given.
 */
describe('the push/fold drill, before anything is answered', () => {
  const html = renderToString(<PushFoldDrill />)

  it('opens on the first hand of a hundred', () => {
    expect(html).toContain(`Hand 1 of ${DRILL_SIZE}`)
    expect(html).toContain('0 right')
  })

  it('offers push and fold, and nothing else', () => {
    expect(html).toContain('>Push<')
    expect(html).toContain('>Fold<')
    expect(html).not.toContain('Next hand')
    expect(html).not.toContain('See how it went')
  })

  it('gives away nothing about the answer', () => {
    expect(html).not.toContain('Right')
    expect(html).not.toContain('Wrong')
    expect(html).not.toContain('The chart shoves')
    expect(html).not.toContain('The chart folds')
  })

  it('deals two real cards rather than a hand written out', () => {
    expect(html).toContain('Your hand')
    // A suit symbol only gets on screen if a card was drawn.
    expect(SUITS.some((suit) => html.includes(suit.symbol))).toBe(true)
  })

  it('draws the spot as a table: the pot, the seats and who is still to act', () => {
    expect(html).toContain('Pot')
    expect(html).toContain('>You<')
    expect(html).toContain('to act')
    expect(html).toContain('bb')
    expect(html).toContain('Behind you:')
  })
})
