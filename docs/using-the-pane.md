# Using the pane

This page describes every part of the Claudeopticon pane. The pane is the side panel that the mod adds next to your Claude Code conversation.

Terms used here:

- **Ticket:** one checkbox line in a file in your `.claude_todo/` folder.
- **Agent:** a helper that Claude starts to do part of the work.
- **Orchestrator:** the main conversation, the Claude you talk to, which hands work to agents.
- **Toast:** a short pop-up message.

The pane has four parts, top to bottom: the graph, the Orchestrator card, the agents and the todo board. The desktop app and VS Code draw them as cards. A terminal shows the same data as text.

## The graph

![The top card: a graph of live agents, tokens since the last compaction and tokens per minute over the last 30 minutes](images/top.svg)

The top card is a live graph of the last 30 minutes. A **token** is the unit that measures your Claude usage. A **compaction** is when Claude Code shrinks a long conversation to free up room.

| Line | Color | Axis | Shows |
| --- | --- | --- | --- |
| Live agents | Yellow | Left | How many agents run at each moment |
| All tokens since compact | Lime green | Right | Every token used by Claude and its agents since the last compaction |
| Tokens per minute | Blue | Right | The tokens used in each minute |

At a compaction the green line drops to zero, and a dashed line marks the moment. The green axis is scaled to the count since that point. An earlier count that is too tall is cut off at the top. A zigzag marks the cut, with the true peak (for example "372M") under it.

The blue line has its own column of numbers next to the green one. The two share the gridlines, but each line fills its own scale. So the rate stays readable when the total is very large.

Each axis's numbers use the color of its line. Token numbers use k, M and B (thousand, million, billion). The axes are titled "Live agents" and "Tokens". An axis grows when a line would leave the graph, and shrinks once every visible value is below half.

Each line ends in a dot with its current value. Lines that end at about the same value share one dot, split into colors. A value label placed far from its dot has a leader line to it.

The top row gives the total session tokens, the number of finished agents and the key. The mod's version is in small type in the lower right corner.

The graph redraws at most every 5 seconds while numbers change, and every 30 seconds otherwise. A reload keeps the last 30 minutes.

## Orchestrator: what Claude is doing

![The Orchestrator card](images/orchestrator.svg)

This card lists what Claude does itself, not what its agents do. Each line is the short description Claude writes for an action, with its start time. A dim second line shows the command, file path, search pattern, web address or kind of agent started.

A command that looks like it holds a password, token or key shows "(hidden)". The newest action is on top, and a pulsing dot marks one that still runs. **Older** and **Newer** page through the history.

### The orchestrator's own ticket card

Claude sometimes works on a ticket itself, with no agent. Then a card tagged **O** shows above the agent cards, while Claude works on that ticket in a turn. Between turns the card is gone.

Its title is a headline Claude writes through `report_progress`, a small tool that the mod adds. Until Claude sends one, the title is the text of the first ticket, with "and 2 more" when there are several. The card shows the tickets, "Running" and Claude's last action. It has no Stop button and does not count as an agent in the graph.

A ticket counts as Claude's own when:

- Claude moves it to in progress, with an edit or with a shell command that names `.claude_todo`;
- Claude names it in a progress report; or
- you send it with `⋙`.

The `?` button makes a ticket Claude's own only when it is already in progress. A ticket stops counting when it is done, when it leaves In progress, or when Claude moves it to open or queued with `move_ticket`, another tool the mod adds. When Claude hands a ticket to an agent, it shows on that agent's card while the agent runs.

## Agents

![The agents timeline and two agent cards](images/agents.svg)

A timeline shows one bar per agent over the last 30 minutes. Below it, each agent has a card. The card shows its task, its tickets, its progress (such as "Step 3 of 7" with a bar), run time, tool calls, tokens and current action.

Agents are labeled A1, A2 and so on, in start order. A label never changes during a session, also after `/reload-plugins`. You can use it in chat ("how is A2 doing?"), up to A999999, and the mod tells Claude which agent you mean.

Each agent gets one of 16 colors and keeps it. A color is used again after its agent finishes. With 16 agents live, a new agent shares a color.

### Stop

A running agent has a red **Stop** button at the right of its card. It ends the agent at once, with no chance to finish its step or write a summary. Use it when an agent has gone wrong.

### Agent states

| State | Meaning |
| --- | --- |
| Running | The agent works. |
| Waiting | A background agent ended its turn while a background command it started still runs. It counts as live until its final report. |
| Idle | The agent finished its work but was never stopped. The card shows when, and marks its last command "Last:". |
| Ended | The agent left Claude Code's agent list with no report of how it ended. This shows after 15 seconds. |

An idle agent does not count as live and holds no ticket. It keeps its Stop button so that you can close it. After 10 minutes idle it moves in with the finished agents.

Finished agents are hidden. **Show finished agents** brings them back, grayed out, and **Hide finished agents** hides them again.

### Progress bars

The mod asks each agent to report progress after each step with `report_progress`. Most agents can use it with no setup. A custom agent whose definition file lists its tools in a `tools:` line needs this name added to the list:

```
mcp__claudeopticon__report_progress
```

Without it, the agent has no progress bar, but still links to its tickets.

### How an agent links to a ticket

An agent links to a ticket when any of these is true:

- its task description or prompt names the ticket's `#T` ID;
- it names the ticket in a progress report;
- its prompt quotes the ticket's text; or
- Haiku, a small Claude model that reads the agent's task once at its start, picks the ticket.

## Todo: the board

![The ticket board](images/board.svg)

The pane draws one board for all your todo files.

| Column | Box | Meaning |
| --- | --- | --- |
| In progress | `- [~]` | Work running now and work that starts next |
| Queued | `- [>]` | Planned within about the next 3 to 5 tickets, or second priority |
| Open | `- [ ]` | Backlog, with no start time |

A ticket in In progress with no agent tag is next, not yet started. There is no Done column: done tickets leave the board for the archive. A column with no tickets keeps its width.

A header card above the board has one row per todo file: its name, a progress bar and a "done of total" count that includes its archived tickets. When two files have the same name, the row also shows the folder.

A ticket shows its number, group, status and the tags of the agents on it. A tag blinks while its agent works, and **O** blinks while Claude works on the ticket itself. When an agent starts on an open or queued ticket, the ticket moves to In progress.

A ticket that another session holds or plans has a "Peer owned" tag. See [Several sessions](several-sessions.md).

## Ticket buttons

Buttons sit on the bottom edge of each ticket. Point at one to see what it does.

| Button | Shown on | What it does |
| --- | --- | --- |
| `⋙` Send to Claude | Open and queued tickets not yet sent | Sends the ticket as Claude's next work, not as an interruption. Claude finishes its current step, marks the ticket in progress and hands it to an agent, unless it takes only a few tool calls. A ticket that does not depend on the current work gets its agent at once. |
| `?` Ask Claude for a status update | Every ticket | Asks for a short report in chat: what the ticket covers and its goal, then what is done, what runs now and what is left. It starts no new work. |
| `≡` Move to queued | Open tickets | Moves the ticket. |
| `◐` Mark in progress | Open and queued tickets | Moves the ticket. |
| `✓` Mark done | Open, queued and in progress | Moves the ticket. The mod then archives it. |
| `✕` Close: no further action needed | Open, queued and in progress | Marks the ticket done and adds `(closed by the user YYYY-MM-DD: no further action needed)`, with the local date, to the line. |
| `↪` Move back | Queued and in progress | Moves it back one column: in progress to queued, queued to open. |

The move buttons change the box in your todo file and nothing else. Use them for work you do yourself, such as a review. Claude is told at its next action, so it does not work on a ticket you closed.

A ticket that shows in In progress only because an agent works on it has no `↪`, because its box is still open or queued.

## Heading buttons

The Todo heading says how many todo files the board reads ("Pulling todo from 3 files"; archives are not counted). When some cannot be read, it says "Could not read N todo files". Up to three buttons sit next to it. Each shows only when it has work to do.

All three are off in a git worktree and when the repo root is `~/.claude`. Each reads a file again right before writing it, and skips a file that changed. You can use them in any order.

### Consolidate todos

Shown when there is more than one todo file. It moves every ticket into one central file:

1. `TODO.md` in the root `.claude_todo/` folder of the repo;
2. if there is none, `TODO.html` there;
3. if neither exists and that folder has exactly one other todo file, that file;
4. otherwise a new `TODO.md`.

Notes move too, under a `## From <folder>/<file>` heading for each file. Nothing is merged or deleted. When a `#T` ID is already in use in the central file, the ticket gets a new ID, references to it follow, and Claude is told. Archive files move into the file of the same name in the central `archive/`.

A source file is emptied only after its content is confirmed in the central file. A file that changed in the meantime is left alone and named. A todo folder that resolves outside the repo is skipped and never read. A `.html` file with HTML tickets is not copied into a `TODO.md`.

The emptied files stay, marked Empty, until you delete them. Each press ends with one toast that lists the result and every refusal, cut at 1500 characters.

### Delete empty todos

Shown when an empty todo file exists. It moves empty files to the Trash (the Recycle Bin on Windows), then removes their `archive/` and `.claude_todo/` folders if those are empty too. It never deletes a file outright: if it cannot use the Trash, it keeps the file and says why. It never removes the central file, a file with content, or `categories.json`.

### Delete duplicate tickets

Shown when the central file holds identical tickets. It removes tickets that match letter for letter apart from their own ID, and keeps the first. It compares tickets only within one `## From` section (or before the first one). It never removes a subtask or a ticket that has subtasks.

References to a removed ID are rewritten to the kept one in the central file and its archive, except inside code blocks and HTML comments. Claude is told once. If an archive file cannot be fixed, the button stays and the next press tries again.

## Other controls

- **Show as list** shows each file as a list. **Show as tickets** goes back to the board.
- **Arrange by category** groups the list.
- **Rank by recency** puts the newest ticket ID first in each column. Tickets with no ID come last.
- **Rank by group** restores the default order: tickets with agents first, then by group, then in file order.
- **Show all N items** and **Show fewer** lengthen and shorten a long list or board. N counts the open tickets.
- **Show full text** shows long tickets whole, up to 400 lines each. **Shorten long items** cuts them again.
- **Show completed (N)** opens the archive file in your system's default app. It makes the file if needed. N counts the closed tickets.

## Search

The search box finds open, queued and in-progress tickets that hold every word you type, and says how many match. It does not search the archive. **Clear search** empties the box. In a very narrow pane the buttons beside the box move to the next line.

## Groups

The mod uses Haiku to read your open tickets, name up to five groups and put each ticket in one. The group buttons show or hide each group. New tickets are sorted as they appear, and a ticket keeps its group.

A ticket is tagged **Uncategorized** when it is not sorted yet, or when it fits no group and there is no room for another. Group names are cut to 40 characters.

**Recategorize** sorts all open tickets again from scratch. The new groups replace the old ones only if the number of groups changes, or at least a quarter of the tickets would land in a different group. Otherwise "The current categories are correct" shows for 4 seconds. A rename alone does not count. A press during a background sort shows "A sort is running, try again in a moment".

## Limit UI shift

**Limit UI shift**, at the right of the Orchestrator heading, holds the height of the pane so that the board does not move while you read. It is off by default, and filled while on. It lasts for the session.

While on, the agent area keeps the height of three agent cards. Gray placeholder cards fill the free slots, plus one extra at the end. The timeline and the Orchestrator history are drawn at full height before there is any data.

A fourth agent, or a card that grows taller, still moves the board. After extra agents leave, the area returns to its held height. After a card grows, the taller height is kept for the rest of the session.
