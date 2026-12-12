import { type ContactVariant, contactVariants } from '@kenmoini/ui'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ContactDemo } from '@/components/contact/contact-demo'

interface ContactVariantRouteProps {
  params: Promise<{ variant: string }>
}

export function generateStaticParams() {
  return Object.keys(contactVariants).map((variant) => ({ variant }))
}

/** The layout a URL names; an unknown one is a 404. */
async function resolveVariant(params: ContactVariantRouteProps['params']) {
  const { variant } = await params
  if (!Object.hasOwn(contactVariants, variant)) notFound()
  return variant as ContactVariant
}

export async function generateMetadata({ params }: ContactVariantRouteProps): Promise<Metadata> {
  const variant = await resolveVariant(params)
  return { title: `Contact · ${contactVariants[variant].title}` }
}

export default async function ContactVariantRoute({ params }: ContactVariantRouteProps) {
  return <ContactDemo variant={await resolveVariant(params)} />
}
