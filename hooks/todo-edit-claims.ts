/** The claims a main-conversation edit of a todo file makes: the tickets it sets in progress, queues or stops. */

import type { EngineInterface } from 'claude-code'
import type { ItemStatus } from './card-types'
import { claimTickets, planTickets, plannedIdsOf, ticketStatuses } from './orchestrator-tickets'
import { newlyQueued } from './peer-sessions'
import { queueStopped } from './queued-notes'
import { DIR } from './repo-folders'
import { S } from './state'
import { stoppedKeys } from './stop-queue'

/** The box of each ticket, per todo file the call may write, read before the call runs. */
export type TodoEditBefore = ReadonlyMap<string, ReadonlyMap<string, ItemStatus>>

/**
 * The todo files a main-conversation call may write: an Edit or Write by its path, and a Bash
 * command that names the todo folder (a script that rewrites a box,), every live todo file.
 * None for a helper's call, or a call that does not touch the todo folder.
 */
export function todoEditPaths(input: Record<string, unknown>, tool: string, isMain: boolean): string[] {
  if (!touchesTodo(input, tool, isMain)) {
    return []
  }
  const path = input.file_path

  return typeof path === 'string' ? [path] : S.todoFiles.filter(file => file.isArchived !== true).map(file => `${file.folder}/${file.name}`)
}

/** Whether a call of the main conversation may write a todo file: an Edit or Write in the todo folder, or a Bash command that names it. */
export function touchesTodo(input: Record<string, unknown>, tool: string, isMain: boolean): boolean {
  if (!isMain) {
    return false
  }
  const path = input.file_path
  if (typeof path === 'string') {
    return path.includes(DIR)
  }
  const command = input.command

  return tool === 'Bash' && typeof command === 'string' && command.includes(DIR)
}

/** The boxes of the files at `paths`, read from the board (scan it first). */
export function readBefore(paths: readonly string[]): TodoEditBefore {
  return new Map(paths.map(path => [path, ticketStatuses(path)]))
}

/**
 * After the call (and a scan): the tickets it set in progress are the orchestrator's; those it
 * queued are planned; those it took back from in progress to open go to queued.
 */
export async function claimEdits($: EngineInterface, before: TodoEditBefore): Promise<void> {
  for (const [path, was] of before) {
    const after = ticketStatuses(path)
    claimTickets($, [...after].filter(([key, status]) => status === 'in_progress' && was.get(key) !== 'in_progress').map(([key]) => key))
    // Work Claude stopped but did not finish is work it will come back to: the box goes to queued, not open.
    // The tickets this edit queued itself are planned; the mod's own queueing below adds the ones it queues.
    planTickets($, plannedIdsOf(path, newlyQueued(was, after)))
    const stopped = stoppedKeys(was, after)
    if (stopped.length > 0) {
      await queueStopped($, path, stopped)
    }
  }
}
