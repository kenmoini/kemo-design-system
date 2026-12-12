import type { Metadata } from 'next'
import {
  Button,
  Checkbox,
  Editable,
  Field,
  Fieldset,
  FileUpload,
  Group,
  Input,
  InputAddon,
  InputGroup,
  NumberInput,
  PasswordInput,
  PinInput,
  RadioCardGroup,
  RadioGroup,
  Switch,
  TagsInput,
  Text,
  Textarea,
} from '@kenmoini/ui'
import { SearchIcon, XIcon } from 'lucide-react'
import { ComponentSection } from '@/components/reference/component-section'
import { ReferenceShell } from '@/components/reference/reference-shell'
import { Box, Grid, HStack, Stack } from '../../../../styled-system/jsx'

const inputVariants = ['outline', 'surface', 'subtle', 'flushed'] as const
const inputSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const addonVariants = ['outline', 'surface', 'subtle'] as const
const addonSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const textareaSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const numberVariants = ['outline', 'surface'] as const
const numberSizes = ['sm', 'md', 'lg', 'xl'] as const
const pinVariants = ['outline', 'subtle', 'flushed'] as const
const pinSizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const editableSizes = ['2xs', 'xs', 'sm', 'md', 'lg'] as const
const tagsVariants = ['outline', 'subtle', 'surface'] as const
const tagsSizes = ['xs', 'sm', 'md', 'lg'] as const
const checkboxVariants = ['solid', 'surface', 'subtle', 'outline', 'plain'] as const
const checkboxSizes = ['sm', 'md', 'lg'] as const
const radioSizes = ['sm', 'md', 'lg'] as const
const switchSizes = ['xs', 'sm', 'md', 'lg'] as const
const radioCardVariants = ['outline', 'subtle', 'surface', 'solid'] as const
const plans = ['Free', 'Pro', 'Team'] as const
const tagValues = ['design', 'tokens']
const pinCells = [0, 1, 2, 3] as const

const fieldsets: {
  legend: string
  helper: string
  error?: string
  invalid?: boolean
  disabled?: boolean
  filled: boolean
}[] = [
  {
    legend: 'Contact details',
    helper: 'We use these to reach you about your account.',
    filled: true,
  },
  {
    legend: 'Contact details (invalid)',
    helper: 'We use these to reach you about your account.',
    error: 'Provide at least one way to reach you.',
    invalid: true,
    filled: false,
  },
  {
    legend: 'Contact details (disabled)',
    helper: 'Editing is turned off.',
    disabled: true,
    filled: true,
  },
]

export const metadata: Metadata = { title: 'Forms · Components' }

export default function FormsPage() {
  return (
    <ReferenceShell group="forms">
      <ComponentSection title="Field">
        <Grid columns={{ base: 1, md: 2 }} gap="6">
          <Field.Root>
            <Field.Label>Email</Field.Label>
            <Input type="email" placeholder="you@example.com" />
            <Field.HelperText>We never share your email.</Field.HelperText>
          </Field.Root>
          <Field.Root required>
            <Field.Label>
              Email (required) <Field.RequiredIndicator />
            </Field.Label>
            <Input type="email" placeholder="you@example.com" />
            <Field.HelperText>The asterisk shows only when the field is required.</Field.HelperText>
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
        </Grid>
      </ComponentSection>
      <ComponentSection title="Fieldset">
        <Stack gap="8">
          {fieldsets.map((fieldset) => (
            <Fieldset.Root
              key={fieldset.legend}
              invalid={fieldset.invalid}
              disabled={fieldset.disabled}
            >
              <Fieldset.Content>
                <Fieldset.Legend>{fieldset.legend}</Fieldset.Legend>
                <Fieldset.HelperText>{fieldset.helper}</Fieldset.HelperText>
                {fieldset.error && <Fieldset.ErrorText>{fieldset.error}</Fieldset.ErrorText>}
              </Fieldset.Content>
              <Fieldset.Control>
                <Stack gap="4">
                  <Field.Root>
                    <Field.Label>Name</Field.Label>
                    <Input placeholder={fieldset.filled ? 'Ada Lovelace' : undefined} />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label>Email</Field.Label>
                    <Input
                      type="email"
                      placeholder={fieldset.filled ? 'you@example.com' : undefined}
                    />
                  </Field.Root>
                </Stack>
              </Fieldset.Control>
            </Fieldset.Root>
          ))}
        </Stack>
      </ComponentSection>
      <ComponentSection title="Input">
        <Stack gap="3">
          {inputVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <Input
                variant={variant}
                aria-label={`Input (${variant})`}
                placeholder={variant}
                width="48"
              />
              <Input
                variant={variant}
                aria-label={`Input (${variant}, invalid)`}
                defaultValue="invalid"
                aria-invalid
                width="48"
              />
              <Input
                variant={variant}
                aria-label={`Input (${variant}, disabled)`}
                placeholder="disabled"
                disabled
                width="48"
              />
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {inputSizes.map((size) => (
              <Input
                key={size}
                size={size}
                aria-label={`Input (${size})`}
                placeholder={size}
                width="40"
              />
            ))}
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Input group">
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
      </ComponentSection>
      <ComponentSection title="Input addon">
        <Stack gap="3">
          {addonVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <Group attached>
                <InputAddon variant={variant}>https://</InputAddon>
                <Input aria-label={`Website (${variant})`} placeholder="example.com" />
              </Group>
              <Group attached>
                <Input aria-label={`Username (${variant})`} placeholder="username" />
                <InputAddon variant={variant}>@example.com</InputAddon>
              </Group>
            </HStack>
          ))}
          {addonSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <Group attached>
                <InputAddon size={size}>https://</InputAddon>
                <Input size={size} aria-label={`Website (${size})`} placeholder="example.com" />
              </Group>
            </HStack>
          ))}
        </Stack>
      </ComponentSection>
      <ComponentSection title="Password input">
        <Grid columns={{ base: 1, md: 3 }} gap="6">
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
        <Stack gap="3">
          {inputVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <Box width="48">
                <PasswordInput
                  variant={variant}
                  aria-label={`Password (${variant})`}
                  placeholder={variant}
                />
              </Box>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {inputSizes.map((size) => (
              <Box key={size} width="40">
                <PasswordInput size={size} aria-label={`Password (${size})`} placeholder={size} />
              </Box>
            ))}
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Textarea">
        <Stack gap="3">
          {inputVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap" alignItems="flex-start">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <Textarea
                variant={variant}
                aria-label={`Notes (${variant})`}
                placeholder={variant}
                rows={2}
                width="48"
              />
              <Textarea
                variant={variant}
                aria-label={`Notes (${variant}, invalid)`}
                defaultValue="invalid"
                aria-invalid
                rows={2}
                width="48"
              />
              <Textarea
                variant={variant}
                aria-label={`Notes (${variant}, disabled)`}
                placeholder="disabled"
                disabled
                rows={2}
                width="48"
              />
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap" alignItems="flex-start">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {textareaSizes.map((size) => (
              <Textarea
                key={size}
                size={size}
                aria-label={`Notes (${size})`}
                placeholder={size}
                rows={2}
                width="40"
              />
            ))}
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Number input">
        <Stack gap="3">
          {numberVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <NumberInput.Root variant={variant} defaultValue="3" min={0} max={10} width="40">
                <NumberInput.Control />
                <NumberInput.Input aria-label={`Quantity (${variant})`} />
              </NumberInput.Root>
              <NumberInput.Root variant={variant} defaultValue="3" invalid width="40">
                <NumberInput.Control />
                <NumberInput.Input aria-label={`Quantity (${variant}, invalid)`} />
              </NumberInput.Root>
              <NumberInput.Root variant={variant} defaultValue="3" disabled width="40">
                <NumberInput.Control />
                <NumberInput.Input aria-label={`Quantity (${variant}, disabled)`} />
              </NumberInput.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {numberSizes.map((size) => (
              <NumberInput.Root key={size} size={size} defaultValue="3" width="32">
                <NumberInput.Control />
                <NumberInput.Input aria-label={`Quantity (${size})`} />
              </NumberInput.Root>
            ))}
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Pin input">
        <Stack gap="3">
          {pinVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <PinInput.Root
                display="flex"
                alignItems="center"
                gap="3"
                variant={variant}
                defaultValue={['4', '2', '', '']}
              >
                <PinInput.Label>{`Code (${variant})`}</PinInput.Label>
                <PinInput.Control>
                  {pinCells.map((index) => (
                    <PinInput.Input key={index} index={index} />
                  ))}
                </PinInput.Control>
                <PinInput.HiddenInput />
              </PinInput.Root>
            </HStack>
          ))}
          {pinSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <PinInput.Root
                display="flex"
                alignItems="center"
                gap="3"
                size={size}
                defaultValue={['4', '2', '', '']}
              >
                <PinInput.Label>{`Code (${size})`}</PinInput.Label>
                <PinInput.Control>
                  {pinCells.map((index) => (
                    <PinInput.Input key={index} index={index} />
                  ))}
                </PinInput.Control>
                <PinInput.HiddenInput />
              </PinInput.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <PinInput.Root
              display="flex"
              alignItems="center"
              gap="3"
              disabled
              defaultValue={['4', '2', '', '']}
            >
              <PinInput.Label>Code (disabled)</PinInput.Label>
              <PinInput.Control>
                {pinCells.map((index) => (
                  <PinInput.Input key={index} index={index} />
                ))}
              </PinInput.Control>
              <PinInput.HiddenInput />
            </PinInput.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Editable">
        <Stack gap="3">
          {editableSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <Editable.Root width="72" size={size} defaultValue="Quarterly report">
                <Editable.Label>{`Title (${size})`}</Editable.Label>
                <Editable.Area>
                  <Editable.Input />
                  <Editable.Preview />
                </Editable.Area>
              </Editable.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              with controls
            </Text>
            <Editable.Root width="96" defaultValue="Quarterly report">
              <Editable.Label>Title (with controls)</Editable.Label>
              <Editable.Area>
                <Editable.Input />
                <Editable.Preview />
              </Editable.Area>
              <Editable.Control>
                <Editable.EditTrigger asChild>
                  <Button variant="outline" size="xs">
                    Edit
                  </Button>
                </Editable.EditTrigger>
                <Editable.SubmitTrigger asChild>
                  <Button size="xs">Save</Button>
                </Editable.SubmitTrigger>
                <Editable.CancelTrigger asChild>
                  <Button variant="outline" size="xs">
                    Cancel
                  </Button>
                </Editable.CancelTrigger>
              </Editable.Control>
            </Editable.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <Editable.Root width="72" disabled defaultValue="Quarterly report">
              <Editable.Label>Title (disabled)</Editable.Label>
              <Editable.Area>
                <Editable.Input />
                <Editable.Preview />
              </Editable.Area>
            </Editable.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Tags input">
        <Stack gap="3">
          {tagsVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <TagsInput.Root variant={variant} defaultValue={tagValues} width="96">
                <TagsInput.Label>{`Topics (${variant})`}</TagsInput.Label>
                <TagsInput.Control>
                  <TagsInput.Items />
                  <TagsInput.Input placeholder="Add a topic" />
                </TagsInput.Control>
                <TagsInput.HiddenInput />
              </TagsInput.Root>
            </HStack>
          ))}
          {tagsSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <TagsInput.Root size={size} defaultValue={tagValues} width="96">
                <TagsInput.Label>{`Topics (${size})`}</TagsInput.Label>
                <TagsInput.Control>
                  <TagsInput.Items />
                  <TagsInput.Input placeholder="Add a topic" />
                  <TagsInput.ClearTrigger aria-label={`Clear topics (${size})`}>
                    <XIcon />
                  </TagsInput.ClearTrigger>
                </TagsInput.Control>
                <TagsInput.HiddenInput />
              </TagsInput.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              invalid
            </Text>
            <TagsInput.Root invalid defaultValue={tagValues} width="96">
              <TagsInput.Label>Topics (invalid)</TagsInput.Label>
              <TagsInput.Control>
                <TagsInput.Items />
                <TagsInput.Input placeholder="Add a topic" />
              </TagsInput.Control>
              <TagsInput.HiddenInput />
            </TagsInput.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <TagsInput.Root disabled defaultValue={tagValues} width="96">
              <TagsInput.Label>Topics (disabled)</TagsInput.Label>
              <TagsInput.Control>
                <TagsInput.Items />
                <TagsInput.Input placeholder="Add a topic" />
              </TagsInput.Control>
              <TagsInput.HiddenInput />
            </TagsInput.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Checkbox">
        <Stack gap="3">
          {checkboxVariants.map((variant) => (
            <HStack key={variant} gap="6" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <Checkbox.Root variant={variant}>
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>{`Remember me (${variant})`}</Checkbox.Label>
              </Checkbox.Root>
              <Checkbox.Root variant={variant} defaultChecked>
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>{`Accept the terms (${variant})`}</Checkbox.Label>
              </Checkbox.Root>
            </HStack>
          ))}
          <HStack gap="6" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              sizes
            </Text>
            {checkboxSizes.map((size) => (
              <Checkbox.Root key={size} size={size} defaultChecked>
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>{`Size ${size}`}</Checkbox.Label>
              </Checkbox.Root>
            ))}
          </HStack>
          <HStack gap="6" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              states
            </Text>
            <Checkbox.Root checked="indeterminate">
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>Indeterminate</Checkbox.Label>
            </Checkbox.Root>
            <Checkbox.Root invalid>
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>Invalid</Checkbox.Label>
            </Checkbox.Root>
            <Checkbox.Root disabled>
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>Disabled</Checkbox.Label>
            </Checkbox.Root>
            <Checkbox.Root disabled defaultChecked>
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>Disabled, checked</Checkbox.Label>
            </Checkbox.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Radio group">
        <Stack gap="3">
          {radioSizes.map((size) => (
            <HStack key={size} gap="3" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              <RadioGroup.Root size={size} defaultValue="Pro">
                <RadioGroup.Label>{`Plan (${size})`}</RadioGroup.Label>
                <HStack gap="4" flexWrap="wrap" alignItems="stretch">
                  {plans.map((plan) => (
                    <RadioGroup.Item key={plan} value={plan}>
                      <RadioGroup.ItemControl />
                      <RadioGroup.ItemText>{plan}</RadioGroup.ItemText>
                      <RadioGroup.ItemHiddenInput />
                    </RadioGroup.Item>
                  ))}
                </HStack>
              </RadioGroup.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <RadioGroup.Root disabled defaultValue="Free">
              <RadioGroup.Label>Plan (disabled)</RadioGroup.Label>
              <HStack gap="4" flexWrap="wrap" alignItems="stretch">
                {plans.map((plan) => (
                  <RadioGroup.Item key={plan} value={plan}>
                    <RadioGroup.ItemControl />
                    <RadioGroup.ItemText>{plan}</RadioGroup.ItemText>
                    <RadioGroup.ItemHiddenInput />
                  </RadioGroup.Item>
                ))}
              </HStack>
            </RadioGroup.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Radio card group">
        <Stack gap="3">
          {radioCardVariants.map((variant) => (
            <HStack key={variant} gap="3" flexWrap="wrap" alignItems="flex-start">
              <Text width="20" textStyle="sm" color="fg.muted">
                {variant}
              </Text>
              <RadioCardGroup.Root width="lg" variant={variant} defaultValue="Pro">
                <RadioCardGroup.Label>{`Plan (${variant})`}</RadioCardGroup.Label>
                <Grid columns={3} gap="3">
                  {plans.map((plan) => (
                    <RadioCardGroup.Item key={plan} value={plan}>
                      <RadioCardGroup.ItemText>{plan}</RadioCardGroup.ItemText>
                      <RadioCardGroup.ItemControl />
                      <RadioCardGroup.ItemHiddenInput />
                    </RadioCardGroup.Item>
                  ))}
                </Grid>
              </RadioCardGroup.Root>
            </HStack>
          ))}
          <HStack gap="3" flexWrap="wrap" alignItems="flex-start">
            <Text width="20" textStyle="sm" color="fg.muted">
              disabled
            </Text>
            <RadioCardGroup.Root width="lg" disabled defaultValue="Free">
              <RadioCardGroup.Label>Plan (disabled)</RadioCardGroup.Label>
              <Grid columns={3} gap="3">
                {plans.map((plan) => (
                  <RadioCardGroup.Item key={plan} value={plan}>
                    <RadioCardGroup.ItemText>{plan}</RadioCardGroup.ItemText>
                    <RadioCardGroup.ItemControl />
                    <RadioCardGroup.ItemHiddenInput />
                  </RadioCardGroup.Item>
                ))}
              </Grid>
            </RadioCardGroup.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="Switch">
        <Stack gap="3">
          {switchSizes.map((size) => (
            <HStack key={size} gap="6" flexWrap="wrap">
              <Text width="20" textStyle="sm" color="fg.muted">
                {size}
              </Text>
              {/* eslint-disable-next-line @pandacss/no-dynamic-styling -- the switch recipe tracks Switch.Root through a regex jsx entry, so Panda sees a size it cannot resolve; the preview pre-generates every recipe variant, so the CSS exists */}
              <Switch.Root size={size}>
                <Switch.Control />
                <Switch.Label>{`Notifications off (${size})`}</Switch.Label>
                <Switch.HiddenInput />
              </Switch.Root>
              {/* eslint-disable-next-line @pandacss/no-dynamic-styling -- the switch recipe tracks Switch.Root through a regex jsx entry, so Panda sees a size it cannot resolve; the preview pre-generates every recipe variant, so the CSS exists */}
              <Switch.Root size={size} defaultChecked>
                <Switch.Control />
                <Switch.Label>{`Notifications on (${size})`}</Switch.Label>
                <Switch.HiddenInput />
              </Switch.Root>
            </HStack>
          ))}
          <HStack gap="6" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              states
            </Text>
            <Switch.Root disabled>
              <Switch.Control />
              <Switch.Label>Disabled</Switch.Label>
              <Switch.HiddenInput />
            </Switch.Root>
            <Switch.Root disabled defaultChecked>
              <Switch.Control />
              <Switch.Label>Disabled, on</Switch.Label>
              <Switch.HiddenInput />
            </Switch.Root>
            <Switch.Root invalid>
              <Switch.Control />
              <Switch.Label>Invalid</Switch.Label>
              <Switch.HiddenInput />
            </Switch.Root>
          </HStack>
        </Stack>
      </ComponentSection>
      <ComponentSection title="File upload">
        <Stack gap="3">
          <HStack gap="3" alignItems="flex-start" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              dropzone
            </Text>
            <FileUpload.Root maxFiles={3} width="md">
              <FileUpload.Label>Attachments</FileUpload.Label>
              <FileUpload.HiddenInput />
              <FileUpload.Dropzone>
                Drag and drop files here
                <FileUpload.Trigger asChild>
                  <Button variant="outline" size="sm">
                    Choose files
                  </Button>
                </FileUpload.Trigger>
              </FileUpload.Dropzone>
              <FileUpload.List showSize clearable />
            </FileUpload.Root>
          </HStack>
          <HStack gap="3" flexWrap="wrap">
            <Text width="20" textStyle="sm" color="fg.muted">
              trigger
            </Text>
            <FileUpload.Root>
              <FileUpload.HiddenInput />
              <FileUpload.Trigger asChild>
                <Button variant="outline">
                  <FileUpload.FileText />
                </Button>
              </FileUpload.Trigger>
            </FileUpload.Root>
          </HStack>
        </Stack>
      </ComponentSection>
    </ReferenceShell>
  )
}
