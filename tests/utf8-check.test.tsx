import { expect, test } from 'claude-code/testing'

import { base64Bytes, isValidUtf8, utf8Length } from '../hooks/utf8-check'

test('base64Bytes decodes padded and unpadded text and refuses another character', () => {
  expect(base64Bytes('QQ==')).toEqual([0x41])
  expect(base64Bytes('QUI')).toEqual([0x41, 0x42])
  expect(base64Bytes('QUJD\n')).toEqual([0x41, 0x42, 0x43])
  expect(base64Bytes('QU*')).toBeUndefined()
})

test('isValidUtf8 accepts text of every length of sequence, including a real U+FFFD', () => {
  expect(isValidUtf8([0x61, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80])).toBe(true)
  expect(isValidUtf8([0xef, 0xbf, 0xbd])).toBe(true)
  expect(isValidUtf8([])).toBe(true)
})

test('isValidUtf8 rejects a Latin-1 byte, an overlong form, a surrogate, a value past U+10FFFF and a cut sequence', () => {
  // Behind a valid first case: a lone Latin-1 e acute.
  expect(isValidUtf8([0x63, 0x61, 0x66, 0xe9, 0x0a])).toBe(false)
  // At the limits of each range: the first overlong form, the first surrogate, the first value past the end.
  expect(isValidUtf8([0xc1, 0xbf])).toBe(false)
  expect(isValidUtf8([0xe0, 0x9f, 0xbf])).toBe(false)
  expect(isValidUtf8([0xed, 0xa0, 0x80])).toBe(false)
  expect(isValidUtf8([0xf4, 0x90, 0x80, 0x80])).toBe(false)
  // The last valid ones still pass.
  expect(isValidUtf8([0xed, 0x9f, 0xbf])).toBe(true)
  expect(isValidUtf8([0xf4, 0x8f, 0xbf, 0xbf])).toBe(true)
  // A stray continuation byte, a cut sequence, a bad continuation inside the population the checks exclude.
  expect(isValidUtf8([0x80])).toBe(false)
  expect(isValidUtf8([0x61, 0xe2, 0x82])).toBe(false)
  expect(isValidUtf8([0xe2, 0x41, 0xac])).toBe(false)
})

test('utf8Length counts the bytes of every length of character, a pair of surrogates as 4 and a lone one as 3', () => {
  expect(utf8Length('')).toBe(0)
  expect(utf8Length('a\u00e9\u20ac\u{1F600}')).toBe(1 + 2 + 3 + 4)
  expect(utf8Length('\ud800')).toBe(3)
  expect(utf8Length('\u{1F600}'.repeat(3))).toBe(12)
  // Agrees with the encoder on a mixed text.
  const mixed = 'caf\u00e9 \u20ac \u{1F600} \u0800 \u07ff x'
  expect(utf8Length(mixed)).toBe(new TextEncoder().encode(mixed).length)
})
