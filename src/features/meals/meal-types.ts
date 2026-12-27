export const MEAL_TYPES = ['sarapan', 'siang', 'malam'] as const

export type MealType = (typeof MEAL_TYPES)[number]
