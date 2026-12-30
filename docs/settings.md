# Settings

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `rules` | On | Gives Claude the [instructions](rules-for-claude.md) for keeping the todo. With each prompt it also gives the next three free ticket IDs and names the tickets still in progress. Off stops all three. |
| `foundIssues` | On | When a turn ends and a ticket made in that turn is still open, sends Claude a prompt that names it. At most twice for each of your prompts. |

Set them in the `/config` menu, under the plugin. The desktop app does not show that menu, so run `/config` in an interactive `claude` terminal. Leave `rules` on unless your `CLAUDE.md` holds the same rules. Turn `foundIssues` off if a hook of your own does the same job.

`foundIssues` skips these tickets:

- tickets with `(blocked: ...)`, `(arch: ...)` or `(noted: ...)` on the line;
- in-progress tickets with an agent note (`agent <id>, due <HH:MM> UTC`);
- every ticket made by a prompt that asks to add, plan or order tickets; and
- tickets that the mod only numbered.

## Values set in the code

Other values are constants in the module that uses them. To change one, edit the file in `hooks/` and run `/reload-plugins`. Values in seconds count clock ticks of one second (`TICK_MS`, 1000, in `pane-constants.ts`).

| Constant | Default | Module | What it sets |
| --- | --- | --- | --- |
| `SCAN_EVERY` | 3 | `pane-constants.ts` | Seconds between todo scans |
| `RESYNC_EVERY` | 60 | `pane-constants.ts` | Seconds between full rereads of the todo |
| `ITEMS_SHOWN` | 12 | `pane-constants.ts` | Tickets in a list before "Show all N items" |
| `CLOCK_MS` | 5000 | `pane-constants.ts` | Shortest time, in ms, between redraws for token reports |
| `IDLE_DRAW_MS` | 30000 | `pane-constants.ts` | Ms between graph redraws when nothing changes |
| `NOTE_MS` | 4000 | `pane-constants.ts` | Ms the Recategorize message stays up |
| `SEARCH_MIN_CELLS` | 24 | `pane-constants.ts` | Narrowest search box before the buttons beside it wrap |
| `MIN_TICKET_PX` | 300 | `view-model.ts` | Narrowest ticket before the board columns stack |
| `TICKET_GAP_PX` | 10 | `view-model.ts` | Pixels between board columns and stacked tickets |
| `MAX_FOLDERS` | 20 | `repo-folders.ts` | Most `.claude_todo/` folders found in a repo |
| `MAX_CATEGORIES` | 5 | `categories.ts` | Most ticket groups |
| `SORT_MODEL` | `haiku` | `categories.ts` | Model that sorts tickets, matches agents and recategorizes |
| `SORT_BATCH` | 60 | `categories.ts` | Tickets per sorting request |
| `SORT_BATCHES` | 5 | `categories.ts` | Sorting requests per round |
| `SORT_EVERY_MS` | 30000 | `categories.ts` | Ms between sorting rounds |
| `MATCH_MAX` | 3 | `agent-match.ts` | Most tickets the model links to one agent |
| `MATCH_ITEMS` | 80 | `agent-match.ts` | Most open tickets offered to the model |
| `UNLISTED_MS` | 15000 | `agent-ends.ts` | Ms before an agent that left Claude Code's list shows Ended |
| `KEPT_AGENTS` | 200 | `kept-records.ts` | Agent rows saved per session |
| `KEPT_SESSIONS` | 20 | `kept-records.ts` | Newest sessions whose data is kept (more while others are live) |
| `ORCHESTRATOR_PAGE` | 5 | `orchestrator-history.ts` | Orchestrator lines per page |
| `ORCHESTRATOR_KEPT` | 1000 | `orchestrator-history.ts` | Orchestrator history entries kept in memory |
| `ARCHIVE_AFTER_MS` | 5000 | `archive-blocks.ts` | Ms a ticket stays checked off before it is archived |
| `NUMBER_AFTER_MS` | 5000 | `numbering.ts` | Ms a ticket stays without an ID before it gets one |
| `NEXT_IDS_SHOWN` | 3 | `claude-notes.ts` | Free IDs given to Claude with each prompt |
| `NUDGE_TICKETS` | 5 | `claude-notes.ts` | Most tickets named in one reminder to close finished work |
| `NUDGE_REPEAT_MS` | 1800000 | `claude-notes.ts` | Ms before the same in-progress ticket is named again |
| `LINK_MIN_CHARS` | 12 | `links.ts` | Shortest ticket quote in a prompt that links an agent |
| `CLAIM_MIN_CHARS`, `CLAIM_MIN_WORDS`, `CLAIM_MIN_SHARE` | 12, 3, 0.7 | `claim-score.ts` | How closely a progress report must match a ticket's text |
| `CLAIM_CHECK_MS` | 600000 | `progress-report.ts` | Ms a claim stands before the next progress reply asks the agent to confirm it |
| `TITLE_MAX` | 80 | `progress-report.ts` | Longest Orchestrator headline, in characters |
| `PRESENCE_EVERY_MS` | 30000 | `peer-sessions.ts` | Ms between saves of this session's claims when nothing changed |
| `PRESENCE_RETRY_MS` | 5000 | `peer-sessions.ts` | Ms before a failed save of the claims is tried again |
| `PEERS_EVERY_MS` | 5000 | `peer-sessions.ts` | Ms between reads of other sessions' claims |
| `PEER_DIM_MS` | 120000 | `peer-sessions.ts` | Ms of silence before another session's claims are dimmed |
| `PEER_IGNORE_MS` | 86400000 | `peer-sessions.ts` | Ms of silence before they are ignored |
| `MAX_NAME` | 60 | `peer-sessions.ts` | Longest session name, in characters |
| `DETAIL_MAX` | 300 | `tool-calls.ts` | Longest action detail on the Orchestrator card, in characters |
| `WINDOW_MS` | 1800000 | `series.ts` | Ms of history in the top graph |
| `SERIES_CAP` | 2000 | `series.ts` | Points kept per graph line |
| `SPACE_MS` | 60000 | `ticket-spaces.ts` | Ms the space of a removed ticket stays in the list view |
| `MAX_SPACES` | 10 | `ticket-spaces.ts` | Most such spaces at once |
| `RUN_LIMIT_MS` | 20000 | `time-limit.ts` | Ms allowed for one outside command or one write job |
| `STORE_LIMIT_MS` | 5000 | `time-limit.ts` | Ms allowed for one read or write of saved data |
