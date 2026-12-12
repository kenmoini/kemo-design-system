import { toaster } from '@kenmoini/ui'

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

/**
 * Shows a loading toast while `work` runs, then turns it into a success or error toast. Resolves
 * with the work's value; when the work fails it shows the error toast and rethrows, so the caller
 * catches.
 */
export async function notifyTask<T>(
  work: Promise<T>,
  text: { loading: string; success: string; error: string },
): Promise<T> {
  // Escape closes any toast, the loading one too. The store drops an update to a toast that is
  // closing (and `toaster.isVisible` still answers yes until it is gone), so once the loading
  // toast starts to close the result comes as a toast of its own.
  let closed = false
  const id = toaster.create({
    title: text.loading,
    type: 'loading',
    onStatusChange: (details) => {
      if (details.status !== 'visible') closed = true
    },
  })
  const settle = (title: string, type: 'success' | 'error') => {
    const options = { title, type, closable: true, duration: DURATION }
    if (closed) toaster.create(options)
    else toaster.update(id, options)
  }

  let result: T
  try {
    result = await work
  } catch (error) {
    settle(text.error, 'error')
    throw error
  }
  // Outside the `try`: a toaster error is not the work failing.
  settle(text.success, 'success')
  return result
}
