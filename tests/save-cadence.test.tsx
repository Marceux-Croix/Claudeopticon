// Unit cases of the save cadence: the flush that stays within a hook's budget. The engine is a fake with a timer the test fires.

import { expect, test } from 'claude-code/testing'

import type { EngineInterface } from 'claude-code'

import { FLUSH_FLOOR_MS, flushWithin } from '../hooks/save-cadence'

const settle = async () => {
  for (let i = 0; i < 20; i += 1) {
    await Promise.resolve()
  }
}

/** A fake engine whose one timer records its delay and fires when the test says. */
function fakeEngine() {
  const timers: { ms: number; fire: () => void }[] = []
  const $ = { clock: { after: (ms: number, fire: () => void) => (timers.push({ ms, fire }), undefined) } } as unknown as EngineInterface

  return { $, timers }
}

test('flushWithin sets its limit at the budget less the floor, and goes on when that time is up and the flush gave no answer', async () => {
  const { $, timers } = fakeEngine()
  let started = false
  let isDone = false
  void flushWithin($, () => ((started = true), new Promise<void>(() => undefined)), { remainingMs: 1500 }).then(() => {
    isDone = true
  })
  await settle()
  expect(started).toBe(true)
  expect(timers.map(one => one.ms)).toEqual([1500 - FLUSH_FLOOR_MS])
  expect(isDone).toBe(false)
  timers[0]!.fire()
  await settle()
  expect(isDone).toBe(true)
})

test('flushWithin does not start the flush with less than the floor left, and starts it at the floor', async () => {
  for (const [remainingMs, isStarted] of [[FLUSH_FLOOR_MS - 1, false], [0, false], [-5, false], [FLUSH_FLOOR_MS, true]] as const) {
    const { $ } = fakeEngine()
    let started = false
    await flushWithin($, () => ((started = true), Promise.resolve()), { remainingMs })
    expect(started).toBe(isStarted)
  }
})

test('flushWithin waits for the whole flush where the budget meters nothing, and a flush that rejects does not reject the hook', async () => {
  const { $, timers } = fakeEngine()
  let release = () => {}
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  let isDone = false
  void flushWithin($, () => gate, { remainingMs: Infinity }).then(() => {
    isDone = true
  })
  await settle()
  expect(timers).toEqual([])
  expect(isDone).toBe(false)
  release()
  await settle()
  expect(isDone).toBe(true)
  await flushWithin(fakeEngine().$, () => Promise.reject(new Error('write failed')), { remainingMs: 1000 })
})
