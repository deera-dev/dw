import { create } from 'zustand'

const KEY = 'dw-share-location'

function readChoice(): boolean {
  try {
    return localStorage.getItem(KEY) === 'yes'
  } catch {
    return false
  }
}

type DeviceSharing = {
  isOn: boolean
  isRefused: boolean
  turn: (isOn: boolean) => void
  refuse: () => void
}

export const useDeviceSharing = create<DeviceSharing>((set) => ({
  isOn: readChoice(),
  isRefused: false,
  turn: (isOn) => {
    try {
      if (isOn) localStorage.setItem(KEY, 'yes')
      else localStorage.removeItem(KEY)
    } catch {
      set({ isOn })
    }
    set({ isOn, isRefused: false })
  },
  refuse: () => set({ isRefused: true }),
}))
