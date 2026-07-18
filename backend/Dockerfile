FROM python:3.13-slim

# Build tools needed to compile dlib (used by face_recognition).
# On Linux the standard PyPI dlib compiles cleanly — no patches needed.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first so Docker caches this slow layer
# (dlib compiles here — takes several minutes on the first build)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Railway injects PORT; default to 8000 for local docker runs
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
