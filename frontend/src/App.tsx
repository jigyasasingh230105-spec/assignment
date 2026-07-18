import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AttendanceList from './pages/AttendanceList'
import FaceAttendance from './pages/FaceAttendance'
import StudentAttendance from './pages/StudentAttendance'
import StudentRegistration from './pages/StudentRegistration'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<StudentRegistration />} />
        <Route path="/attendance" element={<FaceAttendance />} />
        <Route path="/attendance-list" element={<AttendanceList />} />
        <Route path="/student-attendance" element={<StudentAttendance />} />
      </Route>
    </Routes>
  )
}
