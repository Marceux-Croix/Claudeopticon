// The close with no further action: the note and where it goes on the ticket line.

import { expect, test } from 'claude-code/testing'
import { closeNote, withNote } from '../hooks/ticket-close'

test('the note names the local date, the user and the reason', () => {
  const ms = new Date(2026, 10, 29, 23, 30).getTime()
  expect(closeNote(ms)).toBe('(closed by the user 2026-11-29: no further action needed)')
})

test('a Markdown line takes the note at its end; the other lines stay', () => {
  const file = '- [x] #T1 Review the copy  \n- [ ] #T2 Check the invoice'
  expect(withNote(file, '#t1', '(n)')).toBe('- [x] #T1 Review the copy (n)\n- [ ] #T2 Check the invoice')
  expect(withNote(file, '#t9', '(n)')).toBeUndefined()
})

test('a CRLF Markdown file keeps CRLF on the closed line and on the others', () => {
  const file = '- [ ] a #T0001\r\n- [ ] b #T0002\r\n'
  expect(withNote(file, '#t0001', '(closed)')).toBe('- [ ] a #T0001 (closed)\r\n- [ ] b #T0002\r\n')
  // The last line of a file with no final newline, and one with trailing blanks before the CR.
  expect(withNote('- [ ] a #T0001\r\n- [ ] b #T0002', '#t0002', '(closed)')).toBe('- [ ] a #T0001\r\n- [ ] b #T0002 (closed)')
  expect(withNote('- [ ] a #T0001  \r\n', '#t0001', '(closed)')).toBe('- [ ] a #T0001 (closed)\r\n')
  // An LF file is unchanged by the rule: no CR is added.
  expect(withNote('- [ ] a #T0001\n- [ ] b #T0002\n', '#t0001', '(closed)')).toBe('- [ ] a #T0001 (closed)\n- [ ] b #T0002\n')
})

test('a CRLF HTML file keeps CRLF around the closed item', () => {
  const file = '<ul>\r\n<li><input type="checkbox"> #T1 a</li>\r\n</ul>\r\n'
  expect(withNote(file, '#t1', '(n)', 'html')).toBe('<ul>\r\n<li><input type="checkbox"> #T1 a (n)</li>\r\n</ul>\r\n')
})

test('an HTML item takes the note before its closing tag', () => {
  const file = '<ul>\n<li><input type="checkbox" checked> #T1 Review the copy</li>\n</ul>'
  expect(withNote(file, '#t1', '(n)', 'html')).toBe('<ul>\n<li><input type="checkbox" checked> #T1 Review the copy (n)</li>\n</ul>')
})
