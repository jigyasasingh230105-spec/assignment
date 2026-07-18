import re
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pymongo.errors import DuplicateKeyError

from app.database import get_db
from app.models.schemas import attendance_out, student_out

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


class MarkAttendanceIn(BaseModel):
    student_id: str


@router.post("", status_code=201)
async def mark_attendance(payload: MarkAttendanceIn):
    """Mark today's attendance for a student. Only one record per day is allowed."""
    db = get_db()
    try:
        oid = ObjectId(payload.student_id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid student id")

    student = await db.students.find_one({"_id": oid})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    now = datetime.now()
    today = now.strftime("%Y-%m-%d")

    existing = await db.attendance.find_one({"student_id": oid, "date": today})
    if existing:
        raise HTTPException(status_code=409, detail="Attendance Already Marked")

    doc = {
        "student_id": oid,
        "date": today,
        "time": now.strftime("%H:%M:%S"),
        "status": "Present",
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.attendance.insert_one(doc)
    except DuplicateKeyError:
        # The unique index caught a race between the check and the insert
        raise HTTPException(status_code=409, detail="Attendance Already Marked")

    doc["_id"] = result.inserted_id
    doc["student"] = student
    return {
        "message": "Attendance marked",
        "attendance": attendance_out(doc),
        "student": student_out(student),
    }


@router.get("")
async def list_attendance(
    search: str = "",
    student_class: str = "",
    date: str = "",
    page: int = 1,
    limit: int = 10,
):
    """List attendance records joined with student info.

    - `search` matches roll number or student name
    - `student_class` filters by class
    - `date` filters by a YYYY-MM-DD day
    - newest records first, paginated with skip/limit
    """
    db = get_db()
    page = max(page, 1)
    limit = min(max(limit, 1), 100)

    pipeline: list[dict] = []
    if date.strip():
        pipeline.append({"$match": {"date": date.strip()}})

    pipeline += [
        {
            "$lookup": {
                "from": "students",
                "localField": "student_id",
                "foreignField": "_id",
                "as": "student",
            }
        },
        {"$unwind": "$student"},
    ]

    student_match: dict = {}
    if search.strip():
        pattern = re.compile(re.escape(search.strip()), re.IGNORECASE)
        student_match["$or"] = [
            {"student.roll_number": pattern},
            {"student.name": pattern},
        ]
    if student_class.strip():
        student_match["student.class"] = re.compile(
            f"^{re.escape(student_class.strip())}$", re.IGNORECASE
        )
    if student_match:
        pipeline.append({"$match": student_match})

    pipeline += [
        {"$sort": {"date": -1, "time": -1}},
        {
            "$facet": {
                "items": [{"$skip": (page - 1) * limit}, {"$limit": limit}],
                "total": [{"$count": "count"}],
            }
        },
    ]

    result = await db.attendance.aggregate(pipeline).to_list(1)
    facet = result[0] if result else {"items": [], "total": []}
    total = facet["total"][0]["count"] if facet["total"] else 0

    return {
        "items": [attendance_out(a) for a in facet["items"]],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit if total else 1,
    }


@router.get("/classes")
async def list_classes():
    """Distinct class names, used to populate the class filter dropdown."""
    db = get_db()
    classes = await db.students.distinct("class")
    return sorted(classes)
