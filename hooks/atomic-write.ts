/**
 * A file written through a temporary name and a move, so a crash in the middle of the write never leaves half a file.
 * Where the move fails (no `mv`), the file is written directly. The engine's `fs.write` states no atomicity.
 */

import type { EngineInterface } from 'claude-code'
import { runInTime } from './fs-bounds'

/** Writes `text` to `${path}.tmp`, then moves it over `path`. Rejects when the write itself fails. */
export async function writeAtomic($: EngineInterface, path: string, text: string): Promise<void> {
  const temp = `${path}.tmp`
  await $.fs.write(temp, text)
  const ran = await runInTime($, ['mv', '-f', temp, path])
  if (typeof ran === 'object' && ran.exitCode === 0) {
    return
  }
  await $.fs.write(path, text)
}
