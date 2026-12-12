import { useEffect, useRef, useState } from 'react'

export default function InlineEditor({ value, label, onSave, validate }) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (isEditing) inputRef.current?.select()
  }, [isEditing])

  function startEditing() {
    setDraft(value)
    setError('')
    setIsEditing(true)
  }

  function save() {
    const message = validate ? validate(draft) : ''
    if (message) {
      setError(message)
      return
    }
    setIsEditing(false)
    if (draft.trim() !== value) onSave(draft.trim())
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') save()
    if (event.key === 'Escape') {
      event.stopPropagation()
      setIsEditing(false)
    }
  }

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={startEditing}
        className="max-w-full truncate rounded text-left hover:underline"
        aria-label={`${value}. Rename ${label}`}
      >
        {value}{' '}
        <span aria-hidden="true" className="text-sm opacity-70">
          ✎
        </span>
      </button>
    )
  }

  return (
    <span className="flex flex-col">
      <input
        ref={inputRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={save}
        aria-label={`New ${label}`}
        aria-invalid={error ? 'true' : 'false'}
        className="w-full rounded border border-gold bg-paper px-2 py-0.5 font-sans text-base text-ink"
      />
      {error && (
        <span role="alert" className="mt-1 font-sans text-xs text-stamp dark:text-stamp-light">
          {error}
        </span>
      )}
    </span>
  )
}
