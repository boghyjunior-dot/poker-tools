/**
 * One translation, shared by everything that talks to the API.
 *
 * A table or a function the API has never heard of does not mean "try
 * again": it means the SQL in `supabase/migrations/` has not been run
 * against this project. That is a different thing to tell somebody, and it
 * is the single most likely thing to be wrong on a fresh project, so every
 * store maps it rather than relaying a schema-cache message.
 *
 * Each store passes the code it wants for that case, because what has not
 * been switched on reads differently depending on what you were trying to
 * do — see `KNOWN_ERRORS` in `challenges.ts`, which turns these into
 * sentences.
 */

export interface ApiError {
  message?: string
  code?: string
}

/**
 * Whether the API is telling us the schema is not there.
 *
 * `42P01` is Postgres for an undefined table and `42883` for an undefined
 * function; the `PGRST` pair are PostgREST failing to find either in its
 * schema cache. The message checks catch the same thing worded differently,
 * and a missing storage bucket is the same situation one layer up.
 */
export function isMissingSchema(error: ApiError): boolean {
  const code = error.code ?? ''
  const message = error.message ?? ''
  return (
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    /could not find the (table|function)/i.test(message) ||
    /bucket not found/i.test(message)
  )
}

/**
 * The error the API handed back, as something throwable.
 *
 * `missingCode` is what to raise when the schema is absent. Everything else
 * keeps its own message, which `explainError` then either recognises or
 * replaces with one generic line.
 */
export function failureWith(error: ApiError, missingCode: string): Error {
  if (isMissingSchema(error)) return new Error(missingCode)
  const message = error.message ?? ''
  return new Error(message === '' ? 'unknown' : message)
}
