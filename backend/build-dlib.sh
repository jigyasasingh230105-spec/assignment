#!/bin/bash
# Builds dlib from source with a one-line patch for the newest macOS SDK,
# where dlib's bundled libpng fails with: fatal error: 'fp.h' file not found.
# Run from the backend/ folder after creating the venv:  bash build-dlib.sh
set -euo pipefail

cd "$(dirname "$0")"
PIP=./venv/bin/pip

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

echo "Downloading dlib source..."
"$PIP" download dlib --no-binary :all: --no-deps -d "$WORK"
tar xzf "$WORK"/dlib-*.tar.gz -C "$WORK"
SRC=$(ls -d "$WORK"/dlib-*/)

echo "Patching bundled libpng and zlib (remove obsolete TARGET_OS_MAC checks)..."
sed -i '' 's/defined(THINK_C) || defined(__SC__) || defined(TARGET_OS_MAC)/defined(THINK_C) || defined(__SC__)/' \
  "$SRC/dlib/external/libpng/pngpriv.h"
sed -i '' 's/#if defined(MACOS) || defined(TARGET_OS_MAC)/#if defined(MACOS)/' \
  "$SRC/dlib/external/zlib/zutil.h"

echo "Building dlib (this takes a few minutes)..."
"$PIP" install "$SRC"

echo "Installing face_recognition..."
"$PIP" install face_recognition

./venv/bin/python -c "import face_recognition; print('face_recognition OK')"
