export interface Student {
  id: string
  roll_number: string
  name: string
  class: string
  photo_url: string
  created_at: string | null
}

export interface AttendanceRecord {
  id: string
  student_id: string
  date: string
  time: string
  status: string
  roll_number?: string
  name?: string
  class?: string
  photo_url?: string
}

export interface AttendancePage {
  items: AttendanceRecord[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface StudentAttendanceSummary {
  student: Student
  total_present: number
  total_absent: number
  total_days: number
  percentage: number
  history: AttendanceRecord[]
}

export interface RecognizeResult {
  recognized: boolean
  message?: string
  student?: Student
  confidence?: number
}

export interface MarkAttendanceResult {
  message: string
  attendance: AttendanceRecord
  student: Student
}
