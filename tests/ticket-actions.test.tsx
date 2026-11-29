import { expect, test } from 'claude-code/testing'

import { CLOSE_ACTION, DONE_ACTION, QUEUE_ACTION, REOPEN_ACTION, SEND_ACTION, START_ACTION, STATUS_ACTION, UNSTART_ACTION } from '../hooks/ticket-actions'

test('send and status actions build a prompt that names the path and the item text', async () => {
  const send = SEND_ACTION.prompt('/repo/.claude_todo/A.md', '- [ ] #T0001 Fix x')
  expect(send).toContain('/repo/.claude_todo/A.md')
  expect(send).toContain('#T0001 Fix x')
  const status = STATUS_ACTION.prompt('/repo/.claude_todo/A.md', 'Fix x')
  expect(status).toContain('/repo/.claude_todo/A.md')
  expect(status).toContain('Fix x')
  expect(status).not.toBe(send)
  expect(SEND_ACTION.mark).toBeUndefined()
  expect(STATUS_ACTION.mark).toBeUndefined()
})

test('the manual moves write a box and ask Claude nothing', async () => {
  expect([QUEUE_ACTION.mark, START_ACTION.mark, DONE_ACTION.mark, REOPEN_ACTION.mark, UNSTART_ACTION.mark]).toEqual(['queued', 'in_progress', 'completed', 'pending', 'queued'])
  for (const action of [QUEUE_ACTION, START_ACTION, DONE_ACTION, REOPEN_ACTION, UNSTART_ACTION]) {
    expect(action.prompt('/repo/x.md', 'text')).toBe('')
  }
})

test('every action has a distinct name, the two back buttons share one glyph, and each has a tip and a toast', async () => {
  const all = [SEND_ACTION, STATUS_ACTION, QUEUE_ACTION, START_ACTION, DONE_ACTION, CLOSE_ACTION, REOPEN_ACTION, UNSTART_ACTION]
  expect(new Set(all.map(a => a.name)).size).toBe(8)
  expect(REOPEN_ACTION.glyph).toBe(UNSTART_ACTION.glyph)
  // the back buttons are the one arrow, a hook to the right.
  expect(REOPEN_ACTION.glyph).toBe('\u21AA')
  for (const a of all) {
    expect(a.tip).not.toBe('')
    expect(a.toast).not.toBe('')
  }
})

test('the close button is an X that marks the ticket done as a close, and asks Claude nothing', async () => {
  expect(CLOSE_ACTION.glyph).toBe('\u2715')
  expect(CLOSE_ACTION.mark).toBe('completed')
  expect(CLOSE_ACTION.isClose).toBe(true)
  expect(DONE_ACTION.isClose).toBeUndefined()
  expect(CLOSE_ACTION.prompt('/repo/x.md', 'text')).toBe('')
})
