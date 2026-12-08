// Groups what an agent writes into turns: from "working" to "done" in one terminal.
import { changesFromToolCall } from '../core/capture'
import { changeKey, type ChangedCode } from '../core/diff'
import { workingTreeChanges } from './git'

const SETTLE_MS = 1500
const MAX_PENDING_CHANGES = 60

type Turn = {
  workspaceId: string | null
  /** The id `workspace.list` names the workspace by; Orca's raw id differs for most worktrees. */
  listId: string | null
  agent: string | null
  terminalId?: string
  changes: ChangedCode[]
  /** Hunks already in the working tree when the turn started, for the git fallback. */
  baseline: Set<string> | null
  timer: ReturnType<typeof setTimeout> | null
}

export type FinishedTurn = {
  workspaceId: string | null
  agent: string | null
  terminalId?: string
  changes: ChangedCode[]
}

export type ToolCall = {
  agent: string
  workspaceId: string | null
  terminalId?: string
  tool: string
  input: unknown
}

export type StatusChange = {
  workspaceId: string | null
  /** The `workspace.list` id; absent on older hosts. */
  workspaceListId?: string
  paneKey: string
  terminalId?: string
  state: 'working' | 'blocked' | 'waiting' | 'done'
  mainAgent?: { outcome?: string }
}

type Deps = {
  gitFallback: () => Promise<boolean>
  workspacePath: (workspaceId: string) => Promise<string | null>
  onFinished: (turn: FinishedTurn) => void
}

export function createTurnTracker(deps: Deps) {
  const turns = new Map<string, Turn>()

  const keyOf = (terminalId: string | undefined, fallback: string) =>
    terminalId ? `t:${terminalId}` : fallback

  function turnFor(key: string, workspaceId: string | null, agent: string | null): Turn {
    let turn = turns.get(key)
    if (!turn) {
      turn = { workspaceId, listId: null, agent, changes: [], baseline: null, timer: null }
      turns.set(key, turn)
    }
    turn.workspaceId ??= workspaceId
    turn.agent ??= agent
    return turn
  }

  async function treeKeys(workspaceId: string): Promise<Set<string> | null> {
    const path = await deps.workspacePath(workspaceId)
    if (!path) {
      return null
    }
    try {
      return new Set((await workingTreeChanges(path)).map(changeKey))
    } catch {
      return null
    }
  }

  async function finish(key: string): Promise<void> {
    const turn = turns.get(key)
    turns.delete(key)
    if (!turn) {
      return
    }
    const sharedKey = turn.workspaceId ? `w:${turn.workspaceId}` : null
    const shared = sharedKey ? turns.get(sharedKey) : undefined
    if (sharedKey && shared) {
      turns.delete(sharedKey)
    }
    let changes = [...turn.changes, ...(shared?.changes ?? [])]
    const { baseline } = turn
    const workspaceId = turn.listId ?? turn.workspaceId
    if (changes.length === 0 && baseline && workspaceId && (await deps.gitFallback())) {
      const path = await deps.workspacePath(workspaceId)
      if (path) {
        changes = (await workingTreeChanges(path).catch(() => [])).filter(
          (change) => !baseline.has(changeKey(change))
        )
      }
    }
    if (changes.length > 0) {
      deps.onFinished({ workspaceId, agent: turn.agent, terminalId: turn.terminalId, changes })
    }
  }

  return {
    onToolCall(call: ToolCall): void {
      const changes = changesFromToolCall(call.tool, call.input)
      if (changes.length === 0) {
        return
      }
      const fallback = call.workspaceId ? `w:${call.workspaceId}` : 'unknown'
      const turn = turnFor(keyOf(call.terminalId, fallback), call.workspaceId, call.agent)
      turn.terminalId ??= call.terminalId
      turn.changes.push(...changes)
      if (turn.changes.length > MAX_PENDING_CHANGES) {
        turn.changes.splice(0, turn.changes.length - MAX_PENDING_CHANGES)
      }
    },

    async onStatus(event: StatusChange): Promise<void> {
      const key = keyOf(event.terminalId, `p:${event.paneKey}`)
      if (event.state === 'working') {
        const turn = turnFor(key, event.workspaceId, null)
        turn.terminalId ??= event.terminalId
        turn.listId ??= event.workspaceListId ?? null
        if (turn.timer) {
          clearTimeout(turn.timer)
          turn.timer = null
        }
        // Why the list id: workspace.list names most worktrees by it, not by the raw id. Chat
        // agents report no tool calls, so without a baseline their turns would teach nothing.
        const lookupId = turn.listId ?? event.workspaceId
        if (!turn.baseline && lookupId && (await deps.gitFallback())) {
          turn.baseline = await treeKeys(lookupId)
        }
        return
      }
      if (event.state !== 'done') {
        return
      }
      const outcome = event.mainAgent?.outcome
      if (outcome && outcome !== 'success' && outcome !== 'unconfirmed') {
        turns.delete(key)
        return
      }
      const turn = turns.get(key)
      if (!turn) {
        return
      }
      if (turn.timer) {
        clearTimeout(turn.timer)
      }
      // Agents often flip to done and back while finishing; wait for the turn to settle.
      turn.timer = setTimeout(() => void finish(key), SETTLE_MS)
    },

    /** The newest turn that has edits, taken out so it is not taught twice. */
    takeLatest(): FinishedTurn | null {
      const pending = [...turns.entries()].filter(([, turn]) => turn.changes.length > 0)
      const last = pending.at(-1)
      if (!last) {
        return null
      }
      const [key, turn] = last
      if (turn.timer) {
        clearTimeout(turn.timer)
      }
      turns.delete(key)
      return {
        workspaceId: turn.listId ?? turn.workspaceId,
        agent: turn.agent,
        terminalId: turn.terminalId,
        changes: turn.changes
      }
    },

    dispose(): void {
      for (const turn of turns.values()) {
        if (turn.timer) {
          clearTimeout(turn.timer)
        }
      }
      turns.clear()
    }
  }
}
