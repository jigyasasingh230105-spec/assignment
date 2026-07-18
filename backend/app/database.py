import certifi
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app import config

client: AsyncIOMotorClient | None = None
db: AsyncIOMotorDatabase | None = None


async def connect() -> None:
    """Connect to MongoDB and create the indexes the app relies on."""
    global client, db
    # Atlas connections use TLS; supply certifi's CA bundle because the
    # python.org macOS build has no root certificates configured.
    tls_kwargs = (
        {"tlsCAFile": certifi.where()}
        if config.MONGODB_URI.startswith("mongodb+srv://")
        else {}
    )
    client = AsyncIOMotorClient(
        config.MONGODB_URI, serverSelectionTimeoutMS=5000, **tls_kwargs
    )
    db = client[config.DB_NAME]

    # Unique roll number per student
    await db.students.create_index("roll_number", unique=True)
    # One attendance record per student per day
    await db.attendance.create_index(
        [("student_id", 1), ("date", 1)], unique=True
    )


async def close() -> None:
    if client is not None:
        client.close()


def get_db() -> AsyncIOMotorDatabase:
    assert db is not None, "Database is not connected yet"
    return db
