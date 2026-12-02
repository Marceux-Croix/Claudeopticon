// Finished agents nobody stopped: each is due once, UNSTOPPED_MS after the list first shows it completed.

import { expect, test } from 'claude-code/testing'
import { dueUnstopped, markNamed, UNSTOPPED_MS } from '../hooks/unstopped-agents'

const none = new Set<string>()

test('a completed agent is due once, only after it stayed open for UNSTOPPED_MS', () => {
  const listed = [{ id: 'a1', status: 'completed' }, { id: 'a2', status: 'running' }]
  expect(dueUnstopped(listed, none, 1000)).toEqual([])
  expect(dueUnstopped(listed, none, 1000 + UNSTOPPED_MS - 1)).toEqual([])
  expect(dueUnstopped(listed, none, 1000 + UNSTOPPED_MS)).toEqual(['a1'])
  // Due again until it is marked named: a note that was not queued is not lost.
  expect(dueUnstopped(listed, none, 1000 + UNSTOPPED_MS + 1)).toEqual(['a1'])
  markNamed(['a1'])
  expect(dueUnstopped(listed, none, 1000 + 2 * UNSTOPPED_MS)).toEqual([])
})

test('an agent held as waiting on its own background work is never due', () => {
  const listed = [{ id: 'b1', status: 'completed' }]
  const held = new Set(['b1'])
  expect(dueUnstopped(listed, held, 0)).toEqual([])
  expect(dueUnstopped(listed, held, UNSTOPPED_MS * 3)).toEqual([])
})

test('an agent stopped (gone from the list) or running again starts over', () => {
  expect(dueUnstopped([{ id: 'c1', status: 'completed' }], none, 0)).toEqual([])
  // Gone from the list: TaskStop dropped it.
  expect(dueUnstopped([], none, UNSTOPPED_MS / 2)).toEqual([])
  expect(dueUnstopped([{ id: 'c1', status: 'completed' }], none, UNSTOPPED_MS)).toEqual([])
  // Resumed with SendMessage, it runs: its open time starts over when it finishes again.
  expect(dueUnstopped([{ id: 'c1', status: 'running' }], none, UNSTOPPED_MS * 1.2)).toEqual([])
  expect(dueUnstopped([{ id: 'c1', status: 'completed' }], none, UNSTOPPED_MS * 1.5)).toEqual([])
  expect(dueUnstopped([{ id: 'c1', status: 'completed' }], none, UNSTOPPED_MS * 2.5)).toEqual(['c1'])
})

test('an agent named, resumed and finished again is named again after UNSTOPPED_MS', () => {
  const done = [{ id: 'd1', status: 'completed' }]
  expect(dueUnstopped(done, none, 0)).toEqual([])
  expect(dueUnstopped(done, none, UNSTOPPED_MS)).toEqual(['d1'])
  markNamed(['d1'])
  expect(dueUnstopped(done, none, UNSTOPPED_MS * 2)).toEqual([])
  expect(dueUnstopped([{ id: 'd1', status: 'running' }], none, UNSTOPPED_MS * 3)).toEqual([])
  expect(dueUnstopped(done, none, UNSTOPPED_MS * 4)).toEqual([])
  expect(dueUnstopped(done, none, UNSTOPPED_MS * 4 + UNSTOPPED_MS - 1)).toEqual([])
  expect(dueUnstopped(done, none, UNSTOPPED_MS * 5)).toEqual(['d1'])
})

test('a clock set back restarts the wait: the agent is due UNSTOPPED_MS after the set-back, not after it plus the set-back', () => {
  const done = [{ id: 'e1', status: 'completed' }]
  const hour = 3_600_000
  const t0 = 10 * hour
  expect(dueUnstopped(done, none, t0)).toEqual([])
  // State 1: the set-back itself is not due.
  expect(dueUnstopped(done, none, t0 - hour)).toEqual([])
  // State 2: one ms short of the limit, counted from the set-back, is not due.
  expect(dueUnstopped(done, none, t0 - hour + UNSTOPPED_MS - 1)).toEqual([])
  // State 3: at the limit it is due.
  expect(dueUnstopped(done, none, t0 - hour + UNSTOPPED_MS)).toEqual(['e1'])
})
