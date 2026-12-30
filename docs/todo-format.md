# Todo format

This page describes the files that Claudeopticon reads. A **ticket** is one checkbox line in a todo file. The **pane** is the mod's side panel, and the **board** is its view of your tickets.

## Where the files are

A todo file is a `.md` or `.html` file at the top level of a `.claude_todo/` folder. The archive is in `.claude_todo/archive/`. The usual place for the folder is the root of your repo.

```markdown
- [ ] #T0004 Open ticket
- [>] #T0007 Queued ticket
- [~] #T0005 Ticket in progress
- [x] #T0006 Done ticket
```

Only checkbox lines count. Prose, tables and headings can surround them.

## IDs

Each ticket has an ID that is unique in the project: `#T` plus 4 digits and capital letters, the first a digit. IDs count in base 36, so `#T0009` is followed by `#T000A`. They run up to `#T9ZZZ`, which gives 466,559 IDs. After that they have 5 characters, from `#T10000`.

Shorter old IDs such as `#T12` stay valid and are never renamed. A new ID always comes after the highest one in use.

A ticket with no ID gets one from the mod about 5 seconds after it appears. Gaps between numbers are normal.

## The archive

About 5 seconds after you check a ticket off (`- [x]`), the mod moves it to the file of the same name in `archive/`. For example, `TODO.md` goes to `archive/TODO.md`. The mod makes the file if needed and puts the ticket under the same heading it had. Nothing is deleted.

Rules for what moves:

- A done ticket with subtasks moves only when all subtasks are done. They move with it.
- A wrapped line with no indent, directly under a done ticket, is part of its text and moves with it.
- Prose after a blank line stays. Headings and notes stay in the live file.
- A heading line that starts with `#` may be indented up to 3 spaces.
- Headings underlined with `===` or `---` are not read. A ticket under one is filed under the heading above it.
- Lines can nest at most 64 levels deep.

If the move fails (for example, the archive is a symbolic link or cannot be written), the pane shows one message per file and the ticket stays. An archive file near Claude Code's 4 MiB file limit is full. Rename it, and the mod starts a new one.

## Several folders

The pane shows the tickets of every `.claude_todo/` folder in the repo together. It finds them with git, including untracked and ignored ones, up to 20 folders. A folder inside an ignored directory is not found, but an ignored `.claude_todo` is. In a git worktree, the main checkout's folders are added.

Files with the same name in different folders stay separate, and two folders can use the same `#T` ID. Each change goes back to the file that the ticket came from.

The mod never reads the global folder, `~/.claude/.claude_todo`.

## When the session changes folder

The desktop app can start a session in a spare folder and then move it to your project. The pane then finds the folders again for the new place. The old repo's folders and IDs no longer count. A `cd` that Claude runs in the shell does not move the board.

The pane looks for folders when it starts. A new `.claude_todo/` in the session's folder or above it shows at once. One made elsewhere needs `/reload-plugins` or a new session. Changes to files in known folders show within a few seconds.

## Groups file

The group of each ticket is saved in `categories.json`, in the folder nearest to the session's folder. With no such folder, tickets are not sorted into groups.

## HTML todo files

A `.html` file reads the Markdown checkbox lines above, and also HTML checkbox items, so the file looks right in a browser. A `.md` file never reads HTML items.

```html
<h2>Core</h2>
<ul>
  <li><input type="checkbox" data-state="in-progress"> #T0005 Ticket in progress</li>
  <li><input type="checkbox"> #T0004 Open ticket</li>
</ul>
```

### One item per line

One ticket is one line: `<li>`, an `<input type="checkbox">` tag, the text, `</li>`. A line with a second `<li>` or `<input`, even inside its text, is not a ticket. The board does not show it, the archive does not move it, and it holds back a done ticket above it. Put each item on its own line.

### The box

| State | Tag |
| --- | --- |
| Open | `<input type="checkbox">` |
| Queued | `<input type="checkbox" data-state="queued">` |
| In progress | `<input type="checkbox" data-state="in-progress">` |
| Done | `<input type="checkbox" checked>` |

Tag and attribute names can have any case. Values use single or double quotes, attributes can be in any order, and the tag can end in `/>`. A tag in any other form (an unquoted value, `checked="no"`, an unknown `data-state`) makes the line no ticket, so the mod never writes it.

A box change rewrites only the input tag, to the form in the table. Other attributes, such as `id` and `class`, stay after the box attributes, spelled as you wrote them. A `/>` ending stays.

The board shows `&amp; &lt; &gt; &quot; &#39;` as the characters they stand for.

### Subtasks and headings

A ticket's subtasks are the following lines indented more than it. List tags count too: a line that is only `<ul>`, `<ol>`, `</ul>` or `</ol>` belongs to the ticket when the next non-blank line is indented more, and so does the matching close tag.

Text below an item with no extra indent is not part of it: an HTML item ends at its `</li>`. A line with `<input` (or a `type="checkbox"` from a tag split over lines) that is not a done item counts as an open subtask, so its parent stays. `<h1>` to `<h6>` lines are headings for the archive.

### Ignored regions

Checkbox lines and HTML items inside an HTML comment or a `<pre>`, `<script>`, `<style>` or `<textarea>` element are not tickets. A `<!--` or `<pre` inside a quoted attribute value opens no region. **Consolidate todos** and **Delete duplicate tickets** never rename an ID in these regions.

**Consolidate todos** does not copy a `.html` file with HTML items into a central `TODO.md`. It leaves the file and names it.
