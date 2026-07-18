import { apiGet, apiJson } from './client'
import type { AttendancePage, MarkAttendanceResult } from './types'

export interface AttendanceFilters {
  search?: string
  studentClass?: string
  date?: string
  page?: number
  limit?: number
}

export function listAttendance(
  filters: AttendanceFilters = {},
): Promise<AttendancePage> {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.studentClass) params.set('student_class', filters.studentClass)
  if (filters.date) params.set('date', filters.date)
  params.set('page', String(filters.page ?? 1))
  params.set('limit', String(filters.limit ?? 10))
  return apiGet<AttendancePage>(`/api/attendance?${params.toString()}`)
}

export function markAttendance(studentId: string): Promise<MarkAttendanceResult> {
  return apiJson<MarkAttendanceResult>('POST', '/api/attendance', {
    student_id: studentId,
  })
}

export function listClasses(): Promise<string[]> {
  return apiGet<string[]>('/api/attendance/classes')
}
