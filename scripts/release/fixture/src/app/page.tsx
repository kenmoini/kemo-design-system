import { Button, NotFoundPage, SiteLayout, TextField } from '@kenmoini/ui'

// A server component rendering, through the package's entry, a layout, a shared form field, a Park
// component and a page family. The library never passes the button's 2xl size itself, so its rule
// in the stylesheet shows Panda extracted this file.
export default function Home() {
  return (
    <SiteLayout brand="Consumer" indexHref="/" navLabel="Site">
      <TextField label="Email" name="email" type="email" />
      <Button size="2xl">Subscribe</Button>
      <NotFoundPage />
    </SiteLayout>
  )
}
