export interface ComponentSectionInfo {
  title: string
  /** Export names from the library's `components/ui` barrel that the section covers. */
  exports: string[]
}

export interface ComponentGroup {
  id: string
  tab: string
  title: string
  sections: ComponentSectionInfo[]
}

const section = (title: string, ...exports: string[]): ComponentSectionInfo => ({
  title,
  exports: exports.length > 0 ? exports : [title.replace(/ /g, '')],
})

/** The component reference pages, in tab order. */
export const componentGroups: readonly ComponentGroup[] = [
  {
    id: 'buttons',
    tab: 'Buttons',
    title: 'Buttons',
    sections: [
      section('Button'),
      section('Icon button', 'IconButton'),
      section('Button group', 'ButtonGroup'),
      section('Close button', 'CloseButton'),
      section('Toggle group', 'ToggleGroup'),
      section('Segment group', 'SegmentGroup'),
    ],
  },
  {
    id: 'forms',
    tab: 'Forms',
    title: 'Forms',
    sections: [
      section('Field'),
      section('Fieldset'),
      section('Input'),
      section('Input group', 'InputGroup'),
      section('Input addon', 'InputAddon'),
      section('Password input', 'PasswordInput'),
      section('Textarea'),
      section('Number input', 'NumberInput'),
      section('Pin input', 'PinInput'),
      section('Editable'),
      section('Tags input', 'TagsInput'),
      section('Checkbox'),
      section('Radio group', 'RadioGroup'),
      section('Radio card group', 'RadioCardGroup'),
      section('Switch'),
      section('File upload', 'FileUpload'),
    ],
  },
  {
    id: 'pickers',
    tab: 'Pickers',
    title: 'Pickers',
    sections: [
      section('Select'),
      section('Combobox'),
      section('Date picker', 'DatePicker'),
      section('Color picker', 'ColorPicker'),
      section('Slider'),
      section('Rating group', 'RatingGroup'),
    ],
  },
  {
    id: 'overlays',
    tab: 'Overlays',
    title: 'Overlays',
    sections: [
      section('Dialog'),
      section('Drawer'),
      section('Popover'),
      section('Hover card', 'HoverCard'),
      section('Tooltip'),
      section('Menu'),
      section('Toast', 'Toaster', 'toaster'),
    ],
  },
  {
    id: 'navigation',
    tab: 'Navigation',
    title: 'Navigation',
    sections: [section('Tabs'), section('Breadcrumb'), section('Pagination')],
  },
  {
    id: 'data-display',
    tab: 'Data',
    title: 'Data display',
    sections: [
      section('Table'),
      section('Badge'),
      section('Avatar'),
      section('Progress'),
      section('Code'),
      section('Kbd'),
      section('Display value', 'DisplayValue'),
      section('Clipboard'),
      section('Carousel'),
      section('Image'),
    ],
  },
  {
    id: 'surfaces',
    tab: 'Surfaces',
    title: 'Surfaces',
    sections: [
      section('Card'),
      section('Alert'),
      section('Accordion'),
      section('Collapsible'),
      section('Skeleton', 'Skeleton', 'SkeletonCircle', 'SkeletonText'),
      section('Spinner'),
      section('Loader'),
      section('Scroll area', 'ScrollArea'),
      section('Splitter'),
    ],
  },
  {
    id: 'typography',
    tab: 'Type',
    title: 'Typography',
    sections: [section('Heading'), section('Text'), section('Link'), section('Icon')],
  },
  {
    id: 'layout',
    tab: 'Layout',
    title: 'Layout',
    sections: [section('Absolute center', 'AbsoluteCenter'), section('Group'), section('Span')],
  },
]

/** The kebab-case anchor id of a section title: "Date picker" becomes "date-picker". */
export function sectionId(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
