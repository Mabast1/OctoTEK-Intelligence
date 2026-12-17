// The live socket to the meetings service while any Meetings tab is open.
import type { MeetingLiveEvent } from '../../../shared/octotek/meetings'
import { broadcast, freshToken, meetings } from './meetings-session'
import { sweepNotesSoon } from './meetings-notes'

const LIVE_PING_MS = 30_000
let watchers = 0
let socket: WebSocket | null = null
let socketTimer: ReturnType<typeof setTimeout> | null = null
let reconnectDelay = 2_000

/** A window opened (true) or closed (false) a Meetings tab; live updates flow while any is open. */
export function setMeetingsWatched(on: boolean): void {
  watchers = Math.max(0, watchers + (on ? 1 : -1))
  if (watchers > 0) {
    void openSocket().catch((error: unknown) =>
      console.warn('[pintella-meetings] live failed', error)
    )
  } else {
    closeSocket()
  }
}

// ---- live updates ------------------------------------------------------------------------------

function closeSocket(): void {
  if (socketTimer) {
    clearTimeout(socketTimer)
    socketTimer = null
  }
  const open = socket
  socket = null
  try {
    open?.close(1000)
  } catch {
    // Already closed.
  }
}

function ping(): void {
  socketTimer = setTimeout(() => {
    try {
      socket?.send('ping')
    } catch {
      // The close handler reconnects.
    }
    ping()
  }, LIVE_PING_MS)
  socketTimer.unref?.()
}

async function openSocket(): Promise<void> {
  if (socket || watchers === 0 || typeof WebSocket !== 'function') {
    return
  }
  const token = await freshToken()
  if (!token || watchers === 0 || socket) {
    return
  }
  const live = new WebSocket(meetings().liveUrl(token))
  socket = live
  live.addEventListener('open', () => {
    reconnectDelay = 2_000
    ping()
  })
  live.addEventListener('message', (message) => {
    if (typeof message.data !== 'string' || message.data === 'pong') {
      return
    }
    try {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: events come from our own service, signed in
      const event = JSON.parse(message.data) as MeetingLiveEvent
      broadcast(event)
      if (event.type === 'meeting' && event.meeting.state === 'ready') {
        sweepNotesSoon([event.meeting])
      }
    } catch {
      // Not ours.
    }
  })
  live.addEventListener('close', () => {
    if (socket !== live) {
      return
    }
    closeSocket()
    if (watchers > 0) {
      const timer = setTimeout(() => void openSocket(), reconnectDelay)
      timer.unref?.()
      reconnectDelay = Math.min(reconnectDelay * 2, 60_000)
    }
  })
}
