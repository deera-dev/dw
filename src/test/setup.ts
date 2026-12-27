import { notifyManager } from '@tanstack/react-query'
import { act } from '@testing-library/react-native'

notifyManager.setNotifyFunction((notify) => {
  act(notify)
})
