FROM postgres:18-alpine

RUN apk add --no-cache age aws-cli bash coreutils

COPY nexra-backup-worker/backup.sh /usr/local/bin/nexra-backup.sh
RUN chmod 0755 /usr/local/bin/nexra-backup.sh

ENTRYPOINT ["/usr/local/bin/nexra-backup.sh"]
