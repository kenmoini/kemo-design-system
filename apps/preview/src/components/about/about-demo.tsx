'use client'
import { AboutPage } from '@kenmoini/ui'
import { aboutContent } from '@/lib/mock-about'
import { useSiteChrome } from '@/lib/site-chrome'

/**
 * The company About page in the preview's site chrome. "See open roles" leads to the Careers
 * openings page, "Contact us" to the Contact page.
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
