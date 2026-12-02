// The stored waiting notes and reference fixes of a session: one shared first load.

import { expect, test } from 'claude-code/testing'
import { forgetTold, pendingNotes } from '../hooks/pending-notes'
import { S } from '../hooks/state'
import { loadToldNotes, saveToldNotes } from '../hooks/told-store'

test('two first loads that overlap merge once, so a line told in between does not come back', async () => {
  let open: () => void = () => undefined
  let gets = 0
  const $ = {
    session: { id: async () => 'sess-x' },
    clock: { after: () => undefined },
    store: {
      get: async () => {
        gets += 1
        await new Promise<void>(resolve => {
          open = resolve
        })

        return { renames: ['- x: #T7 is now #T0009'], numbered: [], removed: [], refs: { t2: 'T1', bad: 5 } }
      },
      set: async () => undefined,
    },
  } as never
  const first = loadToldNotes($)
  const second = loadToldNotes($)
  for (let n = 0; n < 20; n++) {
    await Promise.resolve()
  }
  open()
  await first
  // The line is told and taken out; the second caller, which shared the read, must not merge it back.
  forgetTold({ ...pendingNotes(), renames: ['- x: #T7 is now #T0009'] })
  await second
  expect(S.pendingRenames).toEqual([])
  expect(gets).toBe(1)
  // The stored reference fixes come back, a damaged pair is dropped.
  expect(S.refsToFix).toEqual({ t2: 'T1' })
  // A later call reads nothing.
  await loadToldNotes($)
  expect(gets).toBe(1)
})

test('the reference fixes are saved with the waiting lines', async () => {
  let saved: unknown
  const $ = { session: { id: async () => 'sess-x' }, clock: { after: () => undefined }, store: { set: async (_key: string, value: unknown) => void (saved = value) } } as never
  S.refsToFix = { t5: 'T1' }
  await saveToldNotes($)
  expect((saved as { refs: unknown }).refs).toEqual({ t5: 'T1' })
  S.refsToFix = {}
})
