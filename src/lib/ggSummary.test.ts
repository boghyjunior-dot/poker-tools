import { describe, expect, it } from 'vitest'
import {
  entryFromSummary,
  parseBuyIn,
  parseGgSummary,
  parseReturn,
  parseTitle,
  summaryNote,
  inLogCurrency,
  LOG_CURRENCY,
  type GgSummary,
} from './ggSummary'

/**
 * Every fixture below is a real file from a GG archive, byte for byte.
 *
 * That is the point of them. A summary parser written against invented text
 * passes on invented text; the shapes that break one are the ticket line, the
 * tournament name with a comma in it, GG's own missing word in "2-entries",
 * and a flight that has no result because it is still playing tomorrow.
 */

const TEMPLATE = `Tournament #238597058, The Weekender Bounty Closer, $200K GTD [Stage 1D], Hold'em No Limit
Buy-in: $13+$2+$10
607 Players
Total Prize Pool: $212,980
Tournament started 2025/11/01 00:00:00 
496th : Hero, 0 chips
You finished the tournament in 496th place.
You received a total of 0 chips.`

const ok = (text: string) => {
  const parsed = parseGgSummary(text)
  if (!parsed.ok) throw new Error(`expected a summary, got ${parsed.code}`)
  return parsed.summary
}

describe('the template file', () => {
  const summary = ok(TEMPLATE)

  it('keeps the tournament number, which is what stops a second import', () => {
    expect(summary.tournamentId).toBe('238597058')
  })

  it('keeps the commas inside the name and drops the game after it', () => {
    expect(summary.name).toBe('The Weekender Bounty Closer, $200K GTD [Stage 1D]')
  })

  it('splits $13+$2+$10 into a $23 seat and $2 of rake', () => {
    // Stake and bounty are both money at risk; only the middle term is GG's.
    expect(summary.buyIn).toBe(23)
    expect(summary.fee).toBe(2)
    expect(summary.bounty).toBe(true)
  })

  it('dates it the day GG started it, not the day the file was named', () => {
    // The file on disk is called GG20251031; the tournament ran past midnight.
    expect(summary.date).toBe('2025-11-01')
  })

  it('reads the finish and the empty hands', () => {
    expect(summary.position).toBe(496)
    expect(summary.cashed).toBe(0)
    expect(summary.ticket).toBe(0)
  })

  it('carries the field and the pool, for anything that wants them later', () => {
    expect(summary.players).toBe(607)
    expect(summary.prizePool).toBe(212_980)
  })
})

describe('the shapes a buy-in comes in', () => {
  it('reads two terms as stake and rake', () => {
    expect(parseBuyIn('$13.8+$1.2')).toEqual({
      buyIn: 13.8,
      fee: 1.2,
      bounty: false,
      currency: '$',
    })
  })

  it('reads three terms as stake, rake and bounty — rake in the middle', () => {
    // 710 players at ¥51.2+¥8.8+¥50 made the ¥71,852 pool GG printed, which
    // is only true if the bounty is in the pool and the rake is the middle.
    expect(parseBuyIn('¥51.2+¥8.8+¥50')).toEqual({
      buyIn: 101.2,
      fee: 8.8,
      bounty: true,
      currency: '¥',
    })
  })

  it('reads a single term as a seat with no rake on it', () => {
    expect(parseBuyIn('$25')).toEqual({ buyIn: 25, fee: 0, bounty: false, currency: '$' })
  })

  it('refuses a line that mixes currencies rather than adding them up', () => {
    expect(parseBuyIn('$13+¥2')).toBeNull()
  })

  it('keeps C$ and T$ apart from dollars', () => {
    expect(parseBuyIn('C$20+C$2')?.currency).toBe('C$')
    expect(parseBuyIn('T$5')?.currency).toBe('T$')
  })
})

describe('what the Hero line says came back', () => {
  it('reads chips as nothing, because chips are not money', () => {
    expect(parseReturn('0 chips')).toEqual({ cashed: 0, ticket: 0 })
    expect(parseReturn('24,278 chips')).toEqual({ cashed: 0, ticket: 0 })
  })

  it('reads a plain cash', () => {
    expect(parseReturn('$32.53')).toEqual({ cashed: 32.53, ticket: 0, currency: '$' })
  })

  it('reads a satellite ticket as a ticket, not a cash', () => {
    expect(parseReturn('$150 Entry')).toEqual({ cashed: 0, ticket: 150, currency: '$' })
  })

  it('reads a ticket and a cash glued together', () => {
    // "$0 Entry$12.5" is a worthless ticket and $12.5 of bounties.
    expect(parseReturn('$0 Entry$12.5')).toEqual({ cashed: 12.5, ticket: 0, currency: '$' })
  })

  it('strips the thousands separator', () => {
    expect(parseReturn('$1,021.2')?.cashed).toBe(1021.2)
  })
})

describe('the names GG writes', () => {
  it('drops the game type after the last comma', () => {
    expect(parseTitle("Tournament #231992386, Daily Special $25, Hold'em No Limit")?.name).toBe(
      'Daily Special $25',
    )
  })

  it('keeps a last comma that is part of the name', () => {
    // Nothing here looks like a game, so nothing is taken off.
    const title = parseTitle('Tournament #1, $15 Satellite to $150 PKG, 5 Tickets')
    expect(title?.name).toBe('$15 Satellite to $150 PKG, 5 Tickets')
  })
})

describe('a flight that is still playing', () => {
  const summary = ok(`Tournament #241601604, The Weekender Bounty Closer, $200K GTD [Last Chance], Hold'em No Limit
Buy-in: $13+$2+$10
3807 Players
Total Prize Pool: $200,000
Tournament started 2025/11/16 21:00:00 
579th : Hero, $0 Entry$12.5
You finished the tournament in 579th place.
You have advanced to Day2 with 24,278 chips.`)

  it('records which day it went through to', () => {
    expect(summary.advancedTo).toBe(2)
  })

  it('still banks the bounties collected on the way', () => {
    expect(summary.cashed).toBe(12.5)
  })

  it('says so in the note, because the final stage reprints this buy-in', () => {
    expect(summaryNote(summary)).toContain('advanced to Day2')
  })
})

describe('re-entries', () => {
  const text = (line: string) => `Tournament #243892692, WSOP Express: $10 Step 3 to Step 4, Hold'em No Limit
Buy-in: $9.2+$0.8
23 Players
Total Prize Pool: $300
Tournament started 2025/11/16 04:57:14 
4th : Hero, $0
You finished the tournament in 4th place.
${line}`

  it('counts them', () => {
    expect(ok(text('You made 1 re-entries and received a total of $0.')).reEntries).toBe(1)
  })

  it('counts them through GG’s own missing word', () => {
    // "You made 2-entries" appears twice in the archive. It means the same.
    expect(ok(text('You made 2-entries and received a total of 0 chips.')).reEntries).toBe(2)
  })

  it('charges the seat once per entry, or a year of them reads cheap', () => {
    const entry = entryFromSummary(
      ok(text('You made 2 re-entries and received a total of $0.')),
      'fixed',
    )
    expect(entry.buyIn).toBe(27.6)
    expect(entry.fee).toBe(2.4)
    expect(entry.notes).toContain('2 re-entries')
  })
})

describe('files that are not results', () => {
  it('turns away something that is not a summary', () => {
    const parsed = parseGgSummary('Hand #123: Hero raises to 200')
    expect(parsed).toEqual({ ok: false, code: 'not-a-summary' })
  })

  it('turns away a summary with no price on it', () => {
    const parsed = parseGgSummary(`Tournament #1, Daily, Hold'em No Limit
Tournament started 2025/11/01 00:00:00`)
    expect(parsed).toEqual({ ok: false, code: 'no-buy-in' })
  })

  it('turns away a summary with no day to file it under', () => {
    const parsed = parseGgSummary(`Tournament #1, Daily, Hold'em No Limit
Buy-in: $5+$0.5`)
    expect(parsed).toEqual({ ok: false, code: 'no-date' })
  })
})

describe('the row it becomes', () => {
  it('lands on GGPoker with the tournament number attached', () => {
    const entry = entryFromSummary(ok(TEMPLATE), 'fixed')
    expect(entry.site).toBe('GGPoker')
    expect(entry.tournamentId).toBe('238597058')
    expect(entry.id).toBe('fixed')
  })

  it('puts a bounty event’s whole return in the bounty column', () => {
    // GG reports one figure for prize and bounty together. Calling it a cash
    // would mark every knockout on the way out as a paid finish.
    const entry = entryFromSummary(
      ok(TEMPLATE.replace('496th : Hero, 0 chips', '496th : Hero, $32.53')),
      'fixed',
    )
    expect(entry.bounties).toBe(32.53)
    expect(entry.cashed).toBe(0)
  })

  it('puts an ordinary tournament’s return in the cash column', () => {
    const entry = entryFromSummary(
      ok(`Tournament #1, Daily Special $25, Hold'em No Limit
Buy-in: $22.5+$2.5
500 Players
Total Prize Pool: $11,250
Tournament started 2025/11/01 00:00:00 
3rd : Hero, $900`),
      'fixed',
    )
    expect(entry.cashed).toBe(900)
    expect(entry.bounties).toBe(0)
  })

  it('counts a ticket as what came back, and names it in the note', () => {
    const entry = entryFromSummary(
      ok(`Tournament #243499814, $15 Satellite to $150 EXPRESS $30K Paradise PKG, 5 Tickets, Hold'em No Limit
Buy-in: $13.8+$1.2
74 Players
Total Prize Pool: $1,021.2
Tournament started 2025/11/16 04:30:00 
3rd : Hero, $150 Entry`),
      'fixed',
    )
    expect(entry.cashed).toBe(150)
    expect(entry.notes).toContain('ticket')
  })

  it('leaves the note off a row with nothing to explain', () => {
    const entry = entryFromSummary(
      ok(`Tournament #1, Daily Special $25, Hold'em No Limit
Buy-in: $22.5+$2.5
500 Players
Total Prize Pool: $11,250
Tournament started 2025/11/01 00:00:00 
300th : Hero, $0`),
      'fixed',
    )
    expect(entry.notes).toBeUndefined()
  })
})

describe('counting a tournament in the log’s currency', () => {
  const yuan = `Tournament #77, Zodiac Heater ¥110, Hold'em No Limit
Buy-in: ¥51.2+¥8.8+¥50
710 Players
Total Prize Pool: ¥71,852
Tournament started 2025/11/20 16:30:00
3rd : Hero, ¥2000`

  const read = (text: string): GgSummary => {
    const parsed = parseGgSummary(text)
    if (!parsed.ok) throw new Error(`unreadable: ${parsed.code}`)
    return parsed.summary
  }

  it('leaves a row that is already in the log’s currency exactly as it was', () => {
    const dollars = read(yuan.replace(/¥/g, '$'))
    expect(inLogCurrency(dollars, 10)).toBe(dollars)
  })

  it('moves every money field at once', () => {
    // Ten to the dollar, so the arithmetic is readable rather than inferred.
    const converted = inLogCurrency(read(yuan), 10)
    expect(converted).not.toBeNull()
    expect(converted?.buyIn).toBe(10.12)
    expect(converted?.fee).toBe(0.88)
    expect(converted?.prizePool).toBe(7185.2)
    expect(converted?.cashed).toBe(200)
    expect(converted?.currency).toBe(LOG_CURRENCY)
  })

  it('leaves the counts alone — they were never money', () => {
    const before = read(yuan)
    const after = inLogCurrency(before, 10)
    expect(after?.players).toBe(before.players)
    expect(after?.position).toBe(before.position)
    expect(after?.tournamentId).toBe(before.tournamentId)
    expect(after?.bounty).toBe(before.bounty)
  })

  it('records what it came from, so the rate is not lost', () => {
    expect(inLogCurrency(read(yuan), 6.6832)?.converted).toEqual({
      from: '¥',
      perUsd: 6.6832,
      buyIn: 101.2,
    })
  })

  it('writes the rate into the row’s note', () => {
    const converted = inLogCurrency(read(yuan), 6.6832)
    expect(converted).not.toBeNull()
    const note = summaryNote(converted as GgSummary)
    expect(note).toContain('converted from ¥101.2 at 6.6832 per $')
  })

  it('refuses a rate it cannot divide by, rather than keeping the yuan figures', () => {
    // The dangerous outcome is a ¥110 buy-in landing in the log as $110, so
    // every unusable rate has to be a refusal and not a pass-through.
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(inLogCurrency(read(yuan), bad), String(bad)).toBeNull()
    }
  })
})
