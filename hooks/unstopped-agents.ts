/**
 * Finished agents nobody stopped: an agent the engine still lists as `completed` has ended its turn, and stays
 * open until TaskStop drops it. Each is named to Claude once, UNSTOPPED_MS after the list first shows it so, which leaves
 * the dispatcher its turn to check the result. An agent held as waiting on its own background work is not finished.
 */

import { elapsedSince } from './clock-elapsed'

/** How long a finished agent may stay open before Claude is told: the same 10 minutes an idle card shows. */
export const UNSTOPPED_MS = 10 * 60_000

/** When the list first showed each finished agent, by agent ID; an agent the list no longer shows so is dropped. */
const firstSeen = new Map<string, number>()

/** The agents already named, so each is named once each time it finishes; an agent that is not finished any more is dropped. */
const named = new Set<string>()

/**
 * The IDs of the listed agents finished and open for UNSTOPPED_MS by `time`, not named yet; `held` are the agents that
 * wait on their own background work. It marks nothing: an ID stays due until `markNamed` takes it, so an agent whose
 * note was not queued (no row, over the cap) is not lost. An agent that is not finished in this list (resumed, stopped,
 * gone) starts over: its open time and its named mark go, so it is named again when it finishes again.
 */
export function dueUnstopped(listed: readonly { id: string; status: string }[], held: ReadonlySet<string>, time: number): string[] {
  const open = new Set<string>()
  const due: string[] = []
  for (const info of listed) {
    if (info.status !== 'completed' || held.has(info.id)) {
      continue
    }
    open.add(info.id)
    // Timed with elapsedSince: a clock set back restarts the wait from `time`, it never delays the note by the set-back.
    const since = elapsedSince(firstSeen.get(info.id) ?? time, time)
    firstSeen.set(info.id, since.from)
    if (!named.has(info.id) && since.ms >= UNSTOPPED_MS) {
      due.push(info.id)
    }
  }
  for (const id of [...firstSeen.keys()]) {
    if (!open.has(id)) {
      firstSeen.delete(id)
    }
  }
  for (const id of [...named]) {
    if (!open.has(id)) {
      named.delete(id)
    }
  }

  return due
}

/** Marks agents as named: `dueUnstopped` returns them no more until they finish again. */
export function markNamed(ids: readonly string[]): void {
  for (const id of ids) {
    named.add(id)
  }
}
