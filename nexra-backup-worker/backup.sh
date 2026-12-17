#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

required=(DATABASE_URL AGE_RECIPIENT S3_ENDPOINT S3_BUCKET S3_REGION AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY)
for name in "${required[@]}"; do
  if [[ -z "${!name:-}" ]]; then
    echo "Missing required environment variable: $name" >&2
    exit 1
  fi
done

case "$AGE_RECIPIENT" in
  age1*) ;;
  *) echo "AGE_RECIPIENT must be an age1... public recipient" >&2; exit 1 ;;
esac

command -v pg_dump >/dev/null
command -v pg_restore >/dev/null
command -v age >/dev/null
command -v aws >/dev/null

age_version="$(age --version)"
if [[ "$age_version" != *"v1.4.0"* ]]; then
  echo "Unsupported age version: $age_version (expected v1.4.0)" >&2
  exit 1
fi

case "$AGE_RECIPIENT" in
  age1pq1*) recipient_mode="hybrid-mlkem768-x25519" ;;
  age1*) recipient_mode="legacy-x25519" ;;
esac
echo "AGE_ENGINE version=$age_version recipient_mode=$recipient_mode"

export AWS_EC2_METADATA_DISABLED=true
export AWS_DEFAULT_REGION="$S3_REGION"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
base="nexra-postgres-${stamp}.dump"
dump="$tmp/$base"
encrypted="$tmp/$base.age"
checksum="$tmp/$base.age.sha256"
prefix="${S3_PREFIX:-nexra-postgres/daily}"
key="$prefix/$stamp/$base.age"
checksum_key="$key.sha256"

echo "Starting NEXRA PostgreSQL backup at $stamp"
pg_dump "$DATABASE_URL" --format=custom --compress=6 --no-owner --no-acl --file "$dump"
test -s "$dump"
pg_restore --list "$dump" >/dev/null
echo "PostgreSQL custom archive validated."

age --encrypt --recipient "$AGE_RECIPIENT" --output "$encrypted" "$dump"
test -s "$encrypted"
sha256sum "$encrypted" | awk '{print $1}' > "$checksum"
test -s "$checksum"

aws --endpoint-url "$S3_ENDPOINT" s3 cp "$encrypted" "s3://$S3_BUCKET/$key" \
  --only-show-errors --content-type application/octet-stream
aws --endpoint-url "$S3_ENDPOINT" s3 cp "$checksum" "s3://$S3_BUCKET/$checksum_key" \
  --only-show-errors --content-type text/plain

remote_size="$(aws --endpoint-url "$S3_ENDPOINT" s3api head-object \
  --bucket "$S3_BUCKET" --key "$key" --query ContentLength --output text)"
test "$remote_size" -gt 0

remote_checksum="$tmp/remote.sha256"
remote_ciphertext="$tmp/remote.dump.age"
aws --endpoint-url "$S3_ENDPOINT" s3 cp "s3://$S3_BUCKET/$checksum_key" "$remote_checksum" --only-show-errors
cmp -s "$checksum" "$remote_checksum"

# Verify the actual uploaded ciphertext, not only the uploaded checksum sidecar.
aws --endpoint-url "$S3_ENDPOINT" s3 cp "s3://$S3_BUCKET/$key" "$remote_ciphertext" --only-show-errors
test -s "$remote_ciphertext"
remote_actual_sha256="$(sha256sum "$remote_ciphertext" | awk '{print $1}')"
local_expected_sha256="$(cat "$checksum")"
test "$remote_actual_sha256" = "$local_expected_sha256"
remote_download_size="$(wc -c < "$remote_ciphertext" | tr -d ' ')"
test "$remote_download_size" = "$remote_size"

echo "BACKUP_VERIFIED key=$key bytes=$remote_size sha256=$remote_actual_sha256"
