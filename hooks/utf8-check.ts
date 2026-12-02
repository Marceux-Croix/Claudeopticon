/** Whether a file's bytes are valid UTF-8 (from the base64 the engine gives), and how long a text is in UTF-8 bytes; pure, with no global codec. */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** The bytes of a base64 text (padding and white space ignored); undefined when it holds another character. */
export function base64Bytes(text: string): number[] | undefined {
  const out: number[] = []
  let bits = 0
  let have = 0
  for (const char of text.replace(/=+$/, '')) {
    if (/\s/.test(char)) {
      continue
    }
    const value = B64.indexOf(char)
    if (value < 0) {
      return undefined
    }
    bits = (bits << 6) | value
    have += 6
    if (have >= 8) {
      have -= 8
      out.push((bits >> have) & 0xff)
      bits &= (1 << have) - 1
    }
  }

  return out
}

/**
 * True when `bytes` are well-formed UTF-8 (RFC 3629): no overlong form, no surrogate (U+D800 to U+DFFF), nothing
 * above U+10FFFF, no stray continuation byte, no cut sequence. A real U+FFFD (EF BF BD) is valid.
 */
export function isValidUtf8(bytes: readonly number[]): boolean {
  let at = 0
  while (at < bytes.length) {
    const lead = bytes[at]!
    if (lead < 0x80) {
      at += 1
      continue
    }
    // Length, and the range of the first continuation byte that keeps the form shortest and legal.
    let length: number
    let low = 0x80
    let high = 0xbf
    if (lead >= 0xc2 && lead <= 0xdf) {
      length = 2
    } else if (lead >= 0xe0 && lead <= 0xef) {
      length = 3
      if (lead === 0xe0) {
        low = 0xa0
      } else if (lead === 0xed) {
        high = 0x9f
      }
    } else if (lead >= 0xf0 && lead <= 0xf4) {
      length = 4
      if (lead === 0xf0) {
        low = 0x90
      } else if (lead === 0xf4) {
        high = 0x8f
      }
    } else {
      return false
    }
    if (at + length > bytes.length) {
      return false
    }
    const first = bytes[at + 1]!
    if (first < low || first > high) {
      return false
    }
    for (let i = 2; i < length; i += 1) {
      const next = bytes[at + i]!
      if (next < 0x80 || next > 0xbf) {
        return false
      }
    }
    at += length
  }

  return true
}

/** The length of `text` in UTF-8 bytes. A lone surrogate counts as 3 (U+FFFD), as an encoder writes it. */
export function utf8Length(text: string): number {
  let bytes = 0
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at)
    if (code < 0x80) {
      bytes += 1
    } else if (code < 0x800) {
      bytes += 2
    } else if (code >= 0xd800 && code <= 0xdbff && at + 1 < text.length && text.charCodeAt(at + 1) >= 0xdc00 && text.charCodeAt(at + 1) <= 0xdfff) {
      bytes += 4
      at += 1
    } else {
      bytes += 3
    }
  }

  return bytes
}
