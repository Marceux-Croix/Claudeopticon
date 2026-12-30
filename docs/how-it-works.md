# How Claudeopticon works

This page is for contributors. It describes the design of the mod and the rules the code keeps. For use of the mod, start with the [README](../README.md).

Claudeopticon is one hooks module, `hooks/register.tsx`, plus the modules it imports in `hooks/`. It has no server and no database. Each Claude Code session runs its own copy, so a pane shows only its own project and agents.

## Glossary

| Term | Meaning |
| --- | --- |
| Agent | A helper that Claude starts to do part of the work |
| Box | The mark in a checkbox line: open, queued, in progress or done |
| Claim | A record that a session, or an agent, holds or plans a ticket |
| Engine | The Claude Code runtime that loads the mod and runs its code |
| Hook | A function that the engine calls on an event, such as a tool call |
| Main conversation, orchestrator | The Claude the user talks to |
| Main checkout | The first working tree of a git repo; a worktree is an extra one |
| Pane | The mod's side panel |
| Peer | Another live session on the same repo |
| Presence record | What a session saves so that peers see its claims |
| Store | The engine's saved key and value data for a plugin: one JSON file that all sessions share |
| Ticket, item | One checkbox line in a todo file |
| Toast | A short pop-up message |

`$` is the engine handle that hooks receive. All engine calls go through it.

## Module layout

Each file in `hooks/` has one responsibility. `hooks.json` loads only `register.tsx`.

`register.tsx` only wires: it registers the hooks and calls into the modules. Each hook with more than a few lines has its own module. Engine calls live in the module that uses them, and each such function takes `$` as its first argument.

`claude plugin validate` follows `$` into the mod's own files. It reads a hook filter, such as a tool name or the pane ID, only from a constant in `register.tsx`, and it refuses a `$` put in an object. So those constants stay in `register.tsx` and are passed down.

Session state that more than one module uses is the object `S` in `state.ts`, with the shared collections beside it. A value that one module alone uses stays in that module. A constant lives in the module of the code that uses it.

| File | Responsibility |
| --- | --- |
| `register.tsx` | The hook registrations and the constants the validator reads (the tool names and the pane ID) |
| `todo-markdown.ts` | The todo Markdown grammar: item IDs, inline code, the items of a file |
| `markdown-blocks.ts` | The CommonMark block structure of a todo file: checkbox lines, fences, quotes, indented code, which lines are examples |
| `html-blocks.ts` | The CommonMark HTML block start and end rules |
| `html-items.ts` | The HTML checkbox item line grammar of a `.html` file: the `<li><input type="checkbox">` line, its box, the canonical tags, entity decoding, `<hN>` headings |
| `html-regions.ts` | The example regions of a `.html` file: HTML comments and `<pre>`, `<script>`, `<style>`, `<textarea>` elements |
| `item-lines.ts` | The checkbox line grammar per file kind (`md`, `html`): item parts, box and ID edits, heading lines, the example mask |
| `item-tree.ts` | The item tree of a todo file: the block of lines a ticket holds, and which item lines are top-level tickets |
| `example-end.ts` | The open example at the end of a todo text, which a blank line does not close |
| `todo-read.ts` | The result of one todo file read: text, no file there, or a failed read and why |
| `unread-files.ts` | The streak of a file that keeps failing to read when new IDs are chosen |
| `unread-folders.ts` | The scan folders that hold a place the last scan could not read |
| `ticket-ids.ts` | Ticket ID values, the next free IDs, the reservation lifetime |
| `id-blocks.ts` | The ID blocks a session claims: block of a value, claim names, takeover, pruning, claim folder paths |
| `block-claim.ts` | The claim of one ID block across the two claim folders, over a file port |
| `git-file.ts` | The git common directory read from a `.git` entry when `git` fails |
| `numbering.ts` | The ID of a line, and IDs written into lines that have none |
| `archive-blocks.ts` | Closed blocks, their removal, and their place in the archive file |
| `consolidate-text.ts` | The text work of Consolidate todos |
| `consolidate-marks.ts` | The Consolidate retry record: sources copied but not emptied |
| `told-notes.ts` | The note lines about the mod's own ticket changes (renumbered, numbered, removed) that Claude has not been told yet, as the store keeps them |
| `duplicate-tickets.ts` | The text work of Delete duplicate tickets |
| `repo-folders.ts` | The todo folder lookup, the global folders, the folder list |
| `todo-file-names.ts` | Which files are todo files (`.md` or `.html`), the kind of each (`todoKind`), and which is the main `TODO` file |
| `path-forms.ts` | Windows paths, PowerShell quoting, path comparison, relative paths |
| `platform-commands.ts` | The opener per platform, and the reason a trash command failed |
| `write-lock.ts` | The lock that makes todo writes run one after another |
| `time-limit.ts` | The time limit of an outside call, a write job and a store call |
| `utf8-check.ts` | Whether bytes are valid UTF-8 (a todo file that is not is never rewritten), and a text's length in UTF-8 bytes (the archive size limit) |
| `backoff.ts` | The wait after a run of failures in a row |
| `key-prune.ts` | Pruning of in-memory maps and sets to the keys still in use |
| `clock-elapsed.ts` | Elapsed time that survives a clock set back, and whether a deadline has passed (`isDeadlinePast`) |
| `item-keys.ts` | The keys of todo files and items |
| `normalize.ts` | The normalized text that matches and keys compare |
| `categories.ts` | The category book: sort prompt, reply, change test, backups, grouping and filter |
| `sort-queue.ts` | Which open items the next sort call carries, and how a reply that does not parse narrows later calls |
| `agent-match.ts` | The Haiku match of a new agent to open items: prompt and reply |
| `agent-colors.ts` | Agent color slots: a free color at start, free again when the agent finishes |
| `agent-identity.ts` | An agent's label, label size and color |
| `agent-respawn.ts` | The row of an agent spawned again under an ID that has a row |
| `claim-score.ts` | How well a claim names an item, and the best item per claim |
| `claim-keeping.ts` | Which ticket claims stay when a scan did not find them |
| `links.ts` | The links of agents to todo items |
| `agent-ends.ts` | The ended states, the unlisted timeout, the end in a task notification, and an interim stop that waits on background work |
| `row-equality.ts` | Value equality of agent rows |
| `kept-records.ts` | The store limits, session list and pruning steps, and the readers that check each stored value |
| `token-usage.ts` | The tokens of one model request, the stored session total, and the key of a counted turn (`turnKey`, `isTurnKept`) |
| `progress-report.ts` | How a `report_progress` call is read, and its reply |
| `peer-sessions.ts` | The presence record of a session, the tickets other live sessions hold, the session name, and the wait between peer reads (`waitOver`) |
| `rules.ts` | The todo rules context block |
| `found-issues.ts` | The found-issues rule: names the new tickets still open at a turn end (see Found-issues rule) |
| `claude-notes.ts` | The notes the mod queues for Claude |
| `unstopped-agents.ts` | Finished agents nobody stopped: which are due to be named to Claude, once each, 10 minutes after they finish |
| `note-quotes.ts` | Names and text as the notes quote them: one line, data inside quotes |
| `ticket-prompts.ts` | The texts about one ticket that the mod gives Claude |
| `ticket-boxes.ts` | The box per status, and the edit of one box in a file |
| `ticket-lookup.ts` | Finding a ticket by ID or quoted text |
| `ticket-actions.ts` | The ticket buttons: glyph, tip, toast, prompt or box |
| `stop-queue.ts` | The tickets an edit took from in progress back to open, which the mod queues |
| `deferred-tickets.ts` | The ticket IDs Claude's text puts off until later |
| `ticket-spaces.ts` | The spaces that keep the place of a ticket that left |
| `plugin-version.ts` | The mod's version as its plugin.json states it |
| `status-report.ts` | The text of the `/claudeopticon-status` smoke check, from its data |
| `status-command.ts` | The `/claudeopticon-status` command: rescans, gathers the data, answers with the report |
| `secrets.ts` | Secret patterns, and text with secrets hidden |
| `tool-calls.ts` | The words, summary and detail of a tool call on the pane |
| `orchestrator-history.ts` | The Orchestrator history entries and pages |
| `view-model.ts` | The view the pane draws, from the todo and the agent rows, and the search |
| `terminal-text.ts` | The progress bar, the clipped line and the control-free text of the terminal pane |
| `card-types.ts` | The view types that the cards draw |
| `card-stage.ts` | The Stage UI palette, the card width, the blink classes, the SVG frame |
| `card-text.ts` | XML-safe text, escaping, cutting, fitting and wrapping |
| `card-format.ts` | Token counts, durations, plurals and clock times |
| `card-parts.ts` | The SVG parts that more than one card draws |
| `series.ts` | The top card's series and axes |
| `card-end-labels.ts` | Where each trace's end label goes on the top card, clear of the traces and dots |
| `card-end-dots.ts` | The end dots of the traces, and the shared split dot for equal ends |
| `hero-card.ts` | The top card: totals line, key, plot, axes |
| `todo-cards.ts` | The ticket cards, file cards and board header |
| `agent-cards.ts` | The agent card, the timeline and the Orchestrator history card |
| `agent-room.ts` | The empty cards that hold the agent area's height while three agent cards or fewer show |
| `agent-matching.ts` | Matching a new agent to the ticket it works on, through the model |
| `agent-refresh.ts` | The refresh of the agent rows from the engine agent list, and the Stop of an agent |
| `agent-rows.ts` | The kept window of agent rows and the rows cut from it |
| `agent-spawn-hook.ts` | The agent.spawn hook: adds the progress note to a prompt and puts the new agent on the board |
| `archive-folder.ts` | The archive folder of a todo folder and the name of a file in it, in the disk spelling |
| `archive.ts` | The archive move: closed tickets go to archive/ in the same folder, with a record that makes a crash safe |
| `board-files.tsx` | The cards of each todo file on the pane: the board columns of tickets, or the list view, with their Show all and Show full text buttons |
| `category-book.ts` | The category book: its file, its backups and its safe load |
| `category-sort.ts` | Sorting tickets into categories through the model, and Recategorize |
| `consolidate-gates.ts` | The flags and the can-do checks of Consolidate, Delete empty todos and Delete duplicate tickets |
| `consolidate.ts` | Consolidate todos: copies the tickets of every todo folder into the central one |
| `copy-marks.ts` | The marks of files Consolidate copied but did not empty, kept in the store |
| `cut-ids.ts` | The ticket IDs of the cut folders, so a new ID never repeats one of theirs |
| `delete-duplicates.ts` | Delete duplicate tickets: removes identical tickets and fixes references to them |
| `delete-empty.ts` | Delete empty todos: removes the todo files with no text |
| `desktop-pane.tsx` | The desktop pane: the top card, the orchestrator and agent cards, and the todo heading, search and filters, with the todo cards below |
| `disk-ids.ts` | The ticket IDs on the disk, read from every todo file, with the files that did not read |
| `folder-listing.ts` | The git listing of the todo folders of a checkout |
| `fs-bounds.ts` | Time limits on file system reads and process runs, and the real path of a file |
| `global-folders.ts` | The global todo folders (home and config) that the board never reads |
| `id-claims.ts` | The ID block claims: folders in git that keep two sessions off one ID |
| `id-reservations.ts` | The ticket ID reservations this session holds, merged through the store |
| `kept-store.ts` | The store keys of the kept records, and the load and save of the kept agent rows, tickets, title, series and token total |
| `svg-limit.ts` | The card the pane can draw: one over the engine's Svg source limit (131072 characters) becomes a short notice |
| `atomic-write.ts` | A file written through a temporary name and a move, so a crash never leaves half a file (the categories file) |
| `session-file.ts` | This session's own file in the mod data folder: the agent rows, label base, cut IDs, token series and total, read once a load, written whole and atomically, moved out of the store |
| `load-failures.ts` | The failed loads of the kept state in a row: the wait before each is tried again, the one toast that says nothing new is saved, and the facts `/claudeopticon-status` states |
| `save-cadence.ts` | How often the busy store keys are written: at most every 20 s, and at once at a turn's end or the session's end |
| `orchestrator-tickets.ts` | The tickets the main conversation handles itself, the queued ticket notes and the planned tickets |
| `pane-clock.ts` | The clock reading that the render and the stores share |
| `pane-constants.ts` | The pane, timing and layout constants |
| `pane-kit.ts` | The types that the pane modules share: the cleaned UI components of one render, and the card helper |
| `pane-redraw.ts` | The redraw request of the pane, and the read of the mod's own version |
| `pane-render.tsx` | The pane render: the cleaned Box, Text and Button, the view the pane draws, and the choice of the desktop or the terminal pane |
| `path-trust.ts` | The checks that a path is a plain file or a trusted folder |
| `peer-sync.ts` | The presence of this session and the claims of the peer sessions |
| `pending-notes.ts` | The notes held for Claude: moves, renames, numbered tickets, removed tickets and ended agents |
| `progress-note.ts` | The note that tells an agent about the progress tool, added to the prompt of each agent |
| `progress-tool-hook.ts` | The tool.call hook of report_progress: an agent's progress and claims, the main conversation's title, name, claims and releases |
| `prompt-submit-hook.ts` | The prompt.submit hook: notes a background agent end, and adds the moves, labels and next IDs to a prompt |
| `queued-notes.ts` | The notes of tickets that were stopped, claimed or deferred, queued for Claude |
| `series-trace.ts` | The top card trace: the live-agent count series and its store key |
| `session-places.ts` | The folders the session works in: the project root, the session folder and home |
| `session-roster.ts` | The list of recent sessions in the store and this session's note in it |
| `session-start-hook.ts` | The session.start hook: reads the plugin version, registers the commands and tools, and starts the first scan and the ticker |
| `state.ts` | The session state that more than one module reads or writes: the mutable object `S` and the shared collections |
| `store-access.ts` | The bounded reads and writes of the engine store |
| `terminal-pane.tsx` | The terminal pane: the hero line, the orchestrator and agent lines, and the todo lines, as text |
| `tick-loop.ts` | The ticker that scans, refreshes and resyncs the board |
| `ticket-button-row.ts` | The ticket button row: the rounded backgrounds drawn in the card's own image, and the slots, in whole percent of the card, where the buttons sit over them |
| `ticket-close.ts` | Closing a ticket with no further action: the note the X button writes and the line with it |
| `ticket-move.ts` | Moving a ticket to a status, by the move_ticket tool or a press on the board |
| `ticket-numbering.ts` | Giving a ticket without an ID the next free ID |
| `toasts.ts` | The toasts of the pane: one text, and the failure handler of a pressed action |
| `todo-folders.ts` | The discovery of the todo folders of the repo and the follow of the session folder |
| `todo-heading.ts` | The Todo heading of the pane: its detail text, its buttons and the rows of empty files |
| `todo-io.ts` | The reads and writes of todo files: every one goes through readTodo and writeIfUnchanged |
| `todo-scan.ts` | The scan of the todo folders into the board files |
| `token-burn.ts` | The token usage and the burn trace of the top card |
| `told-store.ts` | The notes told to Claude, kept in the store |
| `todo-edit-claims.ts` | The claims a main-conversation edit of a todo file makes: the tickets it sets in progress, queues or stops; an Edit or Write in the folder, or a Bash command that names it |
| `tool-call-hook.ts` | The tool.call hook of every tool: counts an agent's calls, logs the main conversation's calls, and reads the todo edits it makes |
| `tool-definitions.ts` | The definitions of the mod's two MCP tools, report_progress and move_ticket, and their registration |
| `trash-files.ts` | Moving a file to the trash and opening the archive, per platform |
| `turn-hooks.ts` | The turn.step and turn.complete hooks: the token count of each model request, and the end of a turn |

## The hooks

| Hook or command | What the mod does |
| --- | --- |
| `session.start` | Registers `/claudeopticon`, `/claudeopticon-status` and the two tools (`report_progress`, `move_ticket`), prunes old sessions, reads the todo, opens the pane. |
| `command.run` | Runs `/claudeopticon` (scan the todo, open the pane) and `/claudeopticon-status`. |
| `prompt.context` | Adds the todo rules as a context block, unless the `rules` option is off. |
| `ui.render` | Draws the pane: SVG cards on the desktop app and VS Code, text on a terminal. |
| `tool.call` | Counts each agent's tool calls, records Claude's calls, rereads the todo after an edit in `.claude_todo/`, and answers the mod's two tools. |
| `agent.spawn` | Adds a line to each agent's prompt that asks for progress reports, and starts the agent's row. |
| `prompt.submit` | Attaches notes for Claude and notes a background agent's end. |
| `turn.step` | Counts the tokens of each model request. |
| `turn.complete` | Marks the end of a turn. Counts no tokens. |
| `session.end` | Saves what changed since the last save, then lets the end go on. |
| `session.compact` | Records the token count at a compaction. |

The mod uses the engine's model call (`$.model.complete`) and the output-truncation flag of `process.run`. An older Claude Code version may lack them.

### Tool call records

For each call of the main conversation, the mod records a summary and a detail. The detail is the Bash command, the file path relative to the repo, the Grep or Glob pattern, the URL, the search query, or the agent type and model. It records no detail for MCP tools.

A detail is at most 300 characters. One that matches a secret pattern is stored as "(hidden)".

### Prompt notes

With a prompt, `prompt.submit` adds: agents the user named by label, moves made by hand, IDs the mod gave or changed, the next three free IDs, and claimed tickets still in progress (each at most once every 30 minutes). The free IDs and the in-progress line need the `rules` option.

Notes leave the waiting lists while the prompt is in flight. A dropped or failed prompt puts them back. A move not yet told with a tool result goes with the next prompt.

### Token counts

`turn.step` counts each model request once, at the step that used it, for the main conversation and for agents. It takes usage from the step result, or from the stop chunk when the result is missing or empty, and never adds both. A request is counted before the step returns, so counts are drawn in order.

The count goes to the session total, both token lines of the graph and, for an agent, its card. The mod never counts a whole run at its end, so a compaction splits the tokens at the right place.

At `turn.complete`, an agent is marked idle if nothing follows, and its last counts are folded in. For the main conversation, "Running" on the Orchestrator card ends.

## Timing

A clock tick each second refreshes running agents. The todo folders are scanned every 3 seconds and fully reread once a minute.

## Saved data

### The store

Each write of the store rewrites the whole file, which every session shares. So the keys that change all the time (token total and series, agent rows) are written at most every 20 seconds (`SAVE_EVERY_MS` in `save-cadence.ts`), and at once at the end of each turn and of the session (`flushSaves`). A hot reload can lose up to 20 seconds of counts.

Keys that change rarely (claims, planned tickets, the headline, the label base) are written when they change. The store has a 4 MiB limit, past which every write is refused.

The [data and privacy page](data-and-privacy.md#the-shared-store) lists the keys.

### The session file

`agents`, `agents-base`, `agents-cut`, `series` and `tokens` live in the session's own file, `<CLAUDE_PLUGIN_DATA>/sessions/<session id>.json` (`session-file.ts`). It is read once per load and written only by that session. It is written whole to a temporary name and moved over with `mv`, so a crash never leaves half a file.

A value the file does not yet hold is read from the store key of an older version. The key is removed once the file holds it.

A file that exists but does not read is a failed read. Its values stay unloaded and unsaved until a read works, so it is never written over. A file that reads but is not a record is kept as `<session id>.json.bad` before it is replaced.

The session file is used on macOS and Linux only, because it needs a path that starts with `/`, `mv` and `rm`. On Windows the values stay in the store.

The values also go to the store when there is no `CLAUDE_PLUGIN_DATA`, when the first write of a value fails, or when the file failed to read three times in a row. The mod says so once. A failed call for the data folder is asked again by the next call.

A value the file already holds is never moved back to the store: its save fails, is retried and is reported. Each write uses its own temporary name, so a late write never lands under a newer one. After `/clear`, the next save writes every value to the new ID's file.

`/claudeopticon-status` names the file in use, or why the store is used, and whether the saved state is loaded.

### Failed loads

A failed load of saved state is retried after 1 second, doubling to 30 seconds. After five failures in a row, one toast says that nothing new is saved (`load-failures.ts`).

A failed store read is never taken for a missing key. A failed store write is retried with a wait that doubles up to 5 minutes (`backoff.ts`).

### Sessions list and cleanup

`sessions-recent` holds the newest 20 sessions, plus every session that noted itself in the last hour. A running session notes itself every 10 minutes. A toast shows when five notes fail.

A session that falls off the list is cleared in two steps. First it waits 20 minutes in `sessions-dropping`, so that a live session whose note was lost can note itself again. Then its keys are removed (not set to null), and its session file is removed with `rm`, or emptied if that fails.

Two sessions can write the list at once, and the second write drops the first one's note. So each note also lists the store's keys and queues every unlisted session that has a per-session key or a session file (`storedSessionIds`). A key counts as per-session only if the text after its first `:` has the shape of a session ID. Shared keys such as `reserved:` and `archive-wrote:` are never taken for one.

The old key `archived:<session id>` is no longer written; pruning still clears old ones.

## Time limits

Time limits keep one stuck call from holding the mod (`time-limit.ts`, `fs-bounds.ts`).

| Call | Limit |
| --- | --- |
| A process (trash command, `osascript`, `rmdir`, `mkdir`, `git`, `printenv`, `open`) or a job under the write lock | 20 s (`RUN_LIMIT_MS`) |
| A file read: exists, list, stat, todo read (`fsBounded`) | 15 to 20 s, then `NoAnswer`, a failed read |
| Reads of `.git` files | Bounded |
| Session file calls (`fsTimed`) | As long as a store call |
| One store call | 5 s (`STORE_LIMIT_MS`) |
| Writes of todo files | None |

A call that runs over counts as failed. The engine kills a command one second after its limit (`timeoutMs`). Other calls are not stopped, and their late results are dropped.

A session file call with no answer marks the file as stalled, so that no hook waits on its saves. The store has the same guard. The session-end save also keeps to the hook's time budget.

## Agents

### Rows and labels

The last 200 agent rows are saved per session, so a reload keeps start times, counts, links and progress. A finished agent's row drops the fields only a live agent uses: current step, progress and automatic links (`storedRow`). It keeps its own claims and its brief cut to 600 characters, so a resumed agent still links its tickets.

`agents-base` records how many agents came before the first kept row, so A201 stays A201 after a reload. `agents-cut` keeps the IDs of up to 5000 dropped rows.

A label's font shrinks with its length to fit its 28 px circle: at most 17 px of text, sized for the widest fallback font. Labels in chat are read up to six digits.

### Colors

There are 16 agent colors, ordered so that each is the OKLab color farthest from those before it. A new agent takes the first color that no live agent holds, and keeps the slot it was first drawn with (`pinColorSlots` in `agent-refresh.ts`). The color is free again when the agent ends or goes idle. With all 16 held, a new agent shares the color with the fewest holders.

### Idle agents

An agent is idle when its turn ends and no tool call or model request of its own follows. Claude Code keeps it open until something stops it. The card shows Idle, with its time stopped at the end of the turn. Its next call or request ends the idle time.

`buildView` links only live agents (not ended, not idle) to tickets. The presence record uses the same rule (`holdings`). So a finished agent draws no tag and moves no box, here or on a peer's board.

After 10 minutes idle (`IDLE_CLEAR_MS` in `view-model.ts`), `ledger` counts the agent as finished.

### Ended and waiting agents

An agent missing from the engine's agent list for 15 seconds gets the status `ended`. A background agent whose turn ends while its own background command runs is `waiting`, and counts as live. It stays so until a later notice reports its final end, or that it failed or was stopped.

**Stop** runs the engine's `TaskStop` tool with the agent's ID. That ends the agent's loop: no more turns and no summary. The button is drawn in the agent card, with a blank pane button over it to take the press.

### Notes about agents

When an agent leaves the live state while linked tickets are open or in progress, the mod queues one note for Claude, naming up to five of them. It asks Claude to close each one whose work is done. The mod never changes a box for this.

A finished agent stays `completed` in the engine's list until `TaskStop` drops it. Ten minutes after the list first shows it so (`UNSTOPPED_MS` in `unstopped-agents.ts`), the mod asks Claude once to stop it. The wait gives Claude time to check the result.

An agent that is waiting, stopped or resumed within those 10 minutes is not named, and a queued note is taken back. A resumed agent starts over when it finishes again. At most 5 such notes wait at once; others follow after those are told.

## Reading the todo

### Finding folders

The mod finds `.claude_todo/` folders at start with `git ls-files`: tracked, untracked and ignored ones, at most 20. A folder under an ignored directory is not found. A listed folder that resolves outside the repo is skipped with a toast and never read.

From a git worktree the main checkout's folders are added. Outside a repo, or if git fails, only the nearest folder counts. The global folder in the home `.claude` is never read. Each scan also looks for the nearest folder without git, so a new one above the session's folder shows at once.

### Folder moves

The desktop app can start a session in a spare folder and then move it to the project. The next scan or prompt then finds folders again from nothing. The board, free IDs, ID block, reservations and repo roots belong to the new folder only.

The move is read from the session's project root (`$.session.root()`), which a shell `cd` does not change. When a `cd` takes `.` out of that root, the folder search starts at the root instead. If the repo layout cannot be read, a toast says so.

### Files and keys

A todo file is any top-level or archive file whose name ends in `.md` or `.html`, in any case (`todo-file-names.ts`). Files of the same name in different folders stay two files. Each ticket keeps its source folder and file.

A `#T<n>` ID is a ticket's key. Without an ID, the key is the ticket's text. Outside the folder nearest the session, the key also carries the folder. `categories.json` lives in the nearest folder only.

### Safe reads and writes

Every todo read goes through `readTodo` and every write through `writeIfUnchanged`, both in `todo-io.ts`. A read that throws is "missing" only when the disk says nothing is at the path.

A file that is not valid UTF-8, or holds NUL (UTF-16 text), is a failed read. The engine shows a bad byte as U+FFFD, and a write would store that. A valid file with a real U+FFFD still reads.

`writeIfUnchanged` checks the folder's trust and the file's place, reads the file again, and compares it with the text the caller used. No `await` sits between that read and the write. A changed file is skipped, and the next scan works from the new text.

A file that fails to read three passes in a row is left out when new IDs are chosen (`unread-files.ts`). The engine's write makes a missing folder, so no `mkdir -p` is needed.

### Source gates

`scripts/check-reads.ts` and `scripts/check-writes.ts` fail on any `fs.read` or `fs.write` of a todo file that goes around these two functions. They also fail on ways around the text `fs.read(` or `fs.write(`, such as an alias or a destructured call, and on an allowed entry that exempts no call.

The allowed calls on other files are listed with reasons in `tests/read-scan.ts` and `tests/write-scan.ts`. A todo change made by a process command is not seen.

### Markdown rules

Only top-level checkbox lines and their blocks are tickets. `markdown-blocks.ts` follows the CommonMark block structure to tell tickets from examples in code fences, quotes and indented code. ATX headings may be indented up to 3 spaces; setext headings are not read. Nesting is capped at 64 containers per line.

### HTML checkbox items

Each module takes the file kind, `md` or `html`, from the file name (`todoKind`), never from its content. The [todo format page](todo-format.md#html-todo-files) gives the user rules. The points below are for the parser.

An HTML item line is an optional indent, `<li>`, an `<input>` tag, the text, `</li>`, optional spaces. `html-items.ts` reads the tag by hand, once, left to right. It must have `type="checkbox"`.

`checked`, `checked=""` or `checked="checked"` is done. `data-state="queued"` is queued and `data-state="in-progress"` is in progress; `checked` wins over a data state. An unquoted value, a doubled attribute or any other value makes the line no item.

A text that holds `<li`, `</li>` or `<input` is two items on one line, so the line is no item. ID rules, keys and references read the decoded text. Numbering puts `#Txxxx ` at the start of the text. A rename changes text only, never the tag. A write never re-encodes text.

A box change writes one of four input tags. Other bytes of the line stay. Other attributes stay after the box attributes, in order and as spelled.

### Examples in HTML files

`lineMask` in `item-lines.ts` decides which lines are examples. A Markdown checkbox or heading line is one when the CommonMark mask says so (so a Markdown line right under an HTML line is in its HTML block), or when it is in an HTML region.

Every other line is an example only inside an HTML comment or a `<pre>`, `<script>`, `<style>` or `<textarea>` element (`html-regions.ts`). A region can open or close anywhere in a line. Outside a region, a tag is read to its `>` with quoted values skipped, so a `<!--` inside an attribute opens nothing.

An HTML block, an indent or a code fence never hides an HTML item. Consolidate and Delete duplicate tickets never rename an ID in a region (`htmlRegionSpans`).

### Ticket blocks

`item-tree.ts` defines a ticket's block: its line, then following lines that are indented past it, blank lines between them included. A Markdown ticket also takes wrapped text (`continuesParagraph`). An HTML item takes none: it ends at `</li>`.

In a `.html` file, a line with only `<ul>`, `<ol>`, `</ul>` or `</ol>` joins the block when the next non-blank line is indented past the item. A close tag also joins when it closes a list that the block opened.

A Markdown ticket is top-level at indent 0. An HTML item is top-level at any indent when no top-level block above holds it. `<h1>` to `<h6>` on one line count as headings.

## IDs, numbering and the archive

### ID values

A ticket ID is `#T`, a digit, then digits or letters, in any case, ending at a word boundary. So `#T12` and `#T002A` are IDs and `#TODO` is not. Other prefixes keep the older form, letters then digits.

The part after `#T` is a base-36 number, so old and new IDs share one number line. The next free ID is one more than the highest value in every live and archive file of every known folder, written with at least 4 characters. A form that starts with a letter is skipped.

The number line ends at `#T20000`. A `#T` word at or past it, or with more than 6 characters after the `T`, is a plain word. So a tag such as `#T20241005` never moves the next IDs.

### ID claim blocks

Two sessions in one repo must not give out the same ID. The store has only get and set, so the mod claims IDs on disk in blocks of 8 values.

A session claims a block by making an entry named for it, with a create that fails if the name is taken (`mkdir` without `-p`; on Windows, a file opened with CreateNew). The operating system makes that atomic.

The claim folder is `claudeopticon/id-claims` in the git common directory, shared by all worktrees. If it cannot be made and that directory is `<root>/.git`, the fallback is `<root>/.claude_work/claudeopticon-id-claims`. Without git, the parent of the primary todo folder keys one folder. `git-file.ts` reads the common directory from `.git` when `git` fails.

A session lists both folders before and after it claims. If the other folder holds a claim on the same block, it deletes its own and tries the next block. Both may give up, so a block can become a gap, never a duplicate.

### Claim age and cleanup

A claim's age is its directory's modification time from `fs.stat`. The engine's `fs.list` gives 0 for a directory, so it cannot be used. An unreadable time counts as live.

| Time | Meaning |
| --- | --- |
| 2 hours (`CLAIM_USE_MS`) | A holder gives out IDs from its block; a named ID stays reserved |
| 4 hours (`CLAIM_MS`) | The claim is stale and another session may take the block over, as `<block>.<generation>` |

At most once an hour, the mod deletes stale entries below the next free block and keeps the newest of each block.

When no folder works, a claim fails, or no scanned block is free, no ID is given and a toast says so. The last case reads "no block is free among the N blocks scanned from X on", with counts for blocks held by a live claim, claimed first by another session, or held in the other claim folder.

### Numbering

Each scan first numbers, then archives, each top-level todo file in a trusted folder: inside the main checkout, not global, no symlink. A line with no ID gets one once it has been seen without one for 5 seconds. Archive files are never numbered.

A line that starts with an ID keeps it. A line that names an ID elsewhere keeps it only when no other ticket owns it as a leading ID. So `Follow up on #T0005` gets its own number. If numbering wrote a file, the scan starts again before archiving.

### Archive step

A top-level done line moves, with its block, once every box in the block has been checked for 5 seconds. Each block goes under the nearest heading it had outside code fences: at the end of that section in the archive, or under a new copy of the heading.

The order is: write the archive, read it back, read the source again, and write the source only if it did not change. An archive with mixed line endings is written with one (CRLF if any line has it), and trailing blank lines are cut.

A move that would take the archive past 4 MiB less 64 KiB is not tried, because the engine reads and writes at most 4 MiB. A symlinked or unwritable archive, a write that is not on disk, or an error gives one toast per file.

A retry skips a block only when its lines are already in the archive in order and the store's `archive-wrote` record shows the mod wrote it. A block from another source is written again.

The board keeps no list of archived tickets. A file's header row counts its archive file, and the heading counts all of them.

**Show completed** opens the archive of the central folder (else the primary one) with `open`, `xdg-open` or `explorer.exe`, with no shell. It is a button because the desktop draws links only for `https://` addresses.

## Tidy buttons

### Consolidate

The central folder is `<main checkout>/.claude_todo/`. The target is `TODO.md` if present (any case), else `TODO.html`, else the only top-level todo file, else a new `TODO.md`. Every non-blank line of each other top-level file goes into a block under `## From <place>/<file>`.

A `.html` file with HTML items is not copied into a `.md` target. A clashing ID gets the next unused one, and references in the same file follow. The target is read back to confirm the block, and a source is emptied only if its text is unchanged. The record `consolidate-marks` lets a retry empty without copying twice.

Consolidate reads, writes and empties no file behind a symlink. Paths must be absolute, free of symlinks, inside the main checkout and outside the global folder. Windows paths (`C:/...`) follow the same rules. A toast is cut at 1500 characters (`TOAST_MAX`).

### Delete empty

Files are read again, then moved with `/usr/bin/trash` or `osascript` (macOS), `gio trash`, `trash-put` or `kioclient5` (Linux), or PowerShell `SendToRecycleBin` (Windows). A move counts only if the command succeeds and the file is gone. There is no fallback to a plain delete.

The mod then tries a non-recursive `rmdir` on the emptied `archive/` and folder. It never takes the target or `categories.json`. A folder that cannot be listed stops the run with a toast.

### Delete duplicates

Within one `## From` section (or before the first), top-level tickets with no lines under them that match apart from their leading ID form a group. The first stays. References are rewritten in the target and the central archive files. A ticket's own leading ID never changes in an archive file.

A failed archive fix is saved in the store and survives a reload, so the next press retries it.

## Linking agents to tickets

Only running agents link. From strongest to weakest, a link comes from:

1. the ID in the agent's description or prompt (a whole ID: `#T1` does not match `#T12`);
2. a claim made with `report_progress`;
3. a Haiku match of the task against open tickets, queued ones included, at most three;
4. a quote of the ticket's text.

## Claims of the main conversation

The main conversation claims a ticket when:

- its Edit or Write of a todo file, or a Bash command that names `.claude_todo`, moves the box to `[~]`;
- its `report_progress` names it; or
- the user sends it with the Send button.

The status button claims only a ticket already `[~]`, because a claim on a ticket never seen in progress would never end. An agent's edit or report never claims for the main conversation. The board is scanned just before the call, so an earlier change is not counted as the call's.

A claim ends when the ticket is done or gone; when its box returns to `[ ]` or `[>]` after being seen in progress; or when `move_ticket` moves it to open or queued while the box is already there. Claims are stored per session.

The Orchestrator card shows Running between `prompt.submit` and `turn.complete`, and its O tag blinks only then. Its headline is the last `title` from the main conversation (agents' titles are ignored), stored per session and cleared when it owns no ticket. Without one, it shows the first claimed ticket plus "and N more".

## Found-issues rule

`found-issues.ts` saves the ticket keys at each user prompt. At the end of a turn that ended with an answer, it looks for new tickets that are not done. It then submits a prompt that names them, at most twice per user prompt.

A `turn.complete` hook cannot continue its turn, so the nudge is a separate prompt. A prompt that starts with the nudge's prefix takes no new snapshot.

It skips tickets with `(blocked:`, `(arch:` or `(noted:`, in-progress tickets with `agent ... due`, all tickets after a prompt that asks to add, plan or order tickets, and tickets the mod numbered during the turn (matched by text).

The snapshot is a fresh scan started after the prompt and awaited only at turn end. A ticket written before that scan ends counts as old. A prompt queued during a turn takes its snapshot when that turn ends.

The nudge quotes labels and paths as JSON text and ends with a line that marks them as data.

## Peer sessions

### Presence record

The store is shared, so sessions on one repo see each other through it. Each writes `presence:<session id>`:

`{ v: 1, sessionId, name?, root, tickets, agentTickets, planned, seenAt }`

| Field | Holds |
| --- | --- |
| `root` | The main checkout's root, so worktrees of one repo match |
| `tickets` | Tickets the main conversation holds |
| `agentTickets` | Tickets its live agents hold |
| `planned` | Tickets the main conversation queued; absent in old records and read as empty |
| `seenAt` | Time of the write |

A session writes at once when holdings or name change, and otherwise every 30 seconds (`PRESENCE_EVERY_MS`). Each write rewrites the whole store, so the heartbeat is kept slow, well inside the 2 minutes before a peer is dimmed.

A ticket is named across sessions by absolute todo folder path, file name and stored key (`ticketId`), never by the display key, which differs by session.

### Reading peers

Every 5 seconds a session reads `sessions-recent` and each other session's record, at most 50 peers. A record counts when it has the exact shape, names the session of its own key, has the same root and is under 24 hours old. A `seenAt` in the future counts as now.

If any one record fails to read, the pass changes nothing: a peer is never taken to hold nothing because of a failed read. If the list does not name this session, the next peer step notes it again at once.

The engine gives no end event, so an ended session is known only by its silence. `peerStep` keeps the latest `peerHeld` on every read, so silence is judged on the newest time, and redraws only when claims, names, kind or silent state change.

### Showing peer claims

Held work counts on any box but done; a planned claim only while the box is `[~]` or `[>]`. `holdings` and `buildView` use the same rule. A ticket this session holds is never a peer's.

`buildView` places a held peer ticket in In progress (`heldFrom`), as for a local agent, so every board places it alike. A planned one stays in Queued (`isPlanned`). `ticketSvg` draws the tag, at half opacity when the peer is silent.

The tag is drawn at any width and button count, and the card stays a plain image, the same size as the others. Its Send button sends `peerSendPrompt` and claims nothing at the press.

### Planned claims and notes

`tool.call` records as planned the tickets that a main-conversation Edit or Write set to `[>]` (`newlyQueued`), and `queueStopped` records those the mod queues. Hand moves and agent edits do not. The set is stored as `planned:<session id>` and pruned on each read to boxes `[~]` or `[>]`.

`plannedLine` and `peerClaimedLine` queue notes that are told once. `report_progress` `release` calls `releaseTickets`. A reference that matches no open ticket is named in the reply, never answered with "Noted.".

The session name is the `session` field of `report_progress`. A trailing bracketed ref, control characters and markup are cut, at most 60 characters; the last one wins.

`SESSION_NAME_NOTE` asks once per load when a session has no name, holds a ticket or has a peer, and was never given the rule that asks for it. A session with no absolute repo root writes and reads nothing.

## Categories

Haiku sorts open tickets into at most five groups, saved in `.claude_todo/categories.json`. At start it sorts unsorted tickets, 60 per call and up to 300. After that it sorts new ones at most every 30 seconds. A reply that does not parse makes later calls smaller (`sort-queue.ts`).

Names are cut to 40 characters, and "Uncategorized" is never offered as a name. The file is written to a temporary name and moved into place. A sort or refresh that fails 3 times in a row shows one toast.

**Recategorize** sends all open tickets to the same prompt, ignoring current groups. Each new group is matched to the old one with the most shared tickets. The new set is written only if the number of groups differs, or at least a quarter of tickets change group.

Otherwise a note shows for 4 seconds: "The current categories are correct", or "Could not recategorize: <reason>". A press while a sort runs says "A sort is running, try again in a moment".

## Search

`searchTodo` in `view-model.ts` keeps open, queued and in-progress tickets that hold every word of the query, ignoring case. It does not read the archive.

## Secrets

`secrets.ts` replaces text that looks like a secret with "(hidden)" before it is drawn or stored. It covers Orchestrator summaries and details, agent commands and descriptions, the stored brief, the headline, and rows read from an older store.

The [data and privacy page](data-and-privacy.md#what-the-mod-hides) lists the patterns. A hidden line keeps at most 16 distinct ticket IDs, so linking still works. The check works on the form of the text only.

## Text safety

Toasts hide bidirectional, zero-width and tag characters. The send, status and peer prompts, the `move_ticket` question and names in notes (`note-quotes.ts`) show hidden characters (C1 controls, bidirectional, tag, zero-width) as `\uXXXX`. Session names drop format characters. Wrapped card text counts a wide character as two.

`report_progress` takes `done` and `total` as numbers or numeric text, and caps `total` at 10,000 (`PROGRESS_MAX`). A title is checked for secrets before the 80-character cut. A tool description is cut to 300 characters.

## Ticket buttons

`⋙` and `?` send a prompt. Manual moves rewrite one checkbox. `✕` writes the done box and the close note in one write; for an HTML item the note goes before `</li>` (`ticket-close.ts`). A card shown in progress only because of an agent has no `↪`.

Each manual move is queued as a note for Claude. To change one, Claude calls `move_ticket`, which asks the user and writes only on a yes. If the dialog cannot be shown, Claude is told the user has not decided.

### Button drawing

The buttons are `plain` Buttons, each centered on a rounded background about 26 by 22 px with radius 5. The card's own image draws the backgrounds (`withButtonRow` in `ticket-button-row.ts`). Each button sits in a slot sized in whole percent of the card, so both stay together at any scale.

Buttons must add no image: many images on one pane leave the desktop pane blank with no error. Hover shows the desktop's highlight and a bold glyph. The tip is text on a dark label (`TIP_FILL`, `TIP_TEXT`), `TIP_ROWS` rows above the buttons at the right edge.

## Queued tickets

Queued sorts between in progress and open. Within a board column, tickets with agents come first, then by group in creation order, then file order (`ticketColumns`). **Rank by recency** orders by ID value, highest first (`itemIdValue`, `ticketValue`), with ID-less tickets last; the choice lasts for the session. When one ticket is in two files, in progress wins over queued, then open, then done.

Two hooks make Claude use the column. An Edit or Write by the main conversation that takes a ticket from `[~]` to `[ ]` (`stoppedKeys` in `stop-queue.ts`) has its box set to `[>]` under the write lock. The tool result says so. If the mod cannot queue it, Claude is told.

`turn.step` reads up to 20,000 characters of the main conversation's text per step for ticket IDs in sentences that put work off (`deferredIds`). Each open ticket named gets one note per session. A reply never moves a ticket.

## The top graph

### Series

The card plots the last 30 minutes of: live agent count, recorded on change; tokens since compaction, recorded per model request; and tokens per minute, derived from the token series.

Within one 30-second step (`QUANT_MS`), a request after a rise moves that point up, so rises still sum to the tokens used. The rate is the sum of rises in the minute before (`RATE_MS`). A count read back after a load is a seed and counts as no usage.

A compaction adds a marker and a zero point, and the line breaks there. Series are stored per session, at most 2000 points each. If the clock once read far ahead, later points are re-timed; after a smaller step back, a new point takes the last point's time.

### Axes

Agents use the left axis. Both token lines share the right side: the green column, then the blue one `RATE_GAP` (14 px) further out. The rate has its own scale on the same 4 gridlines, so it does not go flat when the total is large.

An axis grows only when a value would leave it, to the next step (agents 4, 6, 8, 12, 16, 24, 32; tokens 150k, 300k, 600k, 900k, 1.5M, 3M). It shrinks once every visible value is below half. The token axis fits the count since the last compaction in view (`sinceCompact`); the rate axis fits the whole window.

An older segment that passes the top is clipped. It gets a zigzag (`clipMark`, at most 24 px wide) and its peak, rounded to 3 digits, under the Compacted label. A peak label within 4 px (`COMPACT_CLEAR`) of an earlier one is left out, and its zigzag stays.

The left margin mirrors the right: agent numbers sit `RIGHT_DX` (16 px) left of the plot. The margin measures each number by glyph (`labelPx`), so the Tokens title stays clear. The token axis shows "0" at the bottom.

### Dots and labels

Ends less than 8 px apart (`MERGE_PX`) become one larger dot split in wedges. `card-end-labels.ts` places each value label clear of the lines, dots, other labels and the Compacted label.

A label starts just left of the dots and may move left up to 3 columns of 24 px. If none is clear, the whole plot width is searched, and a far place wins only over a place on a line. Labels keep the vertical order of their dots unless that puts one on a line.

The search is greedy, then a bounded branch-and-bound that stops after 100,000 tries (`JOINT_TRIES`), to keep draw time in tens of milliseconds. A label more than 24 px (`LEADER_PX`) from its dot gets a leader line, which avoids other labels.

Colors are yellow (`#FACC15`; light theme `#CA8A04`), lime (`#A3E635`; `#65A30D`) and blue (`#60A5FA`; `#2563EB`). On a narrow card the totals line drops words and the key moves to its own row.

Token reports redraw the card at most every 5 seconds (`CLOCK_MS`). An idle redraw every 30 seconds scrolls the time axis. X positions snap to 30 seconds, so redraws in between send the same markup.

The version in the corner comes from `.claude-plugin/plugin.json` under `$.plugin.root` (`manifestVersion`), read at `session.start`. If it cannot be read, none shows.

## Drawing

### Cards

Each card is an SVG image. Its width is the pane width in cells times `CELL_PX` (10 px, an overestimate), clamped to 300 to 4096 px (`setWidth`). The desktop then scales it down to fit.

Cards are sent with no height, so a scaled card keeps its proportions and leaves no gap. A card's markup does not change with the clock alone, so a redraw with no new data does not reload it. Only running-agent cards and the timeline change with time.

Motion is CSS and stops under `prefers-reduced-motion`. A light palette follows the system theme.

A card over the engine's 131,072-character limit becomes a short notice (`svg-limit.ts`). A list card splits before 100,000 characters, and full ticket text is capped at 400 lines.

The desktop draws an image with nothing in it, or with no alt text, at no size. The pane never sends one, and a test checks every view.

### Board layout

Tickets and columns are 10 px apart (`TICKET_GAP_PX`). Each gap is a transparent margin inside the ticket's own image (`padCard`), above and to the left (so the buttons, placed from the right and bottom edges, stay on the card), because the desktop's own spacing cannot be relied on. Gaps scale with the card and can draw slightly under 10 px.

Columns share the full width. An empty column keeps its share, rounded down to a whole percentage. When three columns do not fit, In progress and Queued sit side by side with Open below. Below 300 px per ticket, all three stack.

### Spaces

When a ticket leaves the list view, a space of the same height keeps the rows below in place. The board keeps no spaces. A press that changes the board (filter, view switch, search) clears them, as does 60 seconds; at most 10 are kept.

Stop, Orchestrator paging, Limit UI shift, Show finished agents and Show completed keep them (`pressKeepsSpaces`). A ticket button does not.

## Limits of the mod API

- An SVG card takes no click, so buttons sit over its bottom row.
- Elements sit in text cells, so button positions are approximate.
- A card cannot scroll inside the pane, so the Orchestrator history uses paging buttons.
- The desktop pane keeps its scroll offset in rows, so content above the window that changes moves what you read.

A `ui.scroll` hook reports the reader's moves, but cannot hold the reader's place. `$.ui.scroll` to a key moves the pane without raising `ui.scroll`, so a mod cannot measure a row without scrolling to it, and an `Svg` key is no scroll target. Scroll anchoring has to come from the desktop app.

The mod holds heights instead (`agent-room.ts`). Gray cards keep the agent area tall while three or fewer agent cards show, with one extra trailing card so the number of row gaps stays the same (`ROOM_SLOTS`). The Orchestrator card is drawn at the height of five entries.

The hold is off by default. **Limit UI shift** turns it on for the session (`S.isRoomHeld`, `orchestratorSvg(entries, isHeld)`).
