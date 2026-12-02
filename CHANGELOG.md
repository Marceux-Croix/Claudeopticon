# Changelog

## 1.1.15

A one-loop review of the whole mod (2026-12-01): 80 findings: 76 fixed with tests, 3 fixed in part and 1 rejected.

### Fixes

- Two sessions in one repo no longer give out IDs from one block. The engine lists every folder with a modification time of 0, so each live ID claim read as stale and was taken over; a claim's age now comes from `fs.stat`, and a claim whose stat fails counts as live. The test fakes and `scripts/claim-race.ts` now model the engine's listing.
- The cleanup of sessions that left the session list no longer deletes the keys every session shares, `reserved:<repo root>` and `archive-wrote:<path>`: a session ID is taken only from a key whose suffix has the shape of one (regression in 1.1.13). A drop queue that 1.1.13 or 1.1.14 wrote with repo roots in it clears no such key, and is written again without them.
- A finished agent's stored row keeps its brief, cut to 600 characters, so its ticket links survive a reload (regression in 1.1.13).
- The session file: a failed data-folder call is asked again, not taken as "no data folder" for the life of the session; a value the file holds is never moved back to the store after a failed write, so an older file value cannot win over a newer one (the save is tried again and told); a damaged file is kept as `<id>.json.bad` before it is replaced; a file that does not read three times in a row is given up with one toast; each write uses a temporary name of its own; the file follows the session ID after `/clear`; a hung file call no longer holds a turn end or an agent spawn past the store limit; temporary and `.bad` files are swept with the session.
- A failed load of the kept state waits 1 s, doubling to 30 s, and after five in a row one toast says nothing new is saved. `/claudeopticon-status` shows `Kept state` and `Session file` lines.
- The session-end save keeps to the hook's time budget.
- A peer whose presence record does not read is no longer taken to hold nothing, and a session list that lost this session's note is repaired at the next peer step.
- The found-issues nudge quotes ticket text and folder paths as data, so text in a todo file cannot start a new line in Claude's prompt. A prompt typed while a turn runs takes its snapshot when that turn ends, so the running turn's new tickets are still named.
- A phrase inside an agent's result no longer marks the end of its turn as interim.
- `report_progress` names the references of a `release` or `items` call that match no open ticket, in place of "Noted.".
- The "not stopped" note: an agent counts as named only once its note is queued; a queued note is taken back when the agent is stopped, resumed or held; a resumed agent that finishes again is named again; the 10 minute wait survives a clock set back; at most 5 notes wait at once.
- An older agent list that answers late no longer overwrites newer rows. Per-agent note maps are pruned with the agent rows. Two first loads of the told notes share one read.
- Archive reference fixes that a press could not finish are stored and survive a reload.
- A dropped prompt no longer silences the still-open line for 30 minutes. The rules text names `done` and `total` for `report_progress`.
- A failure while a new agent is put on the pane is toasted.
- A ticket or list item with its full text shown can no longer blank the pane: open text is capped at 400 lines, a list card splits before 100,000 characters, and a card over the engine's 131,072-character limit draws a short notice.
- The secret hider hides a short secret word glued to a prefix, such as `SSHPASS=`, `DBPASS=` and `rootpass:`; words such as `bypass` and `compass` stay shown.
- `categories.json` is written to a temporary name and moved into place, so a crash never leaves half a file. Recategorize pressed during a background sort says "A sort is running, try again in a moment".
- A todo file that is not valid UTF-8 (or holds NUL) is a failed read, so it is never written back with replacement characters.
- Delete empty todos ends with one toast that holds every result, and stops with a toast when a folder cannot be listed.
- An archive move that would take the archive file past about 4 MiB is not tried; one toast names the file as full.
- The `.git` file reads are time-bounded. A scan never writes an old folder list over a newer one. The archive and numbering waits survive a clock set back. Closing a ticket on a CRLF line keeps its line ending. Show completed names the cause of a failure. HOME and CLAUDE_CONFIG_DIR are read with `$.env.get` where the engine has it. Commands run with an engine timeout. The pane clock follows the clock after a set-back.

### Changes

- `scripts/claim-race.ts` runs the engine's claim code, starts all workers together, leaves no worker behind when it is killed, and takes `--seed N`.
- `check-reads` and `check-writes` fail on an allowed entry that matches no call; `check-modules` fails on a listed module name that is no file in `hooks/`.
- The docs match the code: session files in "What the mod writes", the test layout (52 of 146 modules are tested through the register tests), the time limits, the session list, the macOS and Linux limit of the session file, and the 2.1.331 floor. The images `agents.svg` and `pane.svg` are drawn again.
- Removed dead code: the mkdir fallback of the todo write, `sectionBodies`, `MOD_NAME`, unused imports and exports.

## 1.1.14

### Changes

- Each session keeps its agent rows, label base, cut row IDs, token series and token total in a file of its own, `sessions/<session id>.json` in the mod's data folder, not in the store. The store is one file every session shares and each write rewrites all of it; a session file is written by its session alone, whole and atomically (a temporary file moved into place). The store keeps only the small shared values, so its 4 MiB limit no longer grows with sessions. The first save moves each value of an older version out of the store into the file. A file that exists but does not read is never written over. Where the data folder cannot be used, the values stay in the store as before. A cleared session's file is removed with its keys.

## 1.1.13

### Changes

- The store is written far less often. It is one JSON file every session shares, and each write rewrites all of it: measured on 2026-12-01 at 1.69 MB, rewritten about 44 times a minute. The token total, the graph points and the agent rows are now written at most every 20 seconds, and at once at the end of each turn and of the session. A hot reload can lose up to 20 seconds of counts.
- A session's presence record is written every 30 seconds while nothing in it changes, not every 5; a change still writes at once. The peer heartbeat was about half of all store writes.
- A finished agent's stored row leaves out what only a live agent uses: its brief, current step, progress and automatic ticket links.
- When a finished agent is still open 10 minutes after it finished, because nothing stopped it, the mod names it to Claude once, with its task ID, and asks Claude to stop it with TaskStop unless it will send it follow-up work. The rules text says the same.

### Fixes

- The store kept the data of sessions that left the session list in a write race, for good: 86 sessions were kept against the 20 meant. Each session note now also finds the sessions that hold keys but are not in the list, and clears them in the same two steps, so a live session keeps its keys. A cleared session's presence record and told notes go too, and keys are removed, not overwritten with null. The store has a 4 MiB limit, past which every write is refused.

## 1.1.12

### Fixes

- A large board no longer leaves the desktop pane blank ("has not drawn in this pane"). From 1.1.8 to 1.1.11, each ticket button's background, hover background and tip was an image of its own: 421 images and a 357 KB tree on a board of about 17 tickets, against 25 images in 1.1.7. The card's own image now draws the rounded backgrounds, each button sits on its background in a slot sized in whole percent of the card, and the tip is text on a dark label. The buttons add no image. Pointing at a button shows the desktop's own hover highlight and a bold glyph, as in 1.1.10.

## 1.1.11

### Changes

- On hover, a ticket button's own background darkens, and the button's native hover background is set to transparent, so no highlight of another size shows over it.

## 1.1.10

### Fixes

- Ticket button backgrounds are 26 by 22 px, just larger than the widest button, so no glyph is cut. In 1.1.9 they were 21 by 16 px, smaller than the buttons. The desktop sizes each button's hover highlight to its glyph, so a narrow glyph's highlight is still a little smaller than its background.

## 1.1.9

### Fixes

- A ticket button's background is the size of its hover highlight, about 21 by 16 px with a 4 px corner, so the highlight covers it exactly. In 1.1.8 the background was larger than the highlight.

## 1.1.8

### Changes

- Each ticket button sits centered on a rounded gray background, the same size for every button and shaped as its hover highlight.

### Fixes

- A ticket button's tip shows its whole text, in a dark label above the buttons. Since 1.1.5 the six buttons left the tip a letter or two.

## 1.1.7

### Fixes

- The ticket buttons are small again: each background is only as large as the button's own hover highlight, a little larger than its glyph. In 1.1.6 a border added a cell on each side, so each button was as large as before and the row ran past the card's left edge.

## 1.1.6

### Changes

- Each ticket button has a small gray background again, and the buttons sit closer, one cell (about 10 px) apart.

### Fixes

- A ticket button's hover tip no longer runs into the first button.

## 1.1.5

### Changes

- A ticket card has a new `✕` button: Close, no further action needed. It marks the ticket done and adds `(closed by the user YYYY-MM-DD: no further action needed)`, with the local date, to the end of its line. Before, Mark done was the only way to close a ticket.
- The ticket card buttons are smaller: each is drawn as its glyph alone, with no button frame.

## 1.1.4

### Fixes

- A ticket the main conversation sets in progress with a shell command (a script that rewrites the box, with a command that names `.claude_todo`) is now its own, as an Edit makes it: the ticket card shows the orchestrator disk, and the Orchestrator card shows while the turn runs. Before, a session that edits its todo with scripts showed Orchestrator Working with no ticket linked. A helper's command still claims nothing.

## 1.1.3

### Changes

- `claude plugin validate` reports no TypeScript warnings. Under the 2.1.331 engine types it listed 227 in 56 test and script files and one hook (the test body type, fake agent rows, `setTimeout` and `console` without types, and others). Typing only: no test or behavior changed.

## 1.1.2

### Fixes

- A background agent whose turn ended while a background command it started still ran showed as finished: the pane said "All agents finished" and 0 live while the command ran, because Claude Code lists such an agent as `completed`. Its notification says it waits on its own background work and resumes. The mod now reads those words: the agent stays live as **Waiting**, over a list that says `completed`, until a notification without them ends it, or the list says it failed or was stopped.
- The note that asks Claude to close an ended agent's open tickets came at each of those interim stops. The mod now takes the note back when the stop is interim, and gives it once at the agent's final end.

## 1.1.1

### Fixes

- The found-issues rule named old open tickets as made in the turn after a shell `cd` between the prompt and the turn end. The board's item key carries the folder only outside the nearest folder, and the nearest folder follows the shell folder, so the `cd` changed every key. The rule now keys each item by its absolute folder.

## 1.1.0

### Changes

- The found-issues rule is part of the mod (option `foundIssues`, on by default). When a turn ends with an answer and a ticket made in that turn is still open (not checked off, and no `(blocked: ...)`, `(arch: ...)` or `(noted: ...)` in its line), the mod sends Claude one prompt that names it, at most twice per prompt of yours. It skips an in-progress ticket with an agent note, every ticket of a prompt that asks to add, plan or order tickets, and a ticket the mod only numbered. The snapshot is a fresh scan after your prompt, so a ticket on disk before it never counts.
- `/claudeopticon-status` reports the loaded version, the project and repo roots, each todo folder and file with its item counts and kind, the option values, the time of the last scan and any unread files: the check after a reload.
- The rules text is about 4,900 characters (about 1,225 tokens), down from 5,810, with every rule kept.
- `hooks/register.tsx` is split from 6,628 lines into about 60 modules, one responsibility each; it now only wires the hooks. No behavior change.
- The test suite runs in about 85 s, down from about 240 s; the timing tests are steady under machine load.
- A `.html` todo file also reads HTML checkbox items, so it reads well in a browser: one `<li><input type="checkbox"> text</li>` line per item, the box in the tag (`checked` done, `data-state="queued"`, `data-state="in-progress"`). Numbering, the archive (under the same `<h1>` to `<h6>` heading), Consolidate, Delete duplicate tickets, the ticket buttons and move_ticket work on them; a box change rewrites only the input tag, to one canonical form, and keeps the tag's other attributes. A `.md` file never reads an HTML item. Consolidate leaves a `.html` source with HTML items that a central `TODO.md` would not read, and names it.

### Fixes

- Consolidate counted no checkbox line of a CRLF file in the central folder (`itemLines` matched the line with its carriage return): such a file with items was not merged, and its IDs did not count as used.
- A `.html` line with two `<li>` items read as one item, so a done first box archived an open second ticket with it. A line whose text holds `<li`, `</li>` or `<input` is now no item, and it holds the ticket block it is in.
- An open HTML subtask whose `<input` tag was split over two lines did not hold back its done parent. A block line that holds `<input`, or `type="checkbox"` with no `<input` before it, and is no done item now counts as open.
- A prose line right under a done HTML item went to the archive with it, read as wrapped text. An HTML item now ends at its own `</li>`.
- The usual HTML nesting (`<ul>` at the parent `<li>`'s indent, the child `<li>` deeper) did not hold back a done parent with an open child, and the child was archived as a ticket of its own. Such a `<ul>` or `<ol>` line, and the close that matches it, are now part of the parent's block; Delete duplicate tickets no longer folds such a parent.
- In a `.html` file, a Markdown checkbox or heading line inside a comment opened mid-line (`text <!--`) read as a live ticket. It is now an example.
- In a `.html` file, `<!--` or `<pre` inside a quoted attribute value opened a region and hid every later item. A tag is now read to its end, past its quoted values, before the next region search.
- Consolidate and Delete duplicate tickets renamed an ID inside an HTML comment closed on its line in a `.html` file (a `.md` file left it). They now rename only outside comments and `<pre>`, `<script>`, `<style>` and `<textarea>` elements.
- A todo file's kind and the todo file test compared the extension with exact case, while the archive name lookup ignored it: the archive `TODO.HTML` of `todo.html` was written as Markdown, with its heading added twice. Both now ignore case, so an `X.MD` or `X.HTML` file is now a todo file that the board scans, numbers and archives.
- A box change in a `.html` file wrote the tag's other attribute names in lower case and dropped a `/>` end. Names now keep their spelling, and a `/>` end stays.
- The archive step read the archive's example mask once per heading group: 2,000 headings took 3.35 s. It now reads it a fixed number of times per write, so the work is linear in headings.

## 1.0.9

### Changes

- A `.html` file in `.claude_todo/` is a todo file the same as a `.md` file: the board scans it, the mod numbers its items, archives its closed items to `archive/` under the same name, consolidates it, and the Delete empty todos button takes it when it is empty. `TODO.html` is the main file of a folder that has no `TODO.md`. The rules text names both. A repo may use either or both.

## 1.0.8

### Changes

- The rules text says an issue found during the work is ticketed at once as `- [~]` and fixed in the same turn. It stays open only with `(blocked: <what>)` or `(arch: <why>)` in its line. `[ ]` and `[>]` are for work the user asked to plan. The note about open items put off until later no longer says to ignore it.

## 1.0.7

### Fixes

- The board no longer loses the todo when Claude runs `cd` into a folder outside the project. 1.0.5 followed the shell's current folder, so a `cd` to such a folder (for example a downloads folder) emptied the board, showed "No checkbox items" and moved the next free ticket IDs there, until the shell came back or the pane restarted. The board now follows the session's project root, which a shell `cd` does not change, and the folder search starts there when the shell is outside it.

## 1.0.6

### Fixes

- The agent counts keep going up past 200 agents. The pane keeps the newest 200 agent rows; before, the top card and the Agents heading counted only those rows, so a long session stopped at "198 of 200 agents finished". The agents cut from the kept rows now count as finished.

## 1.0.5

### Fixes

- A session that moves to another folder after it starts (the desktop app starts a session in a spare folder, then moves it to the project) finds the todo folders again for the new folder. The board shows only the new repo's folders, the next free ticket IDs count only their IDs, and the ID block, reservations and repo roots of the old repo are dropped. Before, the board kept the folders of the first repo and added the new nearest one.

## 1.0.4

### Fixes

- The agents timeline always spans the last 30 minutes. Before, it started at the first shown agent's start, so a new agent after a quiet half hour filled the whole strip and the axis counted up from seconds.

## 1.0.3

### Changes

- The board columns say how soon work starts. **In progress** holds work running now and work that starts next. **Queued** holds work that is close but not imminent: planned within about the next 3 to 5 tickets, or second priority. **Open** is the backlog, with no time to start. The rules tell Claude to mark a ticket in progress when it decides the ticket comes next, and queued when it plans it within the next few tickets, after the next checkpoint, gate, closeout or merge, or after an event. Before, queued meant "the work slated next".
- **Send** (`⋙`) hands Claude the item as the next work, not as an interruption. Claude finishes the step it is on instead of dropping it, marks the item in progress, and hands it to a helper agent unless it takes only a few tool calls. An item that does not depend on the current work gets its agent at once, to run alongside. Before, the prompt said to build the item now, and an agent was optional, so the main conversation often did the work itself.
- The notes to Claude follow the new meanings: a ticket Claude stops is queued because it is set aside, not because it is next, and a reply that puts a ticket off asks Claude to mark it in progress if it comes next, or queued if it is planned within the next few tickets.

## 1.0.2

### Fixes

- The todo toolbar no longer overlaps in a very narrow pane. The row wraps, and the search box keeps a minimum width (`SEARCH_MIN_CELLS`, 24 cells), so the buttons move to the next line and no longer lie over the search box and its Search key. A pane of normal width keeps one row, with the buttons next to the search box.

## 1.0.1

### Fixes

- Only a live agent owns a ticket on the board. An agent that ended or went idle no longer draws an owner chip or moves an open ticket to In progress, so the boards of two sessions on one repo show the same owners and the same columns.
- The "Peer owned" pill is drawn on every ticket a peer holds, also through its agents and on a narrow card with four or five buttons. It takes a row of its own above the buttons and names the owner in its text ("Peer owned: <name> owns this"). The card is a plain image, as wide as the other cards; before, a card with the pill was drawn in an interactive frame and came out narrower.

## 1.0.0

### Changes

- Cards are drawn at the pane's width in cells times 10 px, from 300 to 4096 px. The desktop scales each card down to the pane's exact width. Cards are sent with no height, so a scaled card keeps its proportions. A card over 4096 px high is sent with no height.
- A live agent's Stop button is drawn in its card at the right edge, red with a white stop sign, on the badge's row and at its height. The status badge sits left of it. A blank pane button over it takes the press. An ended agent has no Stop button.
- An agent that stays idle (finished, never stopped) for 10 minutes is filed with the finished agents. The headings and the top card count it as finished.
- The 10 px board gaps scale with the card, so they can draw slightly under 10 px.
- Only the list view holds spaces for rows that left. A press that keeps spaces is an off-list key, not a ticket button.
- The board has **Show full text**. **Show all N items** counts open tickets. The Todo heading says "Could not read N todo files" when files fail to read.
- Each agent keeps the color slot it was first drawn with.
- A queued ticket is offered to the agent match. Category names are cut to 40 characters, and Uncategorized is never listed as a name.
- A wrapped line with no indent directly under a closed ticket moves to the archive with it. ATX headings may have 0 to 3 spaces of indent. Setext headings are not read. Nesting is capped at 64 containers per line. An archive retry skips a ticket only when it is already under its own heading.
- Delete duplicate tickets folds identical tickets only within one `## From` section (or before the first one). The button stays after a failed archive reference fix, and the next press retries it.
- Consolidate ends with one toast per press that joins every refusal and the result, cut at 1500 characters. "Moved 0 files" is left out when a note explains why.
- The renumbering, numbering and removal notes are kept in the store (`told-notes:<session id>`) and survive a reload.
- The ID claim failure text names the blocks scanned and why each was passed over, in place of "every block from N on is claimed".
- A folder under an ignored directory is not found. An ignored `.claude_todo` is found. A listed todo folder that resolves outside the repo is skipped with a toast and never read.
- `report_progress` takes `done` and `total` as numbers or numeric text, and caps `total` at 10,000. A title is checked for secrets before the 80-character cut. A tool description is cut to 300 characters.
- A sort or board refresh that fails 3 times in a row shows one toast. Toasts show for an unreadable repo layout and for five failed session-list notes. Claude is told when the mod could not queue a ticket. A `move_ticket` dialog that cannot be shown tells Claude the user has not decided. A future peer timestamp counts as now.

### Fixes

- File reads (exists, list, stat, todo reads) give up after the call limit and count as a failed read. File writes are not bounded.
- An agent list that does not answer fails its refresh after 20 seconds, so later refreshes go on. Three such failures in a row show one toast.
- The dropped-session queue is stored before the session list changes.
- Archive failures (a symlinked archive, an unwritable archive, a write not on disk, a thrown error) each give one toast per file, and the ticket stays.

### Safety

- The secret rule hides more forms: names with a hyphen or space (`api-key`, `api key`); glued and camelCase long options (`--dbpassword`, `--accessToken`); `redis-cli` `AUTH` and `config set requirepass|masterauth`; `--proxy-user user:password`; `--cert file.pem:password`; the query values `X-Amz-Signature`, `X-Amz-Security-Token` and `X-Goog-Signature`; the `x-functions-key` header; and the token shapes `dckr_pat_`, `ya29.`, `1//0`, Mailgun `key-` and Twilio `SK` plus 32 hex digits. `--maxtoken 5` is a known false positive.
- A hidden line keeps at most 16 distinct ticket IDs, each once. An ID that is the line's only secret value is not kept.
- The send, status and peer prompts, the move question and the names in notes show hidden characters (C1 controls, bidirectional, tag and zero-width) as `\uXXXX` escapes. Session names drop format characters. Toasts hide such characters.
- Wrapped text counts a wide character as twice the width.

### Internals

- New checks: `scripts/check-versions.ts` fails when `plugin.json` and `marketplace.json` name different versions, and `scripts/check-modules.ts` fails when a `hooks/*.ts` file is missing from the module lists. New module `hooks/told-notes.ts`.

## 0.9.26

### Changes

- The board holds no space for a ticket that leaves a column: the tickets below close up at once. Since 0.7.1 the space stayed empty for up to 60 s or until the next click; after the desktop update it drew at no size, and once 0.9.25 drew it again it showed as a blank area in the column. The list view keeps its spaces.

## 0.9.25

### Fixes

- The tickets of every board column start at the same height. When a ticket left the top of a column, the space that holds its place was an empty card, and the desktop now draws an empty card at no size: the space vanished, and the next ticket started one gap lower than the tickets beside it. A space is now part of the margin above the next ticket, and a space after the last ticket draws nothing.
- The class is closed by a test: in every view (stacked, side by side, with spaces, with the agents' room held), each card the pane draws must draw an element and carry alt text.

## 0.9.24

### Changes

- Board columns and stacked tickets are 10 px apart, not 15 px (`TICKET_GAP_PX`).

### Fixes

- An empty board column keeps its share of the width. In 0.9.22 and 0.9.23 a column with no tickets shrank to the width of its heading, so the next column's heading ran into it ("In progress 0Queued").

## 0.9.23

### Fixes

- The 15 px gaps between board columns and between stacked tickets now show. In 0.9.22 the desktop drew the empty spacer cards at no size, so the tickets touched both ways. Each gap is now a transparent margin inside the ticket's own image, left of a ticket after the first column and above a ticket after the first in its column (`padCard`). The buttons stay on the card, and the column headings start over their tickets.

## 0.9.22

### Fixes

- Board columns are 15 px apart, and tickets stacked in a column are 15 px apart. After the desktop update of 2026-10-24 the desktop drew no gap between stacked tickets, so they touched, and the gap between columns grew wider than 15 px. The mod now draws both gaps itself as transparent spacer cards (`TICKET_GAP_PX`), so the desktop's own card spacing and cell width no longer set them. `COLUMN_WIDEN_PX` and `columnShare` are gone.

## 0.9.21

### Fixes

- The gap between board columns now matches the gap between stacked tickets, about 15 px each. The 0.9.20 spacer cards between stacked tickets are gone: the desktop draws about 15 px between two stacked cards by itself, and no spacer, margin or explicit `gap={0}` made that smaller. Instead each ticket is drawn 5 px narrower than its column when columns stand side by side, which widens the column gap from about 10 px to about 15 px. Stacked columns keep the full width, and the gap under each column heading is unchanged.
- The board's columns span the full width of the cards above them. Before, each column was 32 % of the width (49 % in a row of two), so the row stopped about 4 % short of the right edge. The columns now grow to fill their row, and each ticket is drawn from the filled width less the gaps (`columnPx` in `view-model.ts`).

## 0.9.20

### Fixes

- A wider pane widens every card. Before, the graph, the agent and timeline cards and the file header stopped at 960 px, while the ticket columns and the buttons kept growing, so a wide pane left the cards short of its right edge.
- Tickets stacked in a board column are spaced as the columns are, one cell apart. Before, they were one text row apart, about three times the gap between columns. The gap under each column heading is unchanged.

## 0.9.19

### Changes

- The rules tell Claude to write a new ticket as queued (`- [>]`) when it plans to work on it now, next, or after the next checkpoint, gate, closeout or merge, and as open (`- [ ]`) only for backlog with no plan. Before, such tickets were written open and were lost in the Open column.

## 0.9.18

### Fixes

- A peer that refreshes its record every 5 seconds no longer shows dimmed after 2 minutes. The board kept the time it first saw each peer and never moved it on while the claims stayed the same, so every peer read as inactive 2 minutes later. It now keeps the latest record at every read.
- Two sessions on one repo place a peer's ticket alike. A ticket a peer works on (itself or through a live agent) shows in In progress on every board, also when its box is open or queued, as it does on the peer's own board. Before, a peer's agent on a queued ticket showed it in In progress on the peer's board and in Queued, as planned work, on the others. Only a ticket a peer plans, and does not work on, stays in Queued. The claim of work in hand lasts until the ticket is done; a planned claim still ends when the box goes to open.
- An agent of this session that finished no longer hides a peer's claim on the same ticket. Only a live agent or the main conversation's own claim wins.

## 0.9.17

### Features

- Planned claims. When the main conversation of a session sets a ticket's box to queued (`- [>]`) itself, or the mod queues a ticket after the main conversation took it out of progress, the session records the ticket as planned. A box set by hand on the board, and a helper agent's edit, plan nothing. The planned set is stored per session (`planned:<session id>`), so a reload keeps it.
- The presence record carries `planned` (a record without it reads as empty). Another session shows a ticket you plan in Queued, with the "Peer owned" pill and the tooltip "<name> plans to work this".
- A claim, held or planned, lasts as long as the ticket's box is `[~]` or `[>]`, and ends when the box goes to done or open. A planned ticket whose box goes to `[~]` stays claimed.

### Changes

- A peer record not refreshed for 2 minutes still counts, but its pill and text are dimmed to about half opacity and its tooltip adds " (inactive since HH:MM)" in local 24-hour time. A record older than 24 hours is ignored. This replaces the 2 minute cutoff (`PEER_STALE_MS`); the bounds are `PEER_DIM_MS` and `PEER_IGNORE_MS`.
- A peer's claim on a ticket whose box is open no longer marks it.
- The Send button (⋙) is back on peer-claimed tickets, held and planned (0.9.16 hid it). It sends a different prompt: Claude is told the ticket is claimed by session "<name>", to ask that session with SendMessage first, and to start only when the owner agrees and releases it, or the user says to take it anyway. For an unnamed owner Claude calls ListAgents and asks each other session, with the ticket and the repo root path, whether it claims the ticket.
- A `move_ticket` to queued that the main conversation asked for and the user approved plans the ticket too. A move by hand on the board still claims nothing.

### Notes for Claude

- When the mod records a planned claim, one note line tells Claude: "<ID> is now claimed by this session as planned work. If you queued it for another session or only to order the work, release it: report_progress with release: [...]".
- When this session claims a ticket a peer claims too, one note line per peer claim tells Claude to check in with that session (SendMessage; ListAgents for an unnamed one) before it works on the ticket.
- A session with no name (one that started before 0.9.16 never got the rule), that holds a ticket or has a peer on its repo, gets one note asking Claude to call `report_progress` with `session`, once per load of the mod.
- `report_progress` takes `release`, a list of ticket IDs or quoted ticket text (main conversation only). It drops this session's claims, planned and own, on them. Two rules lines are added: release a ticket you queue for another session or only to order the work; ask a session that claims a ticket before you take it, and release a ticket another session asks you for when you agree.

## 0.9.16

### Features

- Several sessions on one repo see each other's tickets. A ticket another live session holds (itself or through its agents), that this session does not hold, shows in In progress with a yellow outlined "Peer owned" pill in its bottom row. Pointing at the pill shows a tooltip, "<name of that session> owns this", or "An unnamed peer session owns this" when the session never sent its name; a card with the pill is drawn in an interactive frame for it. The Send button is hidden on it, so a click does not start a second session on the same work; the status and move buttons stay.
- Each session writes a `presence:<session id>` record to the store (name, repo root, held tickets, time), at most every 5 seconds and at once on a change, and reads its peers' records every 5 seconds. A record older than 2 minutes does not count, which is how an ended session stops marking its tickets.
- `report_progress` takes an optional `session` field, the session name; the rules ask Claude to send it once, with the name ListAgents shows after "This session is".

## 0.9.15

### Fixes

- The status button (`?`) on an open or queued ticket no longer claims it for the main conversation. The claim never ended, because the ticket was never seen in progress, so the board kept the ticket in In progress with the O tag for good. On a ticket whose box is already in progress, the status button still claims it, and that claim ends as before.
- The README says when a ticket counts as Claude's own, with the `?` button and `move_ticket` cases.
- `move_ticket` to open or queued on a ticket whose box is already there ends the main conversation's claim on it, so a ticket stuck in In progress goes back to its column. Before, it answered "is already open" and changed nothing.

## 0.9.14

### Changes

- The scroll probe is removed: no status line and no `.claude_work/scroll-probe.log` at each scroll. It showed that the desktop pane reports the reader's scrolls to a mod, but gives a mod no way to hold the reader's place.
- A scroll lock built on `$.ui.scroll` was tried and withdrawn before release: on the desktop app each of its measures scrolled the pane, so the pane jumped to the bottom in a loop.
- A card taller than 4096 px (a timeline of about 130 agents or more) is drawn without its height again: since 0.9.11 the engine refused the whole pane for it.
- Two tests from 0.9.10 and 0.9.11 are corrected: an Svg card is found by its alt text, not its key, and the retitle test unmounts the pane between draws.
- The README states the known limit: content above the part you read (an agent card that starts or finishes) moves what you read; the fix has to come from the desktop app.

## 0.9.13

### Changes

- The scroll probe also writes `.claude_work/scroll-probe.log` in the mod's folder: each scroll event, each button press, and the window each draw of the pane reports, when it changes. It keeps the newest 400 lines.

## 0.9.12

### Features

- The hero card shows the mod's version, small, in its lower right corner. It is read from `plugin.json` at each load, so after a reload you can see at once which revision runs.

## 0.9.11

### Fixes

- On a narrow pane, where Open sits under In progress and Queued, a ticket that Start or Queue moves up leaves no space in Open. The column above grows by its card, so the cards from its place down stay put; before, the board moved down by one card.
- Every card is drawn with its height, so a new card no longer shows at no height until its image loads.
- A pane under an older title is reopened with the current one once per load, even if that fails; a failed reopen was tried on every draw.

## 0.9.10

### Fixes

- A press on a ticket button, Stop, the Orchestrator page buttons, Limit UI shift, Show finished agents or Show completed no longer clears the spaces of tickets that left, so the cards below them do not move at the press. Filters, view switches and searches still clear them. Spaces still go after one minute.
- With Limit UI shift on, the agent area always keeps one trailing empty card, so a row gap no longer comes and goes as card heights change, and the Orchestrator card is drawn empty at its held height before the first call.
- The recategorize note is one line, cut to fit, so it no longer pushes the board down for its 4 s.
- The Orchestrator heading has its own key; it shared one with the Orchestrator card.
- A scroll probe shows each `ui.scroll` move of the pane on the status line and in the debug log.

## 0.9.9

### Changes

- The button is now **Limit UI shift**, and it is off by default: the pane reserves no space until you turn it on. While on, the button is filled, like a selected category tag. The tip reads: Limit UI shift reserves interface space so new agent activity does not cause scroll jumps.

## 0.9.8

### Features

- A **Reserve agent space** button at the right of the Orchestrator heading turns the held agent area of 0.9.7 on or off. Off, the pane draws only the cards it has, as before 0.9.7: no empty gray cards, no empty timeline, and an Orchestrator card only as tall as its entries. This saves screen space on a small display, but the board moves as agents come and go. Pointing at the button shows a short tip to its left. The choice lasts for the session; the default is on.

## 0.9.7

### Fixes

- The board no longer moves while you read when agents come and go. The agent area keeps the height of three agent cards, with an empty gray card for each slot no agent fills and the timeline drawn empty before the first agent, and keeps the tallest height it reached. The Orchestrator history card is always as tall as a page of five entries. Before, each agent card or history line that came or went moved the board by its height. Past three agent cards the board still moves: see Limits in the README.

## 0.9.6

### Features

- **Rank by recency** on the board puts the newest ticket first in each column, by ticket ID: a higher ID is a newer ticket, and a 5-character ID is newer than every 4-character one. A ticket with no ID yet comes last. **Rank by group** goes back to the default order: tickets an agent works on, then by category, then in file order.

## 0.9.5

### Fixes

- The tokens per minute have their own scale, fitted to the highest rate in view, on the same gridlines as the token scale. Before, the rate scale was the token scale divided by 10, so when the count since compact grew to hundreds of millions, the rate line was flat along the bottom.
- Two clipped segments close together no longer draw their peak labels on top of each other: the later label is left out, and its zigzag stays.

## 0.9.4

### Features

- The token axis is scaled to the count since the last compaction in view, and to the tokens per minute. A count from before the compaction that is too tall is cut off at the top, with a zigzag break mark and its peak. Before, a large count before a compaction made the lines after it flat along the bottom for 30 minutes.

### Fixes

- The token axis shrinks as soon as the high count from before a compaction leaves the graph. Before, it waited 5 more minutes, and the lines stayed flat along the bottom.
- The README images are rendered again from the code, with the 0.9.2 axis label widths.

## 0.9.3

### Fixes

- The Orchestrator card shows only while Claude works a ticket itself in a turn. Before, it stayed between turns with its tickets still "Working on" and lit.
- A ticket Claude hands to a helper agent belongs to that agent while it runs: it leaves the Orchestrator card, and the board shows only the agent's disk on it.
- A ticket that fits no category is tagged "Uncategorized". Before, Haiku had to put it in the closest category, even a wrong one. The group of tickets not sorted yet is also named "Uncategorized" now, not "Not sorted yet".

## 0.9.2

### Fixes

- The "Tokens" axis title no longer overlaps the blue tokens-per-minute numbers. The axis numbers are measured by glyph, so "600M" gets its true width.
- Board tickets grow with the pane, not only shrink. Before, they stopped at 960 px of pane width while their columns kept growing.
- Ticket buttons sit on their card. Before, on a wide pane they were at the right edge of the column, away from the card.
- On a pane too narrow for three columns, In progress and Queued are side by side and Open is under them at the full width. Before, Open was pushed off the right edge. On a very narrow pane all three stack, as before.

## 0.9.1

### Fixes

- Agent colors are used again. An agent takes the first free color when it starts, and the color is free again when the agent finishes or goes idle. Before, only the first six agents of a session had a color, and every later agent was gray.
- 16 agent colors, not 6, ordered so the most distinct are used first. With all 16 held, a new agent shares a color.
- Every ticket has the `?` status button, in every column. Before, open and queued tickets had it only after a send.
- The back button's glyph is `↪`, not `↩`. It still moves a ticket back one column: in progress to queued, queued to open.

## 0.9.0

### Features

- The board has a **Queued** column between In progress and Open, for the work slated next. A queued ticket is `- [>]`. `[>]` no longer reads as in progress.
- A new button, `≡` Move to queued, is on open tickets. `↩` moves a ticket back one column: in progress to queued, queued to open. Queued tickets have `↩`, `◐` Mark in progress and `⋙` Send to Claude. `✓` Mark done is on open and queued tickets too, so a ticket closes without a stop in In progress. `move_ticket` takes `queued`.
- The rules tell Claude to mark a ticket queued when it decides the ticket comes next or waits for an event, and when it stops a ticket it still plans to do.
- When the main conversation sets a ticket from `[~]` back to `[ ]`, the mod writes `[>]` instead and tells Claude. Setting a queued ticket to `[ ]` keeps it open.
- When Claude's reply puts an open ticket off until later by its ID ("after X lands, #T0042"), the mod asks Claude once to mark it queued. It never moves a ticket on a reply.
- Category groups and the list view sort queued after in progress and before open. Search finds queued tickets.

## 0.8.1

### Features

- Tokens per minute has its own scale: a blue column of numbers next to the green token scale on the right. The blue scale is always the green one divided by 10, so a high total since compact no longer flattens the rate line, and the two lines stay comparable.
- Each axis's numbers are in its line's color: yellow, green and blue. The left margin mirrors the right one, so the plot is wider, and the key has more room above the plot.

### Fixes

- The pane image in the README shows its section headings in the light theme. The cards' light-theme colors no longer turn them dark on the dark background.

## 0.8.0

### Features

- The top card has three lines: live agents (yellow), all tokens since compact (lime green), and tokens per minute (blue, on the token axis). Each vertical axis has a title, the token axis shows "0" at the bottom and counts in k, M and B, and the totals line says "total session tokens".
- Each line ends in a dot with its value as a label with a halo. The label sits clear of the lines where the plot has a clear place, keeps the vertical order of the dots where it can, and gets a leader line when it sits far from its dot. A leader runs under the Compacted text and never through another label. Lines that end at equal values share one split dot.
- The board has no Done column. A ticket that is done goes to the archive and leaves the board. The search box finds open and in-progress tickets. **Show completed** opens the archive.
- Every model request is counted once, at the step that used it, for the main conversation and for each agent. A whole run is never counted at its end, so tokens land on the right side of a compaction.
- The rules for Claude say more: never use the global todo folder, which checkbox forms to write, 5-character IDs, that a done ticket with an open subtask stays until the subtask is done, and the `folder` argument of `move_ticket`.

### Fixes

- Placing end labels takes tens of milliseconds in every state. It took up to 5 seconds when no clear place existed.
- A clock that reads far ahead once no longer trims the graph. Later points are re-timed to the clock, and a clock set back never stops redraws or session notes.
- A kept graph and its compaction marks survive a reload. A count that is not a number draws as the base step, and a first request on a fresh graph counts as usage.
- Blank lines, block quotes and HTML blocks in a todo file follow CommonMark, so checkbox lines in examples are never read as tickets.
- An agent spawned again under an ID that has a row keeps its row. The Stop button works by agent ID.
- A turn that was running when the mod loaded counts its earlier steps at its end, so an upgrade or a reload in the middle of a turn loses no tokens.
- A todo file that keeps failing to read no longer blocks new IDs. A failed read is never taken for an empty file or an absent key.

### Safety

- IDs are claimed in blocks of 8 values in a claim folder, `claudeopticon/id-claims` in the git common directory, so two sessions in one repo never keep the same block. When that folder cannot be made, the fallback is `.claude_work/claudeopticon-id-claims` in the repo root. A block left half used is a gap in the numbers, never a duplicate. A claim is stale after 4 hours, and stale entries are pruned once an hour.
- Every todo read goes through one read function, and every todo write goes through one function that reads the file again and writes only if it did not change. Two gates check this on the source.
- An outside call or a write job that takes more than 20 seconds, and a store call that takes more than 5 seconds, counts as failed and is told once.
- Many more secret forms are hidden: long and short options, assignments, PowerShell forms, here-strings, and values in an agent's description, brief and title, and in older stored rows. A hidden line keeps its ticket IDs, but not an ID that is the secret itself. Control and format characters (C1, bidi overrides, tag characters) in names and texts quoted to Claude are escaped.
- The mod trusts only absolute folders inside the main checkout with no symlink, and never reads or writes the global todo folder, also when it is reached through a symlink or a case-spelled name.

### Internals

- `hooks/register.tsx` holds every function that uses `$`. Pure logic is in one-responsibility modules in `hooks/`, with a test file for each in `tests/<module>.test.tsx`. Engine tests are in `tests/register*.test.tsx`. The module table in `docs/how-it-works.md` lists every module.
- Four gates, run by hand (there is no CI): `claude plugin test .`, `claude plugin validate .`, and `node --import ./scripts/ts-resolve.mjs scripts/check-reads.ts` and `scripts/check-writes.ts`.
- The scripts run on plain Node 22.18 or later with `scripts/ts-resolve.mjs`: no `npx`, no downloads.
- The images in `docs/images/` are rendered again from the current cards.

## 0.7.2

- The top graph is restyled: live agents in yellow, tokens since compact in lime green, axis numbers in plain text color, and the key moved into the top row next to the totals.

## 0.7.1

- The top card is now a live graph of the last 30 minutes: live agents in blue on the left axis, and tokens since the last compaction in orange on the right axis. The totals sit in small text at the top left. The axes rescale rarely, and a reload keeps the history. The Todo ring is gone; todo progress stays in the Todo header.
- When a ticket leaves a column, its space stays until your next click or for a minute, so the pane does not shift while you read.

## 0.7.0

- Closed tickets move to the archive on their own. About 5 seconds after a ticket is checked off, the mod moves it to the file of the same name in `.claude_todo/archive/`, under the heading it had, and makes the archive file when it is missing. The live todo holds only open and in-progress tickets. Nothing is deleted.
- **Show completed (N)** opens the archive file in your default app. The in-pane list of completed tickets is gone; the Done column shows the tickets archived this session.
- New **Recategorize** button. It sorts all open tickets again and keeps the new groups only when they differ in a real way. Otherwise it says that the current categories are correct.
- New ticket IDs are `#T` plus 4 digits and capital letters, the first a digit (`#T002A`), counting in base 36. Old IDs such as `#T12` stay valid. The mod gives Claude the next three free IDs with each prompt.
- A ticket with no ID gets the next free one from the mod.
- Agent labels keep their numbers after `/reload-plugins`, also past 200 agents in a session. The label circle is slightly bigger, and long labels such as A1000 shrink to fit it. Chat names are read up to A999999.
- Finished tickets get closed. The rules now tell Claude to check off an item in the same turn its work is done. When an agent ends with its tickets still open, or a ticket Claude claimed stays in progress, the mod reminds Claude to close each one whose work is done. It never closes a ticket itself.
- The Orchestrator agent card's title is a headline Claude writes for the work it does itself, through a new optional `title` on `report_progress`. Until then, it is the text of its first ticket.
- Each line on the Orchestrator card has a second line with the detail from the action itself: the command, file path, pattern, web address or agent type. Commands that look like they hold a secret show "(hidden)".
- The rules for Claude follow these changes. Claude no longer moves whole files to the archive.

## 0.6.1

- When Claude works on a ticket itself, with no helper agent, the ticket shows an **O** tag that blinks while Claude works, and an Orchestrator card shows in the Agents card. A ticket counts as Claude's own when Claude moves it to in progress, names it in a progress report, or you send it with the Send button.

## 0.6.0

- The Background tasks card is gone. Claude Code now has its own task tracker, which does this job better. The Haiku request that named each task is gone with it.

## 0.5.3

- Delete empty todos moves empty todo files to the Trash (the Recycle Bin on Windows) instead of deleting them, so you can get them back. It never falls back to an outright delete: if no trash command works, it keeps the file and says why.
- Windows paths (`C:/...`) pass the same trust rules as macOS and Linux paths, so the todo buttons work on Windows. On Windows the Trash step runs only on a local fixed drive with its Recycle Bin on, and keeps the file elsewhere. A file name reaches PowerShell only as character codes, and every `.claude/.claude_todo` counts as the global folder.

## 0.5.2

- Consolidate gives a clashing ticket a new ID that no moved file uses, so one clash renames one ticket and no other.

## 0.5.1

- A todo file that Consolidate emptied stays in the header, marked Empty, until Delete empty todos removes it. Before, it left the board at once and looked deleted.

## 0.5.0

- Consolidate todos moves every ticket and note into one central `.claude_todo/TODO.md`, under a "From" section per file. It folds nothing and deletes nothing. Each old file is emptied only after its content is confirmed in the central file, and a file that changed meanwhile is left alone.
- The delete button is now two buttons. Delete empty todos removes empty todo files, then their folders if empty. Delete duplicate tickets removes letter-for-letter identical tickets, keeps the first, and points the removed IDs to the kept one. Each button shows only when it has work, and disappears once it is done.
- The duplicates record, the coverage checks and folding are gone.
- Delete duplicate tickets never removes a subtask or a ticket with subtasks, and never changes the own ID of an archived ticket. Consolidate never reads, writes or empties a file through a symlink.

## 0.4.6

- Consolidate merges every todo file into one central file, `.claude_todo/TODO.md` (or the main folder's only todo file), so the board ends with one file. Delete duplicate todos then also removes the main folder's own merged files, never the central file, its categories or its archive.
- Consolidate shows whenever the board pulls from more than one file, also within one folder.
- File names compare without case, so a lowercase `todo.md` is the central file on a case-insensitive disk.

## 0.4.5

- Consolidate folds an identical ticket into its twin in any file of the main todo, not only the file with the same name.
- Leftover scratch files are out of the repo.

## 0.4.4

- Consolidate folds tickets whose text is letter-for-letter identical into one ticket, and copies everything else. A folded ticket's ID points to the ticket it was folded into.
- A folder that was consolidated but later gains a line that is not in the main todo shows on the board again, and Consolidate picks it up.

## 0.4.3

- Delete duplicate todos no longer keeps a file that was copied again after an earlier consolidation: a new copy replaces the old renumbering record.
- Consolidate renumbers only the tickets whose IDs clash, not the ones after them.

## 0.4.2

- After Delete duplicate todos, the Consolidate todos button no longer comes back for folders that are gone.
- The board header lists the repo root's files first, and a file's place sits apart from its name.

## 0.4.1

- The ticket view draws one board for all todo files, under one header card with a row per file (name, bar, own count). Same-named files in different folders stay two files; their rows show the folder.

## 0.4.0

- The board shows the tickets of every `.claude_todo/` folder in the repo together, as one todo. Each change still goes back to the file the ticket came from. The folders are found once, when the pane starts.
- The Todo heading says how many files the board pulls from.
- **Consolidate todos** copies the other folders' todo files, whole, into the repo's own root `.claude_todo/`. **Delete duplicate todos** then removes the old files, but only those whose every line is in the copy.
- `move_ticket` takes an optional `folder`, and refuses when an ID matches tickets in more than one file.
- A project's own `.claude/.claude_todo` folder now shows; only the home folder's global one stays hidden.
- The README notes how far to trust the agent progress bars.

## 0.3.6

- The pane reads the nearest `.claude_todo/`, from the folder the session started in up to the repo root, so a subfolder can keep its own todo.

## 0.3.5

- An agent that finished its work but was never stopped now shows as Idle, with the time it finished. It no longer counts as live, its timeline bar stops at that time, and its last command reads "Last:". The Stop button stays so you can close it.

## 0.3.4

- The README and the plugin description lead with the ticket system.

## 0.3.3

- A pane opened before 0.3.2 takes the Claudeopticon title after `/reload-plugins`, without a restart.

## 0.3.2

- The pane's title is now Claudeopticon instead of Work.

## 0.3.1

- A background task that a helper agent started now ends when that agent ends. Before, its line could stay on running for good.

## 0.3.0

First public release.

- Work pane: top card, Orchestrator, Background tasks, Agents with a timeline, and the todo.
- Agent cards count tool calls and tokens. A Stop button ends a running agent at once.
- Ticket board (In progress, Open, Done) with group and agent tags.
- Ticket buttons: send to Claude, ask for status, move by hand.
- `move_ticket` tool: Claude asks you before it moves a ticket you moved.
- `report_progress` tool: agents report steps, shown as progress bars.
- Agent to ticket links by `#T` ID, progress claims, a Haiku match, and quoted text.
- Haiku groups, search, and a completed ledger with the archive.
- Todo rules for Claude, with the `rules` option to turn them off.
- Light and dark themes.
