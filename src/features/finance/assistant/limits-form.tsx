import { useState } from 'react'
import { messages } from '@/shared/messages'
import { AmountField } from '@/shared/ui/amount-field'
import { EntryForm } from '@/shared/ui/entry-form'
import { useCategorySuggestions } from '../use-category-suggestions'
import { useSaveAssistantSettings } from './use-assistant'

type LimitsFormProps = { above: number | null; exempt: string[]; onClose: () => void }

const text = messages.assistant

export function LimitsForm({ above, exempt, onClose }: LimitsFormProps) {
  const [limit, setLimit] = useState(above ? String(above) : '')
  const [picked, setPicked] = useState(exempt)
  const suggestions = useCategorySuggestions('pengeluaran')
  const saveSettings = useSaveAssistantSettings()
  const isPicked = (category: string) =>
    picked.some((own) => own.toLowerCase() === category.toLowerCase())
  const unlisted = exempt.filter(
    (own) => !suggestions.some((name) => name.toLowerCase() === own.toLowerCase()),
  )

  function toggle(category: string) {
    setPicked(
      isPicked(category)
        ? picked.filter((own) => own.toLowerCase() !== category.toLowerCase())
        : [...picked, category],
    )
  }

  return (
    <EntryForm
      onSave={() =>
        saveSettings.mutateAsync({
          agreement_above: Number(limit) || null,
          exempt_categories: picked,
        })
      }
      onClose={onClose}
    >
      <AmountField label={text.limit} digits={limit} onChange={setLimit} />
      <fieldset>
        <legend className="mb-1.5 px-1 font-medium text-muted">{text.exempt}</legend>
        <div className="flex flex-wrap gap-2">
          {[...suggestions, ...unlisted].map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={isPicked(category)}
              onClick={() => toggle(category)}
              className="press min-h-11 rounded-full bg-raised px-4 font-medium aria-pressed:bg-action aria-pressed:font-bold aria-pressed:text-on-action"
            >
              {category}
            </button>
          ))}
        </div>
      </fieldset>
    </EntryForm>
  )
}
