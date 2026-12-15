#!/bin/sh
set -eu

DB_HOST="${POSTGRES_HOST:-postgres}"
DB_PORT="${POSTGRES_PORT:-5432}"
echo "Waiting for database at ${DB_HOST}:${DB_PORT}..."
until nc -z "$DB_HOST" "$DB_PORT"; do
  sleep 1
done

if [ "${SKIP_DJANGO_BOOTSTRAP:-false}" != "true" ]; then
  python manage.py migrate --noinput
  python manage.py collectstatic --noinput
  python manage.py create_default_roles

  if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
    if [ -z "${DEMO_PASSWORD:-}" ]; then
      echo "SEED_DEMO_DATA=true requires DEMO_PASSWORD to be set." >&2
      exit 1
    fi
    python manage.py seed_dummy_accounts
  fi
fi

exec "$@"
