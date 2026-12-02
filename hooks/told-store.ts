/** The notes told to Claude, kept in the store. */

import type { EngineInterface } from 'claude-code'
import { mergeToldLines, readToldLists } from './told-notes'
import { sessionOf } from './id-reservations'
import { S } from './state'
import { storeSet, tryGet } from './store-access'

const toldKey = (me: string): string => `told-notes:${me}`

/** True once the stored waiting lines of this session were read into memory (once per load). */
let toldLoaded = false

/** The read in flight, so two first loads that overlap share one read and one merge. */
let loading: Promise<void> | undefined

/** The reference fixes a stored record holds: an object of string pairs; anything else is none. */
function readRefs(stored: unknown): Record<string, string> {
  const one = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>).refs : undefined
  if (typeof one !== 'object' || one === null || Array.isArray(one)) {
    return {}
  }

  return Object.fromEntries(Object.entries(one).filter((pair): pair is [string, string] => typeof pair[1] === 'string'))
}

/**
 * Brings the waiting renumbering, numbering and removal notes that an earlier load of this session
 * stored into memory, before the next prompt or tool result tells them: a reload between the change
 * and the prompt must not lose "#T7 is now #T0009". The archive reference fixes a press could not
 * finish come back too, so the button stays until they are done. A store that does not read is tried
 * again next time. Overlapping calls share one read: a second merge, after a line was told and taken
 * out, would bring that line back.
 */
export async function loadToldNotes($: EngineInterface): Promise<void> {
  if (toldLoaded) {
    return
  }
  loading ??= (async () => {
    const got = await tryGet($, toldKey(await sessionOf($)))
    if (!got.ok) {
      return
    }
    const stored = readToldLists(got.value)
    S.pendingRenames = mergeToldLines(S.pendingRenames, stored.renames)
    S.pendingNumbered = mergeToldLines(S.pendingNumbered, stored.numbered)
    S.pendingRemoved = mergeToldLines(S.pendingRemoved, stored.removed)
    S.refsToFix = { ...readRefs(got.value), ...S.refsToFix }
    toldLoaded = true
  })().finally(() => {
    loading = undefined
  })
  await loading
}

/** Stores the waiting lines and the reference fixes still to make (what loadToldNotes reads); a store that fails leaves the memory as the only copy. */
export async function saveToldNotes($: EngineInterface): Promise<void> {
  await storeSet($, toldKey(await sessionOf($)), { renames: S.pendingRenames, numbered: S.pendingNumbered, removed: S.pendingRemoved, refs: S.refsToFix }).catch(() => undefined)
}
