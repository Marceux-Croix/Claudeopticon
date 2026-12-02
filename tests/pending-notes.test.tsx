// The notes held for Claude about finished agents nobody stopped: queueing, the cap, and taking one back.

import { expect, test } from 'claude-code/testing'
import type { AgentRow } from '../types'
import { dropUnstopped, forgetTold, noteUnstopped, pendingNotes, pruneEndedNotes, queuedNotes, UNSTOPPED_NOTES_MAX } from '../hooks/pending-notes'

const row = (id: string): AgentRow => ({ id, description: id, type: 'general-purpose', status: 'completed', startedAt: 0, endedAt: 1000, toolCalls: 0, brief: id }) as AgentRow
const unstopped = () => queuedNotes().filter(note => note.includes('is not stopped'))
/** Tells every waiting note, as a prompt does, so each test starts with none. */
const drain = () => forgetTold(pendingNotes())

test('noteUnstopped returns the IDs it queued and skips an ID with no row', () => {
  drain()
  const queued = noteUnstopped([row('p1')], ['p1', 'ghost'], 5000)
  expect(queued).toEqual(['p1'])
  expect(unstopped()).toHaveLength(1)
  drain()
})

test('at most UNSTOPPED_NOTES_MAX notes wait at once; the rest stay unqueued and fit after the waiting ones are told', () => {
  drain()
  const ids = Array.from({ length: UNSTOPPED_NOTES_MAX + 7 }, (_, n) => `q${n}`)
  const rows = ids.map(row)
  const first = noteUnstopped(rows, ids, 5000)
  expect(first).toHaveLength(UNSTOPPED_NOTES_MAX)
  expect(unstopped()).toHaveLength(UNSTOPPED_NOTES_MAX)
  // Still waiting: nothing more is queued.
  expect(noteUnstopped(rows, ids.filter(id => !first.includes(id)), 5000)).toEqual([])
  drain()
  const second = noteUnstopped(rows, ids.filter(id => !first.includes(id)), 5000)
  expect(second).toHaveLength(UNSTOPPED_NOTES_MAX)
  expect(second.some(id => first.includes(id))).toBe(false)
  drain()
})

test('a stopped, resumed or held agent loses its waiting note; a still finished one keeps it', () => {
  drain()
  noteUnstopped([row('s1'), row('s2'), row('s3'), row('s4')], ['s1', 's2', 's3', 's4'], 5000)
  expect(unstopped()).toHaveLength(4)
  // s1 stopped (killed), s2 running again, s3 held as waiting on its own work, s4 still finished.
  dropUnstopped(
    [
      { id: 's1', status: 'killed' },
      { id: 's2', status: 'running' },
      { id: 's3', status: 'completed' },
      { id: 's4', status: 'completed' },
    ],
    new Set(['s3']),
  )
  const left = unstopped()
  expect(left).toHaveLength(1)
  expect(left[0]).toContain('(task s4)')
  // An agent gone from the list loses its note too.
  dropUnstopped([], new Set())
  expect(unstopped()).toHaveLength(0)
})

test('a note already told is not touched, and a pruned agent is forgotten', () => {
  drain()
  noteUnstopped([row('t1')], ['t1'], 5000)
  drain()
  dropUnstopped([{ id: 't1', status: 'running' }], new Set())
  expect(unstopped()).toHaveLength(0)
  noteUnstopped([row('t2')], ['t2'], 5000)
  pruneEndedNotes(() => false)
  // The map entry is gone, so the stop of t2 can no longer take its note back; the note itself still waits.
  dropUnstopped([], new Set())
  expect(unstopped()).toHaveLength(1)
  drain()
})
