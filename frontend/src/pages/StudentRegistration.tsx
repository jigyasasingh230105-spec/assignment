import { useCallback, useEffect, useRef, useState } from 'react'
import { photoUrl } from '../api/client'
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
} from '../api/students'
import type { Student } from '../api/types'
import PageHeader from '../components/PageHeader'
import Spinner from '../components/Spinner'
import { useToast } from '../components/Toast'

interface FormState {
  roll_number: string
  name: string
  class: string
}

const emptyForm: FormState = { roll_number: '', name: '', class: '' }

export default function StudentRegistration() {
  const toast = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [editing, setEditing] = useState<Student | null>(null)
  const [saving, setSaving] = useState(false)

  const [students, setStudents] = useState<Student[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(
    async (query = '') => {
      setLoading(true)
      try {
        setStudents(await listStudents(query))
      } catch (err) {
        toast.error(
          err instanceof Error
            ? `Could not load students: ${err.message}`
            : 'Could not load students — is the backend running?',
        )
      } finally {
        setLoading(false)
      }
    },
    [toast],
  )

  useEffect(() => {
    const timer = setTimeout(() => refresh(search), 300)
    return () => clearTimeout(timer)
  }, [search, refresh])

  function handlePhotoChange(file: File | null) {
    setPhoto(file)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(file ? URL.createObjectURL(file) : null)
  }

  function clearForm() {
    setForm(emptyForm)
    setEditing(null)
    handlePhotoChange(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function startEdit(student: Student) {
    setEditing(student)
    setForm({
      roll_number: student.roll_number,
      name: student.name,
      class: student.class,
    })
    handlePhotoChange(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.roll_number.trim()) return toast.error('Roll Number is required')
    if (!form.name.trim()) return toast.error('Name is required')
    if (!form.class.trim()) return toast.error('Class is required')
    if (!editing && !photo) return toast.error('Photo is required')

    setSaving(true)
    try {
      if (editing) {
        await updateStudent(editing.id, { ...form, photo })
        toast.success('Student updated successfully')
      } else {
        await createStudent({ ...form, photo })
        toast.success('Student registered successfully')
      }
      clearForm()
      refresh(search)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save student')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(student: Student) {
    const ok = window.confirm(
      `Delete ${student.name} (Roll No. ${student.roll_number})? ` +
        'Their photo and attendance records will also be removed.',
    )
    if (!ok) return
    try {
      await deleteStudent(student.id)
      toast.success('Student deleted')
      if (editing?.id === student.id) clearForm()
      refresh(search)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete')
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200'

  return (
    <div>
      <PageHeader
        title="Student Registration"
        subtitle="Register students with a clear frontal photo for face recognition."
      />

      {/* Registration form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
      >
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          {editing
            ? `Edit Student — ${editing.name}`
            : 'Register a New Student'}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Roll Number <span className="text-rose-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.roll_number}
              onChange={(e) =>
                setForm({ ...form, roll_number: e.target.value })
              }
              placeholder="e.g. 101"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Student Name <span className="text-rose-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Aakriti Sharma"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Class <span className="text-rose-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.class}
              onChange={(e) => setForm({ ...form, class: e.target.value })}
              placeholder="e.g. 10-A"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Photograph {!editing && <span className="text-rose-500">*</span>}
              {editing && (
                <span className="text-xs font-normal text-slate-400">
                  {' '}
                  (leave empty to keep the current photo)
                </span>
              )}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
              className="block text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
          {(photoPreview || editing) && (
            <img
              src={photoPreview ?? photoUrl(editing!.photo_url)}
              alt="Preview"
              className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200"
            />
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : editing ? 'Update Student' : 'Save Student'}
          </button>
          <button
            type="button"
            onClick={clearForm}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {editing ? 'Cancel Edit' : 'Clear Form'}
          </button>
        </div>
      </form>

      {/* Students table */}
      <div className="mt-8 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <h3 className="text-base font-semibold text-slate-900">
            Registered Students ({students.length})
          </h3>
          <input
            className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="Search by roll number or name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <Spinner label="Loading students…" />
        ) : students.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No students found. Register your first student above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Photo</th>
                  <th className="px-4 py-3">Roll Number</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 sm:px-6">
                      <img
                        src={photoUrl(student.photo_url)}
                        alt={student.name}
                        className="h-11 w-11 rounded-full object-cover ring-1 ring-slate-200"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {student.roll_number}
                    </td>
                    <td className="px-4 py-3">{student.name}</td>
                    <td className="px-4 py-3">{student.class}</td>
                    <td className="px-4 py-3 text-right sm:px-6">
                      <button
                        onClick={() => startEdit(student)}
                        className="mr-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(student)}
                        className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
