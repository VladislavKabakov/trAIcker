"""Build the Docker handout from an explicit allowlist. No DB or credentials."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    with ZipFile(root / "trAIcker-Docker.zip", "w", ZIP_DEFLATED) as z:
        for name in [
            "README.md",
            "Docker.command",
            "docker_start.py",
            "server.py",
            "agents.py",
            "simulation.py",
            "sprint.py",
            "requirements.txt",
            "compose.yaml",
            "Dockerfile",
            ".dockerignore",
            "public/logo.png",
            "public/app.js",
            "public/index.html",
            "public/style.css",
        ]:
            z.write(root / name, "trAIcker/" + name)
