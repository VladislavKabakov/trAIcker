"""Start Compose and optionally attach a local Codex worker over Docker exec."""

import argparse
import json
import os
from pathlib import Path
import select
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

import agents

ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:8767"
# Linux abstract socket in the container's own network namespace.
ADDRESS = "\0traicker-codex-v1"
LIMIT = 65536


def encode(obj):
    return json.dumps(obj, ensure_ascii=True).encode("ascii") + b"\n"


def read(stream):
    line = stream.readline(LIMIT)
    if not line or not line.endswith(b"\n"):
        raise EOFError
    return json.loads(line)


def request(obj, timeout=0.4):
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as conn:
        conn.settimeout(timeout)
        conn.connect(ADDRESS)
        conn.sendall(encode(obj))
        with conn.makefile("rb") as stream:
            return read(stream)


def relay():
    # The host owns the lifetime of this connection. No listening TCP port.
    source, dest = sys.stdin.buffer, sys.stdout.buffer
    catalog = read(source)
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as listener:
        listener.bind(ADDRESS)
        listener.listen(4)
        dest.write(encode({"ready": True}))
        dest.flush()
        while True:
            ready = select.select([listener, source], [], [])[0]
            if source in ready:
                return
            conn, _ = listener.accept()
            with conn:
                conn.settimeout(1)
                try:
                    with conn.makefile("rb") as stream:
                        obj = read(stream)
                except (ValueError, EOFError, OSError):
                    continue
                if obj == {"catalog": True}:
                    result = catalog
                else:
                    dest.write(encode(obj))
                    dest.flush()
                    if not select.select([source], [], [], 65)[0]:
                        return
                    result = read(source)
                try:
                    conn.sendall(encode(result))
                except OSError:
                    pass


def execute(job, catalog):
    """Only allow the tracker's four handoffs, never a command from the container."""
    role, path, previous = job["role"], job["path"], job["previous"]
    timeout, cfg = job["timeout"], job["agent"]
    if (
        type(role) is not int
        or role not in range(4)
        or not isinstance(path, str)
        or len(path) != role
        or set(path) - set("01")
        or (role == 2 and path[1] != "1")
        or not isinstance(previous, str)
        or len(previous) > 450
        or type(timeout) is not int
        or not 1 <= timeout <= 60
        or not isinstance(cfg["instruction"], str)
        or not 1 <= len(cfg["instruction"]) <= 700
        or cfg["effort"] not in catalog.get(cfg["model"], [])
    ):
        raise ValueError("Invalid handoff")
    agent = {k: cfg[k] for k in ("instruction", "model", "effort")}
    settings = dict(agents=[agent] * 4, live=True, timeout=timeout)
    return agents.call(role, path, settings, previous)


def attach(compose):
    catalog = agents.models()
    cmd = compose + [
        "exec",
        "-T",
        "tracker",
        "python",
        "-Bu",
        "docker_start.py",
        "--relay",
    ]
    with subprocess.Popen(
        cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=ROOT
    ) as pipe:
        try:
            pipe.stdin.write(encode(catalog))
            pipe.stdin.flush()
            if read(pipe.stdout) != {"ready": True}:
                raise ValueError
            print(
                f"{URL} · Codex + резерв. Оставьте это окно открытым. Ctrl+C отключит Codex.",
                flush=True,
            )
            while True:
                job = read(pipe.stdout)
                try:
                    result = execute(job, catalog)
                except (KeyError, TypeError, ValueError, AttributeError, OSError):
                    result = {}
                pipe.stdin.write(encode(result))
                pipe.stdin.flush()
        finally:
            pipe.stdin.close()
            try:
                pipe.wait(timeout=3)
            except subprocess.TimeoutExpired:
                pipe.terminate()


def logged_in():
    if not agents.available():
        return False
    try:
        return (
            subprocess.run(
                [agents.BINARY, "login", "status"],
                cwd=ROOT,
                timeout=5,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                stdin=subprocess.DEVNULL,
            ).returncode
            == 0
        )
    except (OSError, subprocess.TimeoutExpired):
        return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true", help="Run without Codex")
    parser.add_argument("--relay", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.relay:
        try:
            relay()
        except (BrokenPipeError, EOFError):
            pass
        return
    if (
        shutil.which("docker")
        and subprocess.run(
            ["docker", "compose", "version"], capture_output=True
        ).returncode
        == 0
    ):
        compose = ["docker", "compose"]
    elif shutil.which("docker-compose"):
        compose = ["docker-compose"]
    else:
        sys.exit("Запустите Docker с Compose и повторите команду.")
    online = not args.offline and logged_in()
    subprocess.run(
        compose + ["up", "--build", "-d", "--force-recreate", "tracker"],
        cwd=ROOT,
        check=True,
    )
    for _ in range(60):
        try:
            with urllib.request.urlopen(URL + "/api/health", timeout=1) as r:
                if json.load(r).get("app") == "traicker-black-friday":
                    break
        except (OSError, ValueError):
            pass
        time.sleep(0.5)
    else:
        sys.exit("Сервер не ответил. Проверьте логи Compose.")
    if online:
        try:
            attach(compose)
        except (OSError, ValueError, EOFError, KeyboardInterrupt):
            print("Связь с Codex закрыта.")
    print(
        f"{URL} · Локальные ответы. Для остановки выполните {' '.join(compose)} down.",
        flush=True,
    )


if __name__ == "__main__":
    main()
