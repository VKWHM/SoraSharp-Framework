#!/bin/bash
if ! python3 manage.py showmigrations --list | grep -E '^\s?\[X\]' > /dev/null; then \
    echo "Migrating database...";
    python3 manage.py migrate && \
    DJANGO_SUPERUSER_USERNAME=pilot \
    DJANGO_SUPERUSER_PASSWORD=pilot \
    python3 manage.py createsuperuser --no-input; \
fi
python3 manage.py runserver 0.0.0.0:8000