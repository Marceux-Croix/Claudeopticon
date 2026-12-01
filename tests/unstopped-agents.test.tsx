// Finished agents nobody stopped: each is due once, UNSTOPPED_MS after the list first shows it completed.

import { expect, test } from 'claude-code/testing'
import { dueUnstopped, UNSTOPPED_MS } from '../hooks/unstopped-agents'

const none = new Set<string>()

test('a completed agent is due once, only after it stayed open for UNSTOPPED_MS', () => {
  const listed = [{ id: 'a1', status: 'completed' }, { id: 'a2', status: 'running' }]
  expect(dueUnstopped(listed, none, 1000)).toEqual([])
  expect(dueUnstopped(listed, none, 1000 + UNSTOPPED_MS - 1)).toEqual([])
  expect(dueUnstopped(listed, none, 1000 + UNSTOPPED_MS)).toEqual(['a1'])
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
