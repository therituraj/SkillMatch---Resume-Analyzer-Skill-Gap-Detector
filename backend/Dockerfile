# One image for the API, the Celery worker, Flower and the migrations.
FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends texlive-latex-recommended texlive-fonts-recommended lmodern \
 && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
ENV UV_PYTHON=/usr/local/bin/python UV_LINK_MODE=copy PYTHONUNBUFFERED=1 PATH="/app/.venv/bin:$PATH"

WORKDIR /app
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev --no-cache

COPY . .
# The uploads volume takes over this folder's owner, so the app can write to it without being root.
RUN useradd --create-home app && mkdir -p /uploads && chown app:app /uploads
USER app

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
