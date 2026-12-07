import type { Metadata } from 'next'
import { AboutDemo } from '@/components/about/about-demo'

export const metadata: Metadata = { title: 'About' }

export default function AboutRoute() {
  return <AboutDemo />
}
