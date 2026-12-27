import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MovePictures } from './move-pictures'

const visibleFrames = () =>
  [...document.querySelectorAll('img')]
    .filter((image) => !image.classList.contains('opacity-0'))
    .map((image) => image.getAttribute('src'))

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('moves until it is pressed', async () => {
  render(<MovePictures name="Push-up" ids={['push-up']} isDone={false} />)
  expect(visibleFrames()).toEqual(['/moves/push-up-1.svg'])
  wait(1100)
  expect(visibleFrames()).toEqual(['/moves/push-up-2.svg'])
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(screen.getByRole('button', { name: 'Hentikan gambar Push-up' }))
  const stopped = visibleFrames()
  wait(5000)
  expect(visibleFrames()).toEqual(stopped)
})

test('shows the first and the last position when the phone asks for less motion', () => {
  const matchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((media) =>
    Object.assign(matchMedia(media), { matches: true }),
  )
  render(<MovePictures name="Squat" ids={['squat']} isDone={false} />)
  expect(screen.queryByRole('button')).toBeNull()
  expect(visibleFrames()).toEqual(['/moves/squat-1.svg', '/moves/squat-3.svg'])
})

test('shows nothing for a move without a fitting picture', () => {
  const { container } = render(<MovePictures name="Tangga" ids={[]} isDone={false} />)
  expect(container).toBeEmptyDOMElement()
})
