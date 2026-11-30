FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1
WORKDIR /app

COPY requirements.txt pyproject.toml ./
COPY backend ./backend
COPY ml ./ml
RUN pip install --no-cache-dir .
COPY alembic.ini ./
COPY data ./data
COPY models ./models

EXPOSE 8000
CMD ["uvicorn", "backend.minora.main:app", "--host", "0.0.0.0", "--port", "8000"]
