type QuickPicksProps = {
  label: string
  options: readonly string[]
  onPick: (option: string) => void
}

export function QuickPicks({ label, options, onPick }: QuickPicksProps) {
  if (options.length === 0) return null
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 px-1 font-medium text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onPick(option)}
            className="press min-h-12 rounded-full bg-raised px-4 py-1.5 font-medium leading-tight"
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
