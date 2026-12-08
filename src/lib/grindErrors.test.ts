import { describe, expect, it } from 'vitest'
import { explainGrindError, GENERIC_GRIND_ERROR } from './grindErrors'

describe('explaining what went wrong with Grind', () => {
  it('recognises a code Postgres has wrapped in its own wording', () => {
    // This is the shape the library actually hands over, not a bare code.
    const thrown = new Error('P0001: not_signed_in')
    expect(explainGrindError(thrown)).toContain('not signed in')
  })

  it('tells somebody the SQL has not been run, which is the likeliest fault', () => {
    expect(explainGrindError(new Error('no_grind_tables'))).toContain('switched on')
  })

  it('separates a build with no project from a project missing the tables', () => {
    const noProject = explainGrindError(new Error('not_configured'))
    const noTables = explainGrindError(new Error('no_grind_tables'))
    expect(noProject).not.toBe(noTables)
  })

  it('says what to do about a full list', () => {
    expect(explainGrindError(new Error('too_many'))).toContain('Delete')
  })

  it('reads a refusal from the database as a session that has run out', () => {
    // Every function in 0006 is granted to signed-in accounts only, so this
    // is what an expired token looks like from the browser. "Check your
    // connection" would send somebody to look at their router.
    const expired = new Error('permission denied for function grind_replace')
    expect(explainGrindError(expired)).toContain('not signed in')
    expect(explainGrindError(new Error('permission denied for table grind_records'))).toContain(
      'not signed in',
    )
  })

  it('still prefers a named code over the permission wording', () => {
    // A project missing the SQL must not be reported as a lapsed session.
    expect(explainGrindError(new Error('no_grind_tables: permission denied'))).toContain(
      'switched on',
    )
  })

  it('falls back rather than relaying a schema-cache sentence', () => {
    const relayed = new Error('JSON object requested, multiple (or no) rows returned')
    expect(explainGrindError(relayed)).toBe(GENERIC_GRIND_ERROR)
  })

  it('survives being handed something that is not an error at all', () => {
    expect(explainGrindError(null)).toBe(GENERIC_GRIND_ERROR)
    expect(explainGrindError(undefined)).toBe(GENERIC_GRIND_ERROR)
    expect(explainGrindError('no_grind_tables')).toContain('switched on')
  })
})
