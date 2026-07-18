import { useEffect, useState } from 'react'
import { listAttendance, listClasses } from '../api/attendance'
import type { AttendancePage } from '../api/types'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import Spinner from '../components/Spinner'

export default function AttendanceList() {
  const [search, setSearch] = useState('')
  const [studentClass, setStudentClass] = useState('')
  const [date, setDate] = useState('')
  const [page, setPage] = useState(1)
  const [classes, setClasses] = useState<string[]>([])

  const [data, setData] = useState<AttendancePage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listClasses().then(setClasses).catch(console.error)
  }, [])

  // Reset to page 1 whenever a filter changes
  useEffect(() => {
    setPage(1)
  }, [search, studentClass, date])

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        setData(await listAttendance({ search, studentClass, date, page, limit: 10 }))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load attendance')
      } finally {
        setLoading(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search, studentClass, date, page])

  const inputClass =
    'rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200'

  return (
    <div>
      <PageHeader
        title="Attendance List"
        subtitle="All attendance records, newest first."
      />

      <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        {/* Filters */}
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input
            className={inputClass}
            placeholder="Search roll number or name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={inputClass}
            value={studentClass}
            onChange={(e) => setStudentClass(e.target.value)}
          >
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            className={inputClass}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button
            onClick={() => {
              setSearch('')
              setStudentClass('')
              setDate('')
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Clear Filters
          </button>
        </div>

        {loading ? (
          <Spinner label="Loading attendance…" />
        ) : error ? (
          <p className="px-6 py-10 text-center text-sm text-rose-600">{error}</p>
        ) : !data || data.items.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No attendance records found.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 sm:px-6">Date</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Roll Number</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3 sm:px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900 sm:px-6">
                        {record.date}
                      </td>
                      <td className="px-4 py-3">{record.time}</td>
                      <td className="px-4 py-3">{record.roll_number}</td>
                      <td className="px-4 py-3">{record.name}</td>
                      <td className="px-4 py-3">{record.class}</td>
                      <td className="px-4 py-3 sm:px-6">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  )
}
