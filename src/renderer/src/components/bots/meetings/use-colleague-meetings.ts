// A colleague's meetings as its Meetings tab shows them: the list, live updates while the tab is
// open, and the transcript of any call in progress.
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  applyTranscriptLine,
  isLiveMeeting,
  type ColleagueMeetingsStatus,
  type MeetingLiveEvent,
  type MeetingNoticed,
  type MeetingSummary,
  type TranscriptLine
} from '../../../../../shared/octotek/meetings'
import type { StageLiveState } from '../../../../../shared/octotek/meeting-demos'

export type LiveTranscript = {
  lines: TranscriptLine[]
  partial: { speaker: string; text: string } | null
  speaking: string[]
  /** What the colleague itself is doing out loud. */
  voice: 'thinking' | 'checking' | 'speaking' | 'idle'
  /** Who has joined, newer than the meeting's own list; null until someone joins. */
  people: string[] | null
  /** Decisions, actions and questions the colleague noticed so far. */
  noticed: MeetingNoticed | null
  /** The screen this colleague shares in the call; null until it changes. */
  stage: StageLiveState | null
}

const EMPTY_LIVE: LiveTranscript = {
  lines: [],
  partial: null,
  speaking: [],
  voice: 'idle',
  people: null,
  noticed: null,
  stage: null
}

function upsert(list: MeetingSummary[], meeting: MeetingSummary): MeetingSummary[] {
  const index = list.findIndex((entry) => entry.id === meeting.id)
  if (index === -1) {
    return [meeting, ...list]
  }
  return [...list.slice(0, index), meeting, ...list.slice(index + 1)]
}

export function useColleagueMeetings(botId: string): {
  status: ColleagueMeetingsStatus | null
  live: Record<string, LiveTranscript>
  reload: () => Promise<void>
  replaceMeeting: (meeting: MeetingSummary) => void
  dropMeeting: (meetingId: string) => void
  setStatus: (status: ColleagueMeetingsStatus) => void
} {
  const [status, setStatus] = useState<ColleagueMeetingsStatus | null>(null)
  const [live, setLive] = useState<Record<string, LiveTranscript>>({})
  const loadedTranscripts = useRef(new Set<string>())

  const reload = useCallback(
    () =>
      window.api.orcaProfiles
        .meetingsStatus(botId)
        .then(setStatus)
        .catch(() => setStatus({ available: false, reason: 'unavailable' })),
    [botId]
  )

  const replaceMeeting = useCallback((meeting: MeetingSummary) => {
    setStatus((current) =>
      current?.available ? { ...current, meetings: upsert(current.meetings, meeting) } : current
    )
  }, [])

  const dropMeeting = useCallback((meetingId: string) => {
    setStatus((current) =>
      current?.available
        ? { ...current, meetings: current.meetings.filter((entry) => entry.id !== meetingId) }
        : current
    )
  }, [])

  useEffect(() => {
    void reload()
    const api = window.api.orcaProfiles
    void api.watchMeetings(true)
    const off = api.onMeetingEvent((event: MeetingLiveEvent) => {
      if (event.type === 'meeting') {
        if (event.meeting.colleagues.some((entry) => entry.botId === botId)) {
          replaceMeeting(event.meeting)
        }
        return
      }
      setLive((current) => {
        const entry = current[event.meetingId] ?? EMPTY_LIVE
        switch (event.type) {
          case 'line':
            return {
              ...current,
              [event.meetingId]: {
                ...entry,
                lines: applyTranscriptLine(entry.lines, event.line),
                partial: null
              }
            }
          case 'partial':
            return {
              ...current,
              [event.meetingId]: { ...entry, partial: { speaker: event.speaker, text: event.text } }
            }
          case 'speaking': {
            const others = entry.speaking.filter((name) => name !== event.speaker)
            return {
              ...current,
              [event.meetingId]: {
                ...entry,
                speaking: event.speaking ? [...others, event.speaker] : others
              }
            }
          }
          case 'people':
            return { ...current, [event.meetingId]: { ...entry, people: event.people } }
          case 'voice':
            return event.botId === botId
              ? { ...current, [event.meetingId]: { ...entry, voice: event.state } }
              : current
          case 'hush':
            return event.botId === botId
              ? { ...current, [event.meetingId]: { ...entry, voice: 'idle' } }
              : current
          case 'noticed':
            return { ...current, [event.meetingId]: { ...entry, noticed: event.noticed } }
          case 'stage':
            return event.botId === botId
              ? { ...current, [event.meetingId]: { ...entry, stage: event.stage } }
              : current
        }
      })
    })
    return () => {
      off()
      void api.watchMeetings(false)
    }
  }, [botId, reload, replaceMeeting])

  // A call already running when the tab opened: its transcript so far, then live lines on top.
  useEffect(() => {
    if (!status?.available) {
      return
    }
    for (const meeting of status.meetings) {
      if (!isLiveMeeting(meeting.state) || loadedTranscripts.current.has(meeting.id)) {
        continue
      }
      loadedTranscripts.current.add(meeting.id)
      void window.api.orcaProfiles.meetingDetail(meeting.id).then((answer) => {
        if (!answer.ok) {
          return
        }
        setLive((current) => {
          const entry = current[meeting.id] ?? EMPTY_LIVE
          const lines = answer.value.transcript.reduce(applyTranscriptLine, entry.lines)
          const noticed = entry.noticed ?? answer.value.noticed ?? null
          return { ...current, [meeting.id]: { ...entry, lines, noticed } }
        })
      })
    }
  }, [status])

  return { status, live, reload, replaceMeeting, dropMeeting, setStatus }
}
