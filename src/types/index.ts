export type User = {
  id: number
  username: string
  fullname: string
  email: string
  role: string
}

export type AuthTokens = {
  access_token: string
  refresh_token: string
}

export type LoginResponse = {
  status: string
  token_type: string
  access_token: string
  access_token_expires_in: number
  refresh_token: string
  user: User
}

export type Course = {
  id: number
  shortname: string
  fullname: string
  summary: string
  category_id: number
  category_name: string
  startdate: number
  enddate: number
  image_url: string
}

export type Quiz = {
  id: number
  name: string
  intro: string
  timeopen: number
  timeclose: number
  timelimit: number
  maxattempts: number
  grade: number
}

export type QuizAnswer = {
  id: number
  text: string
  fraction?: number
}

export type QuizQuestion = {
  slot: number
  page: number
  maxmark: number
  state?: string
  question: {
    id: number
    type: string
    name: string
    text: string
    answers: QuizAnswer[]
  }
}

export type QuizDetail = {
  status: string
  quiz: Quiz & { sumgrades: number; shuffleanswers: boolean }
  total_questions: number
  questions: QuizQuestion[]
}

export type QuizAttempt = {
  id: number
  attempt_number: number
  state: string
  timestart: number
  timefinish: number
  sumgrades: number | null
  grade?: number
}

export type ApiError = {
  status: 'error'
  code: string
  message: string
}

export type Assignment = {
  id: number
  course_id: number
  name: string
  intro: string
  duedate: number
  allowsubmissionsfromdate: number
  maxbytes: number
  submissiontype: 'text' | 'file' | 'both'
  grade: number
}

export type AssignmentFile = {
  id: number
  name: string
  stored_name: string
  url: string
  mimetype: string
  size: number
}

export type AssignmentSubmission = {
  id: number
  assignment_id: number
  user_id: number
  username?: string
  fullname?: string
  status: 'submitted' | 'draft' | 'new'
  timemodified: number
  text?: string
  files?: AssignmentFile[]
  grade?: number
  feedback?: string
}
