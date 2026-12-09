import { componentGroups } from './component-groups'

export interface PanelRoute {
  href: string
  label: string
}

export interface PanelSection {
  title: string
  routes: PanelRoute[]
}

/** The preview panel's route sections, in the order the panel lists them. */
export const panelSections: PanelSection[] = [
  {
    title: 'Pages',
    routes: [
      { href: '/', label: 'Home' },
      { href: '/dashboard', label: 'Dashboard' },
      { href: '/deployments', label: 'Deployments' },
      { href: '/access', label: 'Access' },
      { href: '/settings', label: 'Settings' },
      { href: '/faq', label: 'FAQ' },
      { href: '/about', label: 'About' },
      { href: '/contact/side-by-side', label: 'Contact: side by side' },
      { href: '/contact/self-service', label: 'Contact: self-service first' },
      { href: '/careers', label: 'Careers: open roles' },
      { href: '/careers/senior-platform-engineer', label: 'Careers: a role' },
      { href: '/blank', label: 'Blank page' },
      { href: '/blank/fill', label: 'Blank page: full height' },
      { href: '/blank/site', label: 'Standalone blank page' },
      { href: '/blank/site-fill', label: 'Standalone blank page: full height' },
      { href: '/login', label: 'Sign in' },
      { href: '/register', label: 'Create your account' },
      { href: '/forgot-password', label: 'Reset your password' },
      { href: '/complete-profile', label: 'Complete your profile' },
    ],
  },
  {
    title: 'Blog',
    routes: [
      { href: '/blog/editorial-list', label: 'Editorial list' },
      { href: '/blog/editorial-list/cold-start-62', label: 'Editorial list: post' },
      { href: '/blog/magazine-grid', label: 'Magazine grid' },
      { href: '/blog/magazine-grid/cold-start-62', label: 'Magazine grid: post' },
      { href: '/blog/journal-rail', label: 'Journal with a rail' },
      { href: '/blog/journal-rail/cold-start-62', label: 'Journal with a rail: post' },
    ],
  },
  {
    title: 'Forum',
    routes: [
      { href: '/forum/boards', label: 'Boards' },
      { href: '/forum/boards/c/kemo-console', label: 'Boards: category' },
      { href: '/forum/boards/t/schema-browser-crd', label: 'Boards: topic' },
      { href: '/forum/discussions', label: 'Discussions feed' },
      { href: '/forum/discussions/c/kemo-console', label: 'Discussions feed: category' },
      { href: '/forum/discussions/t/schema-browser-crd', label: 'Discussions feed: topic' },
      { href: '/forum/qa', label: 'Q&A desk' },
      { href: '/forum/qa/c/kemo-console', label: 'Q&A desk: category' },
      { href: '/forum/qa/t/schema-browser-crd', label: 'Q&A desk: topic' },
    ],
  },
  {
    title: 'Status pages',
    routes: [
      { href: '/maintenance', label: 'Maintenance' },
      { href: '/errors/401', label: '401 Unauthorized' },
      { href: '/errors/403', label: '403 Forbidden' },
      { href: '/errors/404', label: '404 Not found' },
      { href: '/errors/500', label: '500 Server error' },
      { href: '/errors/503', label: '503 Unavailable' },
    ],
  },
  {
    title: 'Components',
    routes: componentGroups.map((group) => ({
      href: '/components/' + group.id,
      label: group.title,
    })),
  },
]
