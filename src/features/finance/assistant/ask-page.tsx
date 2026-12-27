import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState } from 'react'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { LoadError } from '@/shared/ui/load-error'
import { useAllTransactions } from '../use-finance'
import { usualCategory } from '../usual-category'
import type { Wish } from './advice'
import { Answer } from './answer'
import { AskForm } from './ask-form'
import { wishOf } from './ask-search'
import { useAdvice } from './use-assistant'

export function AskPage() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/money/ask' })
  const { data: transactions = [], isPending } = useAllTransactions()
  const [isEditing, setIsEditing] = useState(false)
  const usual = search.name
    ? usualCategory(transactions, 'pengeluaran', search.name)
    : null
  const category = search.category ?? usual
  const wish = wishOf({ ...search, ...(category && { category }) })
  const { data: advice, isError } = useAdvice(isEditing ? null : wish)

  function ask(next: Wish) {
    navigate({ to: '/money/ask', search: next, replace: true })
    setIsEditing(false)
  }

  function askAnother() {
    navigate({ to: '/money/ask', search: {}, replace: true })
    setIsEditing(false)
  }

  const isGuessing = isPending && Boolean(search.name && search.price)
  if (isEditing || (!wish && !isGuessing)) {
    return (
      <>
        <BackTitle title={messages.assistant.title} to="/money/plan" />
        <AskForm key={search.name} start={search} onAsk={ask} />
      </>
    )
  }
  return (
    <>
      <BackTitle title={search.name ?? messages.assistant.title} to="/money/plan" />
      {isError ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      {advice || isError ? null : (
        <p role="status" className="px-gutter text-muted">
          {messages.loading}
        </p>
      )}
      {wish && advice ? (
        <Answer
          key={`${wish.name}-${wish.price}-${wish.category}`}
          wish={wish}
          advice={advice}
          purchaseId={search.purchase}
          onEdit={() => setIsEditing(true)}
          onAskAnother={askAnother}
        />
      ) : null}
    </>
  )
}
