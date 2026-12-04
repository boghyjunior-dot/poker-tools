/**
 * Class strings the leaderboard forms share.
 *
 * In a file of their own, away from the components that use them, because
 * fast refresh only works on a module that exports nothing but components.
 */

export const INPUT =
  'w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none'

export const BUTTON =
  'inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60'

export const QUIET_BUTTON =
  'inline-flex items-center justify-center rounded-md border border-slate-700 bg-slate-950/60 px-3 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60'
