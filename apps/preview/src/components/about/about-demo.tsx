'use client'
import { AboutPage } from '@kemo/ui'
import { aboutContent } from '@/lib/mock-about'
import { useSiteChrome } from '@/lib/site-chrome'

/**
 * The company About page in the preview's site chrome. Careers does not exist yet, so "See open
 * roles" reaches the 404 page until that family lands.
 */
export function AboutDemo() {
  const chrome = useSiteChrome()
  return (
    <AboutPage
      chrome={chrome}
      content={aboutContent}
      careersHref="/careers"
      contactHref="/contact"
    />
  )
}
