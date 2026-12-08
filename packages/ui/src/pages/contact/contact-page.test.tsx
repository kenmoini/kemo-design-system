import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { forwardRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { SiteChrome } from '../../layouts/site-layout'
import { ContactPage } from './contact-page'
import { contactVariants } from './content'
import { testChrome, testContact } from './test-content'
import type { ContactContent, ContactPageProps, ContactVariant } from './types'

function renderPage(
  variant: ContactVariant,
  extra: Partial<ContactPageProps> = {},
  content: ContactContent = testContact,
) {
  const onSubmit = vi.fn<ContactPageProps['onSubmit']>()
  const view = render(
    <ContactPage
      variant={variant}
      chrome={testChrome}
      content={content}
      onSubmit={onSubmit}
      {...extra}
    />,
  )
  return { onSubmit, ...view }
}

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
const without = (key: keyof ContactContent): ContactContent => {
  const { [key]: _omitted, ...rest } = testContact
  void _omitted
  return rest as ContactContent
}

describe('contactVariants', () => {
  it('names the two layouts', () => {
    expect(Object.keys(contactVariants)).toEqual(['side-by-side', 'self-service'])
    expect(contactVariants['side-by-side'].title).toBe('Side by side')
    expect(contactVariants['self-service'].title).toBe('Self-service first')
  })
})

describe('ContactPage side by side', () => {
  it('has one h1 and its h2s in order, in DOM order: heading, form, channels, hubs', () => {
    renderPage('side-by-side')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Talk to the people who build Kemo',
    )
    expect(h2s()).toEqual(['Or reach us directly', 'Where we are'])
    const h1 = screen.getByRole('heading', { level: 1 })
    const form = screen.getByRole('textbox', { name: 'Name' }).closest('form')!
    const channels = screen.getByRole('heading', { name: 'Or reach us directly' })
    const hubs = screen.getByRole('heading', { name: 'Where we are' })
    const follows = (a: Element, b: Element) =>
      (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    expect(follows(h1, form)).toBe(true)
    expect(follows(form, channels)).toBe(true)
    expect(follows(channels, hubs)).toBe(true)
  })

  it('draws the channels, hubs and note, and none of the self-service parts', () => {
    renderPage('side-by-side')
    const channels = screen.getByRole('heading', { name: 'Or reach us directly' }).parentElement!
      .parentElement!
    expect(within(channels).getAllByRole('listitem')).toHaveLength(2)
    expect(within(channels).getByText('Plans, pricing, procurement')).toBeVisible()
    const hubs = screen.getByRole('heading', { name: 'Where we are' }).parentElement!.parentElement!
    expect(within(hubs).getAllByRole('listitem')).toHaveLength(3)
    expect(within(hubs).getByText('Lisbon')).toBeVisible()
    expect(within(hubs).getAllByText('Mon to Fri')).toHaveLength(3)
    expect(within(hubs).getByText(/Rua do Alecrim/)).toBeVisible()
    expect(screen.queryByText('Ask the community')).not.toBeInTheDocument()
    expect(screen.queryByText('Still need us? Write to the team')).not.toBeInTheDocument()
    expect(screen.queryByText('Before you write')).not.toBeInTheDocument()
  })

  it('chooses the topic with a radio group', () => {
    renderPage('side-by-side')
    expect(screen.getByRole('radiogroup', { name: /What is it about/ })).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('from lg the grid gives the last spanned row the spare height, so the start column packs', () => {
    renderPage('side-by-side')
    const grid = screen.getByRole('textbox', { name: 'Name' }).closest('form')!.parentElement!
      .parentElement!
    expect(grid.className).toContain('lg:grid-tr_auto_auto_1fr')
    const card = grid.children[1]!
    expect(card.className).toContain('lg:grid-row-end_span_3')
    expect(card.className).toContain('lg:grid-c_2')
  })

  it('lists have role="list"', () => {
    renderPage('side-by-side')
    for (const list of document.querySelectorAll('main ul')) {
      expect(list).toHaveAttribute('role', 'list')
    }
  })
})

describe('ContactPage self-service', () => {
  it('has one h1 and its h2s in order', () => {
    renderPage('self-service')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(h2s()).toEqual(['Still need us? Write to the team', 'Before you write', 'Where we are'])
  })

  it('draws shortcuts, form heading, FAQ and the hubs, and no channels', () => {
    renderPage('self-service')
    expect(screen.getByText('A person reads every message.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Open the forum' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Do you offer a trial?' })).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
    expect(screen.queryByText('Or reach us directly')).not.toBeInTheDocument()
    expect(screen.queryByText('Plans, pricing, procurement')).not.toBeInTheDocument()
  })

  it('names the hubs strip with a hidden h2 and shows the note', () => {
    renderPage('self-service')
    const hubs = screen.getByRole('heading', { name: 'Where we are' })
    expect(hubs.className).toContain('sr_true')
    expect(within(hubs.parentElement!).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText(/Rua do Alecrim/)).toBeVisible()
  })

  it('has three shortcut cards in a list, icon optional', () => {
    renderPage('self-service')
    const first = screen.getByRole('link', { name: 'Open the forum' }).closest('li')!
    const list = first.closest('ul')!
    expect(list).toHaveAttribute('role', 'list')
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(first.querySelector('[aria-hidden="true"]')).toHaveTextContent('*')
  })

  it('chooses the topic with a select', () => {
    renderPage('self-service')
    expect(screen.getByRole('combobox', { name: /Topic/ })).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('lists have role="list"', () => {
    renderPage('self-service')
    for (const list of document.querySelectorAll('main ul')) {
      expect(list).toHaveAttribute('role', 'list')
    }
  })
})

describe('omitted sections', () => {
  it.each([
    ['side-by-side', 'channels', 'Or reach us directly'],
    ['side-by-side', 'hubs', 'Where we are'],
    ['self-service', 'formHeading', 'Still need us? Write to the team'],
    ['self-service', 'faq', 'Before you write'],
    ['self-service', 'hubs', 'Where we are'],
  ] as const)('%s without %s drops that section and its heading only', (variant, key, heading) => {
    const full = renderPage(variant)
    const before = h2s()
    full.unmount()
    renderPage(variant, {}, without(key))
    expect(h2s()).toEqual(before.filter((text) => text !== heading))
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument()
  })

  it('a shortcut card centres on the phone grid and stretches as a column from md', () => {
    renderPage('self-service')
    const card = screen.getByRole('link', { name: 'Open the forum' }).closest('li')!
    expect(card.className).toContain('ai_center')
    expect(card.className).toContain('md:ai_stretch')
    expect(card.className).toContain('md:d_flex')
    expect(card.className).toContain('flex-d_column')
    const description = within(card).getByText(/Other teams running Kemo/)
    expect(description.className).toContain('flex_1')
    expect(description.className).not.toContain('as_start')
  })

  it('the shortcut cards keep the same gap between them at every width', () => {
    renderPage('self-service')
    const list = screen.getByRole('link', { name: 'Open the forum' }).closest('ul')!
    expect(list).toHaveClass('gap_3')
    expect(list.className).not.toMatch(/(^|\s)(md:)?gap_2(\s|$)/)
  })

  it('empty shortcuts, FAQ and hubs lists leave their sections out, hub note included', () => {
    renderPage(
      'self-service',
      {},
      {
        ...testContact,
        shortcuts: [],
        faq: { title: 'Before you write', items: [] },
        hubs: { title: 'Where we are', items: [], note: 'Remote, with no office.' },
      },
    )
    expect(h2s()).toEqual(['Still need us? Write to the team'])
    expect(screen.queryByText('Remote, with no office.')).not.toBeInTheDocument()
    expect(screen.queryByText('Ask the community')).not.toBeInTheDocument()
    expect(document.querySelectorAll('main ul')).toHaveLength(0)
  })

  it('a hubs note goes with its section when hubs is omitted', () => {
    renderPage('side-by-side', {}, without('hubs'))
    expect(screen.queryByText(/Rua do Alecrim/)).not.toBeInTheDocument()
  })

  it('self-service without shortcuts draws no card list', () => {
    renderPage('self-service', {}, without('shortcuts'))
    expect(screen.queryByText('Ask the community')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open the forum' })).not.toBeInTheDocument()
    expect(h2s()).toHaveLength(3)
  })

  it('empty lists are omitted like absent ones', () => {
    renderPage(
      'side-by-side',
      {},
      {
        ...testContact,
        channels: { title: 'Or reach us directly', items: [] },
        hubs: { title: 'Where we are', items: [] },
      },
    )
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('omitting the eyebrow and lede keeps the h1', () => {
    renderPage('side-by-side', {}, { ...testContact, heading: { title: 'Hello' } })
    expect(screen.getByRole('heading', { level: 1, name: 'Hello' })).toBeVisible()
    expect(screen.queryByText('Contact', { selector: 'p' })).not.toBeInTheDocument()
  })
})

describe('links', () => {
  const Link = forwardRef<HTMLAnchorElement, React.ComponentProps<'a'> & { href: string }>(
    function Link(props, ref) {
      return <a ref={ref} data-host-link="" {...props} />
    },
  )
  const chrome: SiteChrome = { ...testChrome, linkComponent: Link }

  it('draws mailto:, tel: and http as plain anchors and paths through the link component', () => {
    const content: ContactContent = {
      ...testContact,
      channels: {
        title: 'Or reach us directly',
        items: [
          { label: 'A', action: { label: 'mail', href: 'mailto:a@kemo.example' } },
          { label: 'B', action: { label: 'phone', href: 'tel:+351000' } },
          { label: 'C', action: { label: 'web', href: 'https://kemo.example/x' } },
          { label: 'D', action: { label: 'path', href: '/community' } },
        ],
      },
    }
    renderPage('side-by-side', { chrome }, content)
    for (const name of ['mail', 'phone', 'web']) {
      expect(screen.getByRole('link', { name })).not.toHaveAttribute('data-host-link')
    }
    expect(screen.getByRole('link', { name: 'path' })).toHaveAttribute('data-host-link')
    expect(screen.getByRole('link', { name: 'path' })).toHaveAttribute('href', '/community')
    expect(screen.getByRole('link', { name: 'mail' })).toHaveAttribute(
      'href',
      'mailto:a@kemo.example',
    )
  })

  it('sends hash and relative hrefs through the link component, https as a plain anchor', () => {
    const content: ContactContent = {
      ...testContact,
      channels: {
        title: 'Or reach us directly',
        items: [
          { label: 'A', action: { label: 'hash', href: '#x' } },
          { label: 'B', action: { label: 'rel', href: 'http-docs' } },
          { label: 'C', action: { label: 'secure', href: 'https://kemo.example' } },
        ],
      },
    }
    renderPage('side-by-side', { chrome }, content)
    expect(screen.getByRole('link', { name: 'hash' })).toHaveAttribute('data-host-link')
    expect(screen.getByRole('link', { name: 'rel' })).toHaveAttribute('data-host-link')
    expect(screen.getByRole('link', { name: 'secure' })).not.toHaveAttribute('data-host-link')
  })

  it('does the same for the shortcut cards', () => {
    renderPage('self-service', { chrome })
    expect(screen.getByRole('link', { name: 'Open the forum' })).toHaveAttribute('data-host-link')
    expect(screen.getByRole('link', { name: 'Browse the answers' })).not.toHaveAttribute(
      'data-host-link',
    )
    expect(screen.getByRole('link', { name: 'security@kemo.example' })).not.toHaveAttribute(
      'data-host-link',
    )
  })
})

describe('the form landmark', () => {
  const nameBox = () => screen.getByRole('textbox', { name: 'Name' })

  it('side-by-side names the form "Contact form"', () => {
    renderPage('side-by-side')
    expect(screen.getByRole('form', { name: 'Contact form' })).toContainElement(nameBox())
  })

  it('self-service names the form by its heading', () => {
    renderPage('self-service')
    expect(screen.getByRole('form', { name: 'Still need us? Write to the team' })).toContainElement(
      nameBox(),
    )
    expect(screen.queryByRole('form', { name: 'Contact form' })).not.toBeInTheDocument()
  })

  it('self-service without a form heading names the form "Contact form"', () => {
    renderPage('self-service', {}, without('formHeading'))
    expect(screen.getByRole('form', { name: 'Contact form' })).toContainElement(nameBox())
  })

  it.each([
    ['side-by-side', testContact],
    ['self-service', without('formHeading')],
  ] as const)('%s takes the name from labels.form', (variant, content) => {
    renderPage(variant, { labels: { form: 'Write to Kemo' } }, content)
    expect(screen.getByRole('form', { name: 'Write to Kemo' })).toContainElement(nameBox())
  })
})

describe('the shell and the form', () => {
  it.each(['side-by-side', 'self-service'] as const)(
    '%s pins the header even when the chrome asks for another',
    (variant) => {
      const chrome = { ...testChrome, header: 'overlay' } as SiteChrome
      renderPage(variant, { chrome })
      expect(screen.getByRole('banner')).toHaveAttribute('data-header', 'sticky')
    },
  )

  it.each(['side-by-side', 'self-service'] as const)(
    '%s gives onSubmit, defaultTopic and labels to the form',
    async (variant) => {
      const user = userEvent.setup()
      const { onSubmit } = renderPage(variant, {
        defaultTopic: 'support',
        labels: { send: 'Deliver it' },
      })
      expect(screen.getByText('Support replies within four working hours.')).toBeVisible()
      await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Priya Shah')
      await user.type(
        screen.getByRole('textbox', { name: 'Work email' }),
        'priya@northwind.example',
      )
      await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
      await user.click(screen.getByRole('button', { name: 'Deliver it' }))
      expect(onSubmit).toHaveBeenCalledWith({
        topic: 'support',
        name: 'Priya Shah',
        email: 'priya@northwind.example',
        company: '',
        message: 'Hello',
      })
    },
  )
})
