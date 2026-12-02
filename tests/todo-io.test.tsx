import { expect, test } from 'claude-code/testing'

import { readTodo, writeIfUnchanged } from '../hooks/todo-io'

const FILE = '/repo/.claude_todo/TODO.md'

type Fake = { reads: string[]; writes: string[]; $: never }

/**
 * A fake engine for one todo file: its text as the engine decodes it (`text`), its bytes as base64 for a bytes read
 * (`bytes`), and the writes kept. A read that is asked for bytes is logged as `bytes`.
 */
function fakeFile(text: string, bytes: number[], opts: { writeFails?: Error } = {}): Fake {
  const reads: string[] = []
  const writes: string[] = []
  const $ = {
    fs: {
      read: async (_path: string, options?: { as?: string }) => {
        reads.push(options?.as === 'bytes' ? 'bytes' : 'text')

        return options?.as === 'bytes' ? { base64: btoa(String.fromCharCode(...bytes)) } : text
      },
      exists: async () => true,
      stat: async (path: string, options?: { resolve?: boolean }) => ({ kind: 'file', size: 0, mtimeMs: 1, isLink: false, realPath: options?.resolve === true ? path : undefined }),
      write: async (path: string, next: string) => {
        if (opts.writeFails !== undefined) {
          throw opts.writeFails
        }
        writes.push(`${path}:${next}`)
      },
      list: async () => [{ name: 'TODO.md', kind: 'file', size: 1, mtimeMs: 1, isLink: false }],
    },
    clock: { after: () => undefined },
  } as never

  return { reads, writes, $ }
}

const utf8 = (text: string): number[] => [...new TextEncoder().encode(text)]

test('a file with a bad byte (the engine shows U+FFFD) does not read, so no write replaces the byte', async () => {
  // Latin-1 e acute: the bytes hold 0xE9, the engine's text holds U+FFFD.
  const fake = fakeFile('- [ ] #T1 caf\uFFFD\n', [...utf8('- [ ] #T1 caf'), 0xe9, 0x0a])
  const read = await readTodo(fake.$, FILE)
  expect(read.kind).toBe('failed')
  const outcome = await writeIfUnchanged(fake.$, FILE, '- [ ] #T1 caf\uFFFD\n', '- [x] #T1 caf\uFFFD\n')
  expect(outcome.kind).toBe('unread')
  expect(fake.writes).toEqual([])
})

test('a file that holds NUL (UTF-16 read as UTF-8) does not read and is not written', async () => {
  const fake = fakeFile('-\u0000 \u0000[\u0000', [])
  expect((await readTodo(fake.$, FILE)).kind).toBe('failed')
  expect((await writeIfUnchanged(fake.$, FILE, '-\u0000 \u0000[\u0000', 'x')).kind).toBe('unread')
  expect(fake.writes).toEqual([])
  // No bytes were asked for: NUL is told from the text.
  expect(fake.reads).toEqual(['text', 'text'])
})

test('a valid UTF-8 file that holds a real U+FFFD reads, and is written', async () => {
  const text = '- [ ] #T1 keeps \uFFFD\n'
  const fake = fakeFile(text, utf8(text))
  expect(await readTodo(fake.$, FILE)).toEqual({ kind: 'ok', text })
  expect((await writeIfUnchanged(fake.$, FILE, text, '- [x] #T1 keeps \uFFFD\n')).kind).toBe('written')
  expect(fake.writes).toEqual([`${FILE}:- [x] #T1 keeps \uFFFD\n`])
})

test('a plain file needs no second read, and a bytes read that fails counts as not valid', async () => {
  const plain = fakeFile('- [ ] #T1 a\n', [])
  expect((await readTodo(plain.$, FILE)).kind).toBe('ok')
  expect(plain.reads).toEqual(['text'])
  const broken = fakeFile('x\uFFFD', [])
  ;(broken.$ as unknown as { fs: { read: unknown } }).fs.read = async (_path: string, options?: { as?: string }) => {
    if (options?.as === 'bytes') {
      throw new Error('EIO')
    }

    return 'x\uFFFD'
  }
  expect((await readTodo(broken.$, FILE)).kind).toBe('failed')
})

test('a write that fails throws once: no folder is made and no second write is tried', async () => {
  const error = new Error('EACCES')
  const fake = fakeFile('- [ ] #T1 a\n', [], { writeFails: error })
  const calls: string[] = []
  ;(fake.$ as unknown as { process: unknown }).process = { run: async (argv: string[]) => (calls.push(argv.join(' ')), { exitCode: 0, stdout: '', stderr: '' }) }
  await expect(writeIfUnchanged(fake.$, FILE, '- [ ] #T1 a\n', '- [x] #T1 a\n', { mayCreate: true })).rejects.toBe(error)
  expect(calls).toEqual([])
})
