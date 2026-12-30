# Data and privacy

This page lists what Claudeopticon sends, writes, saves and hides.

## Model requests

The mod uses Haiku, a small Claude model, for two jobs:

| Job | When | Cost |
| --- | --- | --- |
| Sort tickets into groups | Once per new ticket, up to 60 tickets per request. **Recategorize** sorts all open tickets again, once per press. | Sorting a large todo the first time costs a few thousand tokens. |
| Match a new agent to its tickets | Once per agent | One small request |

The rest is free or nearly free. The Orchestrator card makes no requests. The instructions to Claude are about 1,225 tokens per conversation, and a progress report is about 40 tokens. Token counts on the cards come from usage that Claude Code already reports.

All requests go through your own Claude Code session. The mod sends nothing anywhere else.

## What the mod writes in your repo

### Todo files

The mod writes:

- the box of a ticket you move, or allow Claude to move;
- the box of a ticket that Claude took out of progress, which it sets to queued;
- an ID on each ticket that has none; and
- the move of done tickets to the archive.

The three tidy buttons change files only when you press them. Every write reads the file again first and is skipped if the file changed. A file that is not valid UTF-8 text is never written.

### `categories.json`

This file in `.claude_todo/` remembers each ticket's group. A damaged copy is kept as `categories.json.bak`, then `.bak.2` to `.bak.10`.

### ID claim folders

So that two sessions never give out the same ID, each session reserves a block of 8 IDs by making an empty entry. The entries are in `claudeopticon/id-claims` inside git's shared folder (`.git` of the main checkout). If that folder cannot be made and git's folder is `<root>/.git`, they go in `<root>/.claude_work/claudeopticon-id-claims`. Old entries are removed over time.

The mod writes no other file in your projects, and never writes the global `~/.claude/.claude_todo`.

## What the mod saves outside your repo

It saves data in two places that Claude Code gives to plugins.

### A file per session

`sessions/<session id>.json` in the mod's data folder holds the session's agent records, token history and token total. Secrets are hidden before they are saved. The file is removed when the session is cleared. On Windows, or when the folder cannot be used, this data goes in the shared store.

An agent record holds its description, up to 600 characters of its prompt, model, status, times, tool call count, progress and tickets. The newest 200 are kept.

### The shared store

The **store** is Claude Code's saved key and value data for a plugin. It is one file that all sessions share.

| Key | Holds |
| --- | --- |
| `agents:`, `agents-base:`, `agents-cut:`, `series:`, `tokens:` plus session ID | The session file data, only where that file is not used. `agents-base` and `agents-cut` (up to 5000 IDs of dropped records) keep agent labels fixed. |
| `orchestrator:`, `orchestrator-title:` plus session ID | The tickets Claude works on itself, and its headline |
| `planned:` plus session ID | The tickets the session planned |
| `presence:` plus session ID | What other sessions see: name, repo root, held and planned tickets, and time of last save |
| `told-notes:` plus session ID | Notes about ID and ticket changes that Claude has not yet been told |
| `reserved:` plus repo root | IDs named to Claude and not yet seen in a file, for 2 hours |
| `archive-wrote:` plus archive file path | What was last archived, so a retry does not copy it twice |
| `consolidate-marks:` plus folder path | Files copied by Consolidate but not yet emptied |
| `sessions-recent`, `sessions-dropping` | The list of recent sessions, and sessions waiting to be cleared |

The store keeps the newest 20 sessions, plus every session active in the last hour. Older session data is removed.

## What the mod hides

Text that looks like it holds a secret shows as "(hidden)" and is saved that way. This covers commands and other action details, an agent's current command and description, the saved part of an agent's prompt, Claude's headline, and records saved by older versions.

The check finds, among others:

- long options with a secret word (`--password`, `--api-key`, `--dbpassword`, `--accessToken`);
- short options of known tools (`mysql -p`);
- assignments to names with a secret word (`TOKEN=abc`, `"password": "x"`), also in PowerShell, and names with a hyphen or space;
- `redis-cli` `AUTH` and `config set requirepass|masterauth`, `--proxy-user user:password`, `--cert file.pem:password`;
- signed URL values (`X-Amz-Signature`, `X-Amz-Security-Token`, `X-Goog-Signature`) and the `x-functions-key` header;
- known token shapes (`dckr_pat_`, `ya29.`, `1//0`, Mailgun `key-`, Twilio `SK` plus 32 hex digits).

A hidden line keeps up to 16 ticket IDs that it names, so tickets still link. An ID that is the line's only secret value is not kept. `--maxtoken 5` is hidden by mistake.

**The check looks only at the form of the text. It can miss a secret.**

## Other text safety

Text from your files is made safe before the mod shows or sends it. Invisible and text-direction characters are hidden in pop-up messages and shown as `\uXXXX` codes in prompts. Ticket text sent to Claude is quoted and marked as data, not instructions.
