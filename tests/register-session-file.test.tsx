// Engine cases through the fake engine: the bulky per-session values live in the session's own file in the mod
// data folder. A save writes the file (to a temporary name, then moved over it), an older version's store key moves into
// the file and leaves the store, and a file that exists but does not read is never written over.

import { expect, mock, test } from 'claude-code/testing'

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]

const DATA = '/home/a/data/claudeopticon'
const FILE = `${DATA}/sessions/sess-1.json`
const ROW = { id: 'a1', description: 'Parser #T1', type: 'engineer', status: 'completed', startedAt: 1, endedAt: 2, toolCalls: 3, brief: '' }

/** A store and a disk the test can read; `failRead` makes the session file's read reject. */
function rig(on: On) {
  const store = new Map<string, unknown>()
  const disk = new Map<string, string>()
  const ran: string[][] = []
  const flags = { failRead: false }
  const clock = mock.clock(on)
  on('store.get', (_$, e) => ({ value: store.get(e.key) }) as never)
  on('store.set', (_$, e) => {
    store.set(e.key, e.value)

    return { value: undefined } as never
  })
  on('store.delete', (_$, e) => {
    store.delete((e as { key: string }).key)

    return { value: undefined } as never
  })
  on('store.keys', () => ({ value: [...store.keys()] }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  on('process.hookEnv', () => ({ value: { CLAUDE_PLUGIN_DATA: DATA } }) as never)
  on('process.run', (_$, e) => {
    const argv = (e as unknown as { argv: string[] }).argv
    ran.push(argv)
    if (argv[0] === 'mv' && disk.has(argv[2]!)) {
      disk.set(argv[3]!, disk.get(argv[2]!)!)
      disk.delete(argv[2]!)

      return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
    }
    if (argv[0] === 'rm') {
      for (const path of argv.slice(2)) disk.delete(path)

      return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
    }

    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  on('fs.exists', (_$, e) => ({ value: disk.has(e.path) }))
  on('fs.read', (_$, e) => {
    if (flags.failRead && e.path === FILE) throw new Error('read failed')

    return { value: disk.get(e.path) ?? '' }
  })
  on('fs.write', (_$, e) => {
    disk.set((e as { path: string }).path, (e as { text: string }).text)

    return { value: undefined } as never
  })
  on('fs.list', (_$, e) => {
    const dir = `${(e as { path?: string }).path ?? ''}/`
    const names = [...disk.keys()].filter(path => path.startsWith(dir) && !path.slice(dir.length).includes('/')).map(path => path.slice(dir.length))

    return { value: names.map(name => ({ name, kind: 'file', size: 1, mtimeMs: 1, isLink: false })) } as never
  })
  on('agent.list', () => ({ value: [] }) as never)
  on('turn.complete', () => ({ text: '' }) as never)

  return { store, disk, ran, flags, clock }
}

async function start($: Dollar) {
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  const ui = await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })
  // A turn's end flushes the saves.
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1' } as never).catch(() => undefined)

  return ui
}

test('an older version\'s rows move from the store into the session file, written whole and moved into place', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, ran } = rig(on)
  store.set('agents:sess-1', [ROW])
  const ui = await start($)
  expect(disk.has(FILE)).toBe(true)
  expect(disk.has(`${FILE}.tmp`)).toBe(false)
  const kept = JSON.parse(disk.get(FILE)!) as Record<string, unknown>
  expect((kept.agents as { id: string }[]).map(row => row.id)).toEqual(['a1'])
  expect(store.has('agents:sess-1')).toBe(false)
  expect(ran.some(argv => argv[0] === 'mv' && argv[3] === FILE)).toBe(true)
  // The finished agent still shows: the rows were read before they moved.
  expect(JSON.stringify(await ui.findAll({ type: 'Text' }))).toContain('1 finished')
})

test('a session file that exists but does not read is never written over, and its values do not come from the store', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, flags } = rig(on)
  const before = JSON.stringify({ agents: [ROW], tokens: { tokens: 5000, since: 1 } })
  disk.set(FILE, before)
  store.set('tokens:sess-1', { tokens: 1, since: 1 })
  flags.failRead = true
  await start($)
  expect(disk.get(FILE)).toBe(before)
  // Once it reads, its values load.
  flags.failRead = false
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't2' } as never).catch(() => undefined)
  expect((JSON.parse(disk.get(FILE)!) as { tokens: { tokens: number } }).tokens.tokens).toBe(5000)
})

test('the sweep removes the file of a session gone from the session list, after its confirm wait', { timeoutMs: 180_000 }, async ($, on) => {
  const { store, disk, clock } = rig(on)
  const OLD = `${DATA}/sessions/old-session.json`
  disk.set(OLD, JSON.stringify({ agents: [ROW] }))
  store.set('sessions-recent', [])
  await $.session.start({ cwd: '/repo' } as never).catch(() => undefined)
  await start($)
  for (let s = 0; s < 60; s += 1) {
    await clock.advance(60_000)
  }
  expect(disk.has(OLD)).toBe(false)
  expect(disk.has(FILE)).toBe(true)
})
