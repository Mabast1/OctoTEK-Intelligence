// Reads the calendar file (RFC 5545) inside a meeting invite: who sent it, when it is, the meeting
// link, whether it repeats, and whether it was cancelled. Times come out as UTC instants.
import { findMeetingLink, type MeetingLink } from './meeting-links'
import { ianaZone, utcToZoned, zonedToUtc, type WallTime } from './time-zones'

export type Person = { email: string; name?: string }
export type Attendee = Person & { status?: string }

export type Recurrence = {
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  interval: number
  count?: number
  until?: number
  byDay?: { weekday: number; ordinal?: number }[]
  byMonthDay?: number[]
  byMonth?: number[]
}

export type InviteEvent = {
  uid: string
  sequence: number
  summary: string
  start: number
  durationMs: number
  allDay: boolean
  organizer?: Person
  attendees: Attendee[]
  cancelled: boolean
  link: MeetingLink | null
  /** The occurrence this event replaces, when it is one changed date of a repeating meeting. */
  recurrenceId?: number
  recurrence?: Recurrence
  /** The zone the times were written in, so repeats keep their wall-clock time across DST. */
  zone: string
  exdates: number[]
}

export type CalendarInvite = { method: string; events: InviteEvent[] }

type Line = { name: string; params: Record<string, string>; value: string }

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

function readLines(text: string): Line[] {
  const unfolded = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '')
  const lines: Line[] = []
  for (const raw of unfolded.split('\n')) {
    if (!raw.trim()) {
      continue
    }
    let quoted = false
    let colon = -1
    for (let index = 0; index < raw.length; index++) {
      const char = raw[index]
      if (char === '"') {
        quoted = !quoted
      } else if (char === ':' && !quoted) {
        colon = index
        break
      }
    }
    if (colon < 0) {
      continue
    }
    const [name = '', ...paramParts] = splitOutsideQuotes(raw.slice(0, colon), ';')
    const params: Record<string, string> = {}
    for (const part of paramParts) {
      const eq = part.indexOf('=')
      if (eq > 0) {
        params[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).replace(/^"|"$/g, '')
      }
    }
    lines.push({ name: name.toUpperCase(), params, value: raw.slice(colon + 1) })
  }
  return lines
}

function splitOutsideQuotes(text: string, separator: string): string[] {
  const parts: string[] = []
  let quoted = false
  let current = ''
  for (const char of text) {
    if (char === '"') {
      quoted = !quoted
    }
    if (char === separator && !quoted) {
      parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts
}

function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, char: string) =>
    char === 'n' || char === 'N' ? '\n' : char
  )
}

function person(line: Line): Attendee | undefined {
  const email = line.value
    .replace(/^mailto:/i, '')
    .trim()
    .toLowerCase()
  if (!email.includes('@')) {
    return undefined
  }
  const name = line.params.CN?.trim()
  return {
    email,
    ...(name ? { name } : {}),
    ...(line.params.PARTSTAT ? { status: line.params.PARTSTAT } : {})
  }
}

// A VTIMEZONE we can't name: its standard and daylight offsets and when each starts.
type ZoneRule = {
  offsetMin: number
  month?: number
  weekday?: number
  ordinal?: number
  hour: number
}
type CustomZone = { standard?: ZoneRule; daylight?: ZoneRule }

function parseOffset(value: string): number {
  const match = /^([+-])(\d{2})(\d{2})/.exec(value)
  if (!match) {
    return 0
  }
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
}

function nthWeekdayOfMonth(year: number, month: number, weekday: number, ordinal: number): number {
  if (ordinal > 0) {
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
    const day = 1 + ((weekday - first + 7) % 7) + (ordinal - 1) * 7
    return day <= daysInMonth(year, month) ? day : -1
  }
  const lastDay = daysInMonth(year, month)
  const last = new Date(Date.UTC(year, month - 1, lastDay)).getUTCDay()
  const day = lastDay - ((last - weekday + 7) % 7) + (ordinal + 1) * 7
  return day >= 1 ? day : -1
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function customZoneToUtc(zone: CustomZone, time: WallTime): number {
  const naive = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, time.second)
  const { standard, daylight } = zone
  if (!standard || !daylight || daylight.month === undefined || standard.month === undefined) {
    return naive - (standard ?? daylight)!.offsetMin * 60_000
  }
  const switchAt = (rule: ZoneRule) =>
    Date.UTC(
      time.year,
      rule.month! - 1,
      nthWeekdayOfMonth(time.year, rule.month!, rule.weekday ?? 0, rule.ordinal ?? 1),
      rule.hour
    )
  const dstStart = switchAt(daylight)
  const dstEnd = switchAt(standard)
  const inDst =
    dstStart < dstEnd ? naive >= dstStart && naive < dstEnd : naive >= dstStart || naive < dstEnd
  return naive - (inDst ? daylight : standard).offsetMin * 60_000
}

function readCustomZones(lines: Line[]): Map<string, CustomZone> {
  const zones = new Map<string, CustomZone>()
  let tzid: string | undefined
  let part: 'standard' | 'daylight' | undefined
  let rule: ZoneRule | undefined
  for (const line of lines) {
    if (line.name === 'BEGIN' && line.value === 'VTIMEZONE') {
      tzid = undefined
    } else if (line.name === 'TZID' && part === undefined) {
      tzid = line.value
      zones.set(tzid, {})
    } else if (line.name === 'BEGIN' && (line.value === 'STANDARD' || line.value === 'DAYLIGHT')) {
      part = line.value === 'STANDARD' ? 'standard' : 'daylight'
      rule = { offsetMin: 0, hour: 2 }
    } else if (part && rule && line.name === 'TZOFFSETTO') {
      rule.offsetMin = parseOffset(line.value)
    } else if (part && rule && line.name === 'DTSTART') {
      rule.hour = Number(line.value.slice(9, 11)) || 0
    } else if (part && rule && line.name === 'RRULE') {
      const fields = ruleFields(line.value)
      rule.month = fields.BYMONTH ? Number(fields.BYMONTH) : undefined
      const byDay = fields.BYDAY ? parseByDay(fields.BYDAY)[0] : undefined
      rule.weekday = byDay?.weekday
      rule.ordinal = byDay?.ordinal
    } else if (
      part &&
      rule &&
      line.name === 'END' &&
      (line.value === 'STANDARD' || line.value === 'DAYLIGHT')
    ) {
      if (tzid) {
        zones.get(tzid)![part] = rule
      }
      part = undefined
      rule = undefined
    }
  }
  return zones
}

function ruleFields(value: string): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const pair of value.split(';')) {
    const [key, val] = pair.split('=')
    if (key && val) {
      fields[key.toUpperCase()] = val
    }
  }
  return fields
}

function parseByDay(value: string): { weekday: number; ordinal?: number }[] {
  return value
    .split(',')
    .map((entry) => /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(entry.trim()))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({
      weekday: WEEKDAYS.indexOf(match[2]!),
      ...(match[1] ? { ordinal: Number(match[1]) } : {})
    }))
}

type TimeReader = (line: Line) => { utc: number; allDay: boolean; zone: string } | null

function timeReader(zones: Map<string, CustomZone>, defaultZone: string): TimeReader {
  return (line) => {
    const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(line.value.trim())
    if (!match) {
      return null
    }
    const wall: WallTime = {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
      hour: Number(match[4] ?? 0),
      minute: Number(match[5] ?? 0),
      second: Number(match[6] ?? 0)
    }
    const allDay = match[4] === undefined
    if (match[7] === 'Z') {
      return {
        utc: Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second),
        allDay,
        zone: 'UTC'
      }
    }
    const tzid = line.params.TZID
    const iana = ianaZone(tzid)
    if (iana) {
      return { utc: zonedToUtc(wall, iana), allDay, zone: iana }
    }
    const custom = tzid ? zones.get(tzid) : undefined
    if (custom && (custom.standard || custom.daylight)) {
      return { utc: customZoneToUtc(custom, wall), allDay, zone: defaultZone }
    }
    return { utc: zonedToUtc(wall, defaultZone), allDay, zone: defaultZone }
  }
}

function parseDuration(value: string): number {
  const match = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(
    value.trim()
  )
  if (!match) {
    return 0
  }
  const [, sign, w, d, h, m, s] = match
  const ms =
    ((Number(w ?? 0) * 7 + Number(d ?? 0)) * 86_400 +
      Number(h ?? 0) * 3600 +
      Number(m ?? 0) * 60 +
      Number(s ?? 0)) *
    1000
  return sign === '-' ? -ms : ms
}

/**
 * Every event in a calendar file. `defaultZone` is used for times written without a zone
 * (floating times), which is the invite owner's own zone.
 */
export function parseCalendar(text: string, defaultZone = 'UTC'): CalendarInvite {
  const lines = readLines(text)
  const zones = readCustomZones(lines)
  const readTime = timeReader(zones, ianaZone(defaultZone) ?? 'UTC')
  let method = 'PUBLISH'
  const events: InviteEvent[] = []
  let current: Line[] | null = null
  let depth = 0
  for (const line of lines) {
    if (line.name === 'METHOD' && current === null) {
      method = line.value.trim().toUpperCase()
    } else if (line.name === 'BEGIN' && line.value === 'VEVENT') {
      current = []
      depth = 0
    } else if (current && line.name === 'BEGIN') {
      depth++
    } else if (current && line.name === 'END' && line.value === 'VEVENT') {
      const event = readEvent(current, readTime, method)
      if (event) {
        events.push(event)
      }
      current = null
    } else if (current && line.name === 'END') {
      depth--
    } else if (current && depth === 0) {
      current.push(line)
    }
  }
  return { method, events }
}

function readEvent(lines: Line[], readTime: TimeReader, method: string): InviteEvent | null {
  const first = (name: string) => lines.find((line) => line.name === name)
  const uid = first('UID')?.value.trim()
  const startLine = first('DTSTART')
  const start = startLine ? readTime(startLine) : null
  if (!uid || !start) {
    return null
  }
  const endLine = first('DTEND')
  const end = endLine ? readTime(endLine) : null
  const durationLine = first('DURATION')
  const durationMs = end
    ? end.utc - start.utc
    : durationLine
      ? parseDuration(durationLine.value)
      : start.allDay
        ? 86_400_000
        : 3_600_000
  const description = unescapeText(first('DESCRIPTION')?.value ?? '')
  const location = unescapeText(first('LOCATION')?.value ?? '')
  const conference =
    first('X-GOOGLE-CONFERENCE')?.value ??
    first('X-MICROSOFT-SKYPETEAMSMEETINGURL')?.value ??
    first('X-MICROSOFT-ONLINEMEETINGCONFLINK')?.value ??
    first('URL')?.value
  const link =
    findMeetingLink(conference) ??
    findMeetingLink(location) ??
    findMeetingLink(
      lines
        .filter((line) => line.name === 'X-ALT-DESC')
        .map((line) => line.value)
        .join('\n')
    ) ??
    findMeetingLink(description)
  const organizerLine = first('ORGANIZER')
  const organizer = organizerLine ? person(organizerLine) : undefined
  const attendees = lines
    .filter((line) => line.name === 'ATTENDEE')
    .map(person)
    .filter((attendee): attendee is Attendee => attendee !== undefined)
  const rule = first('RRULE')
  const recurrenceIdLine = first('RECURRENCE-ID')
  const exdates = lines
    .filter((line) => line.name === 'EXDATE')
    .flatMap((line) => line.value.split(',').map((value) => readTime({ ...line, value })?.utc))
    .filter((value): value is number => typeof value === 'number')
  const status = first('STATUS')?.value.trim().toUpperCase()
  return {
    uid,
    sequence: Number(first('SEQUENCE')?.value ?? 0) || 0,
    summary: unescapeText(first('SUMMARY')?.value ?? '').trim() || 'Meeting',
    start: start.utc,
    durationMs: Math.max(0, durationMs),
    allDay: start.allDay,
    ...(organizer
      ? {
          organizer: { email: organizer.email, ...(organizer.name ? { name: organizer.name } : {}) }
        }
      : {}),
    attendees,
    cancelled: method === 'CANCEL' || status === 'CANCELLED',
    link,
    ...(recurrenceIdLine ? { recurrenceId: readTime(recurrenceIdLine)?.utc } : {}),
    ...(rule ? { recurrence: readRule(rule.value, readTime, rule) } : {}),
    zone: start.zone,
    exdates
  }
}

function readRule(value: string, readTime: TimeReader, line: Line): Recurrence | undefined {
  const fields = ruleFields(value)
  const freq = fields.FREQ as Recurrence['freq']
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) {
    return undefined
  }
  const until = fields.UNTIL
    ? readTime({ ...line, value: fields.UNTIL, params: {} })?.utc
    : undefined
  return {
    freq,
    interval: Math.max(1, Number(fields.INTERVAL ?? 1) || 1),
    ...(fields.COUNT ? { count: Number(fields.COUNT) } : {}),
    ...(until !== undefined ? { until } : {}),
    ...(fields.BYDAY ? { byDay: parseByDay(fields.BYDAY) } : {}),
    ...(fields.BYMONTHDAY ? { byMonthDay: fields.BYMONTHDAY.split(',').map(Number) } : {}),
    ...(fields.BYMONTH ? { byMonth: fields.BYMONTH.split(',').map(Number) } : {})
  }
}

const MAX_STEPS = 5000

/** Starts of an event's occurrences within [from, to), in order, skipping cancelled dates. */
export function occurrences(event: InviteEvent, from: number, to: number): number[] {
  const { recurrence } = event
  if (!recurrence) {
    return event.start >= from && event.start < to ? [event.start] : []
  }
  const zone = event.zone
  const first = utcToZoned(event.start, zone)
  const excluded = new Set(event.exdates)
  const found: number[] = []
  let emitted = 0
  const emit = (wall: WallTime): boolean => {
    const at = zonedToUtc(wall, zone)
    if (at < event.start) {
      return true
    }
    if ((recurrence.until !== undefined && at > recurrence.until) || at >= to) {
      return false
    }
    emitted++
    if (recurrence.count !== undefined && emitted > recurrence.count) {
      return false
    }
    if (at >= from && !excluded.has(at)) {
      found.push(at)
    }
    return true
  }
  const clock = { hour: first.hour, minute: first.minute, second: first.second }
  for (let step = 0; step < MAX_STEPS; step++) {
    const candidates = periodDays(recurrence, first, step)
    if (candidates === null) {
      break
    }
    for (const day of candidates) {
      if (!emit({ ...day, ...clock })) {
        return found
      }
    }
  }
  return found
}

type Day = { year: number; month: number; day: number }

function addDays(day: Day, count: number): Day {
  const date = new Date(Date.UTC(day.year, day.month - 1, day.day + count))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

function weekdayOf(day: Day): number {
  return new Date(Date.UTC(day.year, day.month - 1, day.day)).getUTCDay()
}

// The days one period (step) of the rule covers, in order; null once past any sane range.
function periodDays(rule: Recurrence, first: WallTime, step: number): Day[] | null {
  const start: Day = { year: first.year, month: first.month, day: first.day }
  if (rule.freq === 'DAILY') {
    const day = addDays(start, step * rule.interval)
    return day.year > first.year + 50 ? null : [day]
  }
  if (rule.freq === 'WEEKLY') {
    const weekStart = addDays(start, step * 7 * rule.interval - weekdayOf(start))
    if (weekStart.year > first.year + 50) {
      return null
    }
    const days = rule.byDay?.length ? rule.byDay.map((entry) => entry.weekday) : [weekdayOf(start)]
    return [...new Set(days)].sort((a, b) => a - b).map((weekday) => addDays(weekStart, weekday))
  }
  const monthIndex =
    first.month - 1 + step * (rule.freq === 'MONTHLY' ? rule.interval : 12 * rule.interval)
  const year = first.year + Math.floor(monthIndex / 12)
  const month = (monthIndex % 12) + 1
  if (year > first.year + 50) {
    return null
  }
  if (rule.freq === 'YEARLY' && rule.byMonth?.length && !rule.byMonth.includes(month)) {
    return []
  }
  const days: number[] = []
  if (rule.byDay?.length) {
    for (const entry of rule.byDay) {
      if (entry.ordinal !== undefined) {
        days.push(nthWeekdayOfMonth(year, month, entry.weekday, entry.ordinal))
      } else {
        for (let day = 1; day <= daysInMonth(year, month); day++) {
          if (new Date(Date.UTC(year, month - 1, day)).getUTCDay() === entry.weekday) {
            days.push(day)
          }
        }
      }
    }
  } else if (rule.byMonthDay?.length) {
    for (const value of rule.byMonthDay) {
      days.push(value > 0 ? value : daysInMonth(year, month) + value + 1)
    }
  } else {
    days.push(first.day)
  }
  return [...new Set(days)]
    .filter((day) => day >= 1 && day <= daysInMonth(year, month))
    .sort((a, b) => a - b)
    .map((day) => ({ year, month, day }))
}
