// Which calls may write a todo file: an Edit or Write in the folder, or a Bash command that names it, of the main conversation only.

import { expect, test } from 'claude-code/testing'
import { touchesTodo } from '../hooks/todo-edit-claims'

test('an Edit or Write in the todo folder touches it; one elsewhere does not', () => {
  expect(touchesTodo({ file_path: '/repo/.claude_todo/OPEN.md' }, 'Edit', true)).toBe(true)
  expect(touchesTodo({ file_path: '/repo/src/a.ts' }, 'Write', true)).toBe(false)
})

test('a Bash command that names the todo folder touches it; another does not', () => {
  expect(touchesTodo({ command: 'python3 - <<EOF\np=".claude_todo/OPEN.md"\nEOF' }, 'Bash', true)).toBe(true)
  expect(touchesTodo({ command: 'git status' }, 'Bash', true)).toBe(false)
  expect(touchesTodo({ command: '.claude_todo' }, 'Read', true)).toBe(false)
})

test('a helper\'s call never counts', () => {
  expect(touchesTodo({ file_path: '/repo/.claude_todo/OPEN.md' }, 'Edit', false)).toBe(false)
  expect(touchesTodo({ command: 'sed -i "" s/x/y/ .claude_todo/OPEN.md' }, 'Bash', false)).toBe(false)
})
