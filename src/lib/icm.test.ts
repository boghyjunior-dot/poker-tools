import { describe, expect, it } from 'vitest'
import {
  PAYOUT_STRUCTURES,
  icmEquity,
  icmEquityFor,
  parsePayouts,
  payoutStructure,
  prizePool,
} from './icm'

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

describe('ICM equity', () => {
  it('matches the worked example', () => {
    // Three stacks of 5,000, 3,000 and 2,000 paying 50/30/20, done by hand:
    //   P(A first)  = 5/10
    //   P(A second) = 3/10 x 5/7 + 2/10 x 5/8 = 0.3392857
    //   P(A third)  = 1 - the other two       = 0.1607143
    //   equity      = 25 + 10.178571 + 3.214286
    const equity = icmEquity([5000, 3000, 2000], [50, 30, 20])
    expect(equity[0]).toBeCloseTo(38.392857, 6)
    expect(equity[1]).toBeCloseTo(32.75, 6)
    expect(equity[2]).toBeCloseTo(28.857143, 6)
  })

  it('hands out the whole prize pool and no more', () => {
    // Every chip belongs to somebody and every place is paid to somebody, so
    // if these did not add up the model would be inventing or losing money.
    const cases: [number[], number[]][] = [
      [[5000, 3000, 2000], [50, 30, 20]],
      [[1, 1, 1, 1, 1, 1, 1, 1], [28, 18, 13, 10, 8, 7, 6, 5]],
      [[10000, 500, 400, 300, 200, 100], [32, 21, 15, 12, 11, 9]],
      [[7, 3], [65, 35]],
    ]
    for (const [stacks, payouts] of cases) {
      expect(sum(icmEquity(stacks, payouts)), stacks.join('/')).toBeCloseTo(prizePool(payouts), 6)
    }
  })

  it('pays equal stacks equally', () => {
    const equity = icmEquity([2500, 2500, 2500, 2500], [40, 30, 20, 10])
    for (const share of equity) expect(share).toBeCloseTo(25, 10)
  })

  it('is just chips when only first place pays', () => {
    // Winner takes all is the one structure where a chip is a chip, so it is
    // the check that the place probabilities themselves are right.
    const stacks = [5000, 3000, 1500, 500]
    const equity = icmEquity(stacks, [100])
    const chips = sum(stacks)
    stacks.forEach((stack, player) => {
      expect(equity[player]).toBeCloseTo((stack / chips) * 100, 8)
    })
  })

  it('ranks the stacks the way the chips do', () => {
    const equity = icmEquity([8000, 4000, 2000, 1000], [40, 30, 20, 10])
    for (let i = 1; i < equity.length; i++) {
      expect(equity[i - 1]).toBeGreaterThan(equity[i])
    }
  })

  it('pays less for the second chip than the first', () => {
    // The whole reason the thing exists: with more than one place paid, the
    // prize ladder is flatter than the chip ladder, so doubling a stack buys
    // less than double the equity.
    const short = icmEquityFor([2000, 4000, 4000], [50, 30, 20], 0)
    const doubled = icmEquityFor([4000, 4000, 2000], [50, 30, 20], 0)
    expect(doubled).toBeGreaterThan(short)
    expect(doubled).toBeLessThan(short * 2)
  })

  it('makes chips nearly worthless above a satellite seat', () => {
    // Four seats, four players left, all paying the same: a huge stack and a
    // merely comfortable one are worth the same ticket.
    const payouts = [25, 25, 25, 25]
    const equity = icmEquity([50000, 5000, 5000, 5000], payouts)
    expect(equity[0]).toBeCloseTo(25, 6)
    expect(equity[3]).toBeCloseTo(25, 6)
  })

  it('bends the money towards the short stacks', () => {
    // Four players, three paid. The leader holds 40% of the chips and less
    // than 40% of the money; the short stack holds 10% and more than 10%.
    // That gap is the whole of risk premium: the chips the leader would win
    // are worth less than the chips they would lose.
    const stacks = [4000, 3000, 2000, 1000]
    const equity = icmEquity(stacks, [50, 30, 20])
    const chips = sum(stacks)
    expect(equity[0]).toBeLessThan((stacks[0] / chips) * 100)
    expect(equity[3]).toBeGreaterThan((stacks[3] / chips) * 100)
    expect(sum(equity)).toBeCloseTo(100, 6)
  })

  it('pays a busted stack the place it busted in', () => {
    // Two players left of three, so whoever is out took third and third
    // money. Getting this wrong would make busting free, which is the one
    // thing ICM exists to say it is not.
    const equity = icmEquity([5000, 5000, 0], [50, 30, 20])
    expect(equity[2]).toBeCloseTo(20, 10)
    expect(equity[0]).toBeCloseTo(40, 10)
    expect(equity[1]).toBeCloseTo(40, 10)
    expect(sum(equity)).toBeCloseTo(100, 6)
  })

  it('gives a busted stack nothing when the places below pay nothing', () => {
    // Three paid at a table of four: busting out in fourth is the bubble.
    const equity = icmEquity([5000, 3000, 2000, 0], [50, 30, 20])
    expect(equity[3]).toBe(0)
    expect(sum(equity)).toBeCloseTo(100, 6)
  })

  it('survives a table with no chips on it', () => {
    // Degenerate either way: nobody can be ranked, so the money splits.
    expect(icmEquity([0, 0], [60, 40])).toEqual([50, 50])
    expect(icmEquity([100, 50], [])).toEqual([0, 0])
  })

  it('ignores places the table is too small to finish in', () => {
    // Two players and three prizes: third place does not exist, so the pool
    // in play is 80 and not 100. Handing the leftover 20 to a busted stack
    // would pay for a finish nobody can have.
    const equity = icmEquity([11, 9], [50, 30, 20])
    expect(sum(equity)).toBeCloseTo(80, 9)
    expect(equity[0]).toBeCloseTo(41, 9)
    expect(equity[1]).toBeCloseTo(39, 9)

    const busted = icmEquity([20, 0], [50, 30, 20])
    expect(busted[0]).toBeCloseTo(50, 9)
    expect(busted[1]).toBeCloseTo(30, 9)
  })

  it('pays nobody past the end of the payout list', () => {
    // Two paid at a table of five: the pool is still only the two prizes.
    const equity = icmEquity([3000, 3000, 3000, 3000, 3000], [60, 40])
    expect(sum(equity)).toBeCloseTo(100, 6)
    for (const share of equity) expect(share).toBeCloseTo(20, 6)
  })
})

describe('the payout structures', () => {
  it('all add up to the whole pool', () => {
    for (const structure of PAYOUT_STRUCTURES) {
      expect(prizePool(structure.payouts), structure.id).toBeCloseTo(100, 6)
    }
  })

  it('pay every place at least as much as the one below', () => {
    for (const structure of PAYOUT_STRUCTURES) {
      for (let place = 1; place < structure.payouts.length; place++) {
        expect(structure.payouts[place - 1], `${structure.id} place ${place}`).toBeGreaterThanOrEqual(
          structure.payouts[place],
        )
      }
    }
  })

  it('can be looked up by id', () => {
    expect(payoutStructure('sng-3')?.payouts).toEqual([50, 30, 20])
    expect(payoutStructure('nope')).toBeUndefined()
  })
})

describe('reading a typed payout list', () => {
  it('takes the separators people actually use', () => {
    expect(parsePayouts('50/30/20')).toEqual([50, 30, 20])
    expect(parsePayouts('50 30 20')).toEqual([50, 30, 20])
    expect(parsePayouts('50, 30, 20')).toEqual([50, 30, 20])
    expect(parsePayouts('  40  25 \n 18 17 ')).toEqual([40, 25, 18, 17])
  })

  it('reads a decimal comma as a decimal point', () => {
    expect(parsePayouts('12,5 7,5')).toEqual([12.5, 7.5])
  })

  it('drops anything that is not a prize', () => {
    expect(parsePayouts('')).toEqual([])
    expect(parsePayouts('first second')).toEqual([])
    expect(parsePayouts('50/0/20')).toEqual([50, 20])
  })
})
