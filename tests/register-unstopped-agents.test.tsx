// Engine cases through the fake engine: a finished agent the engine still lists as completed is named to Claude
// once, with its task ID, after it stayed open UNSTOPPED_MS; one TaskStop dropped from the list is not.

import { expect, mock, test } from 'claude-code/testing'
import { UNSTOPPED_MS } from '../hooks/unstopped-agents'

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type On = Parameters<Body>[1]

function rig(on: On) {
  const state: { listed: { id: string; description: string; type: string; status: string }[] } = { listed: [{ id: 'a1', description: 'Parser', type: 'general-purpose', status: 'running' }] }
  const clock = mock.clock(on)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('fs.exists', () => ({ value: false }))
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  on('agent.list', () => ({ value: state.listed }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  const contexts: string[] = []
  on('prompt.submit', (_$, e) => {
    contexts.push((e.context ?? []).join('\n'))

    return { text: e.text, context: e.context }
  })

  return { state, clock, contexts }
}

test('a finished agent left open is named once, with the stop to make', { timeoutMs: 60_000 }, async ($, on) => {
  const { state, clock, contexts } = rig(on)
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  await $.agent.spawn({ prompt: 'Work', description: 'Parser', subagentType: 'general-purpose' } as never)
  state.listed = [{ ...state.listed[0]!, status: 'completed' }]
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', agentId: 'a1' } as never).catch(() => undefined)
  await $.prompt.submit({ text: 'next' } as never)
  expect(contexts.join('\n')).not.toContain('is not stopped')
  await clock.advance(UNSTOPPED_MS + 10_000)
  await $.prompt.submit({ text: 'again' } as never)
  const told = contexts.filter(one => one.includes('is not stopped'))
  expect(told.length).toBe(1)
  expect(told[0]).toContain('(task a1)')
  expect(told[0]).toContain('Stop it with TaskStop, unless you will send it follow-up work.')
  await clock.advance(60_000)
  await $.prompt.submit({ text: 'once more' } as never)
  expect(contexts.filter(one => one.includes('is not stopped')).length).toBe(1)
})

for (const later of ['killed', 'running']) {
  test(`a note queued for an agent that is ${later} before the next prompt is not told`, { timeoutMs: 60_000 }, async ($, on) => {
    const { state, clock, contexts } = rig(on)
    await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
    await $.agent.spawn({ prompt: 'Work', description: 'Parser', subagentType: 'general-purpose' } as never)
    state.listed = [{ ...state.listed[0]!, status: 'completed' }]
    await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', agentId: 'a1' } as never).catch(() => undefined)
    // The note is queued, but no prompt has told it yet.
    await clock.advance(UNSTOPPED_MS + 10_000)
    state.listed = [{ ...state.listed[0]!, status: later }]
    // A minute holds one resync, which asks the agent list again when no agent is live.
    await clock.advance(61_000)
    await $.prompt.submit({ text: 'next' } as never)
    expect(contexts.join('\n')).not.toContain('is not stopped')
  })
}

test('an agent stopped before the time is up is not named',{ timeoutMs: 60_000 }, async ($, on) => {
  const { state, clock, contexts } = rig(on)
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  await $.agent.spawn({ prompt: 'Work', description: 'Parser', subagentType: 'general-purpose' } as never)
  state.listed = [{ ...state.listed[0]!, status: 'completed' }]
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', agentId: 'a1' } as never).catch(() => undefined)
  await clock.advance(UNSTOPPED_MS / 2)
  state.listed = []
  await clock.advance(UNSTOPPED_MS / 2 + 10_000)
  await $.prompt.submit({ text: 'next' } as never)
  expect(contexts.join('\n')).not.toContain('is not stopped')
})
