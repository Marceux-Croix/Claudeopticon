// Unit cases of the bounded engine calls, on a fake engine: the timeout a command is given, and the stall mark of a file call.

import { expect, test } from 'claude-code/testing'

import type { EngineInterface } from 'claude-code'

import { fsTimed, runInTime } from '../hooks/fs-bounds'
import { stalledKeys } from '../hooks/state'
import { RUN_LIMIT_MS, STORE_LIMIT_MS } from '../hooks/time-limit'

const settle = async () => {
  for (let i = 0; i < 20; i += 1) {
    await Promise.resolve()
  }
}

/** A fake engine: `run` records each call's arguments; the timers wait for the test to fire them. */
function fakeEngine() {
  const calls: { argv: string[]; init: { cwd?: string; timeoutMs?: number } | undefined }[] = []
  const timers: { ms: number; fire: () => void }[] = []
  const $ = {
    process: { run: (argv: string[], init?: { cwd?: string; timeoutMs?: number }) => (calls.push({ argv, init }), Promise.resolve({ exitCode: 0, stdout: '', stderr: '' })) },
    clock: { after: (ms: number, fire: () => void) => (timers.push({ ms, fire }), undefined) },
  } as unknown as EngineInterface

  return { $, calls, timers }
}

test('a command is run with a timeout one second past the mod\'s own limit, with and without a folder', async () => {
  const { $, calls } = fakeEngine()
  await runInTime($, ['rmdir', '/x'])
  await runInTime($, ['ls', '-a'], { cwd: '/repo' })
  expect(calls.map(call => call.init?.timeoutMs)).toEqual([RUN_LIMIT_MS + 1000, RUN_LIMIT_MS + 1000])
  expect(calls[1]!.init?.cwd).toBe('/repo')
  expect(calls[0]!.init?.cwd).toBeUndefined()
})

test('a file call that gives no answer within the store limit rejects and marks its key; any answer clears the mark', async () => {
  stalledKeys.clear()
  const { $, timers } = fakeEngine()
  const never = new Promise<never>(() => undefined)
  const hung = fsTimed($, 'session-file', () => never).then(
    () => 'answered',
    (error: unknown) => (error as Error).name,
  )
  await settle()
  // The fs bucket's own 5 s timer only closes the bucket; the store limit's timer is the one that gives the call up.
  const limits = timers.filter(one => one.ms === STORE_LIMIT_MS)
  expect(limits.length).toBeGreaterThan(0)
  expect(stalledKeys.has('session-file')).toBe(false)
  for (const limit of limits) {
    limit.fire()
  }
  expect(await hung).not.toBe('answered')
  expect(stalledKeys.has('session-file')).toBe(true)
  // A call that answers (a value, or another error) clears the mark.
  await fsTimed($, 'session-file', () => Promise.resolve(1))
  expect(stalledKeys.has('session-file')).toBe(false)
  stalledKeys.add('session-file')
  await fsTimed($, 'session-file', () => Promise.reject(new Error('disk full'))).catch(() => undefined)
  expect(stalledKeys.has('session-file')).toBe(false)
})
