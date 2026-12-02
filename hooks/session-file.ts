/**
 * This session's own file: the bulky per-session values (agent rows, label base, cut IDs, token series and
 * total) kept in `<plugin data>/sessions/<session id>.json`, not in the store. The store is one JSON file every session
 * shares, and each write rewrites all of it; a session file is written by its session alone. A value the file does not
 * hold yet is read from the store (the keys of an older version), and once the file holds it, the store key is removed.
 *
 * Where the file cannot be used, the value goes to the store as before: no data folder, a session ID that is no file
 * name, a file that did not read READ_GIVE_UP times in a row, or a first write of a value that failed. A value the file
 * already holds is never moved back to the store: the store would then hold a newer value than the file, and a reload
 * would read the file. Its save fails instead, and is tried again (and told) by the save. Every failure is told once, and
 * the status report names the state (`sessionFileState`).
 *
 * The state is kept for one file (`Scope`): when the session ID changes (after a `/clear` the process goes on under a new
 * ID and no `session.start` fires), the next call starts a new scope for the new ID's file.
 */

import type { EngineInterface } from 'claude-code'
import { fsTimed, runInTime } from './fs-bounds'
import { SESSION_ID_SHAPE } from './kept-records'
import { saved } from './state'
import { storeDelete, storeSet, tryGet } from './store-access'
import { showToast } from './toasts'

/** The per-session store prefixes whose values live in the session file. */
export const FILE_PREFIXES: ReadonlySet<string> = new Set(['agents', 'agents-base', 'agents-cut', 'series', 'tokens'])

/** The key of the session file's calls in `stalledKeys`: while one of them gives no answer, hooks stop waiting on saves. */
const FILE_STALL_KEY = 'session-file'

/** How many reads of the file fail in a row before it is not used for the rest of the load. */
export const READ_GIVE_UP = 3

/** A store read: the value (undefined when absent), or a failure. */
type Got = { ok: true; value: unknown } | { ok: false }

/** The failure of the session file: a read that did not work, or a write of a value the file holds. */
export class SessionFileError extends Error {}

/** The data folder could not be had (`hookEnv` rejected): not "no data folder", and tried again by the next call. */
const DIR_FAILED = Symbol('data folder failed')

/** A file that exists but did not read: not empty, so nothing may be written over it. */
const READ_FAILED = Symbol('read failed')

/** The values of one session's file and the work on it. */
type Scope = {
  path: string
  /** The values on disk, as last read or written, by store prefix; undefined until read. */
  doc: Record<string, unknown> | undefined
  docOnce: Promise<Record<string, unknown> | typeof READ_FAILED> | undefined
  /** The values set since the last write that worked, by prefix. */
  pending: Record<string, unknown>
  /** The store keys already moved into the file and removed, so each is removed once. */
  moved: Set<string>
  /** The write of the file in flight, and the one queued after it. */
  writing: Promise<boolean> | undefined
  queued: Promise<boolean> | undefined
  /** The temporary names used so far: each write has a name of its own, so a late one never lands under a newer write. */
  temps: number
}

let scope: Scope | undefined

/** The folder that holds the session files, once found. A failed call is not kept: the next call asks again. */
let dirOnce: Promise<string | undefined | typeof DIR_FAILED> | undefined

/** The reads (and data folder calls) that failed in a row, and whether the file is given up for this load. */
let failures = 0

let isGivenUp = false

/** Why the file is not fully in use now (undefined: it is), and whether the toast that says so was shown this load. */
let trouble: string | undefined

let isToldThisLoad = false

/** True when the last listing of the sessions folder failed (the sweep of old files did not run). */
let isListFailed = false

/** A random part of the temporary names, so a write of an older run of the mod that lands late never takes a name of this one. */
const RUN_TAG = Math.random().toString(36).slice(2, 8)

/** The folder of the session files: the plugin's data folder, which Claude Code makes and keeps across updates. */
export function sessionsDir($: EngineInterface): Promise<string | undefined | typeof DIR_FAILED> {
  dirOnce ??= Promise.resolve()
    .then(() => $.process.hookEnv())
    .then(env => {
      const data = env.CLAUDE_PLUGIN_DATA

      return typeof data === 'string' && data.startsWith('/') ? `${data.replace(/\/+$/, '')}/sessions` : undefined
    })
    .catch((error: unknown): undefined | typeof DIR_FAILED => {
      // A host that implements no `hookEnv` at all (the test engine's default) has no data folder, now and later: not a failure to retry.
      if (error instanceof Error && /no implementation for/.test(error.message)) {
        return undefined
      }
      dirOnce = undefined
      noteReadFailure($, 'the data folder could not be had')

      return DIR_FAILED
    })

  return dirOnce
}

/** A session ID as a file name: only the characters an ID has, so no ID names a path outside the folder. */
function fileName(id: string): string | undefined {
  return SESSION_ID_SHAPE.test(id) ? `${id}.json` : undefined
}

/** Counts one failed read in a row, once per shared read; at READ_GIVE_UP the file is not used for the rest of the load, and that is told. */
function noteReadFailure($: EngineInterface, why: string): void {
  failures += 1
  trouble = why
  if (failures >= READ_GIVE_UP) {
    isGivenUp = true
    noteTrouble($, `${why} ${READ_GIVE_UP} times in a row, so it is not used until the mod is loaded again`)
  }
}

/** Tells once a load that the file is not in use, and keeps the reason for the status report. */
function noteTrouble($: EngineInterface, why: string): void {
  trouble = why
  if (isToldThisLoad) {
    return
  }
  isToldThisLoad = true
  try {
    showToast($, `Claudeopticon cannot use the session file (${why}). What this session keeps goes to the shared store instead where it can, and /claudeopticon-status names the state.`)
  } catch {
    // A toast that fails must not hide the failure it names.
  }
}

/**
 * The scope of this session's file: undefined where there is no file to use, DIR_FAILED where the data folder call
 * failed. A scope is made for each path, so a session ID that changed gets a scope of its own: nothing read or held for
 * the old file is used for the new one, and every kept group is written to it again.
 */
async function scopeOf($: EngineInterface): Promise<Scope | undefined | typeof DIR_FAILED> {
  if (isGivenUp) {
    return undefined
  }
  const dir = await sessionsDir($)
  if (dir === DIR_FAILED) {
    return DIR_FAILED
  }
  const name = fileName(await $.session.id())
  if (dir === undefined || name === undefined) {
    return undefined
  }
  const path = `${dir}/${name}`
  if (scope?.path !== path) {
    const isChanged = scope !== undefined
    scope = { path, doc: undefined, docOnce: undefined, pending: {}, moved: new Set(), writing: undefined, queued: undefined, temps: 0 }
    failures = 0
    if (isChanged) {
      // The new file holds nothing yet: every group is written to it, not only the ones that change (the title only when there is one, as after a note that was lost).
      saved.clear()
      saved.set('title', undefined)
    }
  }

  return scope
}

/**
 * Reads the session file once a load: its values, `{}` for no file yet, and READ_FAILED when it exists but did not read.
 * A failed read is tried again by the next caller. A file that read but is not a record is kept as `<path>.bad` before
 * `{}` is used (a write cut short leaves one), so what it held is not lost to the next write; where it cannot be kept,
 * that is a failed read too.
 */
function readDoc($: EngineInterface, own: Scope): Promise<Record<string, unknown> | typeof READ_FAILED> {
  own.docOnce ??= (async () => {
    const exists = await fsTimed($, FILE_STALL_KEY, () => $.fs.exists(own.path))
    if (!exists) {
      own.doc = {}

      return own.doc
    }
    const text: unknown = await fsTimed($, FILE_STALL_KEY, () => $.fs.read(own.path))
    let parsed: unknown
    try {
      parsed = typeof text === 'string' ? JSON.parse(text) : undefined
    } catch {
      parsed = undefined
    }
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      own.doc = parsed as Record<string, unknown>
    } else {
      if (typeof text === 'string' && text.trim() !== '') {
        await fsTimed($, FILE_STALL_KEY, () => $.fs.write(`${own.path}.bad`, text))
      }
      own.doc = {}
    }
    failures = 0
    if (trouble !== undefined && !isGivenUp) {
      trouble = undefined
    }

    return own.doc
  })().catch((): typeof READ_FAILED => {
    own.docOnce = undefined
    noteReadFailure($, 'the file did not read')

    return READ_FAILED
  })

  return own.docOnce
}

/** Starts the scope of the session's current ID (a changed ID gets its own file and every group is written to it); the flush calls it before the saves. */
export async function syncSessionFile($: EngineInterface): Promise<void> {
  await scopeOf($)
}

/** The scope and its values, undefined where there is no file to use, READ_FAILED where there is one that did not read. */
async function open($: EngineInterface): Promise<{ own: Scope; doc: Record<string, unknown> } | undefined | typeof READ_FAILED> {
  const own = await scopeOf($)
  if (own === undefined) {
    return undefined
  }
  if (own === DIR_FAILED) {
    return READ_FAILED
  }
  const doc = await readDoc($, own)

  return doc === READ_FAILED ? READ_FAILED : { own, doc }
}

/** The prefix of a per-session key held in the file, or undefined. */
export function filePrefix(key: string): string | undefined {
  const at = key.indexOf(':')
  if (at < 0) {
    return undefined
  }
  const prefix = key.slice(0, at)

  return FILE_PREFIXES.has(prefix) ? prefix : undefined
}

/** Reads a kept value: from the session file when the key is one it holds and the file has it, else from the store. */
export async function readKept($: EngineInterface, key: string): Promise<Got> {
  const prefix = filePrefix(key)
  const held = prefix === undefined ? undefined : await open($)
  if (held === READ_FAILED) {
    return { ok: false }
  }
  if (prefix !== undefined && held !== undefined) {
    if (Object.hasOwn(held.own.pending, prefix)) {
      return { ok: true, value: held.own.pending[prefix] }
    }
    if (Object.hasOwn(held.doc, prefix)) {
      return { ok: true, value: held.doc[prefix] }
    }
  }

  return tryGet($, key)
}

/**
 * Writes the whole file: to a temporary name of its own, then moved over the file, so a crash mid-write never leaves half
 * a file. Where the move fails (no `mv`), the file is written directly and the temporary file removed. True when the file
 * was written. Each call is under the store's time limit (`fsTimed`): a call that gives no answer is a failed write.
 */
async function writeDoc($: EngineInterface, own: Scope, values: Record<string, unknown>): Promise<boolean> {
  const text = JSON.stringify(values)
  own.temps += 1
  const temp = `${own.path}.${RUN_TAG}${own.temps}.tmp`
  try {
    await fsTimed($, FILE_STALL_KEY, () => $.fs.write(temp, text))
    const ran = await fsTimed($, FILE_STALL_KEY, () => runInTime($, ['mv', '-f', temp, own.path]))
    if (typeof ran === 'object' && ran.exitCode === 0) {
      return true
    }
    // The direct write can still land late over a newer file; only the temporary name is safe from that.
    await fsTimed($, FILE_STALL_KEY, () => $.fs.write(own.path, text))
    await fsTimed($, FILE_STALL_KEY, () => runInTime($, ['rm', '-f', temp])).catch(() => undefined)

    return true
  } catch (error) {
    noteTrouble($, `a write failed: ${error instanceof Error ? error.message : String(error)}`)

    return false
  }
}

/** One write of the file for every value set since the last: the saves of one pass share it. */
function scheduleWrite($: EngineInterface, own: Scope): Promise<boolean> {
  if (own.queued !== undefined) {
    return own.queued
  }
  const after = own.writing ?? Promise.resolve(true)
  own.queued = after.then(() => {
    own.queued = undefined
    const carried = { ...own.pending }
    const whole = { ...(own.doc ?? {}), ...carried }
    const run = writeDoc($, own, whole)
      .then(isWritten => {
        if (isWritten) {
          own.doc = whole
          trouble = undefined
        }
        // What this write carried is on disk, or is the caller's to retry or to put in the store: it is not pending any more.
        for (const [prefix, value] of Object.entries(carried)) {
          if (Object.is(own.pending[prefix], value)) {
            delete own.pending[prefix]
          }
        }

        return isWritten
      })
      .finally(() => {
        own.writing = undefined
      })
    own.writing = run

    return run
  })

  return own.queued
}

/**
 * Stores a kept value: in the session file when the key is one it holds and the file can be used, else in the store.
 * Once the file holds a key, the key of an older version is removed from the store. A value the file already holds is
 * never stored in the store when the file write fails (see the header): the call rejects. Rejects when neither stored it.
 */
export async function writeKept($: EngineInterface, key: string, value: unknown): Promise<void> {
  const prefix = filePrefix(key)
  if (prefix === undefined) {
    return storeSet($, key, value)
  }
  const held = await open($)
  if (held === READ_FAILED) {
    throw new SessionFileError('the session file did not read')
  }
  if (held === undefined) {
    return storeSet($, key, value)
  }
  const { own } = held
  own.pending[prefix] = value
  if (!(await scheduleWrite($, own))) {
    if (own.doc !== undefined && Object.hasOwn(own.doc, prefix)) {
      throw new SessionFileError('the session file did not write')
    }

    return storeSet($, key, value)
  }
  if (!own.moved.has(key)) {
    own.moved.add(key)
    await storeDelete($, key).catch(() => own.moved.delete(key))
  }
}

/**
 * The session IDs that have a file in the folder: a file of a session gone from the list is swept as its keys are.
 * A `<id>.json.<tag>.tmp` left by a crash counts for its ID. A failed listing is a failure, not "no files".
 */
export async function fileSessionIds($: EngineInterface): Promise<{ ok: true; ids: string[] } | { ok: false }> {
  const dir = await sessionsDir($)
  if (dir === undefined) {
    return { ok: true, ids: [] }
  }
  if (dir === DIR_FAILED) {
    return { ok: false }
  }
  const entries = await fsTimed($, FILE_STALL_KEY, () => $.fs.list(dir)).then(
    list => list,
    () => undefined,
  )
  isListFailed = entries === undefined
  if (entries === undefined) {
    return { ok: false }
  }
  const ids = new Set<string>()
  for (const entry of entries) {
    const id = entry.kind === 'file' ? sessionFileOf(entry.name) : undefined
    if (id !== undefined) {
      ids.add(id)
    }
  }

  return { ok: true, ids: [...ids] }
}

/** The session ID a file name in the sessions folder belongs to: `<id>.json`, `<id>.json.bad`, a `<id>.json.<tag>.tmp` or the older `<id>.json.tmp`; undefined for any other name. */
export function sessionFileOf(name: string): string | undefined {
  const found = /^([A-Za-z0-9_-]{1,128})\.json(?:\.bad|(?:\.[a-z0-9]+)?\.tmp)?$/.exec(name)

  return found?.[1]
}

/** Removes a cleared session's file and its temporary files; where `rm` cannot, the file is emptied, so its data is gone either way. */
export async function removeSessionFile($: EngineInterface, id: string): Promise<void> {
  const dir = await sessionsDir($)
  const name = fileName(id)
  if (dir === undefined || dir === DIR_FAILED || name === undefined) {
    return
  }
  const path = `${dir}/${name}`
  const listed = await fsTimed($, FILE_STALL_KEY, () => $.fs.list(dir)).then(
    list => list,
    () => [],
  )
  const extra = listed.flatMap(entry => (entry.kind === 'file' && entry.name !== name && sessionFileOf(entry.name) === id ? [`${dir}/${entry.name}`] : []))
  const ran = await fsTimed($, FILE_STALL_KEY, () => runInTime($, ['rm', '-f', path, ...extra])).catch(() => undefined)
  if (!(typeof ran === 'object' && ran.exitCode === 0)) {
    await fsTimed($, FILE_STALL_KEY, () => $.fs.write(path, '{}')).catch(() => undefined)
  }
}

/** What the status report states about the session file: the path in use, or why the values are in the store. */
export async function sessionFileState($: EngineInterface): Promise<string> {
  const dir = await sessionsDir($)
  const id = await Promise.resolve()
    .then(() => $.session.id())
    .catch(() => undefined)
  const name = typeof id === 'string' ? fileName(id) : undefined
  const sweep = isListFailed ? ' The last sweep of old session files could not list the folder.' : ''
  if (dir === DIR_FAILED) {
    return `not used now: the data folder could not be had; values go to the shared store.${sweep}`
  }
  if (dir === undefined) {
    return 'not used: no plugin data folder; values are in the shared store.'
  }
  if (name === undefined) {
    return 'not used: the session ID is not a file name; values are in the shared store.'
  }
  if (isGivenUp) {
    return `not used for this load (${trouble ?? 'it did not read'}): ${dir}/${name}; values are in the shared store.${sweep}`
  }

  return trouble === undefined ? `${dir}/${name}.${sweep}` : `${dir}/${name} (trouble: ${trouble}).${sweep}`
}
