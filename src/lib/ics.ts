/**
 * Pure RFC 5545 `.ics` calendar generator and browser download helpers.
 * Runs 100% locally in the browser with zero dependencies.
 */

export type IcsEvent = {
  uid: string
  summary: string
  description?: string
  location?: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM (24h). If omitted, emits an all-day event. */
  startTime?: string
  /** Duration in minutes (default 30) when startTime is provided. */
  durationMinutes?: number
  /** Optional reminder minutes before start */
  alarmMinutesBefore?: number
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatDateCompact(isoDate: string): string {
  return isoDate.replace(/-/g, '')
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`
}

function formatLocalDateTime(isoDate: string, hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  return `${formatDateCompact(isoDate)}T${pad2(h ?? 0)}${pad2(m ?? 0)}00`
}

function addMinutesTime(isoDate: string, hhmm: string, mins: number): string {
  const [y, mo, d] = isoDate.split('-').map(Number)
  const [h, m] = hhmm.split(':').map(Number)
  const dt = new Date(Date.UTC(y, mo - 1, d, h ?? 0, (m ?? 0) + mins, 0))
  return `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}00`
}

export function buildIcsCalendar(calendarName: string, events: IcsEvent[]): string {
  const now = new Date()
  const dtstamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Waqf Toolkit//Local Browser Export//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ]

  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${escapeIcsText(ev.uid)}@waqf-toolkit.local`)
    lines.push(`DTSTAMP:${dtstamp}`)
    if (ev.startTime) {
      lines.push(`DTSTART:${formatLocalDateTime(ev.date, ev.startTime)}`)
      lines.push(
        `DTEND:${addMinutesTime(ev.date, ev.startTime, ev.durationMinutes ?? 30)}`,
      )
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatDateCompact(ev.date)}`)
      lines.push(`DTEND;VALUE=DATE:${formatDateCompact(addDaysIso(ev.date, 1))}`)
    }
    lines.push(`SUMMARY:${escapeIcsText(ev.summary)}`)
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`)
    }
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`)
    }
    if (ev.alarmMinutesBefore && ev.alarmMinutesBefore > 0) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(`DESCRIPTION:${escapeIcsText(ev.summary)}`)
      lines.push(`TRIGGER:-PT${ev.alarmMinutesBefore}M`)
      lines.push('END:VALARM')
    }
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
