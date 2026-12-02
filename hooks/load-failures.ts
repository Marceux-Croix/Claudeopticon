/**
 * The failed loads of the kept state (the groups, and the token total) in a row: how long each waits before it reads
 * again, the one toast that says nothing new is saved, and the facts the status report states. A group whose read
 * failed is never saved, so a read that fails for good would otherwise leave a board that looks normal and loses what
 * the session saw at the next reload.
 */

import type { EngineInterface } from 'claude-code'
import { addFailure, isRetryDue } from './backoff'
import type { Failing } from './backoff'
import { nowSync } from './pane-clock'
import { SAVE_FAILS_TOAST } from './pane-constants'
import { showToast } from './toasts'

/** The two loads: the store groups (rows, tickets, title, series) and the token total. */
export type LoadKind = 'groups' | 'usage'

/** The first wait after a failed load, and the longest: 1 s doubling to 30 s, so a read that keeps failing is not tried with every render. */
const LOAD_RETRY_MS = 1000

const LOAD_RETRY_MAX_MS = 30_000

const failing = new Map<LoadKind, Failing>()

let lastError: string | undefined

let isToasted = false

/** True when a load of this kind may start: it did not fail, or its wait is over (a clock set back never holds it). */
export function isLoadDue(kind: LoadKind): boolean {
  return isRetryDue(failing.get(kind), nowSync(), LOAD_RETRY_MAX_MS)
}

/** Counts one failed load; after SAVE_FAILS_TOAST in a row, one toast says that nothing new is saved. */
export function noteLoadFailed($: EngineInterface, kind: LoadKind, error: unknown): void {
  const next = addFailure(failing.get(kind), nowSync(), LOAD_RETRY_MS, LOAD_RETRY_MAX_MS)
  failing.set(kind, next)
  lastError = error instanceof Error ? error.message : String(error)
  if (next.count >= SAVE_FAILS_TOAST && !isToasted) {
    isToasted = true
    try {
      showToast($, `Claudeopticon cannot read what this session kept: ${next.count} reads in a row failed. Nothing new is saved until a read works.`)
    } catch {
      // A toast that fails must not turn a failed read into an unhandled rejection.
    }
  }
}

/** A whole load of this kind: its count and the toast flag (once no load fails) are cleared. */
export function noteLoadWhole(kind: LoadKind): void {
  failing.delete(kind)
  if (failing.size === 0) {
    isToasted = false
    lastError = undefined
  }
}

/** The failed loads in a row (the most of the two loads) and the last error's words; 0 and undefined when none failed. */
export function loadFailureState(): { failedReads: number; lastError: string | undefined } {
  return { failedReads: Math.max(0, ...[...failing.values()].map(one => one.count)), lastError }
}
