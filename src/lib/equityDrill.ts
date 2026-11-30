/**
 * The one question the calculator exists to answer, asked back at you.
 *
 * Reading an equity off a tool teaches you the tool. Guessing first and then
 * being told teaches you the spot — and the gap between "that looks like a
 * call" and 38% is where the money is. So a drill is a hand, a range and a
 * price, and the only thing to say is whether you have enough.
 *
 * Nothing here stores an answer. Each spot is solved by the same engine the
 * rest of the page uses, so a drill cannot come to disagree with the
 * calculator sitting next to it, and nobody has to keep a table of
 * hand-worked percentages true.
 */

import { calculateEquity, marginOfErrorForEquity } from './equity'
import { requiredEquityPct } from './equityBounty'
import { EQUITY_PRESET_RANGES, parsePredefinedRange } from './predefinedRanges'
import type { RangeCellStates } from './equityRange'
import { RANKS, type BoardCard, type RankIndex, type SuitId } from '../types/poker'

export interface DrillSpot {
  id: string
  /** Hero's cards, written the way everyone writes them: 'As', 'Kd'. */
  hand: [string, string]
  /** The villain's range, by preset id, so the drill shows a range you know. */
  villain: string
  /** What is already in the middle when it is on you. */
  pot: number
  /** What calling costs. */
  call: number
  /** The story, in one line. */
  blurb: string
}

const SUITS: SuitId[] = ['s', 'h', 'd', 'c']

/** "As" to a card. Null for anything that is not one, rather than a guess. */
export function parseCardToken(token: string): BoardCard | null {
  const text = token.trim()
  if (text.length !== 2) return null
  const rank = RANKS.indexOf(text[0].toUpperCase() as (typeof RANKS)[number])
  const suit = text[1].toLowerCase() as SuitId
  if (rank < 0 || !SUITS.includes(suit)) return null
  return { rank: rank as RankIndex, suit }
}

/** Ordinary pot odds: what you put in over what the pot pays once you have. */
export function requiredEquityFor(spot: DrillSpot): number {
  return requiredEquityPct(spot.call, spot.pot + spot.call)
}

/** The price said the way it gets said out loud. */
export function priceOf(spot: DrillSpot): string {
  if (spot.call <= 0) return '—'
  return `${(spot.pot / spot.call).toFixed(1)} : 1`
}

export function villainRangeOf(spot: DrillSpot): {
  label: string
  description: string
  cellStates: RangeCellStates
} | null {
  const preset = EQUITY_PRESET_RANGES.find((item) => item.id === spot.villain)
  if (!preset) return null
  return {
    label: preset.label,
    description: preset.description,
    cellStates: parsePredefinedRange(preset) as RangeCellStates,
  }
}

export interface DrillSolution {
  /** Hero's share of the pot at showdown. */
  equity: number
  /** Sampling error on that, at 95%. */
  margin: number
  /** What the price demands. */
  needed: number
  /** Whether the equity clears it. */
  enough: boolean
  /** True when the sample cannot tell the two apart. */
  tooClose: boolean
  iterations: number
}

/**
 * Work a drill out.
 *
 * `tooClose` matters more here than anywhere else on the page: a question
 * whose answer is inside the margin of error is not a question, it is a coin
 * flip being marked right or wrong. The authored spots are checked against
 * this in the tests, so none of them can ship that way.
 */
export function solveDrill(spot: DrillSpot, iterations = 120_000): DrillSolution {
  const villain = villainRangeOf(spot)
  const cards = spot.hand.map(parseCardToken)
  const needed = requiredEquityFor(spot)

  if (!villain || !cards[0] || !cards[1]) {
    return { equity: 0, margin: 0, needed, enough: false, tooClose: true, iterations: 0 }
  }

  const result = calculateEquity(
    [
      { type: 'hand', name: 'You', cards: [cards[0], cards[1]] },
      { type: 'range', name: villain.label, cellStates: villain.cellStates },
    ],
    { iterations },
  )

  const equity = result.players[0].equity
  const margin = marginOfErrorForEquity(equity, result.iterations)
  return {
    equity,
    margin,
    needed,
    enough: equity >= needed,
    tooClose: Math.abs(equity - needed) <= margin,
    iterations: result.iterations,
  }
}

/**
 * A round drawn from the pool, without repeats.
 *
 * The pool is a hundred spots and nobody answers a hundred questions in a
 * sitting. Walking it in order would mean the same opening ten every time
 * and the rest never — so a round is a sample of it, and starting again
 * deals a different one.
 *
 * Takes its randomness as an argument so a test can hand it a seed and get
 * the same round twice.
 */
export function dealRound(
  spots: readonly DrillSpot[],
  size = 10,
  random: () => number = Math.random,
): DrillSpot[] {
  const pool = [...spots]
  const take = Math.max(0, Math.min(Math.floor(size), pool.length))
  // Fisher-Yates, stopped as soon as the round is full: there is no reason to
  // shuffle the ninety cards that are not being dealt.
  for (let i = 0; i < take; i++) {
    const j = i + Math.floor(random() * (pool.length - i))
    const held = pool[i]
    pool[i] = pool[j]
    pool[j] = held
  }
  return pool.slice(0, take)
}

/**
 * A hundred spots, every one of them close.
 *
 * The first ten are wrong-footing by hand: KQs and ATo look like calls and
 * are folds; 76s, A5s and deuces look like folds and are calls. A drill
 * where the pretty hand is always the answer teaches you to read the cards
 * instead of the price, which is the habit this is meant to break.
 *
 * The ninety after them were searched for rather than written. Every one
 * sits between three and seven points from its break-even number — close
 * enough that you cannot eyeball it, far enough that the simulation can
 * still tell you which side it falls on, which is the band the suite holds
 * them to. Half are calls and half are folds, so the answer cannot be
 * guessed from the shape of the question, and the price was derived from
 * the equity rather than the other way round: a spot exists because it is
 * close, not because the numbers were round.
 */
export const DRILL_SPOTS: DrillSpot[] = [
  {
    id: 'd1',
    hand: ['Ac', 'Kd'],
    villain: 'top-20',
    pot: 3000,
    call: 2000,
    blurb: 'A 20% range jams and you have the best offsuit hand there is.',
  },
  {
    id: 'd2',
    hand: ['8h', '8s'],
    villain: 'prem-qq-ako',
    pot: 1200,
    call: 1000,
    blurb: 'Middling pair against the tightest range on the list.',
  },
  {
    id: 'd3',
    hand: ['Ad', '5d'],
    villain: 'prem-66-ats',
    pot: 4000,
    call: 1500,
    blurb: 'The wheel ace, suited, getting a decent price.',
  },
  {
    id: 'd4',
    hand: ['Kh', 'Qh'],
    villain: 'prem-tt-aqo',
    pot: 2200,
    call: 2000,
    blurb: 'Suited broadway into a range built on the hands that dominate it.',
  },
  {
    id: 'd5',
    hand: ['7s', '6s'],
    villain: 'top-10',
    pot: 5000,
    call: 1200,
    blurb: 'A suited connector at a good price against a tight jam.',
  },
  {
    id: 'd6',
    hand: ['Jc', 'Jh'],
    villain: 'prem-sb-vs-bu',
    pot: 2000,
    call: 1600,
    blurb: 'Jacks against the wide range a small blind defends with.',
  },
  {
    id: 'd7',
    hand: ['Ah', 'Ts'],
    villain: 'prem-88-ajs',
    pot: 1800,
    call: 1500,
    blurb: 'Ace-ten offsuit, and most of what calls has it beaten.',
  },
  {
    id: 'd8',
    hand: ['2c', '2d'],
    villain: 'top-50',
    pot: 2600,
    call: 1400,
    blurb: 'The worst pair there is, against half the deck.',
  },
  {
    id: 'd9',
    hand: ['Qd', 'Jd'],
    villain: 'resteal-bb-icm',
    pot: 3400,
    call: 1600,
    blurb: 'Queen-jack suited against a polarised ICM resteal.',
  },
  {
    id: 'd10',
    hand: ['As', '9c'],
    villain: 'prem-co-vs-hj-mp',
    pot: 2400,
    call: 2000,
    blurb: 'Ace-nine offsuit, laid a short price by a cutoff continuing range.',
  },
  {
    id: 'd11',
    hand: ['2h', '2d'],
    villain: 'prem-99-aqo',
    pot: 4400,
    call: 1800,
    blurb: 'Deuces, and better than two to one against a range of overpairs.',
  },
  {
    id: 'd12',
    hand: ['2h', '2d'],
    villain: 'prem-sb-vs-open-covering',
    pot: 1900,
    call: 1000,
    blurb: 'The worst pair in the deck, against a small blind who has you covered.',
  },
  {
    id: 'd13',
    hand: ['3s', '3h'],
    villain: 'top-20',
    pot: 3100,
    call: 1800,
    blurb: 'Threes into a fifth of the deck, at not quite two to one.',
  },
  {
    id: 'd14',
    hand: ['3s', '3h'],
    villain: 'top-30',
    pot: 1100,
    call: 1200,
    blurb: 'Threes again, this time paying more than is already out there.',
  },
  {
    id: 'd15',
    hand: ['4d', '3d'],
    villain: 'top-20',
    pot: 4700,
    call: 2000,
    blurb: 'Four-three suited, which is nothing, at a price that is something.',
  },
  {
    id: 'd16',
    hand: ['4d', '3d'],
    villain: 'top-60',
    pot: 3900,
    call: 3000,
    blurb: 'The same hand against a far wider jam, for a far worse price.',
  },
  {
    id: 'd17',
    hand: ['4c', '4s'],
    villain: 'prem-co-vs-hj-mp',
    pot: 3200,
    call: 2500,
    blurb: 'Fours against a cutoff continuing, at about five to four.',
  },
  {
    id: 'd18',
    hand: ['4c', '4s'],
    villain: 'top-25',
    pot: 2300,
    call: 2400,
    blurb: 'Fours, and you have to put in more than the pot is paying.',
  },
  {
    id: 'd19',
    hand: ['5c', '3c'],
    villain: 'prem-66-ats',
    pot: 1500,
    call: 800,
    blurb: 'Five-three suited against pairs and the big aces.',
  },
  {
    id: 'd20',
    hand: ['5c', '3c'],
    villain: 'prem-sb-vs-open-covering',
    pot: 10300,
    call: 4000,
    blurb: 'The same five-three, this time with ten thousand already in the middle.',
  },
  {
    id: 'd21',
    hand: ['5h', '4h'],
    villain: 'prem-jj-ako',
    pot: 2000,
    call: 1000,
    blurb: 'A suited connector into the top of somebody else’s range.',
  },
  {
    id: 'd22',
    hand: ['6d', '4d'],
    villain: 'prem-99-aqo',
    pot: 11500,
    call: 4000,
    blurb: 'Six-four suited, with the pot at nearly three times the call.',
  },
  {
    id: 'd23',
    hand: ['6d', '4d'],
    villain: 'prem-tt-aqo',
    pot: 2100,
    call: 1200,
    blurb: 'Six-four suited again, and now the pot has stopped paying for it.',
  },
  {
    id: 'd24',
    hand: ['6s', '5s'],
    villain: 'top-10',
    pot: 2800,
    call: 1800,
    blurb: 'Six-five suited against the tenth of the deck that jams.',
  },
  {
    id: 'd25',
    hand: ['6s', '5s'],
    villain: 'top-25',
    pot: 2400,
    call: 1800,
    blurb: 'Wider range, worse price. The two do not cancel out.',
  },
  {
    id: 'd26',
    hand: ['6h', '6d'],
    villain: 'top-25',
    pot: 2400,
    call: 2000,
    blurb: 'Sixes against a quarter of the deck, laying a little over the pot.',
  },
  {
    id: 'd27',
    hand: ['6h', '6d'],
    villain: 'top-60',
    pot: 1500,
    call: 1800,
    blurb: 'Sixes beat most of a 60% range, and you are paying for the privilege.',
  },
  {
    id: 'd28',
    hand: ['7s', '2d'],
    villain: 'top-30',
    pot: 2500,
    call: 1200,
    blurb: 'Seven-deuce offsuit. The price is not the joke here.',
  },
  {
    id: 'd29',
    hand: ['7s', '2d'],
    villain: 'top-90',
    pot: 11000,
    call: 4000,
    blurb: 'Seven-deuce offsuit, eleven thousand in the pot, and almost any two against you.',
  },
  {
    id: 'd30',
    hand: ['7h', '5h'],
    villain: 'prem-66-ats',
    pot: 3500,
    call: 1800,
    blurb: 'Seven-five suited into a premium range at just under two to one.',
  },
  {
    id: 'd31',
    hand: ['7h', '5h'],
    villain: 'top-50',
    pot: 3200,
    call: 1800,
    blurb: 'The same hand against half the deck, which makes it a different hand.',
  },
  {
    id: 'd32',
    hand: ['7c', '6c'],
    villain: 'top-15',
    pot: 3500,
    call: 2400,
    blurb: 'Seven-six suited: the hand everybody talks themselves into.',
  },
  {
    id: 'd33',
    hand: ['7c', '6c'],
    villain: 'top-90',
    pot: 2000,
    call: 1200,
    blurb: 'Seven-six suited against a range that is very nearly everything.',
  },
  {
    id: 'd34',
    hand: ['7s', '7h'],
    villain: 'prem-sb-vs-bu',
    pot: 2000,
    call: 2000,
    blurb: 'Sevens at exactly even money against a small blind defending.',
  },
  {
    id: 'd35',
    hand: ['8c', '5s'],
    villain: 'top-15',
    pot: 7500,
    call: 2400,
    blurb: 'Eight-five offsuit. Read the pot before you throw it away.',
  },
  {
    id: 'd36',
    hand: ['8c', '5s'],
    villain: 'top-30',
    pot: 4300,
    call: 2500,
    blurb: 'Eight-five offsuit, and this time the pot is not big enough.',
  },
  {
    id: 'd37',
    hand: ['8s', '6s'],
    villain: 'top-80',
    pot: 900,
    call: 800,
    blurb: 'Eight-six suited against almost anything, at almost even money.',
  },
  {
    id: 'd38',
    hand: ['8d', '7d'],
    villain: 'prem-77-ajo',
    pot: 3200,
    call: 1200,
    blurb: 'Eight-seven suited, getting better than two and a half to one.',
  },
  {
    id: 'd39',
    hand: ['8d', '7d'],
    villain: 'top-90',
    pot: 2800,
    call: 2000,
    blurb: 'Eight-seven suited, a wide range, and a price that only just works.',
  },
  {
    id: 'd40',
    hand: ['8c', '8s'],
    villain: 'prem-qq-ako',
    pot: 2100,
    call: 1000,
    blurb: 'Eights against the tightest range on the list, at two to one.',
  },
  {
    id: 'd41',
    hand: ['8c', '8s'],
    villain: 'top-10',
    pot: 4200,
    call: 4000,
    blurb: 'Eights against a 10% jam, paying very nearly the whole pot.',
  },
  {
    id: 'd42',
    hand: ['9d', '6c'],
    villain: 'prem-co-vs-hj-mp',
    pot: 3800,
    call: 2000,
    blurb: 'Nine-six offsuit against a cutoff that is continuing for a reason.',
  },
  {
    id: 'd43',
    hand: ['9d', '6c'],
    villain: 'prem-jj-ako',
    pot: 11800,
    call: 3000,
    blurb: 'Nine-six offsuit against jacks and better, with four to one in front of you.',
  },
  {
    id: 'd44',
    hand: ['9c', '7c'],
    villain: 'prem-66-ats',
    pot: 4000,
    call: 2500,
    blurb: 'Nine-seven suited into pairs and aces at under two to one.',
  },
  {
    id: 'd45',
    hand: ['9c', '7c'],
    villain: 'top-10',
    pot: 3700,
    call: 1600,
    blurb: 'Nine-seven suited against a tight jam, but the pot is laying it.',
  },
  {
    id: 'd46',
    hand: ['9h', '8h'],
    villain: 'top-15',
    pot: 3300,
    call: 1500,
    blurb: 'Nine-eight suited at better than two to one against a 15% shove.',
  },
  {
    id: 'd47',
    hand: ['9h', '8h'],
    villain: 'top-80',
    pot: 2000,
    call: 1500,
    blurb: 'Nine-eight suited against a range that has given up being selective.',
  },
  {
    id: 'd48',
    hand: ['9d', '9c'],
    villain: 'prem-tt-aqo',
    pot: 2100,
    call: 1600,
    blurb: 'Nines against a range in which every pair has them beaten.',
  },
  {
    id: 'd49',
    hand: ['Ah', '2h'],
    villain: 'top-25',
    pot: 2900,
    call: 2000,
    blurb: 'The wheel ace, suited, against a quarter of the deck.',
  },
  {
    id: 'd50',
    hand: ['Ah', '2h'],
    villain: 'prem-tt-aqo',
    pot: 5200,
    call: 1800,
    blurb: 'Ace-deuce suited at nearly three to one against tens and better.',
  },
  {
    id: 'd51',
    hand: ['As', '4s'],
    villain: 'prem-77-ajo',
    pot: 7200,
    call: 4000,
    blurb: 'Ace-four suited, and a big pot that still does not cover it.',
  },
  {
    id: 'd52',
    hand: ['As', '4s'],
    villain: 'top-80',
    pot: 3600,
    call: 4000,
    blurb: 'Ace-four suited against almost any two, laying more than the pot.',
  },
  {
    id: 'd53',
    hand: ['As', '5h'],
    villain: 'top-40',
    pot: 900,
    call: 1000,
    blurb: 'The wheel ace unsuited, paying more than is out there.',
  },
  {
    id: 'd54',
    hand: ['As', '5h'],
    villain: 'top-70',
    pot: 3600,
    call: 3500,
    blurb: 'Ace-five offsuit against a 70% jam, at about even money.',
  },
  {
    id: 'd55',
    hand: ['Ac', '5c'],
    villain: 'prem-66-ats',
    pot: 2700,
    call: 1600,
    blurb: 'Ace-five suited into a range built on the aces that dominate it.',
  },
  {
    id: 'd56',
    hand: ['Ac', '5c'],
    villain: 'prem-co-vs-hj-mp',
    pot: 1600,
    call: 1200,
    blurb: 'Ace-five suited, a cutoff continuing, and a short price.',
  },
  {
    id: 'd57',
    hand: ['Ah', '7c'],
    villain: 'prem-sb-vs-bu',
    pot: 5900,
    call: 3500,
    blurb: 'Ace-seven offsuit against a blind defence, just about priced in.',
  },
  {
    id: 'd58',
    hand: ['Ah', '7c'],
    villain: 'top-50',
    pot: 4000,
    call: 3500,
    blurb: 'Ace-seven offsuit beats half the deck — barely, and barely is enough.',
  },
  {
    id: 'd59',
    hand: ['Ad', '7d'],
    villain: 'prem-sb-vs-bu',
    pot: 4000,
    call: 2400,
    blurb: 'Ace-seven suited against a small blind who defends wide.',
  },
  {
    id: 'd60',
    hand: ['Ad', '7d'],
    villain: 'prem-tt-aqo',
    pot: 5300,
    call: 1800,
    blurb: 'Ace-seven suited at three to one against a premium range.',
  },
  {
    id: 'd61',
    hand: ['As', '8d'],
    villain: 'prem-88-ajs',
    pot: 2100,
    call: 1000,
    blurb: 'Ace-eight offsuit into a range that has it dominated or beaten.',
  },
  {
    id: 'd62',
    hand: ['Ah', '8h'],
    villain: 'prem-88-ajs',
    pot: 6800,
    call: 3500,
    blurb: 'Ace-eight suited: same problem, bigger pot, still short.',
  },
  {
    id: 'd63',
    hand: ['Ac', '9s'],
    villain: 'prem-qq-ako',
    pot: 2700,
    call: 1200,
    blurb: 'Ace-nine offsuit against queens, kings, aces and ace-king.',
  },
  {
    id: 'd64',
    hand: ['Ac', '9s'],
    villain: 'top-50',
    pot: 2500,
    call: 2500,
    blurb: 'Ace-nine offsuit at even money against half the deck.',
  },
  {
    id: 'd65',
    hand: ['As', '9s'],
    villain: 'prem-sb-vs-open-covering',
    pot: 4000,
    call: 3500,
    blurb: 'Ace-nine suited looks fine until you read what it is paying.',
  },
  {
    id: 'd66',
    hand: ['Ah', 'Jd'],
    villain: 'prem-sb-vs-open-covering',
    pot: 1500,
    call: 1600,
    blurb: 'Ace-jack offsuit, and you are laying odds to a stack that covers you.',
  },
  {
    id: 'd67',
    hand: ['Ad', 'Jd'],
    villain: 'prem-77-ajo',
    pot: 1000,
    call: 800,
    blurb: 'Ace-jack suited at a short price against a range that contains it.',
  },
  {
    id: 'd68',
    hand: ['Ad', 'Jd'],
    villain: 'prem-88-ajs',
    pot: 5400,
    call: 2400,
    blurb: 'Ace-jack suited again, same shape of range, a much better price.',
  },
  {
    id: 'd69',
    hand: ['Ad', 'Tc'],
    villain: 'prem-co-vs-hj-mp',
    pot: 4400,
    call: 2500,
    blurb: 'Ace-ten offsuit against a cutoff, at a little under two to one.',
  },
  {
    id: 'd70',
    hand: ['Ad', 'Tc'],
    villain: 'prem-qq-ako',
    pot: 6300,
    call: 2500,
    blurb: 'Ace-ten offsuit against the top of the deck, even at two and a half to one.',
  },
  {
    id: 'd71',
    hand: ['Ac', 'Tc'],
    villain: 'prem-77-ajo',
    pot: 2800,
    call: 1800,
    blurb: 'Ace-ten suited into a premium range, paying over half the pot.',
  },
  {
    id: 'd72',
    hand: ['Ac', 'Tc'],
    villain: 'top-10',
    pot: 5800,
    call: 3500,
    blurb: 'Ace-ten suited against a tight jam, with the pot doing the work.',
  },
  {
    id: 'd73',
    hand: ['Js', '8h'],
    villain: 'full-range',
    pot: 2700,
    call: 2500,
    blurb: 'Jack-eight offsuit against any two cards, at about even money.',
  },
  {
    id: 'd74',
    hand: ['Js', '8h'],
    villain: 'prem-tt-aqo',
    pot: 7100,
    call: 3500,
    blurb: 'Jack-eight offsuit against tens and better, and not close enough.',
  },
  {
    id: 'd75',
    hand: ['Jh', '9h'],
    villain: 'top-25',
    pot: 3400,
    call: 3000,
    blurb: 'Jack-nine suited, paying nearly the pot against a 25% range.',
  },
  {
    id: 'd76',
    hand: ['Jh', '9h'],
    villain: 'top-60',
    pot: 1300,
    call: 1500,
    blurb: 'Jack-nine suited against a wide jam, and laying odds to see it.',
  },
  {
    id: 'd77',
    hand: ['Js', 'Jh'],
    villain: 'prem-88-ajs',
    pot: 2700,
    call: 2400,
    blurb: 'Jacks against eights and better, at a shade over even money.',
  },
  {
    id: 'd78',
    hand: ['Jc', 'Ts'],
    villain: 'top-20',
    pot: 1300,
    call: 1000,
    blurb: 'Jack-ten offsuit into a fifth of the deck.',
  },
  {
    id: 'd79',
    hand: ['Jc', 'Ts'],
    villain: 'top-90',
    pot: 1200,
    call: 1200,
    blurb: 'Jack-ten offsuit at even money against very nearly anything.',
  },
  {
    id: 'd80',
    hand: ['Ks', '5d'],
    villain: 'prem-88-ajs',
    pot: 1800,
    call: 800,
    blurb: 'King-five offsuit, dominated by most of what is jamming.',
  },
  {
    id: 'd81',
    hand: ['Ks', '5d'],
    villain: 'top-40',
    pot: 2800,
    call: 1500,
    blurb: 'King-five offsuit against a 40% jam, getting most of two to one.',
  },
  {
    id: 'd82',
    hand: ['Kh', 'Jc'],
    villain: 'resteal-bb-icm',
    pot: 4500,
    call: 4000,
    blurb: 'King-jack offsuit against a polarised ICM resteal.',
  },
  {
    id: 'd83',
    hand: ['Ks', 'Qd'],
    villain: 'top-20',
    pot: 2200,
    call: 1600,
    blurb: 'King-queen offsuit against a tight range, barely priced in.',
  },
  {
    id: 'd84',
    hand: ['Ks', 'Qd'],
    villain: 'top-60',
    pot: 3400,
    call: 3500,
    blurb: 'King-queen offsuit against a wide one, laying a little over the pot.',
  },
  {
    id: 'd85',
    hand: ['Kh', 'Qh'],
    villain: 'prem-jj-ako',
    pot: 2200,
    call: 1200,
    blurb: 'King-queen suited into jacks, queens, kings, aces and ace-king.',
  },
  {
    id: 'd86',
    hand: ['Kh', 'Qh'],
    villain: 'prem-sb-vs-open-covering',
    pot: 1200,
    call: 1200,
    blurb: 'King-queen suited at even money, which sounds better than it is.',
  },
  {
    id: 'd87',
    hand: ['Ks', 'Th'],
    villain: 'prem-66-ats',
    pot: 6300,
    call: 4000,
    blurb: 'King-ten offsuit, and a big pot that does not close the gap.',
  },
  {
    id: 'd88',
    hand: ['Ks', 'Th'],
    villain: 'top-30',
    pot: 1300,
    call: 1000,
    blurb: 'King-ten offsuit against 30%, a shade the right side of the price.',
  },
  {
    id: 'd89',
    hand: ['Qh', '7c'],
    villain: 'prem-sb-vs-bu',
    pot: 5800,
    call: 3500,
    blurb: 'Queen-seven offsuit against a blind defending wide. Not wide enough.',
  },
  {
    id: 'd90',
    hand: ['Qh', '7c'],
    villain: 'top-50',
    pot: 900,
    call: 800,
    blurb: 'Queen-seven offsuit at about even money against half the deck.',
  },
  {
    id: 'd91',
    hand: ['Qc', '9c'],
    villain: 'top-15',
    pot: 5000,
    call: 3500,
    blurb: 'Queen-nine suited into a 15% jam, paying over half the pot.',
  },
  {
    id: 'd92',
    hand: ['Qc', '9c'],
    villain: 'top-20',
    pot: 2700,
    call: 2000,
    blurb: 'Queen-nine suited, a slightly wider range, and still short.',
  },
  {
    id: 'd93',
    hand: ['Qh', 'Jh'],
    villain: 'top-15',
    pot: 3300,
    call: 1800,
    blurb: 'Queen-jack suited against a tight shove, at nearly two to one.',
  },
  {
    id: 'd94',
    hand: ['Qh', 'Jh'],
    villain: 'top-40',
    pot: 2000,
    call: 1500,
    blurb: 'Queen-jack suited against 40%, paying three quarters of the pot.',
  },
  {
    id: 'd95',
    hand: ['Qd', 'Tc'],
    villain: 'top-60',
    pot: 1300,
    call: 1500,
    blurb: 'Queen-ten offsuit against a wide range, laying odds to get there.',
  },
  {
    id: 'd96',
    hand: ['Qd', 'Td'],
    villain: 'prem-sb-vs-bu',
    pot: 2300,
    call: 2000,
    blurb: 'Queen-ten suited against a small blind, the wrong side of the price.',
  },
  {
    id: 'd97',
    hand: ['Qd', 'Td'],
    villain: 'resteal-bb-icm',
    pot: 3600,
    call: 2400,
    blurb: 'Queen-ten suited against a resteal that has thrown away its big pairs.',
  },
  {
    id: 'd98',
    hand: ['Th', '7d'],
    villain: 'prem-qq-ako',
    pot: 6500,
    call: 1500,
    blurb: 'Ten-seven offsuit against the tightest range there is, at better than four to one.',
  },
  {
    id: 'd99',
    hand: ['Th', '7d'],
    villain: 'top-70',
    pot: 3200,
    call: 1800,
    blurb: 'Ten-seven offsuit against a 70% jam, at under two to one.',
  },
  {
    id: 'd100',
    hand: ['Td', 'Tc'],
    villain: 'prem-88-ajs',
    pot: 1000,
    call: 800,
    blurb: 'Tens against eights and better, at five to four.',
  },
]
