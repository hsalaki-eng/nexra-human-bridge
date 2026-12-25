# NEXRA PostgreSQL Backup and Recovery Runbook

Last reviewed: 2026-12-17T20:10:37Z

## Current verified state

- Primary data store: Railway PostgreSQL, standalone.
- PostgreSQL service ID: `cfbd8ecd-a1f1-4835-8a0a-e73de6ffd310`.
- Environment: production.
- Database volume: 500 MB; approximately 120.9 MB used at the last inspection.
- PITR: disabled.
- Railway volume backup schedules: none.
- Existing service backups: none.
- Railway returned an explicit refusal: manual backups and automatic backup schedules are available only to Pro workspaces. No backup or setting change occurred.
- MotherDuck is a secondary analytics mirror, not a verified full PostgreSQL backup.
- GitHub code/docs archive does not contain a restorable copy of the operational database.

## Backup design prepared in this branch

Workflow: `.github/workflows/nexra-postgres-backup.yml`

The workflow is deliberately manual (`workflow_dispatch`) until credentials and encryption recovery material are configured. It:

1. Uses `pg_dump` in PostgreSQL custom format with owner/ACL metadata excluded.
2. Validates the dump structure with `pg_restore --list`.
3. Encrypts the dump with age using a repository variable containing only the public recipient.
4. Publishes the ciphertext and SHA-256 checksum as a prerelease asset in GitHub Releases.
5. Does not print the database URL or the encryption private key.

The encrypted release asset is ciphertext. If the repository is public, the asset is still publicly downloadable, but it cannot be decrypted without the corresponding private age identity. Never upload the private identity to GitHub, Railway, ChatGPT, or the repository.

## One-time setup required before the first backup

An account owner must configure these repository settings:

- Actions secret `NEXRA_DATABASE_URL`: Railway PostgreSQL public connection URL, copied directly from Railway's service variables. Do not paste it into chat or commit it.
- Actions variable `NEXRA_BACKUP_AGE_RECIPIENT`: the public age recipient (`age1...`) corresponding to an encryption identity whose private half is stored offline by the owner.

Keep the age private identity in at least two secure offline locations. Losing it makes every encrypted backup permanently unrecoverable. Do not store it in the repository or in the same cloud account as the ciphertext.

The workflow uses the repository's automatic `GITHUB_TOKEN` to create a release asset; no personal access token is required if repository Actions permissions allow contents write.

## First-run validation

1. Confirm the repository is the intended private/public destination and review who can read its releases.
2. Add the two settings above using the repository's Settings UI. Never send either value in a chat.
3. Run `NEXRA encrypted PostgreSQL backup` manually from GitHub Actions on this branch.
4. Confirm the run succeeds and a `nexra-db-backup-...` prerelease appears with a `.dump.age` asset and matching checksum.
5. Download the ciphertext and verify its SHA-256 checksum.
6. Perform a restore test into a separate, isolated PostgreSQL instance using the offline age identity. Never restore over production as a test.
7. Record restore date, target PostgreSQL version, row/table counts, and outcome in a dated recovery-test report.

## Operational limitations

- The workflow is not active until the branch containing it is used to run it; scheduled backups are not enabled in this first version.
- GitHub-hosted runner connectivity to Railway's public PostgreSQL endpoint must be proven by the first run. If Railway network policy blocks it, use a Railway-side exporter or a supported object-storage destination instead.
- GitHub Release assets are a separate storage surface, but not an immutable/offline archive. Protect repository permissions and retain the offline private key.
- No successful backup or restore is claimed until the workflow runs and a restore test passes.
- No production database schema or data was modified while preparing this workflow.


## Live database health inspection — 2026-12-16

Read-only inspection of the production Railway PostgreSQL service confirmed:

- Engine PostgreSQL 18.7; standalone topology.
- Volume capacity 500 MB; used 120.88 MB at inspection.
- PITR disabled; backup schedule empty; no volume backups.
- Current connections 1/100; cache hit 99.92%; deadlocks 0; blocked queries none; vacuum health clean.
- Application data tables include 646 public-infrastructure observations, 546 general observations, 228 infrastructure events, 598 administrative divisions, 324 settlement points, 12 public hardware listing leads, 4 hardware service signals, and 38 collection-run records.
- Authorized flow evidence, authorized device telemetry, authorized locations, and authorized telemetry source tables currently have zero rows.
- `pg_stat_statements` is not installed, so per-statement query timing is unavailable.
- Railway variable names include `DATABASE_URL`, but values were withheld by the connected OAuth integration; no credential was read or copied.

These are a point-in-time health observations, not a database backup. No rows, schema, indexes, database settings, or production variables were changed during this inspection.


## Live private backup implementation — 2026-12-17

The original GitHub Release workflow described above is not the active private-backup path. A dedicated Railway cron service now writes encrypted backups to a private Railway bucket.

- Bucket: `nexra-private-backups`, region `ams`.
- Service: `nexra-private-postgres-backup`, ID `4af5a8fa-641d-4762-8e2a-5e1413236519`.
- Source branch: `nexra/private-postgres-backup`.
- Schedule: daily at 02:15 UTC (`15 2 * * *`, 05:45 Iran time); manual runs are supported from Railway's cron service controls.
- Source files: root `Dockerfile`, `nexra-backup-worker/backup.sh`, `nexra-backup-worker/README.md`.
- Connection settings are Railway variable references to the Postgres service and private bucket; access-key values are not stored in Git.
- The AgeX25519 public recipient is configured as a Railway service variable. The private identity remains with the owner and must never be copied into Railway, GitHub, or chat.

### First successful backup

- Timestamp: `2026-12-17T18:32:13Z`.
- Object: `nexra-postgres/daily/20261217T183213Z/nexra-postgres-20261217T183213Z.dump.age`.
- Size: 565,776 bytes.
- SHA-256: `a585929595c875087d840fc8eb7dac65fc3f794396517d5db7a98632f0acca54`.
- Sidecar: `nexra-postgres/daily/20261217T183213Z/nexra-postgres-20261217T183213Z.dump.age.sha256`.
- Verified by worker: PostgreSQL custom archive passed `pg_restore --list`; encrypted object uploaded; remote object had nonzero size; checksum sidecar was downloaded and matched the local checksum. Bucket listing independently confirmed both objects.
- Plaintext dump was held only in the temporary job directory and removed on exit.

### Remaining recovery validation

This verifies encrypted backup creation and remote integrity, but not a full decryption or restore. Keep the Age private identity in two protected offline locations. Perform a decrypt-and-restore drill against a disposable PostgreSQL instance; never restore over production. No automatic retention/deletion policy is currently enabled, so storage usage will accumulate until a retention period is selected.


### Daily schedule and ciphertext read-back verification — 2026-12-17T20:10Z

- Live Railway service config confirms daily cron `15 2 * * *` (02:15 UTC / 05:45 Iran time).
- Current deployed worker: deployment `3825145a-3188-46d4-a146-ad9f6f4bc1ec`, commit `e903eaacf3007c7adfefacdd1291e1b2eac135ab`, branch `nexra/private-postgres-backup`.
- The worker now downloads each uploaded encrypted dump back from the private bucket, recomputes SHA-256 on the downloaded ciphertext, compares it with the expected local digest, and checks downloaded byte count against the remote object size. Successful runs emit `BACKUP_VERIFIED`.
- Two successful manual-run objects were confirmed:
  1. `nexra-postgres/daily/20261217T201011Z/nexra-postgres-20261217T201011Z.dump.age` — 582,477 bytes; SHA-256 `f8ac7b22f7183a79833f3e0b359c96a9dc80c0078a29210ff49425d35c95dc05`.
  2. `nexra-postgres/daily/20261217T201025Z/nexra-postgres-20261217T201025Z.dump.age` — 582,477 bytes; SHA-256 `25d0f64eaeaf846ba4b5659c8cb793501d35e3ad889a046e8a4f6da838a479ee`.
- Both SHA-256 sidecars were read back from the bucket and matched the corresponding `BACKUP_VERIFIED` runtime log entries.
- Age emitted its quantum-computer warning because the configured recipient is classical AgeX25519. The current backups are encrypted and integrity-verified, but not post-quantum/hybrid encrypted. Keep the existing private identity for old backups; test any PQ migration separately before switching new backup recipients.
- **Not yet proven:** owner-side decryption and a complete PostgreSQL restore. The restore drill remains outstanding. Do not claim disaster-recovery readiness until an isolated restore passes.


## Age v1.4.0 runtime and PQ readiness — 2026-12-17

- The Dockerfile builds the upstream `filippo.io/age/cmd/age@v1.4.0` binary with Go 1.27.0 and verifies the installed version at image build time.
- The worker script refuses any other Age version and logs only the engine version and recipient class (`legacy-x25519` or `hybrid-mlkem768-x25519`), never the recipient value or any private material.
- Deployment `0f9f9d70-00ac-439e-b729-8bddd89424fa` succeeded. The manual run logged `AGE_ENGINE version=v1.4.0 recipient_mode=legacy-x25519` and `BACKUP_VERIFIED`.
- Verified object: `nexra-postgres/daily/20261217T201808Z/nexra-postgres-20261217T201808Z.dump.age`, 582,477 bytes, SHA-256 `d7497dd2bfd8858bf1a05df38a279089b9fd3920dac20e48f08c2428e436c623`. The sidecar was re-read from the private bucket and matched.
- Age v1.4.0 supports hybrid post-quantum recipients beginning `age1pq1...`. The active recipient remains the legacy X25519 recipient, so current backups remain classical encrypted. Keep the old identity for all historical backups.
- PQ migration requires a separately generated owner-controlled PQ identity, two protected offline vault copies, then replacing the Railway `AGE_RECIPIENT` value with only its public recipient. After migration, verify a manual run reports `recipient_mode=hybrid-mlkem768-x25519`.
- Never send the private identity or passphrase to ChatGPT, GitHub, or Railway. Do not encrypt a backup to both legacy and PQ recipients.
