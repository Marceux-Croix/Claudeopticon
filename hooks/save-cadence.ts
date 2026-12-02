/**
 * How often the store is written. The store is one JSON file every session shares, and each write rewrites all
 * of it: a save of every change (each model request, each refresh of a working agent) was dozens of rewrites a minute.
 * The saves now run at most every SAVE_EVERY_MS, and a flush (a turn's end, the session's end) runs them at once.
 */

import type { EngineInterface } from 'claude-code'
import { elapsedSince } from './clock-elapsed'
import { inTime } from './time-limit'

/** The least time between two saves, unless a flush asks for one. */
export const SAVE_EVERY_MS = 20_000

/** When the saves last ran; undefined before the first, which runs at once. */
let lastSaveAt: number | undefined

/** The store writes still out, so a flush can wait for them. */
const inFlight = new Set<Promise<unknown>>()

/**
 * Whether the saves run now, at `time`: the first one, a flush, or SAVE_EVERY_MS after the last. Timed with
 * elapsedSince, so a clock set back starts the wait over and never holds the saves for its length.
 */
export function isSaveDue(time: number, isFlush: boolean): boolean {
  const since = lastSaveAt === undefined ? undefined : elapsedSince(lastSaveAt, time)
  if (!isFlush && since !== undefined && since.ms < SAVE_EVERY_MS) {
    lastSaveAt = since.from

    return false
  }
  lastSaveAt = time

  return true
}

/** Holds `write` until it settles, so `settledWrites` waits for it. */
export function trackWrite<T>(write: Promise<T>): Promise<T> {
  inFlight.add(write)
  void write.then(
    () => inFlight.delete(write),
    () => inFlight.delete(write),
  )

  return write
}

/** Resolves once every write out now has settled. */
export async function settledWrites(): Promise<void> {
  await Promise.allSettled([...inFlight])
}

/** The time left in a hook's budget that the flush leaves to the hooks after it, and the least budget for which a flush starts. */
export const FLUSH_FLOOR_MS = 200

/**
 * Runs `flush` within what a hook's `next.budget` has left (session.end: the whole chain has one short bound, and the hooks
 * after this one start with what it leaves). With less than FLUSH_FLOOR_MS left it does not start; otherwise it waits for
 * the flush for the remaining time less FLUSH_FLOOR_MS, and then goes on (the writes it started may still land). A budget
 * that meters nothing (`remainingMs` Infinity, as in a test's root) waits for the flush whole.
 */
export async function flushWithin($: EngineInterface, flush: () => Promise<void>, budget: { readonly remainingMs: number }): Promise<void> {
  if (budget.remainingMs < FLUSH_FLOOR_MS) {
    return
  }
  const work = flush()
  if (!Number.isFinite(budget.remainingMs)) {
    await work
    return
  }
  await inTime(work, budget.remainingMs - FLUSH_FLOOR_MS, (ms, fire) => $.clock.after(ms, fire)).catch(() => undefined)
}
