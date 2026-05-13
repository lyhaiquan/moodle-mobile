import axios from 'axios'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

function resolveBaseUrl(): string {
  // Ưu tiên dùng env nếu có
  const envUrl = process.env.EXPO_PUBLIC_API_URL
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl
  }

  // Auto-detect IP từ Expo dev server (chỉ chạy trong dev mode)
  const hostUri =
    (Constants.expoConfig as any)?.hostUri ??
    (Constants as any).manifest?.hostUri ??
    (Constants as any).manifest2?.extra?.expoGo?.developer?.hostUri
  if (hostUri) {
    const host = String(hostUri).split(':')[0]
    return `http://${host}:3001`
  }

  return envUrl ?? 'http://localhost:3001'
}

const BASE_URL = resolveBaseUrl()
console.log('[API] Base URL:', BASE_URL)

export function absoluteApiUrl(url: string) {
  if (!url) return url
  if (/^https?:\/\//i.test(url)) return url
  return `${BASE_URL}${url.startsWith('/') ? url : `/${url}`}`
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach token to every request
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401: try refresh, then logout
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken')
        if (!refreshToken) throw new Error('no refresh token')
        const { data } = await axios.post(`${BASE_URL}/api/v1/auth/refresh`, { refresh_token: refreshToken })
        await SecureStore.setItemAsync('token', data.access_token)
        original.headers.Authorization = `Bearer ${data.access_token}`
        return apiClient(original)
      } catch {
        await SecureStore.deleteItemAsync('token')
        await SecureStore.deleteItemAsync('refreshToken')
        // Auth store will react to missing token on next request
      }
    }
    return Promise.reject(error)
  },
)
