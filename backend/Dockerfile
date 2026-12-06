FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    LIGHTWEIGHT_RAG=1

WORKDIR /app

COPY requirements.render.txt ./
RUN pip install --upgrade pip \
    && pip install --no-cache-dir -r requirements.render.txt

COPY . .

# Ensure non-root runtime users can write SQLite and uploaded PDFs
RUN chmod -R a+rwX /app

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
