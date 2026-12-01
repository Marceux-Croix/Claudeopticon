/**
 * This session's own file: the bulky per-session values (agent rows, label base, cut IDs, token series and
 * total) kept in `<plugin data>/sessions/<session id>.json`, not in the store. The store is one JSON file every session
 * shares, and each write rewrites all of it; a session file is written by its session alone. A value the file does not
 * hold yet is read from the store (the keys of an older version), and once the file holds it, the store key is removed.
 * When the file cannot be used (no data folder, a write that fails), the value goes to the store as before.
 */

import type { EngineInterface } from 'claude-code'
import { fsBounded, runInTime } from './fs-bounds'
import { storeDelete, storeSet, tryGet } from './store-access'

/** The per-session store prefixes whose values live in the session file. */
export const FILE_PREFIXES: ReadonlySet<string> = new Set(['agents', 'agents-base', 'agents-cut', 'series', 'tokens'])

/** A store read: the value (undefined when absent), or a failure. */
type Got = { ok: true; value: unknown } | { ok: false }

/** The folder that holds the session files, once found; undefined when the data folder cannot be had. */
let dirOnce: Promise<string | undefined> | undefined

/** The folder of the session files: the plugin's data folder, which Claude Code makes and keeps across updates. */
export function sessionsDir($: EngineInterface): Promise<string | undefined> {
  dirOnce ??= $.process
    .hookEnv()
    .then(env => {
      const data = env.CLAUDE_PLUGIN_DATA

      return typeof data === 'string' && data.startsWith('/') ? `${data.replace(/\/+$/, '')}/sessions` : undefined
    })
    .catch(() => undefined)

  return dirOnce
}

/** A session ID as a file name: only the characters an ID has, so no ID names a path outside the folder. */
function fileName(id: string): string | undefined {
  return /^[A-Za-z0-9_-]{1,128}$/.test(id) ? `${id}.json` : undefined
}

/** The session file's values, as last read or written, by store prefix; undefined until read. */
let doc: Record<string, unknown> | undefined

let docOnce: Promise<Record<string, unknown> | undefined | typeof READ_FAILED> | undefined

/** The file's path for this session, or undefined when there is no file to use. */
async function filePath($: EngineInterface): Promise<string | undefined> {
  const dir = await sessionsDir($)
  const name = fileName(await $.session.id())

  return dir === undefined || name === undefined ? undefined : `${dir}/${name}`
}

/** A file that exists but did not read: not empty, so nothing may be written over it. */
const READ_FAILED = Symbol('read failed')

/**
 * Reads the session file once a load: its values, `{}` for no file yet, undefined when there is no file to use, and
 * READ_FAILED when it exists but did not read. A failed read is tried again by the next caller.
 */
function readDoc($: EngineInterface): Promise<Record<string, unknown> | undefined | typeof READ_FAILED> {
  docOnce ??= (async () => {
    const path = await filePath($)
    if (path === undefined) {
      return undefined
    }
    const exists = await fsBounded($, () => $.fs.exists(path))
    if (!exists) {
      doc = {}

      return doc
    }
    const text: unknown = await fsBounded($, () => $.fs.read(path))
    let parsed: unknown
    try {
      parsed = typeof text === 'string' ? JSON.parse(text) : undefined
    } catch {
      parsed = undefined
    }
    // A damaged file (it read, but is not a record) counts as empty: its values come from the store, and the next write replaces it.
    doc = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}

    return doc
  })().catch((): typeof READ_FAILED => {
    docOnce = undefined

    return READ_FAILED
  })

  return docOnce
}

/** The prefix of a per-session key held in the file, or undefined. */
function filePrefix(key: string): string | undefined {
  const prefix = key.slice(0, key.indexOf(':'))

  return FILE_PREFIXES.has(prefix) ? prefix : undefined
}

/** Reads a kept value: from the session file when the key is one it holds and the file has it, else from the store. */
export async function readKept($: EngineInterface, key: string): Promise<Got> {
  const prefix = filePrefix(key)
  const held = prefix === undefined ? undefined : await readDoc($)
  if (held === READ_FAILED) {
    return { ok: false }
  }
  if (prefix !== undefined && held !== undefined && Object.hasOwn(held, prefix)) {
    return { ok: true, value: held[prefix] }
  }

  return tryGet($, key)
}

/** The store keys already moved into the file and removed, so each is removed once. */
const moved = new Set<string>()

/** The write of the file in flight, and the one queued after it. */
let writing: Promise<boolean> | undefined

let queued: Promise<boolean> | undefined

/**
 * Writes the whole file: to a temporary name, then moved over the file, so a crash mid-write never leaves half a file.
 * Where the move fails (no `mv`), the file is written directly. True when the file was written.
 */
async function writeDoc($: EngineInterface, values: Record<string, unknown>): Promise<boolean> {
  const path = await filePath($)
  if (path === undefined) {
    return false
  }
  const text = JSON.stringify(values)
  const temp = `${path}.tmp`
  try {
    await fsBounded($, () => $.fs.write(temp, text))
    const ran = await runInTime($, ['mv', '-f', temp, path])
    if (typeof ran === 'object' && ran.exitCode === 0) {
      return true
    }
    await fsBounded($, () => $.fs.write(path, text))

    return true
  } catch {
    return false
  }
}

/** One write of the file for every value set since the last: the saves of one pass share it. */
function scheduleWrite($: EngineInterface): Promise<boolean> {
  if (queued !== undefined) {
    return queued
  }
  const after = writing ?? Promise.resolve(true)
  queued = after.then(() => {
    queued = undefined
    writing = writeDoc($, { ...(doc ?? {}) }).finally(() => {
      writing = undefined
    })

    return writing
  })

  return queued
}

/**
 * Stores a kept value: in the session file when the key is one it holds and the file can be used, else in the store.
 * Once the file holds a key, the key of an older version is removed from the store. Rejects when neither stored it.
 */
export async function writeKept($: EngineInterface, key: string, value: unknown): Promise<void> {
  const prefix = filePrefix(key)
  const held = prefix === undefined ? undefined : await readDoc($)
  if (held === READ_FAILED) {
    throw new Error('session file read failed')
  }
  if (prefix === undefined || held === undefined) {
    return storeSet($, key, value)
  }
  held[prefix] = value
  if (!(await scheduleWrite($))) {
    return storeSet($, key, value)
  }
  if (!moved.has(key)) {
    moved.add(key)
    await storeDelete($, key).catch(() => moved.delete(key))
  }
}

/** The session IDs that have a file in the folder: a file of a session gone from the list is swept as its keys are. */
export async function fileSessionIds($: EngineInterface): Promise<string[]> {
  const dir = await sessionsDir($)
  if (dir === undefined) {
    return []
  }
  const entries = await fsBounded($, () => $.fs.list(dir)).catch(() => [])

  return entries.flatMap(entry => (entry.kind === 'file' && /^[A-Za-z0-9_-]{1,128}\.json$/.test(entry.name) ? [entry.name.slice(0, -'.json'.length)] : []))
}

/** Removes a cleared session's file; where `rm` cannot, the file is emptied, so its data is gone either way. */
export async function removeSessionFile($: EngineInterface, id: string): Promise<void> {
  const dir = await sessionsDir($)
  const name = fileName(id)
  if (dir === undefined || name === undefined) {
    return
  }
  const path = `${dir}/${name}`
  const ran = await runInTime($, ['rm', '-f', path, `${path}.tmp`])
  if (!(typeof ran === 'object' && ran.exitCode === 0)) {
    await fsBounded($, () => $.fs.write(path, '{}')).catch(() => undefined)
  }
}
