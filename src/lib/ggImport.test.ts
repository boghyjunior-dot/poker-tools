import { describe, expect, it } from 'vitest'
import { baseName, findDoubleCharges, planImport, skipCounts, type SourceFile } from './ggImport'
import { parseGgSummary, type GgSummary } from './ggSummary'
import type { Entry } from './tracker'

/**
 * What a folder of summaries does to the log before it is allowed to do it.
 *
 * The log is the one thing in this app nobody can rebuild, so the planner is
 * the part under test rather than the appending: a second import of the same
 * folder must be a no-op, and anything it cannot price must come back named.
 */

function file(name: string, body: string): SourceFile {
  return { name, text: body }
}

const summary = (id: string, name: string, date: string, line = `10th : Hero, $0`) =>
  file(
    `GG - ${id}.txt`,
    `Tournament #${id}, ${name}, Hold'em No Limit
Buy-in: $13+$2+$10
500 Players
Total Prize Pool: $20,000
Tournament started ${date} 21:00:00 
${line}`,
  )

const ids = (index: number) => `fixed-${index}`

describe('a straightforward folder', () => {
  const plan = planImport(
    [summary('1', 'Daily A', '2025/11/01'), summary('2', 'Daily B', '2025/11/02')],
    [],
    ids,
  )

  it('turns every file into a row', () => {
    expect(plan.read).toBe(2)
    expect(plan.entries).toHaveLength(2)
    expect(plan.skipped).toEqual([])
  })

  it('gives each row an id of its own', () => {
    // The log's usual id is a timestamp plus five random characters, which
    // over a couple of thousand rows written in one millisecond collides.
    expect(new Set(plan.entries.map((entry) => entry.id)).size).toBe(2)
  })

  it('puts them oldest first, the way the log is read', () => {
    expect(plan.entries.map((entry) => entry.date)).toEqual(['2025-11-01', '2025-11-02'])
  })
})

describe('importing the same folder twice', () => {
  const files = [summary('1', 'Daily A', '2025/11/01'), summary('2', 'Daily B', '2025/11/02')]
  const first = planImport(files, [], ids)
  const second = planImport(files, first.entries, ids)

  it('adds nothing the second time', () => {
    expect(second.entries).toEqual([])
    expect(second.duplicates).toBe(2)
  })

  it('says why, rather than quietly doing nothing', () => {
    expect(skipCounts(second)).toEqual([{ code: 'duplicate', detail: undefined, count: 2 }])
  })
})

describe('the same tournament twice in one batch', () => {
  it('takes it once', () => {
    const plan = planImport(
      [summary('1', 'Daily A', '2025/11/01'), summary('1', 'Daily A', '2025/11/01')],
      [],
      ids,
    )
    expect(plan.entries).toHaveLength(1)
    expect(plan.duplicates).toBe(1)
  })
})

describe('rows typed by hand', () => {
  it('do not block an import, having no tournament number to match on', () => {
    const typed: Entry = {
      id: 'typed',
      date: '2025-11-01',
      name: 'Daily A',
      site: 'GGPoker',
      buyIn: 23,
      fee: 2,
      cashed: 0,
      bounties: 0,
    }
    const plan = planImport([summary('1', 'Daily A', '2025/11/01')], [typed], ids)
    // A duplicate of this is a judgement call about two rows that look alike,
    // and guessing it would be the importer deleting somebody's result.
    expect(plan.entries).toHaveLength(1)
  })
})

describe('money the log is not kept in', () => {
  const plan = planImport(
    [
      summary('1', 'Daily A', '2025/11/01'),
      file(
        'GG - yuan.txt',
        `Tournament #2, Zodiac Heater ¥110, Hold'em No Limit
Buy-in: ¥51.2+¥8.8+¥50
710 Players
Total Prize Pool: ¥71,852
Tournament started 2025/11/20 16:30:00 
266th : Hero, ¥0`,
      ),
    ],
    [],
    ids,
  )

  it('leaves it out rather than converting it at today’s rate', () => {
    expect(plan.entries).toHaveLength(1)
  })

  it('names the currency, so it can be dealt with', () => {
    expect(plan.skipped[0].code).toBe('currency')
    expect(plan.skipped[0].detail).toBe('¥')
  })

  it('keeps two foreign currencies apart rather than adding them up', () => {
    const foreign = (symbol: string) =>
      `Tournament #9, Zodiac Heater ${symbol}110, Hold'em No Limit
Buy-in: ${symbol}51.2+${symbol}8.8+${symbol}50
710 Players
Total Prize Pool: ${symbol}71,852
Tournament started 2025/11/20 16:30:00 
266th : Hero, ${symbol}0`
    const mixed = planImport(
      [file('yuan.txt', foreign('¥')), file('pounds.txt', foreign('£'))],
      [],
      ids,
    )
    expect(skipCounts(mixed)).toEqual([
      { code: 'currency', detail: '¥', count: 1 },
      { code: 'currency', detail: '£', count: 1 },
    ])
  })
})

describe('what the plan counts up', () => {
  const plan = planImport(
    [
      summary('1', 'Daily A', '2025/11/01'),
      file(
        'GG - 3.txt',
        `Tournament #3, Daily Special $25, Hold'em No Limit
Buy-in: $22.5+$2.5
500 Players
Total Prize Pool: $11,250
Tournament started 2025/11/03 21:00:00 
4th : Hero, $300
You made 1 re-entries and received a total of $300.`,
      ),
      file('notes.txt', 'shopping list'),
    ],
    [],
    ids,
  )

  it('separates the bounty events, whose return cannot be split', () => {
    expect(plan.bountyRows).toBe(1)
  })

  it('separates the rows that cost more than one buy-in', () => {
    expect(plan.reEntryRows).toBe(1)
    const reEntered = plan.entries.find((entry) => entry.tournamentId === '3')
    expect(reEntered?.buyIn).toBe(45)
  })

  it('names the file that was never a summary', () => {
    expect(plan.skipped).toEqual([{ file: 'notes.txt', code: 'not-a-summary' }])
  })
})

describe('a buy-in charged twice across a multi-flight event', () => {
  const read = (source: SourceFile): GgSummary => {
    const parsed = parseGgSummary(source.text)
    if (!parsed.ok) throw new Error(parsed.code)
    return parsed.summary
  }

  const flight = read(
    summary(
      '241601604',
      'The Weekender Bounty Closer, $200K GTD [Last Chance]',
      '2025/11/16',
      `579th : Hero, $12.5
You have advanced to Day2 with 24,278 chips.`,
    ),
  )
  const later = read(
    summary('241601572', 'The Weekender Bounty Closer, $200K GTD [Final Stage]', '2025/11/17'),
  )

  it('strips the bracket to find the event behind a flight', () => {
    expect(baseName('The Weekender Bounty Closer, $200K GTD [Final Stage]')).toBe(
      'The Weekender Bounty Closer, $200K GTD',
    )
  })

  it('pairs the flight that advanced with the stage that followed it', () => {
    // GG reprints the whole buy-in on the final stage although the seat was
    // bought in the flight. Whether that is a second entry or the same one
    // is not in either file, so the pair is reported and neither is altered.
    expect(findDoubleCharges([flight, later])).toEqual([
      {
        flight: 'The Weekender Bounty Closer, $200K GTD [Last Chance]',
        later: 'The Weekender Bounty Closer, $200K GTD [Final Stage]',
        amount: 25,
      },
    ])
  })

  it('leaves a flight alone when the later stage is not in the batch', () => {
    expect(findDoubleCharges([flight])).toEqual([])
  })

  it('does not pair a different event that happens to be close by', () => {
    const other = read(summary('9', 'The Weekender, $250K GTD [Day 1B]', '2025/11/17'))
    expect(findDoubleCharges([flight, other])).toEqual([])
  })

  it('does not pair the same event a fortnight later', () => {
    const nextMonth = read(
      summary('8', 'The Weekender Bounty Closer, $200K GTD [Final Stage]', '2025/12/17'),
    )
    expect(findDoubleCharges([flight, nextMonth])).toEqual([])
  })
})
