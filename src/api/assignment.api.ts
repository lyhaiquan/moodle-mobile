import { apiClient } from './client'
import type { Assignment, AssignmentSubmission } from '../types'

export async function getAssignmentsApi(courseId: number) {
  const { data } = await apiClient.get(`/api/v1/courses/${courseId}/assignments`)
  return data as { assignments: Assignment[]; total: number }
}

export async function getAssignmentDetailApi(assignmentId: number) {
  const { data } = await apiClient.get(`/api/v1/assignments/${assignmentId}`)
  return data as { assignment: Assignment }
}

export async function createAssignmentApi(courseId: number, payload: {
  name: string
  intro?: string
  duedate?: number
  allowsubmissionsfromdate?: number
  submissiontype?: string
  grade?: number
}) {
  const { data } = await apiClient.post(`/api/v1/courses/${courseId}/assignments`, payload)
  return data as { assignment: Assignment }
}

export async function updateAssignmentApi(assignmentId: number, payload: {
  name?: string
  intro?: string
  duedate?: number
  allowsubmissionsfromdate?: number
  grade?: number
}) {
  const { data } = await apiClient.put(`/api/v1/assignments/${assignmentId}`, payload)
  return data
}

export async function deleteAssignmentApi(assignmentId: number) {
  await apiClient.delete(`/api/v1/assignments/${assignmentId}`)
}

export async function submitAssignmentApi(assignmentId: number, payload: { text: string }) {
  const { data } = await apiClient.post(`/api/v1/assignments/${assignmentId}/submissions`, payload)
  return data as { submission: AssignmentSubmission }
}

export async function submitAssignmentFileApi(assignmentId: number, payload: {
  name: string
  mimetype?: string
  data: string
}) {
  const { data } = await apiClient.post(`/api/v1/assignments/${assignmentId}/submissions/files`, payload, {
    timeout: 60000,
  })
  return data as { submission: AssignmentSubmission }
}

export async function getMySubmissionApi(assignmentId: number) {
  const { data } = await apiClient.get(`/api/v1/assignments/${assignmentId}/submissions/my`)
  return data as { submission: AssignmentSubmission | null }
}

export async function getAllSubmissionsApi(assignmentId: number) {
  const { data } = await apiClient.get(`/api/v1/assignments/${assignmentId}/submissions`)
  return data as { submissions: AssignmentSubmission[] }
}

export async function gradeSubmissionApi(assignmentId: number, submissionId: number, payload: {
  grade: number
  feedback?: string
}) {
  const { data } = await apiClient.put(
    `/api/v1/assignments/${assignmentId}/submissions/${submissionId}/grade`,
    payload,
  )
  return data
}
