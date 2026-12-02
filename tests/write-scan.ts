/**
 * The source scan of the todo write layer: every `fs.write(` in the
 * hooks must be the write layer's own (`writeIfUnchanged` in todo-io.ts, which does every check,
 * then the last read and compare, then the write with no await between) or an allowed write of a
 * file that is no todo file. A write of a todo file anywhere else could land after an await that let
 * an edit in, and write over it.
 *
 * As with the read scan, the harness cannot read the sources: `fs-scan.test.tsx` runs this scan on
 * constructed sources, and `scripts/check-writes.ts` runs it with node on the real hooks (a gate step:
 * it exits 1 on any write outside the layer).
 */

import { unroutedCalls, unusedAllowed } from './fs-scan'
import type { AllowedCall } from './fs-scan'

/** The one function every todo write goes through. */
export const WRITE_LAYER = { file: 'todo-io.ts', fn: 'writeIfUnchanged' }

/** The writes of files that are no todo file, each where it stands, and why it may stay. */
export const ALLOWED_WRITES: readonly AllowedCall[] = [
  { file: 'session-file.ts', fn: 'writeDoc', line: 'await fsTimed($, FILE_STALL_KEY, () => $.fs.write(temp, text))', reason: 'writes the session file of the mod data folder under a temporary name of its own, no todo file' },
  { file: 'session-file.ts', fn: 'writeDoc', line: 'await fsTimed($, FILE_STALL_KEY, () => $.fs.write(own.path, text))', reason: 'writes the session file of the mod data folder where mv fails, no todo file' },
  { file: 'session-file.ts', fn: 'readDoc', line: 'await fsTimed($, FILE_STALL_KEY, () => $.fs.write(`${own.path}.bad`, text))', reason: 'keeps the text of a damaged session file as <id>.json.bad before it is replaced, no todo file' },
  { file: 'session-file.ts', fn: 'removeSessionFile', line: "await fsTimed($, FILE_STALL_KEY, () => $.fs.write(path, '{}')).catch(() => undefined)", reason: 'empties a cleared session file where rm fails, no todo file' },
  { file: 'category-book.ts', fn: 'backUpBookNow', line: 'await $.fs.write(name, raw)', reason: 'writes a backup of categories.json, no todo file' },
  { file: 'atomic-write.ts', fn: 'writeAtomic', line: 'await $.fs.write(temp, text)', reason: 'writes a temporary name beside categories.json, then moves it over; no todo file' },
  { file: 'atomic-write.ts', fn: 'writeAtomic', line: 'await $.fs.write(path, text)', reason: 'writes categories.json directly where the move fails; no todo file; read and compared first' },
]

/**
 * The writes that break the rule, as `file:line: why`: each `fs.write(` outside `writeIfUnchanged`
 * that no allowed entry names by file, function and line, and every way around the call text (an
 * alias of the engine fs, a write method taken without a call, optional chaining, a call after a
 * block comment), anywhere.
 */
export function unroutedWrites(sources: Readonly<Record<string, string>>, allowed: readonly AllowedCall[] = ALLOWED_WRITES): string[] {
  return unroutedCalls(sources, { method: 'write', layer: WRITE_LAYER, allowed, noun: 'write' })
}

/** The entries of `allowed` that exempt no write in `sources`: a stale entry, named as `file (in fn): line`. */
export function unusedWrites(sources: Readonly<Record<string, string>>, allowed: readonly AllowedCall[] = ALLOWED_WRITES): string[] {
  return unusedAllowed(sources, { method: 'write', layer: WRITE_LAYER, allowed, noun: 'write' })
}
