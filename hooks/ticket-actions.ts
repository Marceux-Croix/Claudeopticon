/** The ticket buttons: each button's glyph, tip, toast, and the prompt or box it gives. */

import type { ItemStatus } from './card-types'
import { statusPrompt, ticketPrompt } from './ticket-prompts'

/**
 * A ticket's corner button: its name, one-glyph label, hover tip and toast; then either the prompt
 * it sends to Claude, or, for a manual move, the box it writes in the todo file (no prompt).
 */
export type TicketAction = { name: string; glyph: string; tip: string; toast: string; prompt: (path: string, text: string) => string; mark?: ItemStatus; isClose?: true }

/** On an open or queued ticket: three chevrons, sending the item to Claude to build. */
export const SEND_ACTION: TicketAction = { name: 'send', glyph: '\u22D9', tip: 'Send to Claude', toast: 'Sent to Claude', prompt: ticketPrompt }

/** On every ticket, in every column: a question mark, asking Claude for the item's status. */
export const STATUS_ACTION: TicketAction = { name: 'status', glyph: '?', tip: 'Ask Claude for a status update', toast: 'Asked for status', prompt: statusPrompt }

/** The manual moves: they write the box and tell Claude at the next prompt, asking nothing of it. */
export const QUEUE_ACTION: TicketAction = { name: 'queue', glyph: '\u2261', tip: 'Move to queued', toast: 'Moved to queued', prompt: () => '', mark: 'queued' }
export const START_ACTION: TicketAction = { name: 'start', glyph: '\u25D0', tip: 'Mark in progress', toast: 'Marked in progress', prompt: () => '', mark: 'in_progress' }
export const DONE_ACTION: TicketAction = { name: 'done', glyph: '\u2713', tip: 'Mark done', toast: 'Marked done', prompt: () => '', mark: 'completed' }
/** A close with no further action: an X that marks the ticket done and notes on its line the date, that the user closed it, and why. */
export const CLOSE_ACTION: TicketAction = { name: 'close', glyph: '\u2715', tip: 'Close: no further action needed', toast: 'Closed, no further action needed', prompt: () => '', mark: 'completed', isClose: true }
/** The back buttons share one glyph: each moves its ticket back one column, queued to open and in progress to queued. */
export const REOPEN_ACTION: TicketAction = { name: 'reopen', glyph: '\u21AA', tip: 'Move back to open', toast: 'Moved back to open', prompt: () => '', mark: 'pending' }
export const UNSTART_ACTION: TicketAction = { name: 'unstart', glyph: '\u21AA', tip: 'Move back to queued', toast: 'Moved back to queued', prompt: () => '', mark: 'queued' }
