#!/bin/sh
# Deploys the current image on the server: pull, migrate, make the second
# factor mandatory in Keycloak, restart. The app refuses sign-ins without the
# one-time code, so the Keycloak step runs first and a failure stops here,
# with the running app untouched.
#
#   cd /opt/daily/infra && DAILY_TAG=sha-abc1234 ./deploy.sh
#
# DAILY_TAG defaults to `main`. Secrets live in /opt/daily/.env. The backup
# image is built here from infra/backup; it is not pulled.
set -eu
cd "$(dirname "$0")"
compose="docker compose --env-file /opt/daily/.env -f compose.prod.yml"

$compose pull --ignore-buildable
$compose --profile deploy run --rm migrate
$compose up -d keycloak
$compose --profile deploy run --rm keycloak-two-factor
$compose up -d --build --remove-orphans
$compose ps
