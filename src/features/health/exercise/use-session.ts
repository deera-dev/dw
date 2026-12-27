import { useEffect, useRef, useState } from 'react'
import { estimateSeconds, type ProgramItem } from './program'

const REST_SECONDS = 10

type Step = { index: number; isResting: boolean; secondsLeft: number }

function startOf(items: ProgramItem[], index: number): Step {
  const item = items[index]
  return { index, isResting: false, secondsLeft: item ? estimateSeconds(item) : 0 }
}

export function useSession(
  items: ProgramItem[],
  record: (item: ProgramItem) => Promise<unknown>,
  onEnd: () => void,
) {
  const [step, setStep] = useState(() => startOf(items, 0))
  const [isPaused, setIsPaused] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const item = items[step.index]

  function goOn() {
    const index = step.index + 1
    if (index >= items.length) return onEnd()
    setStep({ index, isResting: true, secondsLeft: REST_SECONDS })
  }

  async function finish() {
    if (!item || isBusy) return
    setIsBusy(true)
    try {
      await record(item)
      goOn()
    } catch {
      setIsPaused(true)
    }
    setIsBusy(false)
  }

  function startNow() {
    setStep(startOf(items, step.index))
  }

  function tick() {
    if (document.hidden) return
    if (step.secondsLeft > 1) {
      return setStep({ ...step, secondsLeft: step.secondsLeft - 1 })
    }
    if (step.isResting) startNow()
    else finish()
  }

  const latestTick = useRef(tick)
  useEffect(() => {
    latestTick.current = tick
  })
  useEffect(() => {
    if (isPaused || isBusy) return
    const timer = setInterval(() => latestTick.current(), 1000)
    return () => clearInterval(timer)
  }, [isPaused, isBusy])

  return { ...step, item, isPaused, isBusy, setIsPaused, finish, startNow, skip: goOn }
}
