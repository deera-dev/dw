import type { ItemKind } from './item'

export type Biller = {
  reads: 'bill'
  label: string
  names?: string[]
  repeats?: boolean
}

export type Setting =
  | Biller
  | { reads: 'receipt' | 'renewal' | 'food' }
  | { reads: 'order' | 'notice'; label: string }
  | { reads: 'booking'; label: string; kind?: Exclude<ItemKind, 'bill' | 'order'> }

export type Settings = Record<string, Setting>

const FEWEST_PARTS = 2

export function settingOf(sender: string, settings: Settings): Setting | null {
  const parts = sender.split('@').at(-1)?.split('.') ?? []
  const domains = parts
    .slice(0, 1 - FEWEST_PARTS)
    .map((_, index) => parts.slice(index).join('.'))
  const known = [sender, ...domains].find((name) => Object.hasOwn(settings, name))
  return known ? (settings[known] ?? null) : null
}

export function billerIn(text: string, settings: Settings): Biller | null {
  const words = text.toLowerCase()
  const billers = Object.values(settings).filter((setting) => setting.reads === 'bill')
  return (
    billers.find(({ names = [] }) =>
      names.some((name) => words.includes(name.toLowerCase())),
    ) ?? null
  )
}
