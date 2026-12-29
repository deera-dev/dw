import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { directionOf, SignedAmount } from './signed-amount'

test('money in is green with a plus, money out red with a minus', () => {
  render(
    <>
      <SignedAmount direction={directionOf('pemasukan')} amount={50_000} />
      <SignedAmount direction={directionOf('pengeluaran')} amount={20_000} hasCurrency />
    </>,
  )
  expect(screen.getByText('+50.000')).toHaveClass('text-money-in')
  expect(screen.getByText('-Rp20.000')).toHaveClass('text-money-out')
})

test('nothing has no sign and no colour', () => {
  render(<SignedAmount direction="out" amount={0} hasCurrency />)
  expect(screen.getByText('Rp0')).not.toHaveClass('text-money-out')
})
