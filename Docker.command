#!/bin/sh
set -eu
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1 && python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' 2>/dev/null; then
    exec python3 -B docker_start.py "$@"
fi
echo 'Python 3 не найден. Запуск без Codex на http://127.0.0.1:8767'
if [ -z "${DOCKER_CONTEXT:-}" ] && [ -z "${DOCKER_HOST:-}" ] &&
   [ ! -e /var/run/docker.sock ] && [ -S "$HOME/.colima/default/docker.sock" ] &&
   [ "$(docker context show 2>/dev/null)" = default ]; then
    export DOCKER_HOST="unix://$HOME/.colima/default/docker.sock"
fi
if docker compose version >/dev/null 2>&1; then
    exec docker compose up --build -d --force-recreate tracker
fi
exec docker-compose up --build -d --force-recreate tracker
