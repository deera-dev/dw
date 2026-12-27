const EVENING_HOUR = 18

export type WaterProgress = { fill: number; missing: number; isLate: boolean }

export function waterProgress(
  glasses: number,
  target: number,
  hour: number,
): WaterProgress {
  const missing = Math.max(0, target - glasses)
  return {
    fill: target > 0 ? Math.min(1, glasses / target) : 0,
    missing,
    isLate: hour >= EVENING_HOUR && missing > 0,
  }
}
