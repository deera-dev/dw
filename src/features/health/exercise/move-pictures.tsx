import { useState } from 'react'
import { messages } from '@/shared/messages'
import { type PictureId, pictures, readPicture } from './pictures'
import { useFlipbook, useReducedMotion } from './use-flipbook'

const IMAGE = 'max-h-60 w-full object-contain'

function Flipbook({ id, isMoving }: { id: PictureId; isMoving: boolean }) {
  const { addresses, width, height, stepMs } = readPicture(id)
  const shown = useFlipbook(addresses.length, stepMs, isMoving)
  return (
    <span className="grid min-w-0 flex-1">
      {addresses.map((address, index) => (
        <img
          key={address}
          src={address}
          alt=""
          width={width}
          height={height}
          loading="lazy"
          className={`${IMAGE} [grid-area:1/1] ${index === shown ? '' : 'opacity-0'}`}
        />
      ))}
    </span>
  )
}

function StillFrames({ id }: { id: PictureId }) {
  const { addresses, width, height } = readPicture(id)
  const ends = addresses.filter(
    (_, index) => index === 0 || index === addresses.length - 1,
  )
  return ends.map((address) => (
    <span key={address} className="min-w-0 flex-1">
      <img
        src={address}
        alt=""
        width={width}
        height={height}
        loading="lazy"
        className={IMAGE}
      />
    </span>
  ))
}

type MovePicturesProps = {
  name: string
  ids: readonly PictureId[]
  isDone: boolean
}

export function MovePictures({ name, ids, isDone }: MovePicturesProps) {
  const isStill = useReducedMotion()
  const [isPaused, setIsPaused] = useState(false)
  if (ids.length === 0) return null

  const style = `flex w-full items-center gap-4 bg-raised px-gutter py-4 ${
    isDone ? 'opacity-50' : ''
  }`
  if (isStill || ids.every((id) => pictures[id].frames === 1)) {
    return (
      <div role="img" aria-label={messages.health.pictureOf(name)} className={style}>
        {ids.map((id) => (
          <StillFrames key={id} id={id} />
        ))}
      </div>
    )
  }
  return (
    <button
      type="button"
      aria-label={messages.health.stopPicture(name)}
      aria-pressed={isPaused}
      onClick={() => setIsPaused(!isPaused)}
      className={`${style} -outline-offset-3`}
    >
      {ids.map((id) => (
        <Flipbook key={id} id={id} isMoving={!isPaused && !isDone} />
      ))}
    </button>
  )
}
