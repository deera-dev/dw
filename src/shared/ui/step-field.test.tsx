import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { StepField } from './step-field'

function Example({ start }: { start: string }) {
  const [value, setValue] = useState(start)
  return (
    <StepField label="Gelas" lowest={1} highest={9} value={value} onChange={setValue} />
  )
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const hold = (ms: number) => {
  for (let passed = 0; passed < ms; passed += 20) act(() => vi.advanceTimersByTime(20))
}

test('keeps going while the button is held and stops at the limit', () => {
  render(<Example start="3" />)
  const more = screen.getByRole('button', { name: 'Tambah Gelas' })
  fireEvent.pointerDown(more)
  hold(600)
  fireEvent.pointerUp(more)
  fireEvent.click(more)
  expect(screen.getByLabelText('Gelas')).toHaveValue('6')
  fireEvent.pointerDown(more)
  hold(1000)
  expect(screen.getByLabelText('Gelas')).toHaveValue('9')
  expect(more).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Kurangi Gelas' }))
  hold(1000)
  expect(screen.getByLabelText('Gelas')).toHaveValue('8')
})

test('does not make up a value when there is none', () => {
  render(<Example start="" />)
  expect(screen.getByRole('button', { name: 'Tambah Gelas' })).toBeDisabled()
})
