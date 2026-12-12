import type { DeploymentTab } from '@kenmoini/ui'
import { deployments } from '@/lib/mock-deployments'

const seededIds = new Set(
  deployments.map(
    ({ cluster, resource: { metadata } }) => `${cluster}/${metadata.namespace}/${metadata.name}`,
  ),
)

/**
 * A Deployment's page, by its key `{cluster}/{namespace}/{name}`. A seeded Deployment has its own
 * prerendered pages (the Overview is the bare URL); one created in the visit has none (a static
 * host can't make them), so it opens on the one placeholder page that reads its key and tab from
 * the query.
 */
export function deploymentHref(id: string, tab: DeploymentTab = 'overview') {
  if (seededIds.has(id)) return `/deployments/${id}${tab === 'overview' ? '' : `/${tab}`}`
  // Cluster and namespace never hold a slash; what follows them is the name, whole.
  const [cluster = '', namespace = '', ...rest] = id.split('/')
  const name = rest.join('/')
  const query = new URLSearchParams({ cluster, namespace, name })
  if (tab !== 'overview') query.set('tab', tab)
  return `/deployments/created?${query}`
}
