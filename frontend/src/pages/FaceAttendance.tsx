import { useEffect, useRef, useState } from 'react'
import { markAttendance } from '../api/attendance'
import { ApiError, photoUrl } from '../api/client'
import { recognizeFace } from '../api/recognize'
import type { Student } from '../api/types'
import PageHeader from '../components/PageHeader'
import { useToast } from '../components/Toast'

interface RecognitionState {
  student: Student
  confidence: number
  attendanceMessage: string
  attendanceTone: 'green' | 'amber'
}

export default function FaceAttendance() {
  const toast = useToast()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [cameraOn, setCameraOn] = useState(false)
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null)
  const capturedBlobRef = useRef<Blob | null>(null)
  const [recognizing, setRecognizing] = useState(false)
  const [result, setResult] = useState<RecognitionState | null>(null)
  const [unknown, setUnknown] = useState(false)

  // Stop the camera when leaving the page
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraOn(true)
    } catch {
      toast.error(
        'Could not access the webcam. Please allow camera permission in your browser.',
      )
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false)
  }

  /** Grab the current video frame as a JPEG blob. */
  function captureFrame(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const video = videoRef.current
      if (!video || !cameraOn) return resolve(null)
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      canvas.getContext('2d')!.drawImage(video, 0, 0)
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9)
    })
  }

  async function handleCapture() {
    const blob = await captureFrame()
    if (!blob) return toast.error('Start the camera first')
    capturedBlobRef.current = blob
    if (capturedUrl) URL.revokeObjectURL(capturedUrl)
    setCapturedUrl(URL.createObjectURL(blob))
    setResult(null)
    setUnknown(false)
  }

  async function handleRecognize() {
    // Always grab a fresh live frame while the camera is on, so each new
    // person is recognized without needing to press Capture first. The
    // captured frame is only used as a fallback when the camera is stopped.
    const blob = cameraOn ? await captureFrame() : capturedBlobRef.current
    if (!blob) return toast.error('Start the camera and capture a frame first')

    setRecognizing(true)
    setResult(null)
    setUnknown(false)
    try {
      const res = await recognizeFace(blob)
      if (!res.recognized || !res.student) {
        setUnknown(true)
        return
      }

      // Automatically mark attendance for the recognized student
      let attendanceMessage = ''
      let attendanceTone: 'green' | 'amber' = 'green'
      try {
        await markAttendance(res.student.id)
        attendanceMessage = 'Attendance marked — Present'
        toast.success(`Attendance marked for ${res.student.name}`)
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          attendanceMessage = 'Attendance Already Marked for today'
          attendanceTone = 'amber'
        } else {
          attendanceMessage =
            err instanceof Error ? err.message : 'Failed to mark attendance'
          attendanceTone = 'amber'
        }
      }

      setResult({
        student: res.student,
        confidence: res.confidence ?? 0,
        attendanceMessage,
        attendanceTone,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Recognition failed')
    } finally {
      setRecognizing(false)
      // Reset the captured frame so the next person starts clean
      capturedBlobRef.current = null
      setCapturedUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
    }
  }

  const buttonBase =
    'rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div>
      <PageHeader
        title="Face Recognition Attendance"
        subtitle="Start the camera, look straight at it, and click Recognize Student."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Camera panel */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="relative aspect-video bg-slate-900">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${cameraOn ? '' : 'hidden'}`}
              />
              {!cameraOn && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <span className="text-5xl">📷</span>
                  <p className="text-sm">Camera is off</p>
                </div>
              )}
              {recognizing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <div className="flex items-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-medium shadow-lg">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
                    Recognizing face…
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 p-4">
              <button
                onClick={startCamera}
                disabled={cameraOn}
                className={`${buttonBase} bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                Start Camera
              </button>
              <button
                onClick={stopCamera}
                disabled={!cameraOn}
                className={`${buttonBase} bg-slate-600 text-white hover:bg-slate-700`}
              >
                Stop Camera
              </button>
              <button
                onClick={handleCapture}
                disabled={!cameraOn}
                className={`${buttonBase} border border-slate-300 text-slate-700 hover:bg-slate-50`}
              >
                Capture
              </button>
              <button
                onClick={handleRecognize}
                disabled={!cameraOn && !capturedBlobRef.current}
                className={`${buttonBase} bg-blue-600 text-white hover:bg-blue-700`}
              >
                {recognizing ? 'Recognizing…' : 'Recognize Student'}
              </button>
            </div>
          </div>

          {capturedUrl && (
            <div className="mt-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className="mb-2 text-sm font-medium text-slate-700">
                Captured frame
              </p>
              <img
                src={capturedUrl}
                alt="Captured frame"
                className="max-h-48 rounded-lg ring-1 ring-slate-200"
              />
            </div>
          )}
        </div>

        {/* Result panel */}
        <div>
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="mb-4 text-base font-semibold text-slate-900">
              Recognition Result
            </h3>

            {!result && !unknown && (
              <p className="py-8 text-center text-sm text-slate-500">
                No recognition yet. Capture a frame and click{' '}
                <span className="font-medium">Recognize Student</span>.
              </p>
            )}

            {unknown && (
              <div className="rounded-lg bg-rose-50 p-4 text-center ring-1 ring-rose-200">
                <p className="text-3xl">❓</p>
                <p className="mt-2 font-semibold text-rose-700">
                  Unknown Student
                </p>
                <p className="mt-1 text-sm text-rose-600">
                  No registered student matched this face. Attendance was not
                  saved.
                </p>
              </div>
            )}

            {result && (
              <div>
                <div className="flex flex-col items-center text-center">
                  <img
                    src={photoUrl(result.student.photo_url)}
                    alt={result.student.name}
                    className="h-24 w-24 rounded-full object-cover ring-2 ring-blue-200"
                  />
                  <p className="mt-3 text-lg font-bold text-slate-900">
                    {result.student.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    Roll No. {result.student.roll_number} · Class{' '}
                    {result.student.class}
                  </p>
                  <span className="mt-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                    Confidence: {result.confidence}%
                  </span>
                </div>
                <div
                  className={`mt-4 rounded-lg p-3 text-center text-sm font-semibold ${
                    result.attendanceTone === 'green'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                  }`}
                >
                  {result.attendanceMessage}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
