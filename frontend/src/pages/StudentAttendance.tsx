import { useEffect, useState } from 'react'
import { photoUrl } from '../api/client'
import { getStudentAttendance, listStudents } from '../api/students'
import type { Student, StudentAttendanceSummary } from '../api/types'
import PageHeader from '../components/PageHeader'
import Spinner from '../components/Spinner'
import StatCard from '../components/StatCard'
import { useToast } from '../components/Toast'

export default function StudentAttendance() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [matches, setMatches] = useState<Student[]>([])
  const [searching, setSearching] = useState(false)
  const [summary, setSummary] = useState<StudentAttendanceSummary | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)

  // Search students by roll number or name (debounced)
  useEffect(() => {
    if (!search.trim()) {
      setMatches([])
      return
    }
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        setMatches(await listStudents(search))
      } catch (err) {
        console.error(err)
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  async function selectStudent(student: Student) {
    setLoadingSummary(true)
    setMatches([])
    setSearch('')
    try {
      setSummary(await getStudentAttendance(student.id))
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load attendance',
      )
    } finally {
      setLoadingSummary(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Student Attendance"
        subtitle="Search for a student to see their attendance summary and history."
      />

      {/* Search box with results dropdown */}
      <div className="relative max-w-xl">
        <input
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          placeholder="Search by roll number or student name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search.trim() && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-slate-200">
            {searching ? (
              <p className="px-4 py-3 text-sm text-slate-500">Searching…</p>
            ) : matches.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">
                No students found.
              </p>
            ) : (
              matches.map((student) => (
                <button
                  key={student.id}
                  onClick={() => selectStudent(student)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                >
                  <img
                    src={photoUrl(student.photo_url)}
                    alt={student.name}
                    className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">
                      {student.name}
                    </span>
                    <span className="block text-xs text-slate-500">
                      Roll No. {student.roll_number} · Class {student.class}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {loadingSummary && <Spinner label="Loading attendance summary…" />}

      {summary && !loadingSummary && (
        <div className="mt-8">
          {/* Student card */}
          <div className="flex flex-wrap items-center gap-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <img
              src={photoUrl(summary.student.photo_url)}
              alt={summary.student.name}
              className="h-20 w-20 rounded-full object-cover ring-2 ring-blue-200"
            />
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {summary.student.name}
              </h3>
              <p className="text-sm text-slate-500">
                Roll No. {summary.student.roll_number} · Class{' '}
                {summary.student.class}
              </p>
            </div>
          </div>

          {/* Statistics */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Present"
              value={summary.total_present}
              tone="green"
            />
            <StatCard
              label="Total Absent"
              value={summary.total_absent}
              tone="red"
            />
            <StatCard
              label="Attendance Percentage"
              value={`${summary.percentage}%`}
              tone="blue"
            />
          </div>

          {/* History */}
          <div className="mt-6 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <h3 className="border-b border-slate-200 px-6 py-4 text-base font-semibold text-slate-900">
              Attendance History
            </h3>
            {summary.history.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">
                No attendance records yet for this student.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.history.map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50">
                        <td className="px-6 py-3 font-medium text-slate-900">
                          {record.date}
                        </td>
                        <td className="px-4 py-3">{record.time}</td>
                        <td className="px-6 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {!summary && !loadingSummary && (
        <p className="mt-10 text-center text-sm text-slate-500">
          Search for a student above to view their attendance report.
        </p>
      )}
    </div>
  )
}
