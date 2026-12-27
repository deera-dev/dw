import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'

type CategoryFieldProps = {
  value: string
  suggestions: string[]
  onChange: (category: string) => void
}

export function CategoryField({ value, suggestions, onChange }: CategoryFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Field
        label={messages.money.category}
        autoComplete="off"
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {suggestions.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={category === value}
            onClick={() => onChange(category)}
            className="press min-h-11 rounded-control bg-raised px-4 font-medium aria-pressed:bg-action aria-pressed:font-bold aria-pressed:text-on-action"
          >
            {category}
          </button>
        ))}
      </div>
    </div>
  )
}
