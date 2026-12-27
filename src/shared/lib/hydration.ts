export const WATER_GLASS_ML = 250

export function glassesToMl(glasses: number): number {
  return glasses * WATER_GLASS_ML
}

export function formatMl(ml: number): string {
  if (ml >= 1000) {
    const liters = ml / 1000
    return `${liters % 1 === 0 ? liters.toFixed(0) : liters.toFixed(1)} L`
  }
  return `${ml} ml`
}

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
