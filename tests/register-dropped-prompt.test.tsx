// A prompt dropped beneath the mod keeps the still-open line for the next prompt, which names the tickets again.

import { expect, mock, test } from 'claude-code/testing'

test('a dropped prompt does not silence the still-open line for the next 30 minutes', { timeoutMs: 60_000 }, async ($, on) => {
  mock.clock(on)
  let file = '- [ ] #T1 Ship the parser\n- [ ] #T2 Review the copy'
  let mtime = 1
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('fs.exists', (_$, e) => ({ value: e.path.endsWith('.claude_todo') }))
  on('fs.list', () => ({ value: [{ name: 'OPEN.md', kind: 'file', size: 1, mtimeMs: mtime, isLink: false }] }))
  on('fs.read', () => ({ value: file }))
  let pending: string | undefined
  on('tool.call', { tool: 'Edit' }, () => {
    if (pending !== undefined) {
      file = pending
      mtime += 1
      pending = undefined
    }

    return { result: {} } as never
  })
  const contexts: string[] = []
  let drops = 1
  on('prompt.submit', (_$, e) => {
    contexts.push((e.context ?? []).join('\n'))
    if (drops > 0) {
      drops -= 1

      return { drop: 'blocked' } as never
    }

    return { text: e.text, context: e.context }
  })
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  // The main conversation takes a ticket in progress.
  pending = '- [~] #T1 Ship the parser\n- [ ] #T2 Review the copy'
  await $.tool.call({ tool: 'Edit', file_path: '/repo/.claude_todo/OPEN.md' } as never)
  await $.prompt.submit({ text: 'one' } as never).catch(() => undefined)
  await $.prompt.submit({ text: 'two' } as never)
  await $.prompt.submit({ text: 'three' } as never)
  const named = contexts.map(text => text.includes('Still in progress from earlier'))
  // The dropped prompt named it; the next one names it again; the third, after it went on, does not.
  expect(named).toEqual([true, true, false])
})
