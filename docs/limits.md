# Limits

The mod is built to fail safe. When something goes wrong, it leaves your files as they were and tells you, rather than guess.

A **toast** is a short pop-up message. The **store** is the saved data that all sessions of the plugin share.

## Counting and progress

- The token count starts the first time the mod sees a session.
- An agent that started while the mod was off shows its model after its next request, and its run time counts from the load.
- A progress bar comes from the agent's own reports, not from a measurement. It works well for work with clear steps. For research, debugging or review, the total may grow (step 3 of 5 can become 4 of 9) or the reports may stop. Some agents send none.
- A custom agent without `report_progress` in its tool list shows no bar.
- The Orchestrator history is kept in memory, so a reload clears it. Agent data survives `/reload-plugins`.
- A hot reload of the plugin can lose up to 20 seconds of counts.

## The pane

- Ticket buttons sit over the card, so their position is approximate.
- Cards are drawn at the pane's width, between 300 and 4096 pixels, and scaled to fit.
- When a ticket leaves the list view, its space stays empty for a minute, or until you filter, search or switch views. The board closes the gap at once.
- On the desktop app, when a card above the part you are reading changes height, the content moves. A mod cannot hold your place. **Limit UI shift** reduces it. A full fix has to come from the desktop app.

## Todo folders

- The pane finds the folders when it starts. A new `.claude_todo/` in the session's folder or above it shows at once. One elsewhere needs `/reload-plugins` or a new session.
- At most 20 folders are found, and none inside an ignored directory.
- Numbers can have gaps, because a session may leave part of its ID block unused. IDs are unique, not consecutive.

## Tidy buttons

- **Consolidate todos**, **Delete empty todos** and **Delete duplicate tickets** are off in a git worktree, and in a repo rooted at `~/.claude`, where the root folder is the global todo folder.
- **Delete empty todos** uses your system's trash command: `trash` or Finder on macOS, `gio trash`, `trash-put` or `kioclient5` on Linux, and PowerShell on Windows. With none of these, files are kept.
- On Windows it works only on a local fixed drive with the Recycle Bin on. Elsewhere Windows deletes outright, so the mod keeps the file.
- Only the macOS trash command has been run on a real system. The Linux and Windows commands are covered by automated tests only.

## Several sessions

Marks for other sessions work only on one machine with one Claude config folder. See [Several sessions](several-sessions.md#limits).

## Slow or failed calls

- A command such as `git` or the trash command, and each write job, has a time limit of 20 seconds. Each store read or write has 5 seconds.
- A file read that gets no answer within its limit counts as failed, never as an empty file. Writes of todo files have no limit.
- A call that runs over is reported once. It may still finish later, and its late result is ignored.
- A failed save is tried again.
- A sort or board refresh that fails 3 times in a row shows one toast. So does a repo layout that cannot be read.

## Other

- `report_progress` needs `done` and `total` as numbers or numeric text. `total` is capped at 10,000.
- A headline is cut to 80 characters, and a tool description to 300.
