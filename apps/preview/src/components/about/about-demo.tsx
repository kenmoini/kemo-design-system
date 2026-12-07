'use client'
import { AboutPage } from '@kemo/ui'
import { aboutContent } from '@/lib/mock-about'
import { useSiteChrome } from '@/lib/site-chrome'

/**
 * The company About page in the preview's site chrome. Careers and Contact do not exist yet, so
 * their buttons reach the 404 page until those families land.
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
