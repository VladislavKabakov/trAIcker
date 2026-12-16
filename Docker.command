#!/bin/sh
set -eu
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1 && python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then
    exec python3 -B docker_start.py "$@"
fi
echo 'Python 3 не найден. Запуск без Codex на http://127.0.0.1:8767'
if docker compose version >/dev/null 2>&1; then
    exec docker compose up --build -d --force-recreate tracker
fi
exec docker-compose up --build -d --force-recreate tracker
