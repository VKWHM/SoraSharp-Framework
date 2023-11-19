# syntax=docker/dockerfile:1

# Comments are provided throughout this file to help you get started.
# If you need more help, visit the Dockerfile reference guide at
# https://docs.docker.com/engine/reference/builder/

# Stage 1: Build dependencies
FROM nikolaik/python-nodejs:python3.11-nodejs20-slim as builder

WORKDIR /app/frontend

# Copy only the package.json and package-lock.json files to leverage Docker caching
COPY frontend/ .

# Install npm dependencies
RUN --mount=type=cache,target=/root/.cache/npm \
    npm install


# Copy the rest of the application code

# Run npm build
RUN npm run build

# Stage 2: Final image


# ARG PYTHON_VERSION=3.11.6
# FROM python:${PYTHON_VERSION}-slim as base
FROM nikolaik/python-nodejs:python3.11-nodejs20-slim as base

# Prevents Python from writing pyc files.
ENV PYTHONDONTWRITEBYTECODE=1

# Keeps Python from buffering stdout and stderr to avoid situations where
# the application crashes without emitting any logs due to buffering.
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Create a non-privileged user that the app will run under.
# See https://docs.docker.com/go/dockerfile-user-best-practices/
ARG UID=10001
RUN adduser \
    --disabled-password \
    --gecos "" \
    --home "/nonexistent" \
    --shell "/sbin/nologin" \
    --no-create-home \
    --uid "${UID}" \
    appuser

COPY --from=builder /app/frontend/templates ./frontend/templates
COPY --from=builder /app/frontend/static ./frontend/static
COPY requirements.txt .
# Download dependencies as a separate step to take advantage of Docker's caching.
# Leverage a cache mount to /root/.cache/pip to speed up subsequent builds.
# Leverage a bind mount to requirements.txt to avoid having to copy them into
# into this layer.
RUN --mount=type=cache,target=/root/.cache/pip \
    --mount=type=bind,source=requirements.txt,target=requirements.txt \
    python -m pip install -r requirements.txt


## Copy the source code into the container.
COPY --chown=appuser:appuser . .
#
#RUN --mount=type=cache,target=/root/.cache/npm \
#    --mount=type=bind,source=./frontend/package.json,target=./frontend/package.json \
#    cd frontend/ && npm install && npm run build && rm -rf node_modules

RUN sed -i 's/collections/collections.abc/g' /usr/local/lib/python`python3 --version | cut -d ' ' -f 2 | cut -d '.' -f 1,2`/site-packages/dronekit/__init__.py

RUN python3 manage.py migrate

# Change file permissions
# Switch to the non-privileged user to run the application.
USER appuser

# Expose the port that the application listens on.
EXPOSE 8000

# Run the application.
CMD python3 manage.py runserver 0.0.0.0:8000
