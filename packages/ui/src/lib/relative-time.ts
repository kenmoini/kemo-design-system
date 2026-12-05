import { formatDate } from './format-date'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export function relativeTime(iso: string, now: string): string {
  const delta = Date.parse(now) - Date.parse(iso)
  if (delta < MINUTE) return 'just now'
  if (delta < HOUR) return `${Math.floor(delta / MINUTE)} min ago`
  if (delta < DAY) return `${Math.floor(delta / HOUR)} h ago`
  if (delta < 2 * DAY) return 'yesterday'
  if (delta < 30 * DAY) return `${Math.floor(delta / DAY)} days ago`
  return formatDate(iso)
}

export function absoluteTime(iso: string): string {
  const d = new Date(iso)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `${formatDate(iso)}, ${hh}:${mm} UTC`
}
