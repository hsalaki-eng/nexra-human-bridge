# NEXRA PostgreSQL Backup and Recovery Runbook

Last reviewed: 2026-12-16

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
