import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import type { User } from '../types'

type AuthState = {
  user: User | null
  token: string | null
  isLoading: boolean
  setAuth: (user: User, token: string, refreshToken: string) => Promise<void>
  clearAuth: () => Promise<void>
  loadFromStorage: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,

  setAuth: async (user, token, refreshToken) => {
    await SecureStore.setItemAsync('token', token)
    await SecureStore.setItemAsync('refreshToken', refreshToken)
    await SecureStore.setItemAsync('user', JSON.stringify(user))
    set({ user, token })
  },

  clearAuth: async () => {
    await SecureStore.deleteItemAsync('token')
    await SecureStore.deleteItemAsync('refreshToken')
    await SecureStore.deleteItemAsync('user')
    set({ user: null, token: null })
  },

  loadFromStorage: async () => {
    try {
      const token = await SecureStore.getItemAsync('token')
      const userJson = await SecureStore.getItemAsync('user')
      if (token && userJson) {
        set({ token, user: JSON.parse(userJson), isLoading: false })
      } else {
        set({ isLoading: false })
      }
    } catch {
      set({ isLoading: false })
    }
  },
}))
