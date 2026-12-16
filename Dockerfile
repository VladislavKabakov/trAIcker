FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && mkdir /data && chown 10001 /data
COPY *.py ./
COPY public ./public
ENV TRACKER_BIND=0.0.0.0 TRACKER_PORT=8767 TRACKER_DB=/data/tracker.sqlite3 TRACKER_DOCKER=1
USER 10001
CMD ["python","-B","server.py"]
