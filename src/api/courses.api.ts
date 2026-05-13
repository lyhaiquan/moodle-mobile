import { apiClient } from './client'
import type { Course } from '../types'

export async function getCoursesApi(): Promise<{ courses: Course[]; total: number }> {
  const { data } = await apiClient.get('/api/v2/courses')
  return data
}

export async function getCourseDetailApi(courseId: number) {
  const { data } = await apiClient.get(`/api/v1/courses/${courseId}`)
  return data
}
