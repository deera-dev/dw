import { messages } from '@/shared/messages'
import { useOverlay } from '@/shared/use-overlay'
import { Button } from './button'
import { Choices } from './choices'
import { Icon } from './icon'
import type { ListChoice } from './list-choices'
import { SaveBar } from './save-bar'
import { Sheet } from './sheet'

const ALL = 'all'
const TOOLS = 'list-tools'

export type Option = { value: string; label: string }
export type Sort<Item> = Option & { compare: (a: Item, b: Item) => number }
export type Filter<Item> = {
  id: string
  label: string
  options: Option[]
  test: (item: Item, value: string) => boolean
}

type ListToolsProps<Item> = {
  sorts: Sort<Item>[]
  filters: Filter<Item>[]
  choice: ListChoice
  onChange: (patch: Partial<ListChoice>) => void
}

export function ListTools<Item>({
  sorts,
  filters,
  choice,
  onChange,
}: ListToolsProps<Item>) {
  const { overlay, open, close } = useOverlay()

  function pick(id: string, value: string) {
    const { [id]: _previous, ...others } = choice.filters
    onChange({ filters: value === ALL ? others : { ...others, [id]: value } })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="pill gap-2" onClick={() => open(TOOLS)}>
        <Icon name="tune" className="size-5" />
        {messages.list.tools}
      </button>
      {filters.map(({ id, options }) => {
        const active = options.find(({ value }) => value === choice.filters[id])
        return active ? (
          <button
            key={id}
            type="button"
            aria-label={messages.list.clear(active.label)}
            className="press flex min-h-11 items-center gap-1.5 rounded-full bg-action pr-3 pl-4 font-bold text-on-action"
            onClick={() => pick(id, ALL)}
          >
            {active.label}
            <Icon name="close" className="size-4" />
          </button>
        ) : null
      })}
      <Sheet title={messages.list.tools} open={overlay === TOOLS} onClose={close}>
        <div className="flex flex-col gap-4">
          {filters.map(({ id, label, options }) => (
            <Choices
              key={id}
              label={label}
              options={[{ value: ALL, label: messages.list.all }, ...options]}
              value={choice.filters[id] ?? ALL}
              onChange={(value) => pick(id, value)}
            />
          ))}
          <Choices
            label={messages.list.sort}
            options={sorts.map(({ value, label }) => ({ value, label }))}
            value={choice.sort ?? sorts[0]?.value ?? null}
            onChange={(sort) => onChange({ sort })}
          />
          <SaveBar>
            <Button onClick={close}>{messages.list.done}</Button>
          </SaveBar>
        </div>
      </Sheet>
    </div>
  )
}
