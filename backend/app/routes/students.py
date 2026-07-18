import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app import config
from app.database import get_db
from app.models.schemas import attendance_out, student_out
from app.services import face_service

router = APIRouter(prefix="/api/students", tags=["students"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def parse_object_id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid student id")


async def save_photo(photo: UploadFile) -> str:
    """Save an uploaded photo into the uploads folder, return its public URL path."""
    ext = Path(photo.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Photo must be a JPG, PNG or WEBP image",
        )
    filename = f"{uuid.uuid4().hex}{ext}"
    data = await photo.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded photo is empty")
    (config.UPLOAD_DIR / filename).write_bytes(data)
    return f"/uploads/{filename}"


def delete_photo(photo_url: str) -> None:
    filename = Path(photo_url).name
    path = config.UPLOAD_DIR / filename
    if path.is_file():
        path.unlink()


@router.post("", status_code=201)
async def create_student(
    roll_number: str = Form(...),
    name: str = Form(...),
    student_class: str = Form(..., alias="class"),
    photo: UploadFile = File(...),
):
    db = get_db()
    roll_number = roll_number.strip()
    name = name.strip()
    student_class = student_class.strip()
    if not roll_number or not name or not student_class:
        raise HTTPException(status_code=400, detail="All fields are required")

    existing = await db.students.find_one({"roll_number": roll_number})
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Roll number '{roll_number}' is already registered",
        )

    photo_url = await save_photo(photo)
    doc = {
        "roll_number": roll_number,
        "name": name,
        "class": student_class,
        "photo_url": photo_url,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.students.insert_one(doc)
    doc["_id"] = result.inserted_id
    return student_out(doc)


@router.get("")
async def list_students(search: str = ""):
    db = get_db()
    query: dict = {}
    search = search.strip()
    if search:
        pattern = re.compile(re.escape(search), re.IGNORECASE)
        query = {"$or": [{"roll_number": pattern}, {"name": pattern}]}
    students = await db.students.find(query).sort("created_at", -1).to_list(1000)
    return [student_out(s) for s in students]


@router.put("/{student_id}")
async def update_student(
    student_id: str,
    roll_number: str = Form(...),
    name: str = Form(...),
    student_class: str = Form(..., alias="class"),
    photo: UploadFile | None = File(None),
):
    db = get_db()
    oid = parse_object_id(student_id)
    student = await db.students.find_one({"_id": oid})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    roll_number = roll_number.strip()
    name = name.strip()
    student_class = student_class.strip()
    if not roll_number or not name or not student_class:
        raise HTTPException(status_code=400, detail="All fields are required")

    duplicate = await db.students.find_one(
        {"roll_number": roll_number, "_id": {"$ne": oid}}
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f"Roll number '{roll_number}' is already registered",
        )

    update = {"roll_number": roll_number, "name": name, "class": student_class}
    if photo is not None and photo.filename:
        update["photo_url"] = await save_photo(photo)
        delete_photo(student["photo_url"])
        face_service.invalidate(student_id)

    await db.students.update_one({"_id": oid}, {"$set": update})
    updated = await db.students.find_one({"_id": oid})
    return student_out(updated)


@router.delete("/{student_id}")
async def delete_student(student_id: str):
    db = get_db()
    oid = parse_object_id(student_id)
    student = await db.students.find_one({"_id": oid})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    await db.students.delete_one({"_id": oid})
    await db.attendance.delete_many({"student_id": oid})
    delete_photo(student["photo_url"])
    face_service.invalidate(student_id)
    return {"message": "Student deleted"}


@router.get("/{student_id}/attendance")
async def student_attendance(student_id: str):
    """One student's attendance summary and full history."""
    db = get_db()
    oid = parse_object_id(student_id)
    student = await db.students.find_one({"_id": oid})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    history = (
        await db.attendance.find({"student_id": oid})
        .sort([("date", -1), ("time", -1)])
        .to_list(2000)
    )

    # "Absent" days = days on which attendance was taken for at least one
    # student, but this student has no record.
    all_days = await db.attendance.distinct("date")
    total_days = len(all_days)
    total_present = len(history)
    total_absent = max(total_days - total_present, 0)
    percentage = round((total_present / total_days) * 100, 1) if total_days else 0.0

    return {
        "student": student_out(student),
        "total_present": total_present,
        "total_absent": total_absent,
        "total_days": total_days,
        "percentage": percentage,
        "history": [attendance_out(a) for a in history],
    }
