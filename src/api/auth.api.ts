import { apiClient } from './client'
import type { LoginResponse } from '../types'

export async function loginApi(username: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient.post('/api/v1/auth/login', { username, password })
  console.log('[LOGIN RESPONSE]', JSON.stringify(data, null, 2))
  return data
}

export async function registerApi(username: string, password: string, email: string, firstname: string, lastname: string) {
  const { data } = await apiClient.post('/api/v1/auth/register', { username, password, email, firstname, lastname })
  return data
}

export async function logoutApi(refreshToken: string) {
  const { data } = await apiClient.post('/api/v1/auth/logout', { refresh_token: refreshToken })
  return data
}
