import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { MoneyNote } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { LineAmount } from './line-amount'

const line = (direction: MoneyNote['direction']): NoteLine => ({
  id: 'one',
  entry: {
    kind: 'money',
    direction,
    amount: 5_000,
    label: 'contoh',
    accountName: null,
    date: '2026-03-10',
  },
  accountId: null,
  toAccountId: null,
  category: '',
  receipt: null,
  record: null,
})

test.each([
  ['in', '+Rp5.000', 'text-money-in'],
  ['out', '-Rp5.000', 'text-money-out'],
] as const)('money %s has its own colour and sign', (direction, amount, color) => {
  render(<LineAmount line={line(direction)} words="Contoh, Rp5.000 disimpan" />)
  expect(screen.getByText(amount)).toHaveClass(color)
  expect(document.body).toHaveTextContent(`Contoh, ${amount} disimpan`)
})

test('money moved between their own accounts stays plain', () => {
  render(<LineAmount line={line('transfer')} words="Rp5.000" />)
  expect(document.body).toHaveTextContent('Rp5.000')
  expect(document.querySelector('span')).toBeNull()
})
