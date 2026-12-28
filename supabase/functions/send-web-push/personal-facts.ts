export type Errand = {
  id: string
  title: string
  assignedTo: string | null
  assignedName: string | null
  createdBy: string
  createdName: string | null
  createdAt: string
  dueOn: string | null
  dueTime: string | null
  doneAt: string | null
  doneBy: string | null
  doneName: string | null
}

export type HouseholdFact = {
  id: string
  kind: string
  title: string
  dueOn: string
  remindDays: number
}

export type Outing = {
  reminderId: string
  place: string | null
  travelMinutes: number | null
  bring: string[]
}

export type PersonalFacts = {
  errands: Errand[]
  facts: HouseholdFact[]
  outings: Outing[]
  trips: { id: string; destination: string; day: string; left: string[] }[]
  area: { latitude: number; longitude: number } | null
}
