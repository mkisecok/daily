#!/bin/sh
# Runs backup.sh every night at BACKUP_TIME (default 02:30, Europe/Berlin)
# and keeps the container in the foreground for Docker. `entrypoint.sh now`
# runs one backup and exits, e.g. right after setting it up.
set -eu
if [ "${1:-}" = now ]; then exec backup.sh; fi
time="${BACKUP_TIME:-02:30}"
minute="${time#*:}"
hour="${time%:*}"
echo "${minute#0} ${hour#0} * * * /usr/local/bin/backup.sh >> /proc/1/fd/1 2>&1" > /etc/crontabs/root
echo "backup: nightly at ${time} ${TZ}"
exec crond -f -l 8
