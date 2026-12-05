import type { Metadata } from 'next'
import { DeploymentCreatedDemo } from '@/components/deployments/deployment-detail-demo'

// The one page every Deployment created during a visit opens on: a static host has no page for a
// name it didn't build, so the cluster, namespace, name and tab come in the query and the browser
// finds the Deployment in its state.
export const metadata: Metadata = { title: 'Deployment' }

export default function DeploymentCreatedRoute() {
  return <DeploymentCreatedDemo />
}
