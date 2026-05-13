import { apiClient } from './client'
import type { QuizDetail } from '../types'

export async function getQuizzesApi(courseId: number) {
  const { data } = await apiClient.get(`/api/v1/courses/${courseId}/quizzes`)
  return data as { quizzes: import('../types').Quiz[]; total: number }
}

export async function getQuizDetailApi(quizId: number): Promise<QuizDetail> {
  const { data } = await apiClient.get(`/api/v1/quizzes/${quizId}`)
  return data
}

export async function startAttemptApi(quizId: number) {
  const { data } = await apiClient.post(`/api/v1/quizzes/${quizId}/attempts/start`)
  return data as { status: string; attemptid: number; attempt_number: number; timestart: number; timelimit: number }
}

export async function getAttemptApi(quizId: number, attemptId: number) {
  const { data } = await apiClient.get(`/api/v1/quizzes/${quizId}/attempts/${attemptId}`)
  return data
}

export async function submitAttemptApi(quizId: number, attemptId: number, answers: Record<string, number>) {
  const { data } = await apiClient.post(`/api/v1/quizzes/${quizId}/attempts/${attemptId}/submit`, { answers })
  return data as { status: string; attempt_id: number; sumgrades: number; grade: number; max_grade: number; timefinish: number }
}

export async function getAttemptsApi(quizId: number) {
  const { data } = await apiClient.get(`/api/v1/quizzes/${quizId}/attempts`)
  console.log('[ATTEMPTS RESPONSE]', JSON.stringify(data, null, 2))
  return data as { attempts: import('../types').QuizAttempt[] }
}

export async function updateQuizApi(quizId: number, payload: {
  name?: string
  intro?: string
  timelimit?: number
  maxattempts?: number
  grade?: number
}) {
  const { data } = await apiClient.put(`/api/v1/quizzes/${quizId}`, payload)
  return data
}

export async function deleteQuizApi(quizId: number) {
  await apiClient.delete(`/api/v1/quizzes/${quizId}`)
}

export async function createQuizApi(courseId: number, payload: {
  name: string
  intro?: string
  timelimit?: number
  maxattempts?: number
  grade?: number
}) {
  const { data } = await apiClient.post(`/api/v1/courses/${courseId}/quizzes`, payload)
  return data as { quiz: import('../types').Quiz }
}

export async function addQuestionApi(quizId: number, payload: {
  name: string
  text: string
  type: string
  maxmark: number
  answers: { text: string; fraction: number }[]
}) {
  const { data } = await apiClient.post(`/api/v1/quizzes/${quizId}/questions`, payload)
  return data
}

export async function updateQuestionApi(quizId: number, questionId: number, payload: {
  name?: string
  text?: string
  maxmark?: number
  answers?: { id?: number; text: string; fraction: number }[]
}) {
  const { data } = await apiClient.put(`/api/v1/quizzes/${quizId}/questions/${questionId}`, payload)
  return data
}

export async function deleteQuestionApi(quizId: number, questionId: number) {
  await apiClient.delete(`/api/v1/quizzes/${quizId}/questions/${questionId}`)
}
