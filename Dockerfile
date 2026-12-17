# Build a pinned, post-quantum-capable age CLI from the upstream v1.4.0 tag.
FROM golang:1.27.0-alpine AS age-build
RUN CGO_ENABLED=0 go install filippo.io/age/cmd/age@v1.4.0

FROM postgres:18-alpine
RUN apk add --no-cache aws-cli bash coreutils
COPY --from=age-build /go/bin/age /usr/local/bin/age
COPY nexra-backup-worker/backup.sh /usr/local/bin/nexra-backup.sh
RUN chmod 0755 /usr/local/bin/nexra-backup.sh \
    && age --version | grep -F "v1.4.0"

ENTRYPOINT ["/usr/local/bin/nexra-backup.sh"]
