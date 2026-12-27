import { useId } from 'react'

type ChoicesProps<Value extends string> = {
  label: string
  options: { value: Value; label: string }[]
  value: Value | null
  onChange: (value: Value) => void
}

const MOST_SIDE_BY_SIDE = 3

const OPTION =
  'press flex min-h-12 cursor-pointer items-center justify-center px-3 py-1.5 text-center font-medium leading-tight has-checked:bg-action has-checked:font-bold has-checked:text-on-action has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2'

export function Choices<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoicesProps<Value>) {
  const name = useId()
  const isSideBySide = options.length > 1 && options.length <= MOST_SIDE_BY_SIDE
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 px-1 font-medium text-muted">{label}</legend>
      <div
        className={
          isSideBySide ? 'flex rounded-control bg-raised p-1' : 'flex flex-wrap gap-2'
        }
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={`${OPTION} ${isSideBySide ? 'min-w-0 flex-1 rounded-2xl' : 'rounded-full bg-raised'}`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
