![Claudeopticon: a ticket system for Claude Code, with the live pane of agents, tokens and tickets](docs/images/social-preview.png)

# Claudeopticon

**A ticket system for Claude Code. Plan the work, hand it to Claude, and watch it get done.**

![The whole Claudeopticon pane: the graph of agents and tokens, then Orchestrator, Agents and the Todo board, top to bottom](docs/images/pane.svg)

## What it is

Claudeopticon is a mod (a plugin with its own user interface) for Claude Code. It adds a pane, a side panel next to your conversation. The pane shows your todo list as a ticket board, what Claude is doing, and what Claude's helpers are doing. Claude Code calls a helper an **agent**.

A long session is hard to follow. Plans get lost in the chat, and you cannot see what several agents are doing at once. Claudeopticon keeps the plan in plain files in your repo, where each line is a **ticket**, and shows the work against those tickets.

You get:

- **A ticket board.** Send a ticket to Claude, ask how it is going, or move it yourself.
- **Live activity.** See each step of Claude and of each agent.
- **Token use.** A graph shows tokens (the unit that measures your Claude usage) for the whole session.
- **Several sessions on one repo.** Each board marks the tickets that another session holds or plans, so two sessions do not start the same work.

This README is for developers who already use Claude Code.

## Requirements

- Claude Code 2.1.331 or later. The mod is tested on that version. Older versions are untested and may lack features it needs.
- The Claude desktop app or VS Code for the card view. A terminal shows the same data as text.

## Install

Run this line in Claude Code:

```
/plugin install claudeopticon --marketplace Marceux-Croix/Claudeopticon
```

The pane opens at the start of each session. To open it again, run `/claudeopticon`. In a session that is already running, run `/reload-plugins` first.

To check that the mod runs, use `/claudeopticon-status`. It prints the version, the folders and todo files it read, your options and where it saves session data.

## Quick start

1. Make a folder named `.claude_todo/` at the root of your repo. Add a file in it, for example `.claude_todo/TODO.md`:

   ```markdown
   - [ ] #T0001 Write the migration for the v2 config format
   - [ ] #T0002 Document the plugin API
   ```

2. Open the pane. Both lines show as tickets in the **Open** column.
3. Click `⋙` on a ticket to send it to Claude as its next work. Claude marks the line `[~]`, and the ticket moves to **In progress**. If Claude is busy, it finishes its current step first.
4. When Claude starts an agent for a ticket, the agent gets a card in the pane. The card names the ticket and shows the agent's progress.
5. When the work is done, Claude checks the line off (`[x]`). The mod moves it to `.claude_todo/archive/`.

## A tour of the pane

### The graph

![The top card: a graph of live agents, tokens since the last compaction and tokens per minute over the last 30 minutes](docs/images/top.svg)

The top card shows the last 30 minutes. Yellow is the number of agents running. Green is all tokens used since the last **compaction**, the point where Claude Code shrinks a long conversation to free up room. Blue is tokens per minute.

### Orchestrator: what Claude is doing

![The Orchestrator card](docs/images/orchestrator.svg)

The **orchestrator** is the main conversation: the Claude you talk to, which hands work to agents. This card lists its actions, newest first, with the command, file or search behind each one. A command that looks like it holds a password or key shows "(hidden)".

### Agents: what the helpers are doing

![The agents timeline and two agent cards](docs/images/agents.svg)

Each agent gets a card with a label (A1, A2 and so on), its task, its tickets, its progress, its run time and its token count. A timeline above the cards shows when each one ran. A running agent has a red **Stop** button. You can also ask about an agent by its label in chat: "how is A2 doing?"

### Todo: the ticket board

![The ticket board](docs/images/board.svg)

The board has three columns:

| Column | Box in the file | Meaning |
| --- | --- | --- |
| In progress | `- [~]` | Work running now, and work that starts next |
| Queued | `- [>]` | Close but not next: about the next 3 to 5 tickets, or second priority |
| Open | `- [ ]` | Backlog, with no start time |

Done tickets leave the board. **Show completed** opens the archive. The board also has a search box, group filters and buttons that tidy the todo files. [Using the pane](docs/using-the-pane.md) describes every part.

## Ticket buttons

| Button | Shown on | What it does |
| --- | --- | --- |
| `⋙` Send to Claude | Open and queued tickets not yet sent | Gives Claude the ticket as its next work. Claude usually hands it to an agent. |
| `?` Ask for status | Every ticket | Asks what the ticket covers, what is done and what is left. Starts no work. |
| `≡` Move to queued | Open tickets | Moves the ticket. |
| `◐` Mark in progress | Open and queued tickets | Moves the ticket. |
| `✓` Mark done | Open, queued and in progress | Checks the ticket off. |
| `✕` Close | Open, queued and in progress | Checks it off and notes on the line that you closed it with no further action. |
| `↪` Move back | Queued and in progress | Moves it back one column. |

The last five buttons only edit your todo file. Use them for work you do yourself. Claude is told about the change, and is not asked to do anything.

## The todo format

A todo file is any `.md` or `.html` file directly inside `.claude_todo/`. One ticket is one checkbox line:

```markdown
- [ ] #T0004 Open ticket
- [>] #T0007 Queued ticket
- [~] #T0005 Ticket in progress
- [x] #T0006 Done ticket
```

Each ticket has an ID such as `#T002A`. If you leave it out, the mod adds one. Headings and notes can sit around the tickets. [Todo format](docs/todo-format.md) covers IDs, subtasks, the archive, several folders and HTML files.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `rules` | On | Gives Claude the instructions for keeping the todo, the next free ticket IDs, and reminders about tickets still in progress. |
| `foundIssues` | On | When a turn ends and a ticket made in it is still open, asks Claude to fix it or say why it cannot. |

Set them in the `/config` menu, under the plugin. The desktop app does not show that menu, so run `/config` in a `claude` terminal. Leave `rules` on unless your `CLAUDE.md` holds the same rules. [Settings](docs/settings.md) has the details and the values set in the code.

## Cost and privacy

The mod uses Haiku, a small Claude model, to sort tickets into groups (once per new ticket) and to match each new agent to its tickets (one request per agent). Claude's instructions are about 1,225 tokens per conversation.

All model requests go through your own Claude Code session. The mod sends nothing anywhere else.

It writes to your todo files, to a few bookkeeping files and to Claude Code's plugin data. Text that looks like a secret shows as "(hidden)" and is saved that way. The check works on the form of the text, so it can miss a secret. See [Data and privacy](docs/data-and-privacy.md).

## Main limits

- An agent's progress bar comes from the agent's own reports. For open-ended work, such as research or debugging, the total may grow, or the reports may stop.
- A new `.claude_todo/` folder outside the session's folder and the folders above it shows only after `/reload-plugins`.
- Marks for other sessions work only between sessions on one machine that use one Claude config folder.
- On the desktop app, the pane can shift what you are reading when a card above it changes height. The **Limit UI shift** button reduces this.
- The tidy buttons are off in a git worktree and in the `~/.claude` folder.

[Limits](docs/limits.md) has the full list.

## Reference pages

| Page | Contents |
| --- | --- |
| [Using the pane](docs/using-the-pane.md) | The graph, the cards, the board and every control |
| [Todo format](docs/todo-format.md) | Tickets, IDs, the archive, folders and HTML files |
| [Several sessions](docs/several-sessions.md) | How sessions on one repo see each other's tickets |
| [Rules for Claude](docs/rules-for-claude.md) | What the mod tells Claude, and when |
| [Settings](docs/settings.md) | Options and values set in the code |
| [Data and privacy](docs/data-and-privacy.md) | What is written, saved and hidden |
| [Limits](docs/limits.md) | Known limits and failure behavior |
| [How it works](docs/how-it-works.md) | The design, for contributors |

The [CHANGELOG](CHANGELOG.md) lists the changes in each version.

## Development

Start Claude Code with the repo as a plugin, then run the four checks. There is no CI, so run them by hand.

```bash
claude --plugin-dir .
claude plugin test .
claude plugin validate .
node --import ./scripts/ts-resolve.mjs scripts/check-reads.ts
node --import ./scripts/ts-resolve.mjs scripts/check-writes.ts
```

The scripts need Node 22.18 or later. [CONTRIBUTING.md](CONTRIBUTING.md) explains each check. The cards follow the [Stage UI](https://github.com/Marceux-Croix/Stage-UI) design system.

## License

[MIT](LICENSE)
