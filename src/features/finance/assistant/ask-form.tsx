import { type FormEvent, useState } from 'react'
import { messages } from '@/shared/messages'
import { AmountField } from '@/shared/ui/amount-field'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { goToNextField } from '@/shared/ui/next-field'
import { CategoryField } from '../category-field'
import { useCategorySuggestions } from '../use-category-suggestions'
import { useAllTransactions } from '../use-finance'
import { usualCategory } from '../usual-category'
import type { Wish } from './advice'
import type { AskSearch } from './ask-search'

type AskFormProps = { start: AskSearch; onAsk: (wish: Wish) => void }

export function AskForm({ start, onAsk }: AskFormProps) {
  const [name, setName] = useState(start.name ?? '')
  const [price, setPrice] = useState(start.price ? String(start.price) : '')
  const [picked, setPicked] = useState(start.category ?? null)
  const [problem, setProblem] = useState<string | null>(null)
  const { data: transactions = [] } = useAllTransactions()
  const suggestions = useCategorySuggestions('pengeluaran')
  const category = picked ?? usualCategory(transactions, 'pengeluaran', name) ?? ''

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setProblem(messages.assistant.whatMissing)
    if (!(Number(price) > 0)) return setProblem(messages.assistant.priceMissing)
    if (!category.trim()) return setProblem(messages.review.categoryMissing)
    onAsk({ name: name.trim(), price: Number(price), category: category.trim() })
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={goToNextField}
      noValidate
      className="flex flex-col gap-4 px-gutter pb-8"
    >
      <Field
        label={messages.assistant.what}
        autoComplete="off"
        maxLength={80}
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <AmountField label={messages.assistant.price} digits={price} onChange={setPrice} />
      <CategoryField value={category} suggestions={suggestions} onChange={setPicked} />
      <FormMessage problem={problem} />
      <Button type="submit">{messages.assistant.ask}</Button>
    </form>
  )
}
