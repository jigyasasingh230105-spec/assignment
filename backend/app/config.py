import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env sitting next to the backend folder root
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "attendance_system")
UPLOAD_DIR = BASE_DIR / os.getenv("UPLOAD_DIR", "uploads")
FACE_MATCH_TOLERANCE = float(os.getenv("FACE_MATCH_TOLERANCE", "0.6"))

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
