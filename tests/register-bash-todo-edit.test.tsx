// Engine cases through the fake engine: a ticket the main conversation sets in progress with a
// Bash command (a script that rewrites the box) is the orchestrator's, as an Edit makes it; a helper's is not.

import { expect, mock, test } from 'claude-code/testing'

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]

const FILE = '- [ ] #T1 Ship the parser\n- [ ] #T2 Review the copy\n- [~] #T3 Check the invoice'

/** One todo file; `bash` runs a command that writes `next` to it, as the main conversation or a helper. */
function rig($: Dollar, on: On) {
  const state = { file: FILE, mtime: 1 }
  mock.clock(on)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('fs.exists', (_$, e) => ({ value: e.path.endsWith('.claude_todo') }))
  on('fs.list', () => ({ value: [{ name: 'OPEN.md', kind: 'file', size: 1, mtimeMs: state.mtime, isLink: false }] }))
  on('fs.read', () => ({ value: state.file }))
  on('agent.list', () => ({ value: [{ id: 'a1', description: 'Helper', type: 'general-purpose', status: 'running' }] }) as never)
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }) as never)
  // The write lands when the Bash tool runs, after the mod's hook has read the board, as in the engine.
  let pending: string | undefined
  on('tool.call', { tool: 'Bash' }, () => {
    if (pending !== undefined) {
      state.file = pending
      state.mtime += 1
      pending = undefined
    }

    return { result: {} } as never
  })
  const bash = (next: string, command: string, agentId?: string) => {
    pending = next

    return $.tool.call({ tool: 'Bash', command, ...(agentId === undefined ? {} : { agentId }) } as never)
  }

  return { bash }
}

async function begin($: Dollar) {
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't0', agentId: 'a1' } as never).catch(() => undefined)
  await $.prompt.submit({ text: 'go' } as never)
  const ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })

  return async () => (await ui.findAll({ type: 'Svg' })).map(svg => JSON.stringify(svg)).find(one => one.includes('O, Orchestrator')) ?? ''
}

const SCRIPT = `python3 - <<'EOF'\np=".claude_todo/OPEN.md"\nEOF`

test('a ticket the main conversation sets in progress with a Bash script is the orchestrator\'s', async ($, on) => {
  const { bash } = rig($, on)
  const orch = await begin($)
  expect(await orch()).toBe('')
  await bash('- [ ] #T1 Ship the parser\n- [~] #T2 Review the copy\n- [~] #T3 Check the invoice', SCRIPT)
  const card = await orch()
  expect(card).toContain('#T2 Review the copy')
  // #T3 was in progress before the command, so the command did not start it.
  expect(card).not.toContain('#T3 Check the invoice')
})

test('a helper\'s Bash script, or a command that does not name the todo folder, claims nothing', async ($, on) => {
  const { bash } = rig($, on)
  const orch = await begin($)
  await bash('- [~] #T1 Ship the parser\n- [ ] #T2 Review the copy\n- [~] #T3 Check the invoice', SCRIPT, 'a1')
  expect(await orch()).toBe('')
  await bash('- [~] #T1 Ship the parser\n- [~] #T2 Review the copy\n- [~] #T3 Check the invoice', 'python3 fix.py')
  expect(await orch()).toBe('')
})
