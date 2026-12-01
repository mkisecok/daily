#!/bin/sh
# One backup: the roles, the daily and the keycloak database, packed into
# one file and encrypted with age for BACKUP_AGE_RECIPIENT before it leaves
# the container. Only the holder of the matching private key, which is not
# on the server, can read it. Then every backup older than BACKUP_KEEP_DAYS
# (default 30) is deleted, so deleted data is gone from backups in time.
#
#   BACKUP_TARGET        sftp://user@host:port/path (Hetzner Storage Box; the path
#                        is relative to the login's home) or a local directory
#                        such as /backups (tests)
#   BACKUP_AGE_RECIPIENT age public key, age1…
#   BACKUP_SSH_KEY       private key for sftp (default /run/secrets/backup_ssh_key)
#   BACKUP_PING_URL      optional: called on success, with /fail on failure
#   PGHOST, PGUSER, PGPASSWORD  the database owner
set -eu

keep="${BACKUP_KEEP_DAYS:-30}"
target="${BACKUP_TARGET:?set BACKUP_TARGET}"
recipient="${BACKUP_AGE_RECIPIENT:?set BACKUP_AGE_RECIPIENT}"
state=/var/lib/backup
mkdir -p "$state"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

ping() {
	[ -n "${BACKUP_PING_URL:-}" ] && wget -q -T 10 -O /dev/null "${BACKUP_PING_URL}$1" || true
}
fail() {
	echo "backup: FAILED: $*" >&2
	ping /fail
	exit 1
}

stamp="$(date +%Y-%m-%dT%H%M)"
name="daily-backup-${stamp}.tar.age"

pg_dumpall --roles-only > "$work/roles.sql" || fail "roles"
for db in daily keycloak; do
	pg_dump --format=custom --dbname="$db" --file="$work/$db.dump" || fail "pg_dump $db"
done
tar -C "$work" -cf - roles.sql daily.dump keycloak.dump | age -r "$recipient" -o "$work/$name" ||
	fail "encrypt"
rm -f "$work/roles.sql" "$work/daily.dump" "$work/keycloak.dump"

# the oldest day still kept; file names sort by date
cutoff="$(date -d "@$(($(date +%s) - keep * 86400))" +%Y-%m-%dT%H%M)"

case "$target" in
sftp://*)
	rest="${target#sftp://}"
	login="${rest%%/*}"
	dir="${rest#*/}"
	if [ "$dir" = "$rest" ] || [ -z "$dir" ]; then
		fail "BACKUP_TARGET needs a path, e.g. sftp://u1@u1.your-storagebox.de:23/daily"
	fi
	host="${login%:*}"
	port=22
	[ "$host" != "$login" ] && port="${login##*:}"
	ssh_opts="-P $port -i ${BACKUP_SSH_KEY:-/run/secrets/backup_ssh_key} -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=${BACKUP_KNOWN_HOSTS:-/run/secrets/backup_known_hosts}"
	# shellcheck disable=SC2086
	printf -- '-mkdir %s\nput %s %s/%s\n' "$dir" "$work/$name" "$dir" "$name" |
		sftp $ssh_opts -b - "$host" > /dev/null || fail "upload"
	# shellcheck disable=SC2086
	old="$(printf 'ls -1 %s\n' "$dir" | sftp $ssh_opts -b - "$host" 2> /dev/null |
		sed -n 's#.*\(daily-backup-[0-9T-]*\.tar\.age\)$#\1#p' |
		awk -v cutoff="daily-backup-${cutoff}" '$0 < cutoff')"
	if [ -n "$old" ]; then
		# shellcheck disable=SC2086
		echo "$old" | sed "s#^#rm $dir/#" | sftp $ssh_opts -b - "$host" > /dev/null ||
			fail "rotation"
	fi
	;;
*)
	mkdir -p "$target"
	cp "$work/$name" "$target/$name" || fail "copy"
	old="$(ls -1 "$target" | grep '^daily-backup-.*\.tar\.age$' |
		awk -v cutoff="daily-backup-${cutoff}" '$0 < cutoff')"
	for file in $old; do rm -f "$target/$file"; done
	;;
esac

removed="$(echo "$old" | grep -c . || true)"
touch "$state/last-success"
echo "backup: $name stored, $removed older than $keep days removed"
ping ""
