# Nightly encrypted backups of the daily and keycloak databases.
# Same Postgres major version as the database, so pg_dump matches the server.
FROM postgres:17-alpine
RUN apk add --no-cache age openssh-client tzdata
COPY backup.sh restore.sh entrypoint.sh /usr/local/bin/
RUN chmod 755 /usr/local/bin/backup.sh /usr/local/bin/restore.sh /usr/local/bin/entrypoint.sh
ENV TZ=Europe/Berlin
ENTRYPOINT ["entrypoint.sh"]
