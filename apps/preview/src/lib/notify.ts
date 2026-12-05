import { toaster } from '@kemo/ui'

type NotifyType = 'info' | 'success' | 'warning' | 'error'

// Every toast the preview fires is closable and lasts five seconds.
const DURATION = 5000

export function notify(input: { title: string; description?: string; type?: NotifyType }): void {
  toaster.create({
    title: input.title,
    description: input.description,
    type: input.type ?? 'info',
    closable: true,
    duration: DURATION,
  })
}

/** Shows a loading toast while `work` runs, then turns it into a success or error toast. */
export async function notifyTask<T>(
  work: Promise<T>,
  text: { loading: string; success: string; error: string },
): Promise<T> {
  const id = toaster.create({ title: text.loading, type: 'loading' })
  try {
    const result = await work
    toaster.update(id, { title: text.success, type: 'success', closable: true, duration: DURATION })
    return result
  } catch (error) {
    toaster.update(id, { title: text.error, type: 'error', closable: true, duration: DURATION })
    throw error
  }
}
