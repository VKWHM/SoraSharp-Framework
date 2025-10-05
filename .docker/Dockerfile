### Setup Node.js build environment.
FROM ubuntu:22.04 as builder

# Install system dependencies.
RUN apt-get update

# Install Node.js dependencies.
RUN apt-get install -y curl && \
  curl -fsSL https://deb.nodesource.com/setup_21.x | bash - && \
  apt-get install -y nodejs && \
  npm install -g npm@10.5.0

# Setup project Node.js requirements.

COPY frontend/package.json frontend/package-lock.json ./frontend/

RUN cd frontend && \
  npm install

# Build frontend assets.
COPY frontend/ ./frontend/
RUN cd frontend && \
  npm run build && \
  rm -rf node_modules

FROM ubuntu:22.04 as final

# For avoid user interaction
ARG DEBIAN_FRONTEND=noninteractive
# Install system dependencies.
RUN apt-get update && apt-get install -y software-properties-common && \
  add-apt-repository -y ppa:deadsnakes/ppa

# Instll Python dependencies.
RUN apt-get -y install --no-install-recommends python3.11 python3.11-venv && \
  python3.11 -m ensurepip

# Setup project Python requirements.
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .

RUN python3.11 -m venv /app/venv && \
  /app/venv/bin/python3.11 -m pip install --upgrade pip setuptools wheel && \
  /app/venv/bin/python3.11 -m pip install -r requirements.txt


RUN apt-get autoclean -y && \
  apt-get clean && \
  rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

# Create a non-privileged user to run the application.
ARG UID=10001
RUN adduser \
  --disabled-password \
  --gecos "" \
  --home "/nonexistent" \
  --shell "/sbin/nologin" \
  --no-create-home \
  --uid "${UID}" \
  sorasharp

COPY --chown=sorasharp:sorasharp . .
COPY --from=builder /frontend/static/ ./frontend/static/

# dronekit-python fix
RUN sed -i 's/collections/collections.abc/g' /app/venv/lib/python3.11/site-packages/dronekit/__init__.py

ARG DJANGO_SUPERUSER_USERNAME=pilot
ARG DJANGO_SUPERUSER_PASSWORD=pilot
RUN  /app/venv/bin/python3.11 manage.py migrate && \
  /app/venv/bin/python3.11 manage.py createsuperuser --no-input
# Collect static files.
RUN /app/venv/bin/python3.11 manage.py collectstatic --noinput
# Switch to the non-privileged user to run the application.

RUN chown sorasharp:sorasharp /app/logs/django.log /app/db/db.sqlite3

USER sorasharp

# Expose the port that the application listens on.
EXPOSE 8000

# Run the application.
ENTRYPOINT ["/app/.docker/docker-entrypoint.sh"]
