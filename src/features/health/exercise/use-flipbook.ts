import { useEffect, useState, useSyncExternalStore } from 'react'
import { frameAt } from './pictures'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function watchReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    watchReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
  )
}

export function useFlipbook(frames: number, stepMs: number, isMoving: boolean): number {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!isMoving || frames === 1) return
    const timer = setInterval(() => setStep((current) => current + 1), stepMs)
    return () => clearInterval(timer)
  }, [frames, stepMs, isMoving])
  return frameAt(step, frames)
}
