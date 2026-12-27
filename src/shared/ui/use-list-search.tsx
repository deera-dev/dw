import { useState } from 'react'
import { Field } from './field'

const SEARCH_FROM = 8

export function useListSearch<Item>(
  items: Item[] | undefined,
  label: string,
  textOf: (item: Item) => string,
) {
  const [search, setSearch] = useState('')
  const words = search.trim().toLowerCase()
  const found = items?.filter((item) => textOf(item).toLowerCase().includes(words))
  const field =
    items && items.length >= SEARCH_FROM ? (
      <Field
        type="search"
        label={label}
        value={search}
        onChange={({ target }) => setSearch(target.value)}
      />
    ) : null
  return { field, found, isSearching: words !== '' }
}
