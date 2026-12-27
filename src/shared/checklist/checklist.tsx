import { type FormEvent, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { CheckRow } from '@/shared/ui/check-row'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { ItemForm } from './item-form'

export type ChecklistItem = { id: string; title: string; is_done: boolean }

export type ChecklistActions = {
  add: (titles: string[]) => Promise<unknown>
  update: (id: string, patch: { title?: string; is_done?: boolean }) => Promise<unknown>
  remove: (id: string) => Promise<unknown>
}

type ChecklistProps = {
  title: string
  items: ChecklistItem[] | undefined
  commonItems?: readonly string[]
  newItemLabel?: string
  describeItem?: (item: ChecklistItem) => string | null
  actions: ChecklistActions
}

export function Checklist({
  title,
  items,
  commonItems = [],
  newItemLabel = messages.checklist.newItem,
  describeItem,
  actions,
}: ChecklistProps) {
  const { overlay, open, close } = useOverlay()
  const [newTitle, setNewTitle] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const edited = items?.find(({ id }) => id === overlay)

  async function run(action: () => Promise<unknown>) {
    setProblem(null)
    setBusy(true)
    try {
      await action()
      return true
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!newTitle.trim() || busy) return
    if (await run(() => actions.add([newTitle.trim()]))) setNewTitle('')
  }

  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={title} />
      </div>
      <ul>
        {items?.map((item) => (
          <CheckRow
            crossOut
            key={item.id}
            label={item.title}
            detail={describeItem?.(item)}
            checked={item.is_done}
            onChange={(isDone) => run(() => actions.update(item.id, { is_done: isDone }))}
            action={
              <button
                type="button"
                aria-label={messages.checklist.editItem(item.title)}
                onClick={() => open(item.id)}
                className="press min-h-11 rounded-full px-3 font-medium text-muted"
              >
                {messages.actions.edit}
              </button>
            }
          />
        ))}
      </ul>
      <form onSubmit={submit} className="flex flex-col gap-3 px-gutter pt-3">
        <div className="flex items-center gap-2">
          <Field
            className="flex-1"
            label={newItemLabel}
            autoComplete="off"
            value={newTitle}
            onChange={({ target }) => setNewTitle(target.value)}
          />
          <button type="submit" disabled={busy} className="pill min-h-13">
            {messages.checklist.add}
          </button>
        </div>
        {items?.length === 0 && commonItems.length > 0 ? (
          <Button
            quiet
            disabled={busy}
            onClick={() => run(() => actions.add([...commonItems]))}
          >
            {messages.checklist.useCommonItems}
          </Button>
        ) : null}
        <FormMessage problem={problem} />
      </form>
      <Sheet title={messages.checklist.edit} open={Boolean(edited)} onClose={close}>
        {edited ? <ItemForm item={edited} actions={actions} onClose={close} /> : null}
      </Sheet>
    </section>
  )
}
