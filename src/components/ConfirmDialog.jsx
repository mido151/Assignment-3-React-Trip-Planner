import { useEffect, useRef } from 'react'
import { focusFirst, trapFocus } from '../utils/helpers.js'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const cancelRef = useRef(onCancel)

  useEffect(() => {
    cancelRef.current = onCancel
  }, [onCancel])

  useEffect(() => {
    const previousFocus = document.activeElement
    focusFirst(dialogRef.current)
    const handleKeyDown = (event) => trapFocus(event, dialogRef.current, () => cancelRef.current())
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-deep/70 p-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-sm rounded-lg border-t-4 border-stamp bg-paper p-5 text-ink shadow-xl dark:bg-navy-soft dark:text-cream"
      >
        <h2 id="confirm-title" className="font-display text-xl">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-sm">
          {message}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-navy/40 px-4 py-2 text-sm dark:border-cream/40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-stamp px-4 py-2 text-sm font-semibold text-paper hover:bg-stamp/90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
