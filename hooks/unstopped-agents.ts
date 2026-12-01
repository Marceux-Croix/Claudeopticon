/**
 * Finished agents nobody stopped: an agent the engine still lists as `completed` has ended its turn, and stays
 * open until TaskStop drops it. Each is named to Claude once, UNSTOPPED_MS after the list first shows it so, which leaves
 * the dispatcher its turn to check the result. An agent held as waiting on its own background work is not finished.
 */

/** How long a finished agent may stay open before Claude is told: the same 10 minutes an idle card shows. */
export const UNSTOPPED_MS = 10 * 60_000

/** When the list first showed each finished agent, by agent ID; an agent the list no longer shows so is dropped. */
const firstSeen = new Map<string, number>()

/** The agents already named, so each is named once a load. */
const named = new Set<string>()

/**
 * The IDs of the listed agents finished and open for UNSTOPPED_MS by `time`, not named before; `held` are the agents
 * that wait on their own background work. Each ID is returned once.
 */
export function dueUnstopped(listed: readonly { id: string; status: string }[], held: ReadonlySet<string>, time: number): string[] {
  const open = new Set<string>()
  const due: string[] = []
  for (const info of listed) {
    if (info.status !== 'completed' || held.has(info.id)) {
      continue
    }
    open.add(info.id)
    const since = firstSeen.get(info.id) ?? time
    firstSeen.set(info.id, since)
    if (!named.has(info.id) && time - since >= UNSTOPPED_MS) {
      named.add(info.id)
      due.push(info.id)
    }
  }
  for (const id of [...firstSeen.keys()]) {
    if (!open.has(id)) {
      firstSeen.delete(id)
    }
  }

  return due
}
