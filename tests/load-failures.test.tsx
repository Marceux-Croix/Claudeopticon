// Unit cases of the failed-load record: the wait before the next read, the toast threshold, and the reset after a whole load.

import { expect, test } from 'claude-code/testing'

import type { EngineInterface } from 'claude-code'

import { isLoadDue, loadFailureState, noteLoadFailed, noteLoadWhole } from '../hooks/load-failures'
import { SAVE_FAILS_TOAST } from '../hooks/pane-constants'
import { S } from '../hooks/state'

test('a load is due until it fails, not due within its wait, due after it, and due again after a whole load', () => {
  const toasts: string[] = []
  const $ = { ui: { toast: (text: string) => toasts.push(text) } } as unknown as EngineInterface
  S.wallMs = 10_000
  expect(isLoadDue('groups')).toBe(true)
  noteLoadFailed($, 'groups', new Error('store read failed'))
  // Inside the wait of the first failure (1 s).
  expect(isLoadDue('groups')).toBe(false)
  // The other load is not held by it.
  expect(isLoadDue('usage')).toBe(true)
  S.wallMs = 11_001
  expect(isLoadDue('groups')).toBe(true)
  for (let i = 1; i < SAVE_FAILS_TOAST - 1; i += 1) {
    noteLoadFailed($, 'groups', new Error('store read failed'))
  }
  expect(toasts.length).toBe(0)
  noteLoadFailed($, 'groups', new Error('store read failed'))
  expect(toasts.length).toBe(1)
  noteLoadFailed($, 'groups', new Error('store read failed'))
  expect(toasts.length).toBe(1)
  expect(loadFailureState()).toEqual({ failedReads: SAVE_FAILS_TOAST + 1, lastError: 'store read failed' })
  noteLoadWhole('groups')
  expect(isLoadDue('groups')).toBe(true)
  expect(loadFailureState()).toEqual({ failedReads: 0, lastError: undefined })
})
