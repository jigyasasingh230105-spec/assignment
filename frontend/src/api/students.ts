import { apiForm, apiGet, apiJson } from './client'
import type { Student, StudentAttendanceSummary } from './types'

export interface StudentFormInput {
  roll_number: string
  name: string
  class: string
  photo: File | null
}

function buildForm(input: StudentFormInput): FormData {
  const form = new FormData()
  form.append('roll_number', input.roll_number)
  form.append('name', input.name)
  form.append('class', input.class)
  if (input.photo) form.append('photo', input.photo)
  return form
}

export function listStudents(search = ''): Promise<Student[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiGet<Student[]>(`/api/students${params}`)
}

export function createStudent(input: StudentFormInput): Promise<Student> {
  return apiForm<Student>('POST', '/api/students', buildForm(input))
}

export function updateStudent(
  id: string,
  input: StudentFormInput,
): Promise<Student> {
  return apiForm<Student>('PUT', `/api/students/${id}`, buildForm(input))
}

export function deleteStudent(id: string): Promise<{ message: string }> {
  return apiJson<{ message: string }>('DELETE', `/api/students/${id}`)
}

export function getStudentAttendance(
  id: string,
): Promise<StudentAttendanceSummary> {
  return apiGet<StudentAttendanceSummary>(`/api/students/${id}/attendance`)
}
