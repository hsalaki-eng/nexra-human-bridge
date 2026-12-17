# NEXRA private PostgreSQL backup worker

This isolated Railway cron service creates a PostgreSQL custom-format dump, validates its archive directory, encrypts it to the public Age recipient, uploads ciphertext and SHA-256 to the private Railway S3-compatible bucket, then verifies the remote object size and checksum sidecar.

## Required Railway variables

Use Railway references; do not paste credential values into source files:

- `DATABASE_URL=${{Postgres.DATABASE_URL}}`
- `AGE_RECIPIENT=<public age1... recipient>`
- `S3_ENDPOINT=${{nexra-private-backups.ENDPOINT}}`
- `S3_BUCKET=${{nexra-private-backups.BUCKET}}`
- `S3_REGION=${{nexra-private-backups.REGION}}`
- `AWS_ACCESS_KEY_ID=${{nexra-private-backups.ACCESS_KEY_ID}}`
- `AWS_SECRET_ACCESS_KEY=${{nexra-private-backups.SECRET_ACCESS_KEY}}`
- Optional `S3_PREFIX=nexra-postgres/daily`

The bucket is private. Only encrypted dump files and their SHA-256 sidecars are uploaded. Temporary plaintext dumps are deleted when the job exits.

## Schedule

Configured Railway cron: `15 2 * * *` (daily at 02:15 UTC). The first manual run completed and its encrypted object plus checksum sidecar were verified in the private bucket. The daily schedule is deployed on the pinned `nexra/private-postgres-backup` branch. The live Railway service configuration was checked after deployment.

## Verification limits

The job validates the PostgreSQL custom archive before encryption, uploads the ciphertext and SHA-256 sidecar, re-downloads both objects, compares the sidecar, then independently hashes the downloaded ciphertext and checks its exact byte size against the remote object metadata. This verifies the uploaded bytes, but does not constitute a full decrypt-and-restore drill. The private Age identity must remain offline on the owner's device and be used for a separate recovery test.

No automatic retention/deletion is configured yet. Objects remain in the private bucket until a retention policy is explicitly selected.
