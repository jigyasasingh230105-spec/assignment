"""Helpers that turn MongoDB documents into JSON-safe dictionaries."""

from typing import Any


def student_out(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "roll_number": doc["roll_number"],
        "name": doc["name"],
        "class": doc["class"],
        "photo_url": doc["photo_url"],
        "created_at": doc["created_at"].isoformat() if doc.get("created_at") else None,
    }


def attendance_out(doc: dict[str, Any]) -> dict[str, Any]:
    """Serialize an attendance document; includes student fields when the
    document comes from a $lookup aggregation (has a `student` sub-document)."""
    out = {
        "id": str(doc["_id"]),
        "student_id": str(doc["student_id"]),
        "date": doc["date"],
        "time": doc["time"],
        "status": doc["status"],
    }
    student = doc.get("student")
    if student:
        out["roll_number"] = student["roll_number"]
        out["name"] = student["name"]
        out["class"] = student["class"]
        out["photo_url"] = student["photo_url"]
    return out
