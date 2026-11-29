// Engine cases through the fake engine: a background agent whose turn ended while
// background work it started still runs is `completed` in the engine list, but its notification says
// it waits and resumes. Its row stays live as Waiting, and the ticket note waits for its final end.

import { expect, mock, test } from 'claude-code/testing'

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]

const INTERIM = [
  '<task-notification><task-id>a1</task-id><status>completed</status>',
  '<summary>Agent "Parser #T0026" is waiting on its own background work</summary>',
  '<note>This agent stopped with background work of its own still running. It may resume on its own when that work completes or reports, and the same task-id notifies again if it does; the result below may be interim.</note>',
  '</task-notification>',
].join('')
const FINAL = '<task-notification><task-id>a1</task-id><status>completed</status><summary>Agent "Parser #T0026" completed</summary></task-notification>'

/** One todo file with an in-progress ticket, and one helper whose listed status the test sets; the prompts' contexts are kept. */
function rig(on: On) {
  const state: { status: 'running' | 'completed' | 'failed' } = { status: 'running' }
  mock.clock(on)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('fs.exists', (_$, e) => ({ value: e.path.endsWith('.claude_todo') }))
  on('fs.list', () => ({ value: [{ name: 'OPEN.md', kind: 'file', size: 1, mtimeMs: 1, isLink: false }] }))
  on('fs.read', () => ({ value: '- [~] #T0026 Ship the parser\n' }))
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  on('agent.list', () => ({ value: [{ id: 'a1', description: 'Parser #T0026', type: 'general-purpose', status: state.status }] }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  const contexts: string[] = []
  on('prompt.submit', (_$, e) => {
    contexts.push((e.context ?? []).join('\n'))

    return { text: e.text, context: e.context }
  })

  return { state, contexts }
}

async function start($: Dollar) {
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  await $.agent.spawn({ prompt: 'Work on #T0026', description: 'Parser #T0026', subagentType: 'general-purpose' } as never)
  const ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })

  return { ui, svgs: async () => JSON.stringify(await ui.findAll({ type: 'Svg' })), texts: async () => JSON.stringify(await ui.findAll({ type: 'Text' })) }
}

const turnEnd = ($: Dollar, turnId: string) => $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId, agentId: 'a1' } as never).catch(() => undefined)
const notify = ($: Dollar, text: string) => $.prompt.submit({ text, origin: { kind: 'task-notification' } } as never).catch(() => undefined)

test('an agent that waits on its own background work stays live as Waiting until its final notification', async ($, on) => {
  const { state } = rig(on)
  const { ui, svgs, texts } = await start($)
  state.status = 'completed'
  await turnEnd($, 't1')
  await notify($, INTERIM)
  expect(await svgs()).toContain('>Waiting<')
  expect(await svgs()).not.toContain('>Done<')
  expect(await texts()).toContain('1 live')
  // A refresh with the list still saying completed keeps the hold.
  await turnEnd($, 't2')
  expect(await svgs()).toContain('>Waiting<')
  // It resumes, runs, and stops for good.
  state.status = 'running'
  await turnEnd($, 't3')
  expect(await svgs()).not.toContain('>Waiting<')
  expect(await svgs()).not.toContain('>Done<')
  state.status = 'completed'
  await turnEnd($, 't4')
  expect(await svgs()).toContain('>Waiting<')
  await notify($, FINAL)
  expect(await texts()).toContain('0 live')
  await ui.press({ key: 'agents-toggle' })
  expect(await svgs()).toContain('>Done<')
})

test('a listed failure ends a held agent', async ($, on) => {
  const { state } = rig(on)
  const { ui, svgs } = await start($)
  state.status = 'completed'
  await turnEnd($, 't1')
  await notify($, INTERIM)
  state.status = 'failed'
  await turnEnd($, 't2')
  await ui.press({ key: 'agents-toggle' })
  expect(await svgs()).toContain('>Failed<')
})

test('the ticket note waits for the final end, not each interim stop', async ($, on) => {
  const { state, contexts } = rig(on)
  await start($)
  state.status = 'completed'
  await turnEnd($, 't1')
  await notify($, INTERIM)
  await $.prompt.submit({ text: 'go' } as never)
  expect(contexts.join('\n')).not.toContain('Its tickets are still open')
  await notify($, FINAL)
  await $.prompt.submit({ text: 'again' } as never)
  expect(contexts.join('\n')).toContain('finished. Its tickets are still open or in progress: "#T0026 Ship the parser"')
  expect(contexts.join('\n').split('Its tickets are still open').length).toBe(2)
})
