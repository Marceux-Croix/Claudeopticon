/** The tool.call hook of every tool: counts an agent's calls, logs the main conversation's calls, and reads the todo edits it makes. */

import type { EngineInterface, Next, ToolCallInput, ToolCallResult } from 'claude-code'
import { ORCHESTRATOR_KEPT } from './orchestrator-history'
import type { OrchestratorEntry } from './orchestrator-history'
import { DIR } from './repo-folders'
import { HIDDEN, hideSecrets } from './secrets'
import { describeCall } from './tool-calls'
import { wake } from './agent-refresh'
import { redraw } from './pane-redraw'
import { orchestratorEntry } from './peer-sync'
import { forgetTold, pendingNotes, queuedNotes } from './pending-notes'
import { S, pendingTools } from './state'
import { scan } from './todo-scan'
import { claimEdits, readBefore, todoEditPaths, touchesTodo } from './todo-edit-claims'
import { loadToldNotes, saveToldNotes } from './told-store'

export async function onToolCall($: EngineInterface, e: ToolCallInput, next: Next<'tool.call', ToolCallInput, ToolCallResult, { 'tool.call': ToolCallInput }>, progressTool: string) {
  const id = e.agentId
  if (id !== undefined && e.tool !== progressTool) {
    const input = e as unknown as Record<string, unknown>
    const described = describeCall(e.tool, input)
    // The whole command is checked, not only the first line the pane shows; the stored row never holds a secret.
    const command = typeof input.command === 'string' ? input.command : ''
    const doing = hideSecrets(command) === HIDDEN || hideSecrets(described) === HIDDEN ? `${e.tool}: ${HIDDEN}` : described
    pendingTools.set(id, { calls: (pendingTools.get(id)?.calls ?? 0) + 1, doing })
    wake(id)
  }
  const entry: OrchestratorEntry | undefined = id === undefined && e.tool !== 'Agent' ? await orchestratorEntry($, e as unknown as Record<string, unknown> & { tool: string }) : undefined
  if (entry !== undefined) {
    S.orchestrator = { isActive: true, history: [...S.orchestrator.history, entry].slice(-ORCHESTRATOR_KEPT) }
    redraw($)
  }
  const path = (e as { file_path?: unknown }).file_path
  const fields = e as unknown as Record<string, unknown>
  // What the main conversation's edit of a todo file starts (an Edit, a Write, or a Bash command that names the folder,).
  // Read from a scan made just now, not from a board up to 3 s old: a ticket a helper set
  // in progress since the last scan is in progress before this edit, so the edit does not claim it.
  const isOwnTodoEdit = touchesTodo(fields, e.tool, id === undefined)
  if (isOwnTodoEdit) {
    await scan($).catch(() => undefined)
  }
  const before = isOwnTodoEdit ? readBefore(todoEditPaths(fields, e.tool, true)) : undefined
  const ran = await next(e).finally(() => {
    if (entry !== undefined) {
      entry.isRunning = false
      redraw($)
    }
  })
  if (isOwnTodoEdit || (typeof path === 'string' && path.includes(DIR))) {
    await scan($).catch(() => undefined)
    if (before !== undefined) {
      await claimEdits($, before)
    }
  }
  // Moves made by hand reach the main conversation with its next tool result, mid-turn.
  if (id === undefined) {
    await loadToldNotes($)
  }
  const told = pendingNotes()
  const queued = id === undefined ? queuedNotes() : []
  if (queued.length === 0 || ran.deny !== undefined) {
    return ran
  }
  forgetTold(told)
  await saveToldNotes($)

  return { ...ran, context: [...(ran.context ?? []), ...queued] }
}
