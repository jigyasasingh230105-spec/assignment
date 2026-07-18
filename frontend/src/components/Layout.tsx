import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Student Registration', icon: '👤' },
  { to: '/attendance', label: 'Face Recognition Attendance', icon: '📷' },
  { to: '/attendance-list', label: 'Attendance List', icon: '📋' },
  { to: '/student-attendance', label: 'Student Attendance', icon: '📊' },
]

export default function Layout() {
  const [open, setOpen] = useState(false)

  const nav = (
    <nav className="flex flex-col gap-1 p-4">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          <span aria-hidden>{item.icon}</span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col bg-slate-900 lg:flex">
        <div className="border-b border-slate-800 px-5 py-6">
          <h1 className="text-lg font-bold text-white">Smart Attendance</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Face Recognition System
          </p>
        </div>
        {nav}
      </aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-6">
              <h1 className="text-lg font-bold text-white">Smart Attendance</h1>
              <button
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white"
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="flex items-center gap-3 bg-slate-900 px-4 py-3 lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="text-2xl text-white"
            aria-label="Open menu"
          >
            ☰
          </button>
          <span className="font-semibold text-white">Smart Attendance</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
