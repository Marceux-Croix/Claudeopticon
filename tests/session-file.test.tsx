// Unit cases of the session file's pure parts: which store keys it holds, and which file names belong to a session.

import { expect, test } from 'claude-code/testing'

import { filePrefix, sessionFileOf } from '../hooks/session-file'

test('filePrefix names the part of the file a per-session key lives in, and none for a key with no colon', () => {
  expect(filePrefix('agents:sess-1')).toBe('agents')
  expect(filePrefix('agents-cut:sess-1')).toBe('agents-cut')
  expect(filePrefix('tokens:x')).toBe('tokens')
  // The last character is not dropped from a key with no colon: `agentss` is no `agents` key.
  expect(filePrefix('agentss')).toBeUndefined()
  expect(filePrefix('agents')).toBeUndefined()
  expect(filePrefix('orchestrator:sess-1')).toBeUndefined()
})

test('sessionFileOf names the session of a file, its damaged copy and its temporary files, and no other name', () => {
  expect(sessionFileOf('abc-1.json')).toBe('abc-1')
  expect(sessionFileOf('abc-1.json.bad')).toBe('abc-1')
  expect(sessionFileOf('abc-1.json.tmp')).toBe('abc-1')
  expect(sessionFileOf('abc-1.json.k3x9a2.tmp')).toBe('abc-1')
  expect(sessionFileOf('abc-1.txt')).toBeUndefined()
  expect(sessionFileOf('a b.json')).toBeUndefined()
  expect(sessionFileOf('../x.json')).toBeUndefined()
  expect(sessionFileOf(`${'x'.repeat(129)}.json`)).toBeUndefined()
})
