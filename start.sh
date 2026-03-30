#!/bin/bash
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting EduSense backend..."
cd "$ROOT_DIR/backend" && node server.js &
BACKEND_PID=$!

echo "Starting frontend..."
cd "$ROOT_DIR" && pnpm run dev

# Cleanup on exit
kill $BACKEND_PID 2>/dev/null
