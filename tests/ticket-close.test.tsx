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

test('an HTML item takes the note before its closing tag', () => {
  const file = '<ul>\n<li><input type="checkbox" checked> #T1 Review the copy</li>\n</ul>'
  expect(withNote(file, '#t1', '(n)', 'html')).toBe('<ul>\n<li><input type="checkbox" checked> #T1 Review the copy (n)</li>\n</ul>')
})
