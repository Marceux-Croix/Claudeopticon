import { expect, test } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'

import { writeAtomic } from '../hooks/atomic-write'

/** A fake engine over a map of files: `mvExit` is mv's exit code; `crashAtMv` makes mv never answer (the process dies). */
function fake(files: Record<string, string>, opts: { mvExit?: number; crashAtMv?: boolean }) {
  const log: string[] = []
  const $ = {
    fs: {
      write: async (path: string, content: string) => {
        log.push(`write ${path}`)
        files[path] = content
      },
    },
    clock: { after: () => new Promise(() => undefined) },
    process: {
      run: (argv: string[]) => {
        log.push(argv.join(' '))
        if (opts.crashAtMv === true) {
          return new Promise(() => undefined)
        }
        if (opts.mvExit === 0) {
          files[argv[3]!] = files[argv[2]!]!
          delete files[argv[2]!]
        }

        return Promise.resolve({ exitCode: opts.mvExit ?? 0, stdout: '', stderr: '' })
      },
    },
  } as unknown as EngineInterface

  return { $, log }
}

test('a file is written to a temporary name first and moved over the file with mv -f', async () => {
  const files: Record<string, string> = { '/d/categories.json': 'old' }
  const { $, log } = fake(files, { mvExit: 0 })
  await writeAtomic($, '/d/categories.json', 'new')
  expect(log).toEqual(['write /d/categories.json.tmp', 'mv -f /d/categories.json.tmp /d/categories.json'])
  expect(files).toEqual({ '/d/categories.json': 'new' })
})

test('where mv fails, the file is written directly', async () => {
  const files: Record<string, string> = { '/d/categories.json': 'old' }
  const { $, log } = fake(files, { mvExit: 1 })
  await writeAtomic($, '/d/categories.json', 'new')
  expect(log[log.length - 1]).toBe('write /d/categories.json')
  expect(files['/d/categories.json']).toBe('new')
})

test('a crash after the temporary write, before mv ends, leaves the old file whole', async () => {
  const files: Record<string, string> = { '/d/categories.json': 'old' }
  const { $ } = fake(files, { crashAtMv: true })
  void writeAtomic($, '/d/categories.json', 'new').catch(() => undefined)
  await new Promise(done => setTimeout(done, 5))
  expect(files['/d/categories.json']).toBe('old')
  expect(files['/d/categories.json.tmp']).toBe('new')
})

declare const setTimeout: (fn: (...a: never[]) => void, ms?: number) => unknown
