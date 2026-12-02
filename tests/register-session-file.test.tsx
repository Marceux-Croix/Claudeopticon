// Engine cases through the fake engine: the bulky per-session values live in the session's own file in the mod
// data folder. A save writes the file (to a temporary name, then moved over it), an older version's store key moves into
// the file and leaves the store, and a file that exists but does not read is never written over.

import { expect, mock, test } from 'claude-code/testing'

declare const setTimeout: (fn: (...a: never[]) => void, ms?: number) => unknown

const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type Dollar = Parameters<Body>[0]
type On = Parameters<Body>[1]

const DATA = '/home/a/data/claudeopticon'
const FILE = `${DATA}/sessions/sess-1.json`
const ROW = { id: 'a1', description: 'Parser #T1', type: 'engineer', status: 'completed', startedAt: 1, endedAt: 2, toolCalls: 3, brief: '' }

/** The faults a case turns on; a flag is read at each call, so a case can turn it on or off in the middle. */
type Flags = {
  failRead: boolean
  /** How many of the next `hookEnv` calls reject. */
  hookEnvFails: number
  /** `hookEnv` answers with no data folder. */
  noDataFolder: boolean
  failMv: boolean
  failRm: boolean
  failList: boolean
  /** The write of a temporary file, of the file itself, and of the `.bad` copy reject. */
  failTempWrite: boolean
  failDirectWrite: boolean
  failBadWrite: boolean
  /** A write or an `exists` that never answers. */
  hangWrite: boolean
  hangExists: boolean
  sessionId: string
  /** What `agent.list` answers. */
  agents: unknown[]
}

/** A store and a disk the test can read; the flags make the disk or the folder call fail. */
function rig(on: On) {
  const store = new Map<string, unknown>()
  const disk = new Map<string, string>()
  const ran: string[][] = []
  const written: string[] = []
  const toasts: string[] = []
  const flags: Flags = { failRead: false, hookEnvFails: 0, noDataFolder: false, failMv: false, failRm: false, failList: false, failTempWrite: false, failDirectWrite: false, failBadWrite: false, hangWrite: false, hangExists: false, sessionId: 'sess-1', agents: [] }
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
  on('ui.toast', (_$, e) => {
    toasts.push(JSON.stringify(e))

    return { value: undefined } as never
  })
  on('session.id', () => ({ value: flags.sessionId }) as never)
  on('process.hookEnv', () => {
    if (flags.hookEnvFails > 0) {
      flags.hookEnvFails -= 1
      return { deny: 'cannot make the data folder' } as never
    }

    return { value: flags.noDataFolder ? {} : { CLAUDE_PLUGIN_DATA: DATA } } as never
  })
  on('process.run', (_$, e) => {
    const argv = (e as unknown as { argv: string[] }).argv
    ran.push(argv)
    if (argv[0] === 'mv' && !flags.failMv && disk.has(argv[2]!)) {
      disk.set(argv[3]!, disk.get(argv[2]!)!)
      disk.delete(argv[2]!)

      return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
    }
    if (argv[0] === 'rm' && !flags.failRm) {
      for (const path of argv.slice(2)) disk.delete(path)

      return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
    }

    return { value: { exitCode: 1, stdout: '', stderr: '' } } as never
  })
  on('fs.exists', (_$, e) => (flags.hangExists ? (new Promise(() => undefined) as never) : ({ value: disk.has(e.path) } as never)))
  on('fs.read', (_$, e) => {
    if (flags.failRead && e.path === FILE) throw new Error('read failed')

    return { value: disk.get(e.path) ?? '' }
  })
  on('fs.write', (_$, e) => {
    const path = (e as { path: string }).path
    if (flags.hangWrite) {
      return new Promise(() => undefined) as never
    }
    if ((flags.failTempWrite && path.endsWith('.tmp')) || (flags.failDirectWrite && !path.endsWith('.tmp') && !path.endsWith('.bad')) || (flags.failBadWrite && path.endsWith('.bad'))) {
      throw new Error('disk full')
    }
    written.push(path)
    disk.set(path, (e as { text: string }).text)

    return { value: undefined } as never
  })
  on('fs.list', (_$, e) => {
    if (flags.failList) throw new Error('list failed')
    const dir = `${(e as { path?: string }).path ?? ''}/`
    const names = [...disk.keys()].filter(path => path.startsWith(dir) && !path.slice(dir.length).includes('/')).map(path => path.slice(dir.length))

    return { value: names.map(name => ({ name, kind: 'file', size: 1, mtimeMs: 1, isLink: false })) } as never
  })
  on('agent.list', () => ({ value: flags.agents }) as never)
  on('turn.complete', () => ({ text: '' }) as never)

  return { store, disk, ran, written, toasts, flags, clock }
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

// ---------------------------------------------------------------- failure branches of the file

const RUNNING = { id: 'n1', description: 'New work', type: 'engineer', status: 'running' }
const TURN = (id: string) => ({ answer: '', durationMs: 1, isAborted: false, turnId: id }) as never
const rowIds = (disk: Map<string, string>, path = FILE) => ((JSON.parse(disk.get(path) ?? '{}') as { agents?: { id: string }[] }).agents ?? []).map(row => row.id)
const rowsOfStore = (store: Map<string, unknown>) => ((store.get('agents:sess-1') as { id: string }[] | undefined) ?? []).map(row => row.id)

/** Waits (advancing the test clock) until `work` settles or `maxMs` of test time has passed; true when it settled. */
async function settles(clock: ReturnType<typeof mock.clock>, work: Promise<unknown>, maxMs: number): Promise<boolean> {
  let isDone = false
  void work.then(
    () => {
      isDone = true
    },
    () => {
      isDone = true
    },
  )
  for (let t = 0; t < maxMs && !isDone; t += 1000) {
    await clock.advance(1000)
  }

  return isDone
}

test('a failed data folder call is tried again: the file is read, its rows show, and nothing goes to the store in the meantime', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, flags, clock } = rig(on)
  disk.set(FILE, JSON.stringify({ agents: [ROW], tokens: { tokens: 5000, since: 1 } }))
  flags.hookEnvFails = 1
  const ui = await start($)
  await clock.advance(61_000)
  await $.turn.complete(TURN('t2')).catch(() => undefined)
  expect(JSON.stringify(await ui.findAll({ type: 'Text' }))).toContain('1 finished')
  expect([...store.keys()].filter(key => /^(agents|agents-base|agents-cut|series|tokens):/.test(key))).toEqual([])
  expect(rowIds(disk)).toEqual(['a1'])
})

test('a hookEnv that rejects every time puts the values in the store after READ_GIVE_UP tries, and says so once', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, flags, clock, toasts } = rig(on)
  flags.hookEnvFails = 1000
  flags.agents = [RUNNING]
  await start($)
  for (let s = 0; s < 30; s += 1) {
    await clock.advance(5000)
    await $.turn.complete(TURN(`t${s}`)).catch(() => undefined)
  }
  expect(rowsOfStore(store)).toContain('n1')
  expect(toasts.filter(text => text.includes('cannot use the session file')).length).toBe(1)
})

test('a file that never reads is not used after READ_GIVE_UP tries: the save lands in the store, the file is never written over', { timeoutMs: 120_000 }, async ($, on) => {
  const { store, disk, flags, clock } = rig(on)
  const before = JSON.stringify({ agents: [ROW] })
  disk.set(FILE, before)
  flags.failRead = true
  flags.agents = [RUNNING]
  await start($)
  for (let s = 0; s < 40; s += 1) {
    await clock.advance(5000)
    await $.turn.complete(TURN(`t${s}`)).catch(() => undefined)
  }
  expect(rowsOfStore(store)).toContain('n1')
  expect(disk.get(FILE)).toBe(before)
})

test('a file the mv cannot move is written directly, the temporary file is removed and the store key goes', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, ran, flags } = rig(on)
  flags.failMv = true
  store.set('agents:sess-1', [ROW])
  await start($)
  expect(rowIds(disk)).toEqual(['a1'])
  expect(store.has('agents:sess-1')).toBe(false)
  expect(ran.some(argv => argv[0] === 'rm' && argv.some(arg => arg.endsWith('.tmp')))).toBe(true)
  expect([...disk.keys()].filter(path => path.endsWith('.tmp'))).toEqual([])
})

test('a first write that fails (the temporary file) leaves the value in the store and the file unwritten', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, flags, clock } = rig(on)
  flags.failTempWrite = true
  flags.agents = [RUNNING]
  await start($)
  await clock.advance(61_000)
  await $.turn.complete(TURN('f1')).catch(() => undefined)
  expect(disk.has(FILE)).toBe(false)
  expect(rowsOfStore(store)).toEqual(['n1'])
})

test('a session ID that is no file name is not given a file: the values stay in the store', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, flags, written } = rig(on)
  flags.sessionId = 'a/b'
  store.set('agents:a/b', [ROW])
  await start($)
  expect(written.filter(path => path.startsWith(DATA))).toEqual([])
  expect(disk.size).toBe(0)
  expect(store.has('agents:a/b')).toBe(true)
})

test('a listing of the sessions folder that fails ends the sweep with no file removed and no rejection', { timeoutMs: 240_000 }, async ($, on) => {
  const { store, disk, flags, clock } = rig(on)
  const OLD = `${DATA}/sessions/old-session.json`
  disk.set(OLD, JSON.stringify({ agents: [ROW] }))
  store.set('sessions-recent', [])
  flags.failList = true
  await $.session.start({ cwd: '/repo' } as never).catch(() => undefined)
  await start($)
  for (let s = 0; s < 60; s += 1) {
    await clock.advance(60_000)
  }
  expect(disk.has(OLD)).toBe(true)
  // The listing works again: the file is swept.
  flags.failList = false
  for (let s = 0; s < 60; s += 1) {
    await clock.advance(60_000)
  }
  expect(disk.has(OLD)).toBe(false)
})

test('a temporary file a crash left (the older name and a tagged one) is swept with its session; where rm fails the file is emptied', { timeoutMs: 240_000 }, async ($, on) => {
  const { store, disk, flags, clock } = rig(on)
  const dir = `${DATA}/sessions`
  disk.set(`${dir}/crashed.json.tmp`, '{"agents":[]}')
  disk.set(`${dir}/crashed2.json.ab12c3.tmp`, '{"agents":[]}')
  disk.set(`${dir}/stuck.json`, JSON.stringify({ agents: [ROW] }))
  flags.failRm = true
  store.set('sessions-recent', [])
  await $.session.start({ cwd: '/repo' } as never).catch(() => undefined)
  await start($)
  for (let s = 0; s < 60; s += 1) {
    await clock.advance(60_000)
  }
  expect(disk.get(`${dir}/stuck.json`)).toBe('{}')
  flags.failRm = false
  for (let s = 0; s < 60; s += 1) {
    await clock.advance(60_000)
  }
  expect(disk.has(`${dir}/crashed.json.tmp`)).toBe(false)
  expect(disk.has(`${dir}/crashed2.json.ab12c3.tmp`)).toBe(false)
})

// ---------------------------------------------------------------- a failed write does not leave an older file as the truth

test('a value the file holds is not sent to the store when the file write fails: the save is retried and told, and the file takes the newer value once it writes', { timeoutMs: 120_000 }, async ($, on) => {
  const { store, disk, flags, clock, toasts } = rig(on)
  store.set('agents:sess-1', [ROW])
  await start($)
  expect(rowIds(disk)).toEqual(['a1'])
  flags.failTempWrite = true
  flags.agents = [RUNNING]
  for (let s = 0; s < 8; s += 1) {
    await clock.advance(30_000)
    await $.turn.complete(TURN(`f${s}`)).catch(() => undefined)
  }
  // The store holds no newer copy that a reload would not read.
  expect(store.has('agents:sess-1')).toBe(false)
  expect(rowIds(disk)).toEqual(['a1'])
  expect(toasts.some(text => text.includes('cannot save to the session file'))).toBe(true)
  flags.failTempWrite = false
  for (let s = 0; s < 12; s += 1) {
    await clock.advance(30_000)
    await $.turn.complete(TURN(`g${s}`)).catch(() => undefined)
  }
  expect(rowIds(disk)).toContain('n1')
  expect(store.has('agents:sess-1')).toBe(false)
})

// ---------------------------------------------------------------- a damaged file

test('a file that reads but is not a record is kept as .bad before it is written over', { timeoutMs: 60_000 }, async ($, on) => {
  const { disk } = rig(on)
  const cut = '{"agents":[{"id":"a1","desc'
  disk.set(FILE, cut)
  await start($)
  expect(disk.get(`${FILE}.bad`)).toBe(cut)
})

test('a damaged file that cannot be kept is not written over', { timeoutMs: 60_000 }, async ($, on) => {
  const { disk, flags, clock } = rig(on)
  const cut = '{"agents":[{"id":"a1","desc'
  disk.set(FILE, cut)
  flags.failBadWrite = true
  flags.agents = [RUNNING]
  await start($)
  for (let s = 0; s < 3; s += 1) {
    await clock.advance(5000)
    await $.turn.complete(TURN(`d${s}`)).catch(() => undefined)
  }
  expect(disk.get(FILE)).toBe(cut)
})

// ---------------------------------------------------------------- a session ID that changes

test('after the session ID changes (a /clear) the values are written to the new ID file, and the old file is not rewritten', { timeoutMs: 60_000 }, async ($, on) => {
  const { store, disk, flags } = rig(on)
  store.set('agents:sess-1', [ROW])
  await start($)
  const first = disk.get(FILE)
  expect(first).toBeDefined()
  flags.sessionId = 'sess-2'
  await $.turn.complete(TURN('t2')).catch(() => undefined)
  await $.turn.complete(TURN('t3')).catch(() => undefined)
  expect(rowIds(disk, `${DATA}/sessions/sess-2.json`)).toEqual(['a1'])
  expect(disk.get(FILE)).toBe(first)
})

// ---------------------------------------------------------------- writes under their own names, and the time limit

test('each write of the file goes to a temporary name of its own', { timeoutMs: 120_000 }, async ($, on) => {
  const { disk, written, flags, clock } = rig(on)
  disk.set(FILE, JSON.stringify({ agents: [ROW] }))
  await start($)
  for (let s = 0; s < 4; s += 1) {
    await clock.advance(30_000)
    flags.agents = [{ ...RUNNING, id: `n${s}` }]
    await $.turn.complete(TURN(`w${s}`)).catch(() => undefined)
  }
  const temps = written.filter(path => path.endsWith('.tmp'))
  expect(temps.length).toBeGreaterThan(1)
  expect(new Set(temps).size).toBe(temps.length)
})

test('a file write that never answers holds one turn end for the store limit, no turn end after it, and turn ends wait for the flush again once it answers', { timeoutMs: 120_000 }, async ($, on) => {
  const { disk, flags, clock } = rig(on)
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'n1' }))
  disk.set(FILE, JSON.stringify({ agents: [ROW] }))
  await start($)
  const spawn = () => $.agent.spawn({ prompt: 'p', description: 'New work', subagentType: 'engineer' } as never)
  flags.hangWrite = true
  flags.agents = [RUNNING]
  await spawn()
  const first = $.turn.complete(TURN('h1'))
  // Held while the write is out, and no longer than the store limit (5 s), not the fs limit (20 s).
  expect(await settles(clock, first, 3000)).toBe(false)
  expect(await settles(clock, first, 4000)).toBe(true)
  flags.agents = [RUNNING, { ...RUNNING, id: 'n2' }]
  await spawn()
  const second = $.turn.complete(TURN('h2'))
  const outcome = await Promise.race([second.then(() => 'returned'), new Promise<string>(resolve => setTimeout(() => resolve('held'), 300))])
  expect(outcome).toBe('returned')
  // The hung write gave no answer: the file keeps what it held.
  expect(rowIds(disk)).toEqual(['a1'])
  // The disk answers again (the hung calls are given up after the fs limit): the flush is waited for again.
  flags.hangWrite = false
  await clock.advance(25_000)
  flags.agents = [RUNNING, { ...RUNNING, id: 'n2' }, { ...RUNNING, id: 'n3' }]
  await spawn()
  await $.turn.complete(TURN('h3'))
  expect(rowIds(disk)).toContain('n3')
})

test('a file read that never answers holds one agent spawn for the store limit, and none after it', { timeoutMs: 120_000 }, async ($, on) => {
  const { flags, clock } = rig(on)
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  flags.hangExists = true
  expect(await settles(clock, $.agent.spawn({ prompt: 'p', description: 'T', subagentType: 'engineer' } as never), 20_000)).toBe(true)
  const next = $.agent.spawn({ prompt: 'p', description: 'T', subagentType: 'engineer' } as never)
  const outcome = await Promise.race([next.then(() => 'returned'), new Promise<string>(resolve => setTimeout(() => resolve('held'), 300))])
  expect(outcome).toBe('returned')
})

// ---------------------------------------------------------------- the end of the session

test('the end of the session saves what changed, at once and without a clock advance', { timeoutMs: 60_000 }, async ($, on) => {
  const { disk, flags, clock } = rig(on)
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'n1' }))
  disk.set(FILE, JSON.stringify({ agents: [ROW] }))
  await start($)
  flags.agents = [RUNNING]
  // The spawn refreshes the rows; the save is not due for SAVE_EVERY_MS, so only a flush writes it.
  await $.agent.spawn({ prompt: 'p', description: 'New work', subagentType: 'engineer' } as never)
  await clock.advance(2000)
  expect(rowIds(disk)).toEqual(['a1'])
  await $.session.end({ reason: 'other' } as never).catch(() => undefined)
  expect(rowIds(disk)).toContain('n1')
})

// ---------------------------------------------------------------- the state the status command names

test('the status report names the session file in use', { timeoutMs: 60_000 }, async ($, on) => {
  rig(on)
  await start($)
  const text = ((await $.command.run({ command: 'claudeopticon-status', args: '' } as never)) as unknown as { text: string }).text
  expect(text).toContain(`Session file: ${FILE}.`)
  expect(text).toContain('Kept state:')
})

test('the status report says why the values are in the store: no data folder, and a file given up', { timeoutMs: 60_000 }, async ($, on) => {
  const { flags } = rig(on)
  flags.noDataFolder = true
  await start($)
  const text = ((await $.command.run({ command: 'claudeopticon-status', args: '' } as never)) as unknown as { text: string }).text
  expect(text).toContain('Session file: not used: no plugin data folder; values are in the shared store.')
})

// ---------------------------------------------------------------- the brief of an ended agent

test('an agent that ended is kept with its brief, so a reload and a resume still link its tickets by the IDs in it', { timeoutMs: 60_000 }, async ($, on) => {
  const { disk, flags, clock } = rig(on)
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  await start($)
  flags.agents = [{ id: 'a1', description: 'Run tests', type: 'engineer', status: 'running' }]
  await $.agent.spawn({ prompt: 'Work on #T2 now', description: 'Run tests', subagentType: 'engineer' } as never)
  flags.agents = [{ id: 'a1', description: 'Run tests', type: 'engineer', status: 'completed' }]
  await clock.advance(61_000)
  await $.turn.complete(TURN('e1')).catch(() => undefined)
  const rows = (JSON.parse(disk.get(FILE) ?? '{}') as { agents?: { id: string; status: string; brief: string }[] }).agents ?? []
  expect(rows.map(row => `${row.id}:${row.status}`)).toEqual(['a1:completed'])
  expect(rows[0]!.brief).toMatch(/#t2/i)
})
