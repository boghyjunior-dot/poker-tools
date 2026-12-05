import { describe, expect, it } from 'vitest'
import {
  canAfford,
  EMPTY_WALLET,
  EV_SOURCES,
  formatEv,
  isEvSource,
  parseAward,
  parseRate,
  parseWallet,
  quotedAward,
  type EvRate,
} from './ev'

const edgeRate: EvRate = {
  source: 'equity',
  mode: 'edge',
  unit: 1,
  dailyCap: 250,
  minMsPerItem: 1200,
  maxItems: 400,
  enabled: true,
}

const countRate: EvRate = {
  source: 'quiz',
  mode: 'count',
  unit: 1,
  dailyCap: 100,
  minMsPerItem: 1500,
  maxItems: 100,
  enabled: true,
}

const slowEnough = (items: number, rate: EvRate) => items * rate.minMsPerItem

describe('quotedAward', () => {
  it('prices an edge round as big blinds of edge earned', () => {
    // A hundred hands at 10 bb/100 is ten big blinds, so ten EV at unit 1.
    const claim = { source: 'equity' as const, items: 100, edge: 10, playedMs: 120_000 }
    expect(quotedAward(edgeRate, claim)).toBe(10)
  })

  it('scales with the unit, which is the number worth turning first', () => {
    const claim = { source: 'equity' as const, items: 100, edge: 10, playedMs: 120_000 }
    expect(quotedAward({ ...edgeRate, unit: 2.5 }, claim)).toBe(25)
  })

  it('pays nothing for a round with no edge in it', () => {
    const claim = { source: 'equity' as const, items: 50, edge: 0, playedMs: 60_000 }
    expect(quotedAward(edgeRate, claim)).toBe(0)
  })

  it('counts right answers for a count source, not hands', () => {
    const claim = { source: 'quiz' as const, items: 20, correct: 17, playedMs: 30_000 }
    expect(quotedAward(countRate, claim)).toBe(17)
  })

  it('never credits more right answers than questions asked', () => {
    const claim = { source: 'quiz' as const, items: 10, correct: 999, playedMs: 15_000 }
    expect(quotedAward(countRate, claim)).toBe(10)
  })

  it('pays nothing for a round played faster than it could be read', () => {
    const claim = { source: 'quiz' as const, items: 20, correct: 20, playedMs: 500 }
    expect(quotedAward(countRate, claim)).toBe(0)
  })

  it('clamps the item count rather than refusing the round', () => {
    const items = 10_000
    const claim = { source: 'equity' as const, items, edge: 10, playedMs: slowEnough(items, edgeRate) }
    // Clamped to maxItems, so 400 hands at 10 bb/100 is 40 EV, not 1,000.
    expect(quotedAward(edgeRate, claim)).toBe(40)
  })

  it('pays nothing at all from a source that has been switched off', () => {
    const claim = { source: 'equity' as const, items: 100, edge: 10, playedMs: 120_000 }
    expect(quotedAward({ ...edgeRate, enabled: false }, claim)).toBe(0)
  })

  it('ignores a negative claim rather than paying for it', () => {
    const claim = { source: 'equity' as const, items: -5, edge: -10, playedMs: 60_000 }
    expect(quotedAward(edgeRate, claim)).toBe(0)
  })

  it('leaves the daily cap to the server, which is the only side that knows', () => {
    // The page has no idea what the rest of today already paid, so a quote
    // that guessed at the cap would be wrong more often than the plain figure.
    const claim = { source: 'equity' as const, items: 400, edge: 10, playedMs: 480_000 }
    expect(quotedAward({ ...edgeRate, dailyCap: 1 }, claim)).toBe(40)
  })
})

describe('formatEv', () => {
  it('keeps whole numbers whole, the way somebody would say them', () => {
    expect(formatEv(12)).toBe('12')
    expect(formatEv(0)).toBe('0')
  })

  it('keeps two decimals under ten, where the difference matters', () => {
    expect(formatEv(0.4)).toBe('0.40')
    expect(formatEv(0.04)).toBe('0.04')
  })

  it('groups thousands', () => {
    expect(formatEv(12_345)).toBe('12,345')
    expect(formatEv(12_345.6)).toBe('12,345.60')
  })

  it('says zero rather than NaN', () => {
    expect(formatEv(Number.NaN)).toBe('0')
    expect(formatEv(Number.POSITIVE_INFINITY)).toBe('0')
  })
})

describe('parsing what the database sent', () => {
  it('reads a wallet whose numerics arrived as strings', () => {
    expect(parseWallet({ balance: '120.50', lifetime_earned: '300', lifetime_spent: '179.50' }))
      .toEqual({ balance: 120.5, lifetimeEarned: 300, lifetimeSpent: 179.5 })
  })

  it('refuses a wallet with no balance in it', () => {
    expect(parseWallet({ lifetime_earned: '3' })).toBeNull()
    expect(parseWallet(null)).toBeNull()
    expect(parseWallet('120')).toBeNull()
  })

  it('reads a rate, and refuses one with an unknown mode', () => {
    expect(parseRate({ source: 'quiz', mode: 'count', unit: '2' })?.unit).toBe(2)
    expect(parseRate({ source: 'quiz', mode: 'vibes', unit: '2' })).toBeNull()
    expect(parseRate({ source: '', mode: 'count', unit: '2' })).toBeNull()
  })

  it('treats a missing enabled flag as on, since the column has a default', () => {
    expect(parseRate({ source: 'quiz', mode: 'count', unit: '1' })?.enabled).toBe(true)
    expect(parseRate({ source: 'quiz', mode: 'count', unit: '1', enabled: false })?.enabled).toBe(false)
  })

  it('reads an award, and falls back to no reason for an unknown one', () => {
    expect(parseAward({ awarded: '10', balance: '110', reason: 'capped' })).toEqual({
      awarded: 10,
      balance: 110,
      reason: 'capped',
    })
    expect(parseAward({ awarded: '0', balance: '0', reason: 'something new' })?.reason).toBe('')
    expect(parseAward({ awarded: '0' })).toBeNull()
  })
})

describe('the wallet', () => {
  it('starts at nothing, because EV is the thing you are paid for playing', () => {
    expect(EMPTY_WALLET.balance).toBe(0)
    expect(canAfford(EMPTY_WALLET, 1)).toBe(false)
  })

  it('can afford exactly its balance', () => {
    expect(canAfford({ ...EMPTY_WALLET, balance: 10 }, 10)).toBe(true)
    expect(canAfford({ ...EMPTY_WALLET, balance: 10 }, 10.01)).toBe(false)
  })

  it('knows its own sources', () => {
    expect(EV_SOURCES).toContain('quiz')
    expect(isEvSource('quiz')).toBe(true)
    expect(isEvSource('withdraw')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// The promise EV makes, checked against the migration that has to keep it.
// ---------------------------------------------------------------------------

const SQL = Object.values(
  import.meta.glob('../../supabase/migrations/0004_ev.sql', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0] as string

describe('EV cannot be withdrawn', () => {
  it('has a migration to check at all', () => {
    expect(typeof SQL).toBe('string')
    expect(SQL.length).toBeGreaterThan(1000)
  })

  it('grants the browser only the two functions that cannot name a user', () => {
    // Anything taking a uuid could act on somebody else's wallet, so none of
    // it is callable from a page. The two that are read auth.uid() instead.
    const granted = [...SQL.matchAll(/grant execute on function ([^\s(]+)\(([^)]*)\) to ([^;]+);/g)]
    const toClient = granted.filter(([, , , roles]) => /authenticated|anon/.test(roles))
    expect(toClient.length).toBe(2)
    for (const [, name, args] of toClient) {
      expect(name).toMatch(/^public\.ev_(award|wallet)$/)
      expect(args).not.toMatch(/uuid/)
    }
  })

  it('revokes every helper that does take a user', () => {
    for (const fn of ['private.ev_ensure', 'private.ev_paid_today', 'private.ev_take']) {
      expect(SQL).toMatch(new RegExp(`revoke all on function ${fn.replace('.', '\\.')}[^;]*from public, anon, authenticated;`))
    }
  })

  it('lets nobody write a balance directly', () => {
    // Select policies only. A balance the holder could write would not be
    // worth showing anybody.
    const policies = [...SQL.matchAll(/create policy "[^"]+"\s+on public\.(\w+) for (\w+)/g)]
    expect(policies.length).toBeGreaterThanOrEqual(3)
    for (const [, , verb] of policies) expect(verb).toBe('select')
    expect(SQL).not.toMatch(/grant (insert|update|delete)/)
  })

  it('has no function that moves EV between accounts or out of the site', () => {
    // The words themselves appear in the prose that promises none of this
    // exists, so what matters is that nothing is *named* after them.
    const defined = [...SQL.matchAll(/create or replace function ([^s(]+)/g)].map((m) => m[1])
    expect(defined.length).toBeGreaterThanOrEqual(4)
    for (const name of defined) {
      expect(name).not.toMatch(/withdraw|cash_out|transfer|send|gift|convert|payout/i)
    }
    // And that every one of them lives in a namespace we control.
    for (const name of defined) expect(name).toMatch(/^(public|private).ev_/)
  })

  it('keeps a balance from going negative', () => {
    expect(SQL).toMatch(/constraint ev_wallets_balance check \(balance >= 0/)
    // The debit only matches a row that can cover it, so an overdraft cannot
    // be written in the first place.
    expect(SQL).toMatch(/and w\.balance >= v_amount/)
  })
})

// ---------------------------------------------------------------------------
// 0005: the Circuit spends EV.
// ---------------------------------------------------------------------------

const EV_SQL_0004 = SQL

/**
 * The migration with its comment lines taken out.
 *
 * Needed because these checks read text, and a file that explains itself
 * at length will sooner or later explain the very thing being forbidden.
 * 0004's prose says EV cannot be transferred; 0005's says how to repair a
 * balance. Both would otherwise read as the statements they describe.
 */
function statementsOf(sql: string): string {
  return sql
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n')
}

const CIRCUIT_SQL = Object.values(
  import.meta.glob('../../supabase/migrations/0005_circuit_on_ev.sql', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)[0] as string

/**
 * The game is a sink with a capped tap, and these are the properties that
 * make it one. Checked against the migration's text because there is no
 * database in the suite — which is the same reason 0004 is checked this way,
 * and the same limitation: this reads what was written, not what Postgres
 * will do with it. It catches the mistakes worth catching, namely a helper
 * that quietly becomes an API and a second purse growing back.
 */
describe('the Circuit on EV', () => {
  it('has a migration to check at all', () => {
    expect(typeof CIRCUIT_SQL).toBe('string')
    expect(CIRCUIT_SQL.length).toBeGreaterThan(1000)
  })

  it('gives the browser nothing new to call', () => {
    const granted = [...statementsOf(CIRCUIT_SQL).matchAll(/grant execute on function ([\w.]+)\(/g)].map(
      (match) => match[1],
    )
    for (const name of granted) {
      expect(name.startsWith('public.circuit_')).toBe(true)
    }
    expect(granted).not.toContain('private.ev_give')
  })

  /**
   * `ev_give` takes an amount, which is the thing `ev_award` refuses to do.
   * It is safe only for as long as no client can reach it.
   */
  it('keeps the one function that takes an amount away from every client', () => {
    expect(CIRCUIT_SQL).toContain(
      'revoke all on function private.ev_give(uuid, numeric, text, text) from public, anon, authenticated;',
    )
    expect(statementsOf(CIRCUIT_SQL)).not.toMatch(/grant [\w ,]*on function private\.ev_give/)
  })

  it('drops the second way to mint rather than leaving it granted', () => {
    expect(CIRCUIT_SQL).toContain(
      'drop function if exists public.circuit_record(text, integer, numeric, integer);',
    )
  })

  it('leaves the game no purse of its own', () => {
    expect(CIRCUIT_SQL).toContain('alter table public.circuit_players drop column if exists cash;')
  })

  it('spends through the one debit, and writes no balance of its own', () => {
    expect(CIRCUIT_SQL).toContain('perform private.ev_take(')
    const credits = [...statementsOf(CIRCUIT_SQL).matchAll(/update public\.ev_wallets[\s\S]*?where/g)]
    // Exactly one: the one inside `ev_give`.
    expect(credits).toHaveLength(1)
  })

  it('caps the drip, because an idle tap is the one worth farming', () => {
    expect(CIRCUIT_SQL).toContain("private.ev_paid_today(p_user, p_source)")
    expect(CIRCUIT_SQL).toMatch(/v_paid\s*:=\s*least\(v_want, v_room\)/)
  })

  it('moves the clock even when the cap paid nothing', () => {
    const collect = CIRCUIT_SQL.slice(CIRCUIT_SQL.indexOf('function public.circuit_collect'))
    const body = collect.slice(0, collect.indexOf('$$;'))
    expect(body).toContain('last_collected_at = now()')
    // Not inside a branch on what was paid.
    expect(body).not.toMatch(/if v_paid[\s\S]*last_collected_at/)
  })

  it('counts no hands for the drip, so rank cannot be waited for', () => {
    const hands = CIRCUIT_SQL.slice(CIRCUIT_SQL.indexOf('function private.circuit_hands'))
    expect(hands.slice(0, hands.indexOf('$$;'))).toContain("r.mode in ('edge', 'count')")
  })

  /**
   * 0004 used to sweep the Circuit's purse into the wallet. It ran while
   * the game was still spending out of that purse and it left the column
   * full, so this file swept the same money again and the player was paid
   * twice. The sweep belongs here, once, immediately before the drop.
   */
  it('is the only migration that touches the old purse', () => {
    expect(EV_SQL_0004).not.toContain('circuit_players')
    const sweeps = [...CIRCUIT_SQL.matchAll(/from public\.circuit_players p\s*\n\s*where p\.cash > 0/g)]
    expect(sweeps.length).toBeGreaterThan(0)
    const dropAt = CIRCUIT_SQL.indexOf('drop column if exists cash')
    for (const sweep of sweeps) {
      expect(sweep.index).toBeLessThan(dropAt)
    }
  })

  it('still lets nobody write the tables directly', () => {
    expect(statementsOf(CIRCUIT_SQL)).not.toMatch(/grant (insert|update|delete)/)
  })
})
