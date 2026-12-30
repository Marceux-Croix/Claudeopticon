# Several sessions on one repo

You can run more than one Claude Code session on a repo. Each session's board marks the tickets that the others hold or plan, so two sessions do not start the same work. Git worktrees of one repo share these marks. Sessions in different repos do not.

Terms used here:

- **Peer:** another live session on the same repo.
- **Claim:** a note that a session holds or plans a ticket.
- **Owner:** the session that claims a ticket.

## What a claim is

| Kind | How it starts | How long it lasts |
| --- | --- | --- |
| Work | The session works on the ticket, itself or through its agents | Until the ticket is done |
| Plan | The main conversation moves the ticket to queued (`- [>]`), or the mod queues it after Claude takes it out of progress | While the box is `[~]` or `[>]` |

A box that you set by hand on the board plans nothing, and neither does an agent's edit.

## What the board shows

A claimed ticket has a yellow "Peer owned" tag above its buttons. The tag names the owner and says "owns this" (in progress) or "plans to work this" (queued). A long name is cut.

A ticket that a peer works on, and this session does not, shows in **In progress**, whatever its box says, so both boards place it alike. A ticket that a peer only plans stays in **Queued**. If this session works on the ticket too, its own claim wins and there is no tag.

The tag means "check with the owner first", not "hands off". On a ticket card too narrow for both, the tag is left out and the buttons remain.

## Sending a claimed ticket

`⋙` on a claimed ticket sends Claude a different prompt. It tells Claude to ask the owner, with Claude Code's `SendMessage` tool, whether it can take the ticket. Claude starts only when the owner releases it, or when you say to take it anyway.

If the owner has no name, Claude lists the sessions with `ListAgents` and asks each one, giving the ticket and the repo's root path.

## Releasing a ticket

Claude releases a claim with the `release` field of `report_progress`, the mod's progress tool. It takes ticket IDs or quoted ticket text, and drops the session's work and plan claims on them. Only the main conversation can release. Nothing claims the ticket again until a new move to queued or a new claim.

## What Claude is told

Claude gets these notes with its next tool result or prompt, once each:

- A ticket was recorded as planned work by this session, and how to release it. A queue move may be only sorting, or work meant for another session.
- A ticket this session claims is also claimed by a peer, so check with that session first.

A `move_ticket` to queued that you approve counts as planned work. A move you make by hand does not.

## Session names

The tag shows the owner's session name. Claude sends it with its first progress report. A session with no name shows as "An unnamed peer session". If the session has sent no name and it holds a ticket or has a peer, the mod asks Claude for the name once.

## When a session goes quiet

Each session saves a short record of its claims, every 30 seconds and at once on a change.

| Age of the record | Effect |
| --- | --- |
| Under 2 minutes | Normal |
| 2 minutes to 24 hours | The claim still counts. The tag is dimmed and adds "(inactive since HH:MM)", in local 24-hour time. |
| Over 24 hours | Ignored |

A session that has ended keeps its record, so its claims stay dimmed until the tickets are done (for planned ones, until the box goes back to open), 24 hours pass or the mod clears the session's saved data.

## Limits

- Sessions must run on one machine and use one Claude config folder.
- A session sees at most 50 peers. It sees the newest 20 sessions and every session active in the last hour.
- A new session is seen within a few seconds.
- A session outside git with no real folder path neither marks tickets nor sees marks.
