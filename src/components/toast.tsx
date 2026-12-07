import { useEffect } from 'react'

const VISIBLE_MS = 4_000

interface ToastProps {
  message: string | null
  onDismiss: () => void
}

export function Toast({ message, onDismiss }: ToastProps) {
  useEffect(() => {
    if (message === null) return
    const timer = window.setTimeout(onDismiss, VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [message, onDismiss])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-10 flex justify-center">
      {message ? <p className="toast rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-surface">{message}</p> : null}
    </div>
  )
}
