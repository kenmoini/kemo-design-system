const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  weekday: 'short',
})

function partsOf(iso: string): Partial<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const part of dateParts.formatToParts(new Date(iso))) {
    if (part.type !== 'literal')
      out[part.type] = part.value.replace(/[.,]/g, '').replace(/^Sept$/, 'Sep')
  }
  return out
}

export function formatDate(iso: string): string {
  const p = partsOf(iso)
  return `${p.day} ${p.month} ${p.year}`
}

export function formatShortDate(iso: string): string {
  const p = partsOf(iso)
  return `${p.day} ${p.month}`
}

export function formatDay(iso: string): { day: string; weekday: string } {
  const p = partsOf(iso)
  return { day: p.day ?? '', weekday: p.weekday ?? '' }
}
