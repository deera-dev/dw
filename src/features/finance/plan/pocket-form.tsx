import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { usePeople } from '@/shared/use-people'
import { toAmountText } from '../amount-text'
import { CategoryPicker } from './category-picker'
import { LEFTOVERS, type MoneyPlan, POCKET_KINDS, type Pocket } from './plan'
import { SHARED, usePocketForm } from './use-pocket-form'

const KINDS = POCKET_KINDS.map((value) => ({ value, label: messages.plan.groups[value] }))
const LEFTOVER_OPTIONS = LEFTOVERS.map((value) => ({
  value,
  label: messages.plan.leftovers[value],
}))

type PocketFormProps = {
  plan: MoneyPlan
  edited: Pocket | undefined
  onClose: () => void
  onRemoved?: () => void
}

export function PocketForm({ plan, edited, onClose, onRemoved }: PocketFormProps) {
  const people = usePeople()
  const { values, change, knownCategories, save, remove } = usePocketForm(plan, edited)

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      onRemoved={onRemoved}
      removal={
        edited && {
          question: `${messages.plan.deletePocket} ${edited.name}`,
          remove: () => remove(edited.id),
        }
      }
    >
      <Field
        label={messages.plan.name}
        autoComplete="off"
        maxLength={40}
        value={values.name}
        onChange={({ target }) => change({ name: target.value })}
      />
      <Choices
        label={messages.plan.kind}
        options={KINDS}
        value={values.kind}
        onChange={(kind) => change({ kind })}
      />
      {values.kind === 'bill' ? (
        <Field
          label={messages.plan.dueDay}
          inputMode="numeric"
          autoComplete="off"
          value={values.dueDay}
          onChange={({ target }) => change({ dueDay: target.value })}
        />
      ) : null}
      {values.kind === 'goal' ? (
        <Field
          label={messages.plan.target}
          inputMode="numeric"
          autoComplete="off"
          value={values.target}
          onChange={({ target }) => change({ target: toAmountText(target.value) })}
        />
      ) : (
        <Choices
          label={messages.plan.leftover}
          options={LEFTOVER_OPTIONS}
          value={values.leftover}
          onChange={(leftover) => change({ leftover })}
        />
      )}
      <Choices
        label={messages.plan.owner}
        options={[
          { value: SHARED, label: messages.plan.shared },
          ...people.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        value={values.owner}
        onChange={(owner) => change({ owner })}
      />
      <CategoryPicker
        known={knownCategories}
        picked={values.categories}
        onChange={(categories) => change({ categories })}
      />
    </EntryForm>
  )
}
