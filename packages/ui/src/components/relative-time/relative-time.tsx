import { absoluteTime, relativeTime } from '../../lib/relative-time'

export interface RelativeTimeProps {
  iso: string
  now: string
  prefix?: string
}

export function RelativeTime({ iso, now, prefix }: RelativeTimeProps) {
  return (
    <time dateTime={iso} title={absoluteTime(iso)}>
      {prefix ? `${prefix} ` : ''}
      {relativeTime(iso, now)}
    </time>
  )
}
