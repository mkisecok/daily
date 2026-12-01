#!/bin/sh
# Restores a backup into an empty Postgres: roles first, then the daily and
# keycloak databases. Run where the age private key is, never on the server
# that made the backup unless it is being rebuilt.
#
#   restore.sh <backup.tar.age> <age identity file>
#
# PGHOST, PGUSER and PGPASSWORD name the new server's owner. The databases
# must not exist yet, or must be empty; the roles may exist.
set -eu
file="${1:?backup file}"
identity="${2:?age identity file}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

age -d -i "$identity" "$file" | tar -C "$work" -xf -
# the roles, such as daily_app, without the one restoring: replaying the old
# server's lines for it would change its password on the new server
owner="${PGUSER:-daily}"
grep -v -E "^(CREATE|ALTER) ROLE \"?(${owner}|postgres)\"?( |;)" "$work/roles.sql" > "$work/roles-other.sql"
psql --dbname=postgres --quiet --file="$work/roles-other.sql" > /dev/null 2>&1 || true
for db in daily keycloak; do
	psql --dbname=postgres --quiet -c "CREATE DATABASE $db" 2> /dev/null || true
	pg_restore --dbname="$db" --no-owner --role="${PGUSER:-daily}" --exit-on-error "$work/$db.dump"
done
echo "restore: daily and keycloak restored from $(basename "$file")"
