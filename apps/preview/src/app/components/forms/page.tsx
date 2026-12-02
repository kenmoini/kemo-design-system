import type { Metadata } from 'next'
import { Checkbox, Field, Fieldset, Input, InputGroup, PasswordInput } from '@kemo/ui'
import { SearchIcon } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/section'
import { Grid, HStack, Stack } from '../../../../styled-system/jsx'

export const metadata: Metadata = { title: 'Forms' }

export default function FormsPage() {
  return (
    <>
      <PageHeader title="Forms">
        Fields with text and password inputs in their default, invalid and disabled states, input
        groups, fieldsets and checkboxes.
      </PageHeader>
      <Section title="Inputs">
        <Grid columns={{ base: 1, md: 3 }} gap="6">
          <Field.Root>
            <Field.Label>Email</Field.Label>
            <Input type="email" placeholder="you@example.com" />
            <Field.HelperText>We never share your email.</Field.HelperText>
          </Field.Root>
          <Field.Root invalid>
            <Field.Label>Email (invalid)</Field.Label>
            <Input type="email" defaultValue="not-an-email" />
            <Field.ErrorText>Enter a valid email address.</Field.ErrorText>
          </Field.Root>
          <Field.Root disabled>
            <Field.Label>Email (disabled)</Field.Label>
            <Input type="email" placeholder="you@example.com" />
            <Field.HelperText>Editing is turned off.</Field.HelperText>
          </Field.Root>
          <Field.Root>
            <Field.Label>Password</Field.Label>
            <PasswordInput placeholder="Your password" />
            <Field.HelperText>At least 12 characters.</Field.HelperText>
          </Field.Root>
          <Field.Root invalid>
            <Field.Label>Password (invalid)</Field.Label>
            <PasswordInput placeholder="Your password" />
            <Field.ErrorText>Password is required.</Field.ErrorText>
          </Field.Root>
          <Field.Root disabled>
            <Field.Label>Password (disabled)</Field.Label>
            <PasswordInput placeholder="Your password" />
            <Field.HelperText>Editing is turned off.</Field.HelperText>
          </Field.Root>
        </Grid>
      </Section>
      <Section title="Input group">
        <Grid columns={{ base: 1, md: 3 }} gap="6">
          <Field.Root>
            <Field.Label>Search</Field.Label>
            <InputGroup startElement={<SearchIcon aria-hidden />}>
              <Input placeholder="Search projects" />
            </InputGroup>
            <Field.HelperText>Start element.</Field.HelperText>
          </Field.Root>
          <Field.Root>
            <Field.Label>Weight</Field.Label>
            <InputGroup endElement="kg">
              <Input inputMode="decimal" placeholder="0.0" />
            </InputGroup>
            <Field.HelperText>End element.</Field.HelperText>
          </Field.Root>
          <Field.Root>
            <Field.Label>Price</Field.Label>
            <InputGroup startElement="$" endElement="USD">
              <Input inputMode="decimal" placeholder="0.00" />
            </InputGroup>
            <Field.HelperText>Start and end elements.</Field.HelperText>
          </Field.Root>
        </Grid>
      </Section>
      <Section title="Fieldset">
        <Stack gap="8">
          <Fieldset.Root>
            <Fieldset.Content>
              <Fieldset.Legend>Contact details</Fieldset.Legend>
              <Fieldset.HelperText>
                We use these to reach you about your account.
              </Fieldset.HelperText>
            </Fieldset.Content>
            <Fieldset.Control>
              <Field.Root>
                <Field.Label>Name</Field.Label>
                <Input placeholder="Ada Lovelace" />
              </Field.Root>
              <Field.Root>
                <Field.Label>Email</Field.Label>
                <Input type="email" placeholder="you@example.com" />
              </Field.Root>
            </Fieldset.Control>
          </Fieldset.Root>
          <Fieldset.Root invalid>
            <Fieldset.Content>
              <Fieldset.Legend>Contact details (invalid)</Fieldset.Legend>
              <Fieldset.HelperText>
                We use these to reach you about your account.
              </Fieldset.HelperText>
              <Fieldset.ErrorText>Provide at least one way to reach you.</Fieldset.ErrorText>
            </Fieldset.Content>
            <Fieldset.Control>
              <Field.Root>
                <Field.Label>Name</Field.Label>
                <Input />
              </Field.Root>
              <Field.Root>
                <Field.Label>Email</Field.Label>
                <Input type="email" />
              </Field.Root>
            </Fieldset.Control>
          </Fieldset.Root>
          <Fieldset.Root disabled>
            <Fieldset.Content>
              <Fieldset.Legend>Contact details (disabled)</Fieldset.Legend>
              <Fieldset.HelperText>Editing is turned off.</Fieldset.HelperText>
            </Fieldset.Content>
            <Fieldset.Control>
              <Field.Root>
                <Field.Label>Name</Field.Label>
                <Input placeholder="Ada Lovelace" />
              </Field.Root>
              <Field.Root>
                <Field.Label>Email</Field.Label>
                <Input type="email" placeholder="you@example.com" />
              </Field.Root>
            </Fieldset.Control>
          </Fieldset.Root>
        </Stack>
      </Section>
      <Section title="Checkbox">
        <HStack gap="6">
          <Checkbox.Root>
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>Remember me</Checkbox.Label>
          </Checkbox.Root>
          <Checkbox.Root defaultChecked>
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>Accept the terms</Checkbox.Label>
          </Checkbox.Root>
        </HStack>
      </Section>
    </>
  )
}
