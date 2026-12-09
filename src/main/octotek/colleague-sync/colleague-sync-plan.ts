// Pure: what one colleague sync pass does, from this computer's colleagues, the account's list and
// what this computer last agreed with the account about each one.

/** A colleague on this computer that may sync, with its snapshot's hash. */
export type LocalColleague = { botId: string; name: string; hash: string }

/** A colleague on the account, without its data. */
export type RemoteColleague = { syncId: string; updatedAt: number; deleted: boolean; hash: string }

/** What this computer and the account last agreed on for one colleague. */
export type ColleagueLink = { botId: string; syncId: string; hash: string; updatedAt: number }

export type ColleagueSyncAction =
  /** This computer has a change (or the account lost it): send it. */
  | { kind: 'upload'; botId: string; syncId: string }
  /** Removed here: tell the account. */
  | { kind: 'upload-delete'; botId: string; syncId: string }
  /** Changed on another computer: take it on here. */
  | { kind: 'apply'; botId: string; syncId: string }
  /** Removed on another computer: remove it here. */
  | { kind: 'delete-local'; botId: string; syncId: string }
  /** On the account but not here: make it, or adopt a same-named one that isn't linked yet. */
  | { kind: 'create'; syncId: string }
  /** Here but never sent: give it an id and send it, unless a create adopted it. */
  | { kind: 'publish'; botId: string }
  /** Both sides already match: just record the account's stamp. */
  | { kind: 'relink'; botId: string; syncId: string; updatedAt: number }
  /** Gone on both sides. */
  | { kind: 'forget'; botId: string; syncId: string }

export function planColleagueSync(
  local: readonly LocalColleague[],
  remote: readonly RemoteColleague[],
  links: readonly ColleagueLink[]
): ColleagueSyncAction[] {
  const actions: ColleagueSyncAction[] = []
  const localById = new Map(local.map((entry) => [entry.botId, entry]))
  const remoteById = new Map(remote.map((entry) => [entry.syncId, entry]))
  const linkedBots = new Set<string>()
  const linkedSyncIds = new Set<string>()

  for (const link of links) {
    linkedBots.add(link.botId)
    linkedSyncIds.add(link.syncId)
    const here = localById.get(link.botId)
    const there = remoteById.get(link.syncId)
    const { botId, syncId } = link
    const remoteChanged = there !== undefined && there.updatedAt > link.updatedAt
    if (!here) {
      if (there && !there.deleted && remoteChanged) {
        // Edited elsewhere after this computer last saw it: the newer edit brings it back.
        actions.push({ kind: 'create', syncId })
      } else if (there && !there.deleted) {
        actions.push({ kind: 'upload-delete', botId, syncId })
      } else {
        actions.push({ kind: 'forget', botId, syncId })
      }
      continue
    }
    const localChanged = here.hash !== link.hash
    if (!there) {
      actions.push({ kind: 'upload', botId, syncId })
    } else if (there.deleted) {
      // A change made here after the delete keeps it; otherwise it goes everywhere.
      actions.push(
        localChanged ? { kind: 'upload', botId, syncId } : { kind: 'delete-local', botId, syncId }
      )
    } else if (remoteChanged || localChanged) {
      if (there.hash === here.hash) {
        actions.push({ kind: 'relink', botId, syncId, updatedAt: there.updatedAt })
      } else if (localChanged) {
        // Both changed since they last agreed: the edit seen on this computer now wins.
        actions.push({ kind: 'upload', botId, syncId })
      } else {
        actions.push({ kind: 'apply', botId, syncId })
      }
    }
  }

  for (const there of remote) {
    if (!linkedSyncIds.has(there.syncId) && !there.deleted) {
      actions.push({ kind: 'create', syncId: there.syncId })
    }
  }
  for (const here of local) {
    if (!linkedBots.has(here.botId)) {
      actions.push({ kind: 'publish', botId: here.botId })
    }
  }
  return actions
}
