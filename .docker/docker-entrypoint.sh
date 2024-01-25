#!/bin/bash
echo "Collecting static files...";
/app/venv/bin/python3.11 manage.py collectstatic --no-input;
if  /app/venv/bin/python3.11 manage.py showmigrations --list | grep -qsE '^\s?\[\s\]'; then
    if  /app/venv/bin/python3.11 manage.py showmigrations --list | grep -qsE '^\s?\[\s\]\s0001_initial$'; then
      echo "Migrating database...";
      /app/venv/bin/python3.11 manage.py migrate;
      echo "Create default admin user...";
      DJANGO_SUPERUSER_USERNAME=pilot \
      DJANGO_SUPERUSER_PASSWORD=pilot \
      /app/venv/bin/python3.11 manage.py createsuperuser --no-input; \
    else
      echo "Migrating database...";
      /app/venv/bin/python3.11 manage.py migrate;
    fi
fi
/app/venv/bin/python3.11 manage.py runserver 0.0.0.0:8000