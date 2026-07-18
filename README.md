# Smart Attendance System — Face Recognition

A full-stack attendance system: register students with a photo, then mark
attendance automatically by recognizing their face through the webcam.

| Layer | Technology |
| --- | --- |
| Frontend | React + TypeScript + Tailwind CSS (Vite) |
| Backend | Python FastAPI |
| Database | MongoDB (`attendance_system` database) |
| Face recognition | `face_recognition` (dlib) |
| Photo storage | Local `backend/uploads/` folder served as static files |

## Project structure

```
aakriti-assignment/
├── backend/
│   ├── main.py               # FastAPI app entry point
│   ├── requirements.txt
│   ├── .env                  # MongoDB connection settings
│   ├── uploads/              # Student photos (created automatically)
│   └── app/
│       ├── config.py         # Environment configuration
│       ├── database.py       # MongoDB connection + indexes
│       ├── models/schemas.py # Document serializers
│       ├── routes/
│       │   ├── students.py   # Student CRUD + per-student attendance report
│       │   ├── attendance.py # Mark/list attendance (filters + pagination)
│       │   └── recognize.py  # Face recognition endpoint
│       └── services/
│           └── face_service.py  # Face encoding cache + matching
└── frontend/
    └── src/
        ├── api/              # Typed API client layer
        ├── components/       # Sidebar layout, toasts, cards, pagination…
        └── pages/            # The four pages
```

## Pages

1. **Student Registration** — register/edit/delete students with photo upload
   and a searchable table.
2. **Face Recognition Attendance** — start the webcam, capture a frame,
   recognize the student, and auto-mark today's attendance (one record per
   student per day).
3. **Attendance List** — all records with search, class/date filters,
   newest-first sorting, and pagination.
4. **Student Attendance** — per-student summary (present / absent /
   percentage) and full history.

## Prerequisites

- **MongoDB** running locally (`brew install mongodb/brew/mongodb-community`
  then `brew services start mongodb-community`), or a MongoDB Atlas URI.
- **Python 3.13** and **Node.js 18+**.
- For `face_recognition`: `cmake` (`brew install cmake`) — dlib is compiled
  from source on install.

## Running the backend

```bash
cd backend
python3.13 -m venv venv          # already created if you used the setup here
./venv/bin/pip install -r requirements.txt
./venv/bin/uvicorn main:app --reload --port 9000
```

The API is then at http://localhost:9000 (interactive docs at
http://localhost:9000/docs). Configuration lives in `backend/.env` — set
`MONGODB_URI` to your Atlas connection string if you are not running MongoDB
locally.

## Running the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. If your backend runs elsewhere, copy
`frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

## How attendance marking works

1. The webcam frame is sent to `POST /api/recognize`.
2. The backend compares the face against every registered student photo
   (encodings are cached in memory after the first computation).
3. If the best match is within tolerance (`FACE_MATCH_TOLERANCE` in `.env`,
   default 0.6), the student is returned with a confidence score and the
   frontend calls `POST /api/attendance`.
4. A compound unique MongoDB index on `student_id + date` (plus a backend
   check) guarantees at most one attendance record per student per day —
   a second attempt shows “Attendance Already Marked”.
5. An unmatched face returns “Unknown Student” and nothing is saved.

“Total Absent” on the Student Attendance page counts the days on which
attendance was taken for at least one student but not for this student.

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/students` | Register student (multipart with photo) |
| GET | `/api/students?search=` | List/search students |
| PUT | `/api/students/{id}` | Update student (photo optional) |
| DELETE | `/api/students/{id}` | Delete student, their photo and records |
| GET | `/api/students/{id}/attendance` | Per-student summary + history |
| POST | `/api/attendance` | Mark today's attendance (409 if already marked) |
| GET | `/api/attendance` | List records (search/class/date filters, pagination) |
| GET | `/api/attendance/classes` | Distinct class names for the filter |
| POST | `/api/recognize` | Recognize a face from a webcam frame |
| GET | `/uploads/…` | Student photos (static) |

## Note on the dlib build (macOS 26 / Tahoe)

The dlib release bundles an old libpng that fails to compile against the
newest macOS SDK (`fatal error: 'fp.h' file not found`). The venv in this
repo was built from a patched dlib source (one-line fix in
`dlib/external/libpng/pngpriv.h`, removing the obsolete `TARGET_OS_MAC`
check). If you ever need to rebuild it, see `backend/build-dlib.sh`.
