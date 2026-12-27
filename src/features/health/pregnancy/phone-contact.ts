export type PhoneContact = { name: string; phone: string }

type ContactPicker = {
  select: (properties: ['name', 'tel']) => Promise<{ name?: string[]; tel?: string[] }[]>
}

function contactPicker(): ContactPicker | null {
  return 'contacts' in navigator && 'ContactsManager' in window
    ? (navigator.contacts as ContactPicker)
    : null
}

export function canPickContact(): boolean {
  return contactPicker() !== null
}

export async function pickContact(): Promise<PhoneContact | null> {
  const [picked] = (await contactPicker()?.select(['name', 'tel'])) ?? []
  return picked ? { name: picked.name?.[0] ?? '', phone: picked.tel?.[0] ?? '' } : null
}
