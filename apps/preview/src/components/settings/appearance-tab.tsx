'use client'
import {
  Button,
  ColorPicker,
  Input,
  parseColor,
  Portal,
  RadioCardGroup,
  Slider,
  Text,
  ToggleGroup,
} from '@kemo/ui'
import { type CSSProperties, useId, useState } from 'react'
import { Grid, Stack, styled } from '../../../styled-system/jsx'
import {
  accentSwatches,
  type AppearanceValues,
  layoutOptions,
  previewRows,
  TEXT_SIZE,
  themeOptions,
} from '@/lib/mock-settings'
import { notify } from '@/lib/notify'
import { appearanceChanged } from '@/lib/settings-reducer'
import { SAVE_DELAY_MS, SaveFooter, SettingsCard, useSettings, wait } from './settings-shell'

type Color = ReturnType<typeof parseColor>

/** The state keeps the accent as `#rrggbb` in lower case. */
const hexOf = (color: Color) => color.toString('hex').toLowerCase()

/** Black or white, whichever reads better on `hex` (WCAG relative luminance). */
function textOn(hex: string): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff'
}

function AccentPicker({
  accent,
  onChange,
}: Readonly<{ accent: string; onChange: (hex: string) => void }>) {
  // The picker works on a `Color` (it keeps the hue while the area is dragged through greys); the
  // draft keeps its hex. A Reset (the hex changing underneath) starts from the new hex.
  const [color, setColor] = useState(() => parseColor(accent))
  if (hexOf(color) !== accent) setColor(parseColor(accent))
  return (
    <ColorPicker.Root
      value={color}
      onValueChange={(details) => {
        setColor(details.value)
        onChange(hexOf(details.value))
      }}
    >
      <ColorPicker.Label>Accent</ColorPicker.Label>
      <ColorPicker.Control>
        <ColorPicker.Trigger asChild>
          <Button variant="outline">
            <ColorPicker.Context>
              {(api) => <ColorPicker.Swatch value={api.value} />}
            </ColorPicker.Context>
            <ColorPicker.ValueText format="hex" />
          </Button>
        </ColorPicker.Trigger>
      </ColorPicker.Control>
      <Portal>
        <ColorPicker.Positioner>
          <ColorPicker.Content>
            <ColorPicker.Area>
              <ColorPicker.AreaBackground />
              <ColorPicker.AreaThumb />
            </ColorPicker.Area>
            <ColorPicker.ChannelSlider channel="hue">
              <ColorPicker.ChannelSliderTrack />
              <ColorPicker.ChannelSliderThumb />
            </ColorPicker.ChannelSlider>
            <ColorPicker.View format="rgba">
              <ColorPicker.ChannelInput channel="hex" asChild>
                <Input size="sm" aria-label="Accent hex" />
              </ColorPicker.ChannelInput>
            </ColorPicker.View>
            <ColorPicker.SwatchGroup>
              {accentSwatches.map((swatch) => (
                <ColorPicker.SwatchTrigger
                  key={swatch.value}
                  value={swatch.value}
                  aria-label={swatch.name}
                >
                  <ColorPicker.Swatch value={swatch.value}>
                    <ColorPicker.SwatchIndicator>✓</ColorPicker.SwatchIndicator>
                  </ColorPicker.Swatch>
                </ColorPicker.SwatchTrigger>
              ))}
            </ColorPicker.SwatchGroup>
          </ColorPicker.Content>
        </ColorPicker.Positioner>
      </Portal>
    </ColorPicker.Root>
  )
}

/**
 * A small sample of the console that shows the Appearance draft, and nothing outside it changes:
 * Theme forces it light or dark (System follows the page), the accent colours its button and focus
 * ring, the text size sets its text, and the layout its row padding and width.
 */
function PreviewStrip({ appearance }: Readonly<{ appearance: AppearanceValues }>) {
  const { theme, accent, layout, textSize } = appearance
  const labelId = useId()
  const style = {
    fontSize: `${textSize}px`,
    '--accent': accent,
    '--accent-fg': textOn(accent),
  } as CSSProperties
  return (
    <Stack gap="1.5">
      <Text id={labelId} textStyle="label">
        Preview
      </Text>
      <styled.section
        aria-labelledby={labelId}
        className={theme === 'system' ? undefined : theme}
        colorScheme={theme === 'dark' ? 'dark' : theme === 'light' ? 'light' : undefined}
        maxW={layout === 'wide' ? 'full' : 'sm'}
        bg="canvas"
        color="fg.default"
        borderWidth="1px"
        borderRadius="l3"
        p="4"
        lineHeight="1.5"
        style={style}
      >
        <styled.h3 fontWeight="semibold">Services</styled.h3>
        <styled.ul mt="1">
          {previewRows.map((row) => (
            <styled.li
              key={row.name}
              display="flex"
              justifyContent="space-between"
              gap="3"
              py={layout === 'compact' ? '1' : '2.5'}
              borderBottomWidth="1px"
            >
              <span>{row.name}</span>
              <styled.span color="fg.muted">{row.status}</styled.span>
            </styled.li>
          ))}
        </styled.ul>
        <Button
          mt="3"
          size="sm"
          bg="var(--accent)"
          color="var(--accent-fg)"
          borderWidth="1px"
          borderColor="border"
          fontSize="inherit"
          focusRingColor="var(--accent)"
          _hover={{ opacity: '0.9' }}
          onClick={() =>
            notify({ title: 'Only a preview', description: 'This button shows your accent.' })
          }
        >
          Deploy
        </Button>
      </styled.section>
    </Stack>
  )
}

/** The Appearance tab: one card, saved with its button; it changes only its preview strip. */
export function AppearanceTab() {
  const { state, dispatch } = useSettings()
  const appearance = state.draft.appearance
  const changed = appearanceChanged(state)
  const [saving, setSaving] = useState(false)
  const themeLabelId = useId()
  const edit = (values: Partial<AppearanceValues>) => dispatch({ type: 'appearance/edit', values })

  const save = async () => {
    if (!changed || saving) return
    setSaving(true)
    await wait(SAVE_DELAY_MS)
    dispatch({ type: 'appearance/save' })
    setSaving(false)
    notify({ title: 'Appearance saved', type: 'success' })
  }

  return (
    <SettingsCard
      title="Appearance"
      description="Applies to this browser"
      footer={
        <SaveFooter
          changed={changed}
          saving={saving}
          saveLabel="Save appearance"
          onReset={() => {
            if (changed && !saving) dispatch({ type: 'appearance/reset' })
          }}
          onSave={save}
        />
      }
    >
      <Grid columns={{ base: 1, sm: 2 }} gap="5" alignItems="start">
        <Stack gap="1.5">
          <Text id={themeLabelId} textStyle="label">
            Theme
          </Text>
          <ToggleGroup.Root
            variant="outline"
            display="inline-flex"
            alignSelf="flex-start"
            value={[appearance.theme]}
            onValueChange={(details) => {
              const theme = themeOptions.find((option) => option.value === details.value[0])
              if (theme) edit({ theme: theme.value })
            }}
            deselectable={false}
            aria-labelledby={themeLabelId}
          >
            {themeOptions.map((option) => (
              <ToggleGroup.Item key={option.value} value={option.value} asChild>
                <Button variant="plain" size="sm">
                  {option.label}
                </Button>
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
        </Stack>
        <AccentPicker accent={appearance.accent} onChange={(accent) => edit({ accent })} />
      </Grid>
      <RadioCardGroup.Root
        value={appearance.layout}
        onValueChange={(details) => {
          const layout = layoutOptions.find((option) => option.value === details.value)
          if (layout) edit({ layout: layout.value })
        }}
      >
        <RadioCardGroup.Label>Layout</RadioCardGroup.Label>
        <Grid columns={{ base: 1, sm: 3 }} gap="3">
          {layoutOptions.map((option) => (
            <RadioCardGroup.Item
              key={option.value}
              value={option.value}
              alignItems="flex-start"
              p="3"
            >
              <Stack gap="0.5" minW="0">
                <RadioCardGroup.ItemText>{option.label}</RadioCardGroup.ItemText>
                <Text textStyle="xs" color="fg.muted">
                  {option.description}
                </Text>
              </Stack>
              <RadioCardGroup.ItemControl />
              <RadioCardGroup.ItemHiddenInput />
            </RadioCardGroup.Item>
          ))}
        </Grid>
      </RadioCardGroup.Root>
      <Slider.Root
        value={[appearance.textSize]}
        onValueChange={(details) => {
          const textSize = details.value[0]
          if (textSize !== undefined) edit({ textSize })
        }}
        min={TEXT_SIZE.min}
        max={TEXT_SIZE.max}
        step={1}
        getAriaValueText={(details) => `${details.value} px`}
      >
        <Slider.Label>Text size</Slider.Label>
        <Grid gridTemplateColumns="minmax(0, 15rem) auto" gap="4" alignItems="center">
          <Slider.Control>
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumbs />
          </Slider.Control>
          <Slider.ValueText textStyle="sm" color="fg.muted">
            {`${appearance.textSize} px`}
          </Slider.ValueText>
        </Grid>
      </Slider.Root>
      <PreviewStrip appearance={appearance} />
    </SettingsCard>
  )
}
