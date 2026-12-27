import { useState } from 'react'
import { matchesText } from '@/shared/match-text'
import { Field } from './field'
import { useListChoice } from './list-choices'
import { type Filter, ListTools, type Sort } from './list-tools'

const TOOLS_FROM = 8

type ListSearch<Item> = {
  id: string
  label: string
  textOf: (item: Item) => string
  sorts: Sort<Item>[]
  filters: Filter<Item>[]
}

export function useListSearch<Item>(
  items: Item[] | undefined,
  { id, label, textOf, sorts, filters }: ListSearch<Item>,
) {
  const [search, setSearch] = useState('')
  const { choice, change } = useListChoice(id)
  const active = filters.filter((filter) => choice.filters[filter.id])
  const sort = sorts.find(({ value }) => value === choice.sort) ?? sorts[0]
  const found = items
    ?.filter((item) => matchesText(textOf(item), search))
    .filter((item) =>
      active.every((filter) => filter.test(item, choice.filters[filter.id] ?? '')),
    )
  const sorted = sort ? found?.toSorted(sort.compare) : found
  const field =
    items && (items.length >= TOOLS_FROM || active.length > 0) ? (
      <div className="flex flex-col gap-3">
        <Field
          type="search"
          label={label}
          value={search}
          onChange={({ target }) => setSearch(target.value)}
        />
        <ListTools sorts={sorts} filters={filters} choice={choice} onChange={change} />
      </div>
    ) : null
  return {
    field,
    found: sorted,
    isSearching: search.trim() !== '' || active.length > 0,
  }
}
