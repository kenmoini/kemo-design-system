import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CareersJobDemo } from '@/components/careers/careers-demo'
import { careersJobs } from '@/lib/mock-careers'

interface CareersJobRouteProps {
  params: Promise<{ job: string }>
}

// Only the mock roles have a page: any other slug is a 404 answered by the server.
export const dynamicParams = false

export function generateStaticParams() {
  return careersJobs.map((job) => ({ job: job.slug }))
}

/** The role a URL names; an unknown one is a 404. */
async function resolveJob(params: CareersJobRouteProps['params']) {
  const { job: slug } = await params
  const job = careersJobs.find((candidate) => candidate.slug === slug)
  if (!job) notFound()
  return job
}

export async function generateMetadata({ params }: CareersJobRouteProps): Promise<Metadata> {
  return { title: (await resolveJob(params)).title }
}

export default async function CareersJobRoute({ params }: CareersJobRouteProps) {
  return <CareersJobDemo slug={(await resolveJob(params)).slug} />
}
