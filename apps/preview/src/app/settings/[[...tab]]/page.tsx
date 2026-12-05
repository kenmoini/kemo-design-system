import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SettingsDemo } from '@/components/settings/settings-demo'
import { settingsTabs } from '@/lib/mock-settings'

interface SettingsRouteProps {
  params: Promise<{ tab?: string[] }>
}

export function generateStaticParams() {
  return [{ tab: [] }, ...settingsTabs.map((t) => ({ tab: [t.id] }))]
}

/** The tab a URL names: none is Profile; an unknown tab, or anything below one, is a 404. */
async function resolveTab(params: SettingsRouteProps['params']) {
  const { tab } = await params
  const id = tab?.[0] ?? 'profile'
  const match = settingsTabs.find((t) => t.id === id)
  if (!match || (tab?.length ?? 0) > 1) notFound()
  return match
}

export async function generateMetadata({ params }: SettingsRouteProps): Promise<Metadata> {
  const { label } = await resolveTab(params)
  return { title: `Settings · ${label}` }
}

export default async function SettingsRoute({ params }: SettingsRouteProps) {
  const { id } = await resolveTab(params)
  return <SettingsDemo tab={id} />
}
