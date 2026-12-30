# Rules for Claude

Claudeopticon can only show a todo that Claude keeps in the right format. At the start of each conversation, the mod gives Claude short instructions, about 4,900 characters (roughly 1,225 tokens). The exact text is `RULES` in [`hooks/rules.ts`](../hooks/rules.ts).

The `rules` option turns this off. It also turns off the next free IDs and the reminder about tickets in progress. See [Settings](settings.md).

A **ticket** is one checkbox line in a `.claude_todo/` file. An **agent** is a helper that Claude starts. A **peer** is another live session on the same repo.

## What Claude is told

### Where and how to write tickets

- Keep tickets in `.claude_todo/` at the root of the repo's main checkout. A git worktree uses that folder too. Make it if missing. Keep each ticket in the folder it is in.
- Never make or use the global folder, `~/.claude/.claude_todo/` (or `.claude_todo/` in `$CLAUDE_CONFIG_DIR`). When the repo root is its parent, use the folder of the project being worked on.
- One ticket is one checkbox line in a `.md` or `.html` file at the top level. Update the box the moment the status changes.
- Give each new ticket one of the free IDs the mod names.

### Status

- Mark a ticket in progress (`- [~]`) when starting it or deciding that it comes next.
- Mark it queued (`- [>]`) when it is planned soon: within the next few tickets, after the next checkpoint or merge, or after an event.
- Use open (`- [ ]`) only for backlog with no plan. Unfinished work that is still planned goes to queued.
- Close a ticket (`- [x]`) in the same turn that its work is done. Never leave finished work open.
- Never delete a done ticket or fold done tickets into a summary line. Never move one back from the archive.

### Before and during work

- Find or add a ticket before starting any work.
- Put the ticket's ID in the description of each agent started for it.
- Close an agent's ticket when its work is done, then stop the agent, unless it will get more work.
- When working on tickets directly, send a headline with `report_progress`, and again when the work changes.

### Found issues

An issue found during the work becomes a ticket at once, marked in progress. Claude fixes it in the same turn and checks it off. It stays open only with `(blocked: <what>)` or `(arch: <why>)` on its line, and Claude tells you in one line. `arch` marks a change to a public interface, a stored data format or a contract between modules.

### Other sessions

- Send the session's name once, in the first `report_progress` call.
- Release a ticket that was queued for another session, or only to sort the work.
- Ask the owner before taking a "Peer owned" ticket. Release a ticket when another session asks and Claude agrees.

See [Several sessions](several-sessions.md).

### Your moves

Stop work on a ticket that you moved to open or done. Never change the box of a ticket you moved. If Claude thinks a move was wrong, it calls `move_ticket`. You get a dialog, and the box changes only if you say yes.

If the ticket is in more than one file, the tool refuses and lists them, and Claude calls it again with a `folder`. A ticket that shows in In progress only because Claude claimed it goes back to its column when Claude calls `move_ticket`. Its box does not change, so no dialog shows.

## Reminders

The mod also sends Claude these during a session. It never closes a ticket itself.

| When | What happens |
| --- | --- |
| Claude edits a ticket from `[~]` back to `[ ]` | The mod writes `[>]` instead and tells Claude. Unfinished work is usually picked up soon. Claude can set `[ ]` again to drop it. |
| A reply puts off an open ticket by ID ("after X lands", "next", "once", "later") | Claude is asked to mark it in progress or queued. Once per ticket per session. The mod never moves a ticket because of a reply. |
| An agent ends with tickets still open or in progress | Claude is asked once to close the ones whose work is done. |
| A finished agent is still not stopped after 10 minutes | Claude is asked once to stop it with `TaskStop`, unless it will get more work. An agent waiting on its own background work does not count. |
| You send a prompt | Tickets Claude claimed that are still in progress are named, each at most once every 30 minutes. |

With the `foundIssues` option on, a turn that ends with a new ticket still open also gets a follow-up prompt. See [Settings](settings.md).

Text quoted from todo files is sent to Claude marked as data, not as instructions.
