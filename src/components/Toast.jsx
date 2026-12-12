import { useEffect } from 'react'
import { useTrip } from '../context/TripProvider.jsx'

const TOAST_TIME_MS = 6000

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), TOAST_TIME_MS)
    return () => clearTimeout(timer)
  }, [toast.id, onDismiss])

  const isError = toast.type === 'error'

  return (
    <li
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md px-4 py-3 text-sm shadow-lg ${
        isError ? 'bg-stamp text-paper' : 'bg-navy text-cream dark:bg-gold dark:text-navy-deep'
      }`}
    >
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss message"
        className="rounded px-1 font-bold"
      >
        ✕
      </button>
    </li>
  )
}

export default function Toast() {
  const { toasts, dismissToast, announcement } = useTrip()

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <ul className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </ul>
    </>
  )
}
