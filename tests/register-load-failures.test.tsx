// Engine cases for the failed loads of the kept state (load-failures.ts): the wait before a failed load is read again, the
// one toast, and the state /claudeopticon-status states.

import { expect, mock, test } from 'claude-code/testing'

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]

const ROW = { id: 'a1', description: 'Parser', type: 'engineer', status: 'completed', startedAt: 1, endedAt: 2, toolCalls: 3, brief: '' }

/** A store whose reads of `agents:` keys are refused while `flags.down` is set. */
function rig(on: On) {
  const store = new Map<string, unknown>([['agents:sess-1', [ROW]]])
  const flags = { down: true }
  const gets: string[] = []
  const toasts: string[] = []
  const clock = mock.clock(on)
  on('store.get', (_$, e) => {
    if (e.key.startsWith('agents:')) {
      gets.push(e.key)
      if (flags.down) {
        return { deny: 'store down' } as never
      }
    }

    return { value: store.get(e.key) } as never
  })
  on('store.set', (_$, e) => {
    store.set(e.key, e.value)

    return { value: undefined } as never
  })
  on('store.keys', () => ({ value: [...store.keys()] }) as never)
  on('store.delete', (_$, e) => {
    store.delete((e as { key: string }).key)

    return { value: undefined } as never
  })
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('ui.toast', (_$, e) => {
    toasts.push(JSON.stringify(e))

    return { value: undefined } as never
  })
  on('agent.list', () => ({ value: [] }) as never)
  on('turn.complete', () => ({ text: '' }) as never)

  return { store, flags, gets, toasts, clock }
}

/** Opens the pane; the returned function draws it again (an unmount and a mount), which asks for the kept state. */
const mount = async ($: Dollar) => {
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  let ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })

  return async () => {
    await ui.unmount()
    ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })
  }
}

const statusOf = async ($: Dollar) => ((await $.command.run({ command: 'claudeopticon-status', args: '' } as never)) as unknown as { text: string }).text

test('a load that failed is not read again with every render, but after its wait', { timeoutMs: 60_000 }, async ($, on) => {
  const { gets, clock } = rig(on)
  const draw = await mount($)
  const first = gets.length
  expect(first).toBeGreaterThan(0)
  for (let i = 0; i < 6; i += 1) {
    await draw()
  }
  // Six more renders in the same instant: no further read.
  expect(gets.length).toBe(first)
  await clock.advance(40_000)
  await draw()
  expect(gets.length).toBeGreaterThan(first)
})

test('reads that keep failing are told once, the status report says the kept state is not loaded, and it says loaded again after a read works', { timeoutMs: 120_000 }, async ($, on) => {
  const { flags, clock, toasts } = rig(on)
  const draw = await mount($)
  for (let i = 0; i < 12; i += 1) {
    await clock.advance(40_000)
    await draw()
  }
  expect(toasts.filter(text => text.includes('cannot read what this session kept')).length).toBe(1)
  const down = await statusOf($)
  expect(down).toContain('Kept state: not loaded (rows')
  expect(down).toMatch(/\d+ failed reads in a row/)
  flags.down = false
  await clock.advance(40_000)
  await draw()
  await clock.advance(1000)
  expect(await statusOf($)).toContain('Kept state: loaded')
})
