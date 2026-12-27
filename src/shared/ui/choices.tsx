import { useId } from 'react'

type ChoicesProps<Value extends string> = {
  label: string
  options: { value: Value; label: string }[]
  value: Value | null
  onChange: (value: Value) => void
}

export function Choices<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoicesProps<Value>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="press flex min-h-11 cursor-pointer items-center rounded-control bg-raised px-4 font-medium has-checked:bg-action has-checked:font-bold has-checked:text-on-action has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
