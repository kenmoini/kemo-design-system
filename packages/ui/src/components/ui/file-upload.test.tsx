import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import * as FileUpload from './file-upload'

function Example() {
  return (
    <FileUpload.Root>
      <FileUpload.HiddenInput data-testid="input" />
      <FileUpload.Dropzone data-testid="dropzone">Drop files here</FileUpload.Dropzone>
      <FileUpload.Trigger>Choose file</FileUpload.Trigger>
      <FileUpload.FileText data-testid="file-text" />
      <FileUpload.List />
    </FileUpload.Root>
  )
}

describe('FileUpload', () => {
  it('renders a dropzone and a trigger to choose a file', () => {
    render(<Example />)
    expect(screen.getByTestId('dropzone')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument()
  })

  it('shows the fallback text while no file is chosen', () => {
    render(<Example />)
    expect(screen.getByTestId('file-text')).toHaveTextContent('Select file(s)')
    expect(screen.getByTestId('file-text')).toHaveAttribute('data-placeholder')
  })

  it('lists an uploaded file by name and shows it in the file text', async () => {
    const user = userEvent.setup()
    render(<Example />)
    await user.upload(
      screen.getByTestId('input'),
      new File(['x'], 'avatar.png', { type: 'image/png' }),
    )
    await waitFor(() => expect(screen.getByRole('list')).toHaveTextContent('avatar.png'))
    expect(screen.getByTestId('file-text')).toHaveTextContent('avatar.png')
    expect(screen.getByTestId('file-text')).not.toHaveAttribute('data-placeholder')
  })

  it('shows a count when several files are chosen', async () => {
    const user = userEvent.setup()
    render(
      <FileUpload.Root maxFiles={2}>
        <FileUpload.HiddenInput data-testid="input" />
        <FileUpload.FileText data-testid="file-text" />
      </FileUpload.Root>,
    )
    await user.upload(screen.getByTestId('input'), [
      new File(['x'], 'a.png', { type: 'image/png' }),
      new File(['y'], 'b.png', { type: 'image/png' }),
    ])
    await waitFor(() => expect(screen.getByTestId('file-text')).toHaveTextContent('2 files'))
  })
})
