import type { Metadata } from 'next'
import { BlankDemo } from '@/components/console/blank-demo'

export const metadata: Metadata = { title: 'Blank page: full height' }

export default function BlankFillRoute() {
  return <BlankDemo content="fill" />
}
