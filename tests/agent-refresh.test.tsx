// The agent refresh through the fake engine: refreshes that overlap apply in the order they started, not the order they end.

import { expect, mock, test } from 'claude-code/testing'

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

const settle = async () => {
  for (let n = 0; n < 40; n++) {
    await Promise.resolve()
  }
}

test('an older agent list that answers after a newer one does not overwrite the newer rows', async ($, on) => {
  const clock = mock.clock(on)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('fs.exists', () => ({ value: false }))
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  let calls = 0
  let openFirst: () => void = () => undefined
  const entry = (status: string) => ({ id: 'a1', description: 'Parser', type: 'general-purpose', status })
  on('agent.list', async () => {
    calls += 1
    if (calls === 1) {
      // The first list answers last, and says the agent still runs.
      await new Promise<void>(resolve => {
        openFirst = resolve
      })

      return { value: [entry('running')] } as never
    }

    return { value: [entry('completed')] } as never
  })
  const ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })
  const first = $.agent.spawn({ prompt: 'Work', description: 'Parser', subagentType: 'general-purpose' } as never)
  await settle()
  await clock.advance(10)
  const second = $.agent.spawn({ prompt: 'Work', description: 'Parser', subagentType: 'general-purpose' } as never)
  await settle()
  await clock.advance(10)
  openFirst()
  await Promise.all([first, second])
  await settle()
  const svgs = JSON.stringify(await ui.findAll({ type: 'Svg' }))
  expect(svgs).toContain('Agents: 0 live, 1 of 1 finished.')
})
