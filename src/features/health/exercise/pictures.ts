type Picture = {
  frames: 1 | 2 | 3
  width: number
  height: number
  stepMs?: number
}

export const pictures = {
  'push-up': { frames: 2, width: 359, height: 212 },
  'knee-push-up': { frames: 2, width: 507, height: 340 },
  'chair-dip': { frames: 2, width: 416, height: 487 },
  plank: { frames: 1, width: 476, height: 206 },
  'side-plank': { frames: 1, width: 408, height: 195 },
  squat: { frames: 3, width: 288, height: 508, stepMs: 600 },
  lunge: { frames: 2, width: 336, height: 495 },
  'glute-bridge': { frames: 2, width: 444, height: 215 },
  'wall-sit': { frames: 1, width: 264, height: 470 },
  'sit-up': { frames: 2, width: 499, height: 228 },
  'bicycle-crunch': { frames: 1, width: 503, height: 189 },
  'jumping-jack': { frames: 3, width: 397, height: 486, stepMs: 300 },
  march: { frames: 2, width: 220, height: 500, stepMs: 700 },
  walk: { frames: 2, width: 176, height: 500, stepMs: 500 },
  stairs: { frames: 2, width: 204, height: 508 },
  'mountain-climber': { frames: 2, width: 468, height: 330, stepMs: 700 },
  'cat-cow': { frames: 2, width: 444, height: 334, stepMs: 2000 },
  'childs-pose': { frames: 1, width: 480, height: 227 },
  'forward-fold': { frames: 1, width: 471, height: 314 },
  butterfly: { frames: 1, width: 426, height: 418 },
  'arm-circles': { frames: 1, width: 412, height: 469 },
  'shoulder-stretch': { frames: 1, width: 222, height: 487 },
  'quad-stretch': { frames: 1, width: 210, height: 470 },
  'calf-stretch': { frames: 1, width: 404, height: 448 },
} as const satisfies Record<string, Picture>

export type PictureId = keyof typeof pictures

export type PictureIds = readonly [PictureId, ...PictureId[]]

const STEP_MS = 1100

export function readPicture(id: PictureId) {
  const { frames, width, height, stepMs = STEP_MS }: Picture = pictures[id]
  const addresses = Array.from(
    { length: frames },
    (_, index) => `/moves/${id}-${index + 1}.svg`,
  )
  return { addresses, width, height, stepMs }
}

export function frameAt(step: number, frames: number): number {
  const lastFrame = frames - 1
  if (lastFrame === 0) return 0
  const position = step % (lastFrame * 2)
  return position <= lastFrame ? position : lastFrame * 2 - position
}
