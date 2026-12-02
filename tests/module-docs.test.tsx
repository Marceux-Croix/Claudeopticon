import { expect, test } from 'claude-code/testing'

import { docProblems, listedNames } from '../scripts/module-docs'

const MODULES = ['a-one.ts', 'b-two.tsx']

/** Property: a module name in a table row or a list line that is no file in hooks/ is a problem. */
test('a stale name in a table row or list line fails, in prose it does not', () => {
  const ok = '| `a-one.ts` | x |\n| `b-two.tsx` | y |'
  expect(docProblems('d.md', ok, MODULES)).toEqual([])
  // Behind a valid first row.
  expect(docProblems('d.md', `${ok}\n| \`gone.ts\` | z |`, MODULES)).toEqual(['d.md lists gone.ts, which is no file in hooks/'])
  // A list line, the last name on it.
  expect(docProblems('d.md', `${ok}\n- Cards: \`a-one.ts\`, \`b-two.tsx\`, \`old.tsx\``, MODULES)).toEqual(['d.md lists old.tsx, which is no file in hooks/'])
  // Inside the excluded population: prose may name a script or a test.
  expect(docProblems('d.md', `${ok}\nRun \`check-reads.ts\` and see \`x.test.ts\`.`, MODULES)).toEqual([])
})

/** Property: a module no part of the doc names is a problem, and only the first cell of a row is a listed name. */
test('a module missing from the doc fails; names in a description cell are not listed', () => {
  expect(docProblems('d.md', '| `a-one.ts` | uses `other.ts` |', MODULES)).toEqual(['d.md does not name hooks/b-two.tsx'])
  expect(listedNames('| `a-one.ts` | uses `other.ts` |')).toEqual(['a-one.ts'])
})
