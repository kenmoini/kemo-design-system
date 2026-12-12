import type { DeploymentTab } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { DeploymentDetailDemo } from '@/components/deployments/deployment-detail-demo'
import { deployments } from '@/lib/mock-deployments'

interface DeploymentRouteProps {
  params: Promise<{ cluster: string; namespace: string; name: string; tab?: string[] }>
}

/** The tabs and the URL segment of each; the Overview is the bare URL. */
const TABS: { id: DeploymentTab; segment?: string; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'yaml', segment: 'yaml', label: 'YAML' },
  { id: 'events', segment: 'events', label: 'Events' },
]

export function generateStaticParams() {
  return deployments.flatMap(({ cluster, resource: { metadata } }) =>
    TABS.map(({ segment }) => ({
      cluster,
      namespace: metadata.namespace,
      name: metadata.name,
      tab: segment ? [segment] : [],
    })),
  )
}

// Only the seeded Deployments have pages here: Next answers 404 for every other path (an unknown
// cluster, namespace, name or tab, anything below a tab), so a Deployment created in the visit
// opens on /deployments/created instead.
export const dynamicParams = false

/** The tab a URL names. Every path that reaches the route was listed by `generateStaticParams`. */
async function resolve(params: DeploymentRouteProps['params']) {
  const { cluster, namespace, name, tab = [] } = await params
  const match = TABS.find(({ segment }) => segment === tab[0])
  if (!match) notFound() // Narrows the type; no listed path gets here.
  return { cluster, namespace, name, tab: match }
}

export async function generateMetadata({ params }: DeploymentRouteProps): Promise<Metadata> {
  const { name, tab } = await resolve(params)
  return { title: `${name} · ${tab.label}` }
}

export default async function DeploymentRoute({ params }: DeploymentRouteProps) {
  const { cluster, namespace, name, tab } = await resolve(params)
  return <DeploymentDetailDemo cluster={cluster} namespace={namespace} name={name} tab={tab.id} />
}
