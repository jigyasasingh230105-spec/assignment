from fastapi import APIRouter, File, HTTPException, UploadFile

from app.database import get_db
from app.models.schemas import student_out
from app.services import face_service

router = APIRouter(prefix="/api/recognize", tags=["recognition"])


@router.post("")
async def recognize(image: UploadFile = File(...)):
    """Recognize the face in the submitted webcam frame.

    Compares the face against every registered student photo and returns the
    best match with a confidence score, or `recognized: false` for an
    unknown face.
    """
    data = await image.read()
    if not data:
        raise HTTPException(status_code=400, detail="Image is empty")

    db = get_db()
    match = await face_service.recognize_student(db, data)

    if match is None:
        return {"recognized": False, "message": "Unknown Student"}

    student, confidence = match
    return {
        "recognized": True,
        "student": student_out(student),
        "confidence": confidence,
    }
