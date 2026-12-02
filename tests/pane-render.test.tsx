// Unit cases of the pane time: the clock the refresh read sets it, and the rows only before that.

import { expect, test } from 'claude-code/testing'

import { paneTime } from '../hooks/pane-render'

test('the pane time is the clock the last refresh read, even when a row is stamped later (a clock set back)', () => {
  expect(paneTime(1_000, [{ startedAt: 500 }, { startedAt: 600, endedAt: 9_000_000 }])).toBe(1_000)
  // A row stamped ahead by one tick is no exception: the clock rules.
  expect(paneTime(1_000, [{ startedAt: 1_001 }])).toBe(1_000)
  expect(paneTime(1, [{ startedAt: 5_000 }])).toBe(1)
})

test('before any refresh has read the clock, the latest row time sets the pane time', () => {
  expect(paneTime(0, [{ startedAt: 500 }, { startedAt: 600, endedAt: 900 }])).toBe(900)
  expect(paneTime(0, [{ startedAt: 700, endedAt: 800 }, { startedAt: 750 }])).toBe(800)
  expect(paneTime(0, [])).toBe(0)
})
