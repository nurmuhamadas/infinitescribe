# Stage 1: Build the frontend SPA
FROM node:24.24.0-slim AS frontend-builder

WORKDIR /src/infinitescribe-fe

RUN corepack enable && corepack prepare pnpm@12.28.0 --activate

COPY infinitescribe-fe/package.json infinitescribe-fe/pnpm-lock.yaml ./
COPY infinitescribe-fe/scripts/check-node-version.mjs ./scripts/check-node-version.mjs
RUN pnpm install --frozen-lockfile

COPY infinitescribe-fe/ ./
RUN pnpm build

# Stage 2: Runtime image with FastAPI backend and bundled SPA
FROM python:3.12-slim AS runtime

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    INFINITESCRIBE_DATA_DIR=/data \
    INFINITESCRIBE_STATIC_DIR=/app/infinitescribe/static \
    INFINITESCRIBE_HOST=0.0.0.0 \
    INFINITESCRIBE_PORT=8000 \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Copy backend source and metadata
COPY infinitescribe-be/pyproject.toml infinitescribe-be/uv.lock infinitescribe-be/hatch_build.py infinitescribe-be/alembic.ini ./
COPY infinitescribe-be/infinitescribe ./infinitescribe

# Copy built frontend SPA into the location expected by the backend and wheel config
COPY --from=frontend-builder /src/infinitescribe-fe/dist /app/infinitescribe/static

RUN uv sync --frozen --no-dev && mkdir -p /data

VOLUME ["/data"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"

CMD ["infinitescribe", "--no-browser"]
