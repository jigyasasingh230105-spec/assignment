"""Face recognition service.

Keeps an in-memory cache of face encodings for registered student photos so
that each photo is only processed once. The `face_recognition` library is
imported lazily so the rest of the API works even if it is not installed yet.
"""

import asyncio
import io
from pathlib import Path
from typing import Any

from fastapi import HTTPException

from app import config

# student_id -> {"photo_url": str, "encoding": np.ndarray}
_encoding_cache: dict[str, dict[str, Any]] = {}


def invalidate(student_id: str) -> None:
    """Drop a student's cached encoding (photo changed or student deleted)."""
    _encoding_cache.pop(student_id, None)


def _load_face_recognition():
    try:
        import face_recognition  # noqa: PLC0415 — intentionally lazy

        return face_recognition
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail=(
                "The face_recognition library is not installed on the server. "
                "Install it with: pip install face_recognition "
                "(requires cmake and dlib — see the project README)."
            ),
        )


def _encode_image_bytes(data: bytes):
    """Return the encoding of the first face found in an image, or None."""
    import numpy as np
    from PIL import Image, ImageOps

    face_recognition = _load_face_recognition()

    img = Image.open(io.BytesIO(data))
    img = ImageOps.exif_transpose(img).convert("RGB")
    arr = np.array(img)

    encodings = face_recognition.face_encodings(arr)
    return encodings[0] if encodings else None


def _encode_photo_file(photo_url: str):
    filename = Path(photo_url).name
    path = config.UPLOAD_DIR / filename
    if not path.is_file():
        return None
    return _encode_image_bytes(path.read_bytes())


def _recognize_sync(students: list[dict], frame_bytes: bytes):
    """Blocking recognition work; runs in a worker thread."""
    import numpy as np

    face_recognition = _load_face_recognition()

    query_encoding = _encode_image_bytes(frame_bytes)
    if query_encoding is None:
        return None  # no face in the webcam frame

    known_encodings = []
    known_students = []
    for student in students:
        sid = str(student["_id"])
        cached = _encoding_cache.get(sid)
        if cached is None or cached["photo_url"] != student["photo_url"]:
            encoding = _encode_photo_file(student["photo_url"])
            cached = {"photo_url": student["photo_url"], "encoding": encoding}
            _encoding_cache[sid] = cached
        if cached["encoding"] is not None:
            known_encodings.append(cached["encoding"])
            known_students.append(student)

    if not known_encodings:
        return None

    distances = face_recognition.face_distance(known_encodings, query_encoding)
    best_index = int(np.argmin(distances))
    best_distance = float(distances[best_index])

    if best_distance > config.FACE_MATCH_TOLERANCE:
        return None  # closest match is still too far away — unknown face

    confidence = round((1.0 - best_distance) * 100, 1)
    return known_students[best_index], confidence


async def recognize_student(db, frame_bytes: bytes):
    """Match a webcam frame against all registered students.

    Returns (student_doc, confidence_percent) or None when no match.
    """
    students = await db.students.find({}).to_list(1000)
    if not students:
        return None
    return await asyncio.to_thread(_recognize_sync, students, frame_bytes)
