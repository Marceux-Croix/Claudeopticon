/** The notes held for Claude: moves, renames, numbered tickets, removed tickets and ended agents. */

import type { AgentRow } from '../types'
import { isEnded } from './agent-ends'
import { agentLabel } from './agent-identity'
import type { PendingNotes } from './claude-notes'
import { claimNotes, deferredNote, endedNote, movesNote, numberedNote, removedNote, renameNote, stoppedNote, unstoppedNote, withoutTold } from './claude-notes'
import { clockText } from './peer-sessions'
import { linkOne } from './links'
import { pruneTo } from './key-prune'
import { S, nudgedAgents } from './state'

/** The lists of note lines waiting for Claude, as they are now: what queuedNotes builds from them now. */
export function pendingNotes(): PendingNotes {
  return { moves: S.pendingMoves, renames: S.pendingRenames, numbered: S.pendingNumbered, removed: S.pendingRemoved, ended: pendingEnded, stopped: S.pendingStopped, deferred: S.pendingDeferred, claimed: S.pendingClaimed }
}

/**
 * Takes out of the waiting lists the lines `told` held, once their note reached Claude.
 * A line queued while the prompt or tool call ran stays for the next one.
 */
export function forgetTold(told: PendingNotes): void {
  S.pendingMoves = withoutTold(S.pendingMoves, told.moves)
  S.pendingRenames = withoutTold(S.pendingRenames, told.renames)
  S.pendingNumbered = withoutTold(S.pendingNumbered, told.numbered)
  S.pendingRemoved = withoutTold(S.pendingRemoved, told.removed)
  pendingEnded = withoutTold(pendingEnded, told.ended)
  S.pendingStopped = withoutTold(S.pendingStopped, told.stopped)
  S.pendingDeferred = withoutTold(S.pendingDeferred, told.deferred)
  S.pendingClaimed = withoutTold(S.pendingClaimed, told.claimed)
}

/** Puts the lines `told` held back in front of the waiting lists: their note never reached Claude. */
export function restoreTold(told: PendingNotes): void {
  S.pendingMoves = [...told.moves, ...S.pendingMoves]
  S.pendingRenames = [...told.renames, ...S.pendingRenames]
  S.pendingNumbered = [...told.numbered, ...S.pendingNumbered]
  S.pendingRemoved = [...told.removed, ...S.pendingRemoved]
  pendingEnded = [...told.ended, ...pendingEnded]
  S.pendingStopped = [...told.stopped, ...S.pendingStopped]
  S.pendingDeferred = [...told.deferred, ...S.pendingDeferred]
  S.pendingClaimed = [...told.claimed, ...S.pendingClaimed]
}

/** The notes waiting for Claude: the moves made by hand, the IDs a consolidation renumbered, and the agents that ended with tickets left open. */
export function queuedNotes(): string[] {
  return [movesNote(S.pendingMoves), stoppedNote(S.pendingStopped), deferredNote(S.pendingDeferred), renameNote(S.pendingRenames), removedNote(S.pendingRemoved), numberedNote(S.pendingNumbered), ...claimNotes(S.pendingClaimed), ...pendingEnded].filter((note): note is string => note !== undefined)
}

/** Notes about ended agents, waiting for Claude. Cleared with the other pending notes. */
let pendingEnded: string[] = []

/** The ended note queued for each agent, by agent ID, so an end found to be interim can take it back. */
const endedNoteOf = new Map<string, string>()

/**
 * Takes back the ended note of an agent whose end turned out to be interim: it waits on
 * background work of its own and resumes. Its final end is noted again.
 */
export function retractEnd(id: string): void {
  nudgedAgents.delete(id)
  const note = endedNoteOf.get(id)
  endedNoteOf.delete(id)
  const at = note === undefined ? -1 : pendingEnded.indexOf(note)
  if (at >= 0) {
    pendingEnded = [...pendingEnded.slice(0, at), ...pendingEnded.slice(at + 1)]
  }
}

/**
 * Queues one note for each agent that went from live to ended between `before` and `after`, when
 * tickets it worked on are still open or in progress. The links are read as for a live agent, since
 * an ended agent links to nothing. The mod never changes a box itself: Claude closes the work done.
 */
export function noteEnds(before: readonly AgentRow[], after: readonly AgentRow[]): void {
  const live = new Set(before.filter(row => !isEnded(row.status)).map(row => row.id))
  after.forEach((row, index) => {
    if (!live.has(row.id) || !isEnded(row.status) || nudgedAgents.has(row.id)) {
      return
    }
    nudgedAgents.add(row.id)
    const found = linkOne(S.todoFiles, { ...row, status: 'running' })
    if (found.length > 0) {
      const how = row.status === 'completed' ? 'finished' : `ended (${row.status})`
      const note = endedNote(agentLabel(index), how, found.map(link => link.item))
      endedNoteOf.set(row.id, note)
      pendingEnded = [...pendingEnded, note]
    }
  })
}

/** The most "not stopped" notes that wait for Claude at once; the agents over it stay due and are named after the waiting ones are told. */
export const UNSTOPPED_NOTES_MAX = 5

/** The unstopped note queued for each agent, by agent ID, so a stop or a resume can take it back. */
const unstoppedNoteOf = new Map<string, string>()

/** The agents whose unstopped note still waits for Claude. */
const waitingUnstopped = (): string[] => [...unstoppedNoteOf].filter(([, note]) => pendingEnded.includes(note)).map(([id]) => id)

/**
 * Queues one note for each agent in `due`: finished, listed as completed and still open. `rows` give its pane
 * label and the time it finished. At most UNSTOPPED_NOTES_MAX notes wait at once. Returns the IDs it queued: the
 * caller marks those named; an ID with no row, or over the cap, stays due.
 */
export function noteUnstopped(rows: readonly AgentRow[], due: readonly string[], time: number): string[] {
  const queued: string[] = []
  let waiting = waitingUnstopped().length
  for (const id of due) {
    const index = rows.findIndex(row => row.id === id)
    const row = rows[index]
    if (row === undefined || waiting >= UNSTOPPED_NOTES_MAX) {
      continue
    }
    const note = unstoppedNote(agentLabel(index), id, clockText(row.endedAt ?? row.idleSince ?? time))
    unstoppedNoteOf.set(id, note)
    pendingEnded = [...pendingEnded, note]
    queued.push(id)
    waiting += 1
  }

  return queued
}

/**
 * Takes back the unstopped note of each agent that is not a finished, open agent in `listed` any more (stopped, resumed,
 * waiting on its own background work, gone): a "not stopped" note told then could send a TaskStop to live work.
 */
export function dropUnstopped(listed: readonly { id: string; status: string }[], held: ReadonlySet<string>): void {
  const open = new Set(listed.filter(info => info.status === 'completed' && !held.has(info.id)).map(info => info.id))
  for (const [id, note] of [...unstoppedNoteOf]) {
    if (open.has(id)) {
      continue
    }
    unstoppedNoteOf.delete(id)
    pendingEnded = pendingEnded.filter(one => one !== note)
  }
}

/** Drops the per-agent note maps of agents gone from the rows: the ended and unstopped notes by agent ID. */
export function pruneEndedNotes(isAgent: (id: string) => boolean): void {
  pruneTo(endedNoteOf, isAgent)
  pruneTo(unstoppedNoteOf, isAgent)
}
