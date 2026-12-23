#!/bin/sh
set -eu

echo "Running Alembic database migrations..."
alembic upgrade head

echo "Starting FastAPI server on 0.0.0.0:8000..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips="*"
