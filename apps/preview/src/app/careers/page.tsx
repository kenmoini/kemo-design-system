import type { Metadata } from 'next'
import { CareersListDemo } from '@/components/careers/careers-demo'

export const metadata: Metadata = { title: 'Careers' }

export default function CareersRoute() {
  return <CareersListDemo />
}
