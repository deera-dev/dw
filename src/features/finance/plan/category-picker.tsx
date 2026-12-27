import { messages } from '@/shared/messages'

type CategoryPickerProps = {
  known: string[]
  picked: string[]
  onChange: (picked: string[]) => void
}

export function CategoryPicker({ known, picked, onChange }: CategoryPickerProps) {
  if (known.length === 0) return null

  function toggle(category: string) {
    onChange(
      picked.includes(category)
        ? picked.filter((own) => own !== category)
        : [...picked, category],
    )
  }

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium text-muted">
        {messages.plan.categories}
      </legend>
      <div className="flex flex-wrap gap-2">
        {known.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={picked.includes(category)}
            onClick={() => toggle(category)}
            className="press min-h-11 rounded-control bg-raised px-4 font-medium aria-pressed:bg-action aria-pressed:font-bold aria-pressed:text-on-action"
          >
            {category}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
