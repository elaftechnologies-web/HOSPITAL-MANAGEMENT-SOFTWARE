#!/bin/sh
set -e

echo "Waiting for database..."
while ! nc -z postgres 5432; do
  sleep 0.5
done
echo "Database is ready!"

exec "$@"
