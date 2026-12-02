// Claim times of the ID claim folders: the engine lists a directory with mtimeMs 0, so each claim's time
// comes from fs.stat, in the session's own folder and in the repo's other folder alike. Two folders, as the
// fake repo of register-j2-claim-folders.test.tsx.

import { expect, test } from 'claude-code/testing'

import { blockIds, CLAIM_MS } from '../hooks/id-blocks'

type TestApi = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[0]
type OnApi = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[1]
const PANE = { component: 'Pane', requestId: 'claudeopticon', props: { title: 'Claudeopticon', isFocused: false, bodyColumns: 60, placement: 'dock' } } as never as { component: 'Pane'; requestId: string; props: never }
const R = '/repo'
const T = `${R}/.claude_todo/TODO.md`
const GIT_CLAIMS = `${R}/.git/claudeopticon/id-claims`
const WORK_CLAIMS = `${R}/.claude_work/claudeopticon-id-claims`
const NOW = CLAIM_MS * 3

/** A fake repo with a writable `.git`: claim entries by path with the ms each was made; fs.list gives a directory mtimeMs 0; fs.stat gives the made time, or fails for a path of `statFails`. */
function repo(on: OnApi, claims: Map<string, number>, statFails: ReadonlySet<string>) {
  const calls: string[] = []
  on('process.run', (_$, e) => {
    const argv = (e as unknown as { argv: string[] }).argv
    calls.push(argv.join(' '))
    const out = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '' } }) as never
    if (argv[0] === 'printenv') {
      return argv[1] === 'HOME' ? out('/home/a\n') : out('', 1)
    }
    if (argv[0] === 'uname') {
      return out('Darwin\n')
    }
    if (argv[0] === 'mkdir') {
      const path = argv[argv.length - 1]!
      if (argv[1] === '-p') {
        return out('')
      }
      if (claims.has(path)) {
        return out('', 1)
      }
      claims.set(path, NOW)

      return out('')
    }
    if (argv[0] === 'rmdir') {
      return out('', claims.delete(argv[argv.length - 1]!) ? 0 : 1)
    }
    if (argv[0] === 'git' && argv[1] === 'rev-parse') {
      return out(`${R}\n${R}/.git\n${R}/.git\n\n`)
    }

    return out(argv.includes('--directory') ? '' : '.claude_todo/TODO.md')
  })
  const inside = (path: string) => path === R || path.startsWith(`${R}/`)
  on('fs.exists', (_$, e) => ({ value: e.path.endsWith('.git') || claims.has(e.path) || e.path === T || e.path === `${R}/.claude_todo` }))
  on('fs.stat', (_$, e) => {
    if (e.path.startsWith('/home/a/.claude') || statFails.has(e.path)) {
      throw new Error('EIO')
    }

    return { value: { kind: e.path === T ? 'file' : 'dir', size: 0, mtimeMs: claims.get(e.path) ?? 1, isLink: false, realPath: inside(e.path) ? e.path : R } } as never
  })
  on('fs.list', (_$, e) => {
    if (e.path.includes('id-claims')) {
      return { value: [...claims].filter(([path]) => path.startsWith(`${e.path}/`)).map(([path]) => ({ name: path.slice(e.path.length + 1), kind: 'dir', size: 0, mtimeMs: 0, isLink: false })) } as never
    }

    return { value: [{ name: 'TODO.md', kind: 'file', size: 1, mtimeMs: 2, isLink: false }] } as never
  })
  on('fs.read', () => ({ value: '- [ ] #T0001 a' }))
  on('fs.write', () => ({ value: undefined }) as never)
  on('agent.list', () => ({ value: [] }))

  return { calls }
}

/** One prompt in a repo whose clock is CLAIM_MS * 3: the mkdir calls of the claim, the claims left, and the IDs offered. */
async function offerWith($: TestApi, on: OnApi, claims: Map<string, number>, statFails: ReadonlySet<string> = new Set()) {
  on('clock.now', () => ({ value: NOW }) as never)
  on('clock.every', () => ({ value: { cancel: () => undefined } }) as never)
  on('clock.after', () => ({ value: { cancel: () => undefined } }) as never)
  const shared = new Map<string, unknown>()
  on('store.get', (_$, e) => ({ value: shared.get(e.key) }) as never)
  on('store.set', (_$, e) => (shared.set(e.key, e.value), { value: undefined }) as never)
  on('session.id', () => ({ value: 'sess-1' }) as never)
  const fake = repo(on, claims, statFails)
  let ctx: readonly string[] = []
  on('prompt.submit', (_$, e) => {
    ctx = e.context ?? []

    return { text: e.text, context: e.context }
  })
  await $.command.run({ command: 'claudeopticon', args: '' } as never).catch(() => undefined)
  await $.ui.mount({ plugin: 'claudeopticon', surface: 'desktop', ...PANE })
  await $.prompt.submit({ text: 'go' } as never)
  const line = ctx.join('\n').split('\n').find(one => one.startsWith('Next free ticket IDs'))
  const ids = line === undefined ? [] : [...line.matchAll(/#(T\w+)/g)].map(m => m[1]!.toLowerCase())

  return { mkdirs: fake.calls.filter(one => one.startsWith('mkdir -- ')), ids }
}

test('a live claim in the other claim folder, listed with mtimeMs 0, is passed over by its stat time', async ($, on) => {
  // The fallback folder holds block 0, made a second ago; the list shows 0 ms, only the stat knows its age.
  const claims = new Map<string, number>([[`${WORK_CLAIMS}/0`, NOW - 1000]])
  const { mkdirs, ids } = await offerWith($, on, claims)
  expect(mkdirs).toEqual([`mkdir -- ${GIT_CLAIMS}/1`])
  expect(ids).toEqual(blockIds([], 1, 3).map(id => id.toLowerCase()))
  expect([...claims.keys()].sort()).toEqual([`${WORK_CLAIMS}/0`, `${GIT_CLAIMS}/1`].sort())
})

test('a claim whose stat fails counts as live, so the newest generation holds its block against an older stale one', async ($, on) => {
  // Generation 0 is old; generation 1 is the newest but its stat fails. Dropped, it would let this session take generation 1 over.
  const claims = new Map<string, number>([[`${GIT_CLAIMS}/0`, 0], [`${GIT_CLAIMS}/0.1`, NOW - 1000]])
  const { mkdirs, ids } = await offerWith($, on, claims, new Set([`${GIT_CLAIMS}/0.1`]))
  expect(mkdirs).toEqual([`mkdir -- ${GIT_CLAIMS}/1`])
  expect(ids).toEqual(blockIds([], 1, 3).map(id => id.toLowerCase()))
})
