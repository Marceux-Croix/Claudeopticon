/**
 * How often the store is written. The store is one JSON file every session shares, and each write rewrites all
 * of it: a save of every change (each model request, each refresh of a working agent) was dozens of rewrites a minute.
 * The saves now run at most every SAVE_EVERY_MS, and a flush (a turn's end, the session's end) runs them at once.
 */

import { elapsedSince } from './clock-elapsed'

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
