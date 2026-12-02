// The global todo folders: HOME and CLAUDE_CONFIG_DIR come from the engine's environment call, not a child process.

import { expect, test } from 'claude-code/testing'

import { loadGlobals } from '../hooks/global-folders'
import { globalDirs } from '../hooks/repo-folders'
import { S } from '../hooks/state'

declare const setTimeout: (fn: (...a: never[]) => void, ms?: number) => unknown

type Env = Record<string, string | undefined>

/** A fake engine for `loadGlobals`: `env.get` answers from `env` (or never, or is missing), `process.run` counts its calls. */
function fake(env: Env | 'never' | 'missing', runs: string[][] = [], timers: (() => void)[] = []) {
  return {
    ...(env === 'missing' ? {} : { env: { get: (name: string) => (env === 'never' ? new Promise<string | undefined>(() => undefined) : Promise.resolve(env[name])) } }),
    process: { run: async (argv: string[]) => (runs.push(argv), { exitCode: 1, stdout: '', stderr: '' }) },
    fs: { stat: async () => { throw new Error('ENOENT') } },
    clock: { after: (_ms: number, fire: () => void) => void timers.push(fire) },
    ui: { toast: async () => undefined },
  } as never
}

test('HOME and CLAUDE_CONFIG_DIR come from env.get, with no process run', async () => {
  const runs: string[][] = []
  await loadGlobals(fake({ HOME: '/home/a', CLAUDE_CONFIG_DIR: '/cfg' }, runs))
  expect(runs).toEqual([])
  expect(S.globalsKnown).toBe(true)
  expect(globalDirs.has('/home/a/.claude/.claude_todo')).toBe(true)
  expect(globalDirs.has('/cfg/.claude_todo')).toBe(true)
})

test('a variable that is unset, empty, or no absolute path gives no folder, and no process is run', async () => {
  const runs: string[][] = []
  // Unset HOME and USERPROFILE: no home is known.
  await loadGlobals(fake({}, runs))
  expect(S.globalsKnown).toBe(false)
  expect(runs).toEqual([])
  // A relative HOME, and an empty one, are not folders.
  await loadGlobals(fake({ HOME: 'relative/home', CLAUDE_CONFIG_DIR: '' }, runs))
  expect(S.globalsKnown).toBe(false)
  expect(globalDirs.has('relative/home/.claude/.claude_todo')).toBe(false)
  expect(runs).toEqual([])
})

test('an env.get that never answers fails closed after the limit: no home is known, and no process is run', async () => {
  const runs: string[][] = []
  const timers: (() => void)[] = []
  const loading = loadGlobals(fake('never', runs, timers))
  // Let the calls start, then fire every timer the engine was given.
  await new Promise(resolve => setTimeout(resolve, 5))
  timers.forEach(fire => fire())
  await new Promise(resolve => setTimeout(resolve, 5))
  timers.forEach(fire => fire())
  await new Promise(resolve => setTimeout(resolve, 5))
  timers.forEach(fire => fire())
  await loading
  expect(S.globalsKnown).toBe(false)
  expect(runs).toEqual([])
})

test('an engine with no env.get falls back to printenv', async () => {
  const runs: string[][] = []
  await loadGlobals(fake('missing', runs))
  expect(runs.some(argv => argv[0] === 'printenv' && argv[1] === 'HOME')).toBe(true)
})
