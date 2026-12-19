# NEXRA Private PostgreSQL Backup — Recovery Drill Runbook

Last updated: 2026-12-17

## Safety rules
- Never restore over the production database during a drill.
- Restore only into a new, empty, isolated PostgreSQL database or disposable local PostgreSQL instance.
- Never send the Age private identity, recovery phrase, bucket credentials, presigned download URL, or database URL in chat or commit them to Git.
- Keep the Age private identity under the owner's control. The backup worker has only the public recipient and cannot decrypt backups.
- A successful encrypted upload is not a successful disaster-recovery test. Record a restore as PASS only after the isolated database is restored and inspected.

## What is backed up
- Private Railway bucket: `nexra-private-backups`.
- Object prefix: `nexra-postgres/daily/YYYYMMDDTHHMMSSZ/`.
- Each run uploads a PostgreSQL custom-format dump ending in `.dump.age` and a matching `.sha256` sidecar.
- The worker runs `pg_restore --list` on the plaintext archive before encryption, then encrypts with Age, uploads both objects, downloads and compares the checksum sidecar, verifies remote size, and removes its plaintext temporary directory.
- Current recipient type: AgeX25519 / classical X25519. The existing backup objects are not post-quantum encrypted.

## Owner-side restore procedure

### 1. Confirm identity recovery
1. In AgePony, confirm the identity used for the configured public recipient is present.
2. Use AgePony's encrypted identity-vault backup/export feature and store that encrypted vault file in two separate protected locations.
3. Keep the vault passphrase separately and do not send either item to anyone.
4. Do not delete the active identity or replace it until an old backup has been successfully decrypted.

### 2. Obtain a backup object
1. Sign in to the Railway dashboard and open the private bucket `nexra-private-backups` in the NEXRA production environment.
2. Choose a timestamped folder under `nexra-postgres/daily/`. Prefer the newest complete folder containing both the `.dump.age` object and its `.sha256` sidecar.
3. Download both files through the authenticated dashboard. Do not make the bucket public. Treat any presigned download URL as a temporary secret; do not paste it into chat or tickets.
4. Verify the downloaded encrypted file's SHA-256 against the sidecar before decrypting.

### 3. Decrypt under owner control
- Use AgePony's decrypt workflow with the matching private identity, or use a trusted age CLI on an owner-controlled computer if the identity is available in native age identity format.
- CLI example (run locally; substitute local file paths):
  ```sh
  age -d -i /secure/path/age-identity.txt -o /secure/path/nexra.dump /secure/path/nexra.dump.age
  ```
- Do not upload the private identity to Railway, GitHub, or this chat. Keep the decrypted dump on encrypted local storage and remove it after the drill if it is no longer needed.

### 4. Validate and restore to an isolated database
1. Inspect the archive before restore:
   ```sh
   pg_restore --list /secure/path/nexra.dump
   ```
2. Create a fresh disposable PostgreSQL database, not the production database:
   ```sh
   createdb nexra_restore_drill
   pg_restore --no-owner --no-privileges --exit-on-error -d nexra_restore_drill /secure/path/nexra.dump
   ```
3. Check that the expected application tables exist and inspect row counts for key tables, including `radar_observations`, `radar_public_infrastructure_observations`, `radar_collection_runs`, and `radar_sources`.
4. Record the PostgreSQL version, restore start/end time, exit status, key table counts, and any warnings. Do not include secrets or private identifiers in the record.
5. Drop only the disposable drill database after the result is documented and after confirming it is not production.

## PASS criteria
- SHA-256 of downloaded ciphertext matches the sidecar.
- Age decryption succeeds with the owner-held identity.
- `pg_restore --list` succeeds on the decrypted archive.
- Restore into a fresh isolated database completes with exit code 0.
- Key tables and expected schema are present; counts are plausible compared with the source snapshot.

## Current status
- Daily Railway schedule: `15 2 * * *` (02:15 UTC / 05:45 Iran time).
- Two encrypted backup objects were confirmed in the private bucket on 2026-12-17.
- The worker's upload/checksum/size verification path has been exercised.
- Full owner-side decrypt-and-restore drill: NOT YET PERFORMED. Do not mark disaster recovery as fully tested until all PASS criteria above are met.
