// Engine cases through the fake engine, split from register.test.tsx so no test file passes the runner limit.
// One responsibility: the end-to-end cases named by the comment below.

import { expect, mock, test } from 'claude-code/testing'

import { KEPT_SESSIONS, readKeptTickets } from '../hooks/kept-records'

// ---------------------------------------------------------------- 
{
const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }

type Ctx = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[0]
type On = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[1]
type Faults = { exists?: (p: string) => boolean; list?: (p: string) => boolean; read?: (p: string) => boolean; write?: (p: string) => boolean; get?: (key: string) => boolean; set?: (key: string) => boolean }
type Listed = { id: string; description: string; type: string; status: string }

/**
 * A fake repo, a copy of the one in register-engine-faults.test.tsx: files by absolute path, a store, a session ID and an agent
 * list, each able to fail. Two more options: `real` gives a path's real path (default: the path),
 * and `badList` makes a folder list answer with no list at all, so the scan pass throws.
 */
function rig(on: On, files: Record<string, string>, opts: { faults?: Faults; session?: string; store?: Map<string, unknown>; agents?: () => Listed[]; listed?: string[]; real?: (path: string) => string; badList?: (path: string) => boolean } = {}) {
  const R = '/repo'
  const store = opts.store ?? new Map<string, unknown>()
  const sets: string[] = []
  const mtimes = new Map<string, number>()
  const bump = (path: string) => mtimes.set(path, (mtimes.get(path) ?? 2) + 1)
  const inside = (path: string) => path === R || path.startsWith(`${R}/`)
  const names = (dir: string) => Object.keys(files).filter(path => path.startsWith(`${dir}/`) && !path.slice(dir.length + 1).includes('/')).map(path => path.slice(dir.length + 1))
  on('process.run', (_$, e) => {
    const argv = (e as unknown as { argv: string[] }).argv
    // A move of a file the fake holds (the categories file is written through a temporary name and moved).
    if (argv[0] === 'mv' && argv[1] === '-f' && files[argv[2]!] !== undefined) {
      files[argv[3]!] = files[argv[2]!]!
      delete files[argv[2]!]
    
      return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
    }
    const out = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '' } }) as never
    if (argv[0] === 'printenv') {
      return argv[1] === 'HOME' ? out('/home/a\n') : ({ value: { exitCode: 1, stdout: '', stderr: '' } } as never)
    }
    if (argv[0] === 'uname') {
      return out('Darwin\n')
    }

    return argv[1] === 'rev-parse' ? out(`${R}\n${R}/.git\n`) : out(argv.includes('--directory') ? '' : (opts.listed ?? ['.claude_todo/TODO.md']).join('\0'))
  })
  const fail = (what: string) => {
    throw new Error(`EIO ${what}`)
  }
  const at = (path: string) => (inside(path) ? path : !path.includes('.claude_todo') && !path.includes('.git') ? R : path.endsWith('.claude_todo') ? `${R}/.claude_todo` : `${R}/.claude_todo/${path.split('/').pop()}`)
  on('fs.exists', (_$, e) => {
    const path = at(e.path)
    if (opts.faults?.exists?.(path)) {
      fail('exists')
    }

    return { value: e.path.endsWith('.git') || path in files || Object.keys(files).some(one => one.startsWith(`${path}/`)) }
  })
  on('fs.stat', (_$, e) => {
    if (e.path.startsWith('/home/a')) {
      throw new Error('ENOENT')
    }
    const path = at(e.path)

    return { value: { kind: path in files ? 'file' : 'dir', size: 0, mtimeMs: 1, isLink: false, realPath: opts.real?.(path) ?? path } } as never
  })
  on('fs.list', (_$, e) => {
    const path = at(e.path)
    if (opts.faults?.list?.(path)) {
      fail('list')
    }
    if (opts.badList?.(path)) {
      return { value: null } as never
    }

    return { value: names(path).map(name => ({ name, kind: 'file', size: 1, mtimeMs: mtimes.get(`${path}/${name}`) ?? 2, isLink: false })) } as never
  })
  on('fs.read', (_$, e) => {
    const path = at(e.path)
    if (opts.faults?.read?.(path)) {
      fail('read')
    }

    return { value: files[path] ?? '' }
  })
  on('fs.write', (_$, e) => {
    const path = at(e.path)
    if (opts.faults?.write?.(path)) {
      fail('write')
    }
    files[path] = e.text as string
    bump(path)

    return { value: undefined } as never
  })
  on('store.get', (_$, e) => (opts.faults?.get?.(e.key) ? fail('store') : 0, { value: store.get(e.key) }) as never)
  on('store.set', (_$, e) => {
    if (opts.faults?.set?.(e.key)) {
      fail('store')
    }
    store.set(e.key, e.value)
    sets.push(e.key)

    return { value: undefined } as never
  })
  on('session.id', () => ({ value: opts.session ?? 'sess-1' }) as never)
  on('agent.list', () => ({ value: opts.agents?.() ?? [] }) as never)
  on('command.register', () => ({ value: undefined }) as never)

  return { store, sets, bump }
}

const openPane = async ($: Ctx) => {
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)

  return $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })
}
const TODO = '/repo/.claude_todo/TODO.md'
const ARCHIVE = '/repo/.claude_todo/archive/TODO.md'
const RECORD = `archive-wrote:${ARCHIVE}`
const BOOK = '/repo/.claude_todo/categories.json'
const OTHER = '/repo/mods/x/.claude_todo'
const DONE = '- [x] #T1 Done parser\n  note under it'
const BLOCK = ['- [x] #T1 Done parser', '  note under it']
const LIVE: Listed = { id: 'a1', description: 'Long work', type: 'engineer', status: 'running' }
const turnOf = ($: Ctx, agentId: string) => $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: `t-${agentId}`, agentId } as never).catch(() => undefined)
const bookItems = (files: Record<string, string>) => (files[BOOK] === undefined ? {} : (JSON.parse(files[BOOK]!) as { items: Record<string, string> }).items)

/** A model that answers `reply(prompt)` and records every prompt. */
function fakeModel(on: On, reply: (prompt: string) => string) {
  const prompts: string[] = []
  on('model.complete', (_$, e) => {
    prompts.push(e.prompt)

    return { value: { isAnswered: true, text: reply(e.prompt), usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never
  })

  return prompts
}
const numbers = (prompt: string) => [...prompt.matchAll(/^(\d+)\. /gm)].map(match => match[1]!)
const assignAll = (name: string) => (prompt: string) => JSON.stringify({ categories: [name], assign: Object.fromEntries(numbers(prompt).map(n => [n, name])) })


/** A model with full control: 'empty' = isAnswered false, 'throw' = call fails, else text. */
function rawModel(on: On, reply: (prompt: string) => string) {
  const prompts: string[] = []
  on('model.complete', (_$, e) => {
    prompts.push(e.prompt)
    const out = reply(e.prompt)
    // 'throw' is a transport failure as the engine gives it (an unanswered api-error with no status), which only
    // waits. A real throw, or an HTTP 4xx, may be the items' fault and halves after two (see register-secrets-backoff.test.tsx).
    if (out === 'throw') { return { value: { isAnswered: false, reason: 'api-error', status: null, error: 'network', usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never }
    if (out === 'empty') { return { value: { isAnswered: false, reason: 'empty-reply', usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never }
    return { value: { isAnswered: true, text: out, usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never
  })
  return prompts
}

// 300 s per test, half the 600 s per-file kill, so a hung test fails as itself
// and the other tests of the file still report; three times the slowest measured run (90 s, in a
// full suite at load 10). A larger clock step does not make these cheaper: the mod's 1 s ticker
// fires once per simulated second however the clock is moved (growth test: 81.4 s at 10 s steps,
// 81.0 s at 60 s steps, 72.8 s with clock.set jumps, 5.2 s with a 60 s tick). Typed, no cast.
const T = { timeoutMs: 300_000 }
const claimsOf = (store: Map<string, unknown>) => readKeptTickets(store.get('orchestrator:sess-1')).map(([key]) => key)
const rowsOf = (store: Map<string, unknown>) => (store.get('agents:sess-1') as { id: string; status: string }[] | undefined) ?? []
const sixtyOne = (poisonAt: number) => Array.from({ length: 61 }, (_, i) => `- [ ] #T${i + 1} ${i === poisonAt ? 'poison item' : `item ${i + 1}`}`).join('\n')

/**
 * Property: a batch whose reply is empty (a refusal with no text) is halved like an
 * unparsable one, so the queue moves past the poison item and every good item is sorted. Three
 * states: the poison item first in the queue, in the middle, and last (the limit of the range).
 */
for (const [label, at] of [['first', 0], ['in the middle', 30], ['last', 60]] as const) {
  test(`an empty reply to a batch with the poison item ${label} halves the batch and sorts the rest in 24 h`, T, async ($, on) => {
    const clock = mock.clock(on)
    const files: Record<string, string> = { [TODO]: sixtyOne(at) }
    rig(on, files)
    const sizes: number[] = []
    rawModel(on, prompt => {
      sizes.push(numbers(prompt).length)

      return prompt.includes('poison item') ? 'empty' : assignAll('Code')(prompt)
    })
    await openPane($)
    // Speed: stops once the 60 good items are sorted (the assertions below read the first two calls and the book); the 24 h cap stays.
    for (let i = 0; i < 8640 && Object.keys(bookItems(files)).length < 60; i += 1) {
      await clock.advance(10_000)
    }
    expect(Object.keys(bookItems(files)).length).toBe(60)
    expect(sizes[0]).toBe(60)
    // With the poison item last, the first batch of 60 has none: it parses, and the poison item then goes alone.
    expect(sizes[1]).toBe(at === 60 ? 1 : 30)
  })
}
}
