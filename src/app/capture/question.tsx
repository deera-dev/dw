export type Option = { label: string; choose: () => void }

export function Question({ asked, options }: { asked: string; options: Option[] }) {
  return (
    <fieldset className="min-w-0 pt-3">
      <legend className="float-left mb-2 w-full font-bold">{asked}</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {options.map(({ label, choose }) => (
          <button
            key={label}
            type="button"
            onClick={choose}
            className="press min-h-11 rounded-full bg-raised px-4 font-medium"
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
