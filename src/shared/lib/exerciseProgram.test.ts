import { getWeightGoalEstimate } from './exerciseProgram'

test('estimates the weeks to lose weight at half a kilo a week', () => {
  expect(getWeightGoalEstimate(70, 170)).toMatchObject({
    direction: 'turun',
    deltaKg: 3.8,
    estimatedWeeks: 8,
  })
})

test('estimates the weeks to gain weight', () => {
  expect(getWeightGoalEstimate(50, 170)).toMatchObject({
    direction: 'naik',
    deltaKg: 3.5,
    estimatedWeeks: 7,
  })
})
