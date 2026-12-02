/** Closing a ticket with no further action: the note the X button writes on the ticket line, and the line with it. */

import { itemKey } from './item-keys'
import { itemsAt, type TodoKind } from './todo-markdown'

/** The note the X button adds: the local date, that the user closed it, and why. */
export function closeNote(ms: number): string {
  const at = new Date(ms)
  const two = (n: number) => String(n).padStart(2, '0')

  return `(closed by the user ${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}: no further action needed)`
}

/**
 * The todo file with `note` at the end of the line of the item with `key`: a Markdown line at its end,
 * an HTML item before its `</li>` when the line has one. Undefined when no line has the key.
 */
export function withNote(markdown: string, key: string, note: string, kind: TodoKind = 'md'): string | undefined {
  const lines = markdown.split('\n')
  const hit = itemsAt(lines, kind).find(one => itemKey(one.item) === key)
  const line = hit === undefined ? undefined : lines[hit.at]
  if (hit === undefined || line === undefined) {
    return undefined
  }
  const end = kind === 'html' ? line.lastIndexOf('</li>') : -1
  // A line that ends in CR keeps it after the note, so one line never turns from CRLF to LF.
  const cr = end < 0 && line.endsWith('\r') ? '\r' : ''
  lines[hit.at] = end >= 0 ? `${line.slice(0, end).trimEnd()} ${note}${line.slice(end)}` : `${line.slice(0, line.length - cr.length).trimEnd()} ${note}${cr}`

  return lines.join('\n')
}
