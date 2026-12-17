# NEXRA private PostgreSQL backup worker

This isolated Railway cron service creates a PostgreSQL custom-format dump, validates its archive directory, encrypts it to the public Age recipient, uploads ciphertext and SHA-256 to the private Railway S3-compatible bucket, then downloads the ciphertext and independently verifies its size and SHA-256. The image builds the upstream age CLI from the pinned v1.4.0 tag, which supports hybrid ML-KEM-768 + X25519 recipients and defaults new identities to post-quantum keys.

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

The bucket is private. Only encrypted dump files and their SHA-256 sidecars are uploaded. Temporary plaintext dumps are deleted when the job exits. The worker logs the age engine version and whether the configured recipient is `legacy-x25519` (`age1...`) or `hybrid-mlkem768-x25519` (`age1pq1...`).

## Schedule

Configured Railway cron: `15 2 * * *` (daily at 02:15 UTC). The first manual run completed and its encrypted object plus checksum sidecar were verified in the private bucket. The daily schedule is deployed on the pinned `nexra/private-postgres-backup` branch. The live Railway service configuration was checked after deployment.

## Verification limits

The job validates the PostgreSQL custom archive before encryption, uploads the ciphertext and SHA-256 sidecar, re-downloads both objects, compares the sidecar, then independently hashes the downloaded ciphertext and checks its exact byte size against the remote object metadata. This verifies the uploaded bytes, but does not constitute a full decrypt-and-restore drill. The private Age identity must remain offline on the owner's device and be used for a separate recovery test. Existing backups encrypted to the legacy X25519 identity still require that original identity. Do not replace or discard it after migrating new backups to a PQ identity.

No automatic retention/deletion is configured yet. Objects remain in the private bucket until a retention policy is explicitly selected.


## Post-quantum migration procedure

1. Preserve and verify the existing classic Age identity vault first; it is required to decrypt all earlier backup objects.
2. On the owner's device, generate a separate hybrid ML-KEM-768 + X25519 identity with an Age v1.4.0-compatible trusted app. Its public recipient begins `age1pq1...`; its private identity begins `AGE-SECRET-KEY-PQ-1...`.
3. Back up the new private identity vault in two protected locations. Never send the private identity or its passphrase to ChatGPT, GitHub, or Railway.
4. Only after owner-side vault preservation, update Railway's `AGE_RECIPIENT` variable to the new public `age1pq1...` recipient. Do not combine classic and PQ recipients in one encryption operation.
5. Run a manual backup and confirm the worker log reports `recipient_mode=hybrid-mlkem768-x25519`, with successful ciphertext read-back verification.
6. Keep both identity vaults: classic for historical dumps, PQ for new dumps. Then perform the isolated decrypt-and-restore drill using the PQ identity.

The worker image is pinned to upstream age v1.4.0, whose release notes state that new key generation defaults to post-quantum and legacy X25519 keys should be replaced for long-term confidentiality. See https://github.com/FiloSottile/age/releases/tag/v1.4.0.
