/**
 * The calendar day an instant falls on, where the person is.
 *
 * `toISOString().slice(0, 10)` is the obvious way to get a day out of a date
 * and it is wrong everywhere east of Greenwich after midnight: a tournament
 * played at one in the morning in Bucharest, a backup taken then, and a CSV
 * written then all come out stamped yesterday. Poker happens at night, so
 * this is not an edge case here — it is most of the week.
 *
 * An instant is still the right thing to store. This is only for the places
 * where a day is what is meant: what the date box opens on, what a file is
 * called, and which day a result belongs to.
 */
export function localDay(at: Date | string = new Date()): string {
  const when = typeof at === 'string' ? new Date(at) : at
  const safe = Number.isNaN(when.getTime()) ? new Date() : when
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${safe.getFullYear()}-${pad(safe.getMonth() + 1)}-${pad(safe.getDate())}`
}
