# NEXRA Project Archive & Recovery Index

Last verified: 2026-12-17T20:10:37Z
Primary repository: https://github.com/hsalaki-eng/nexra-human-bridge
Working research branch: `research/public-infrastructure-intel`
Branch head at archive creation: `35302e7826aa598a6c575fb2a03eb4e17af8bf92`

## Purpose
This file is the durable entry point for resuming NEXRA Mining Radar without reconstructing the project from chat history. Keep it updated whenever architecture, evidence, data schemas, deployments, or operational state change.

## System-of-record layers
1. **Source code and technical decisions:** Git repository and branch history.
2. **Operational structured data:** Railway PostgreSQL (primary database).
3. **Analytics mirror:** MotherDuck `nexra_analytics` (secondary mirror; previously verified 13 tables / 1,625 rows). This is not a substitute for source DB backups.
4. **Runtime:** Railway production services.
5. **Current public aggregate snapshot:** `docs/archive/NEXRA-live-state-2026-12-16.json`.
6. **Research evidence:** all dated `docs/NEXRA-*.md` reports and GitHub Actions workflow runs.

## Repository branches
- `main` — baseline branch; do not assume it contains all research/deployed changes.
- `research/public-infrastructure-intel` — primary implementation and deployed collector/gateway work; archive branch.
- `research/pecpool-stratum-handshake-probe` — PECPool and multi-pool Stratum protocol evidence.
- Other focused branches preserve access-network fingerprinting, pool endpoints, regional evidence, and MotherDuck work. See GitHub branches page.

## Architecture / deployed services
- Railway project: **NEXRA Mining Radar**, production.
- Collector: `nexra-radar-collector` (hourly cron, `0 * * * *`).
- Gateway: `nexra-authorized-telemetry-gateway`.
- Read API: `nexra-radar-read-api`.
- Gateway health: https://nexra-authorized-telemetry-gateway-production.up.railway.app/health
- Read API summary: https://nexra-radar-read-api-production.up.railway.app/v1/radar/summary
- Hardware leads: https://nexra-authorized-telemetry-gateway-production.up.railway.app/v1/hardware-leads/summary
- Local detection: https://nexra-radar-read-api-production.up.railway.app/v1/radar/local-detection/summary

## Key implementation modules
- `mining-radar-worker/src/telemetry-gateway.js` — authenticated telemetry gateway.
- `mining-radar-worker/src/asic-telemetry-ingest.js` — consent-checked, privacy-preserving ASIC telemetry normalization and persistence.
- `mining-radar-worker/src/authorized-telemetry-ingest.js` — authorized flow telemetry ingestion.
- `mining-radar-worker/src/mining-flow-features.js` and `miner-candidate-scoring.js` — flow features and candidate scoring.
- `mining-radar-worker/src/hardware-listing-ingest.js` — public hardware listing/service-lead ingestion.
- `mining-radar-worker/agent/nexra-cgminer-agent.js` — read-only CGMiner/Antminer agent.
- `mining-radar-worker/agent/nexra-whatsminer-agent.js` — read-only MicroBT WhatsMiner API v3 agent.
- `mining-radar-worker/agent/README.md` — owner-side setup and operating notes.

## Evidence reports to preserve
- `docs/NEXRA-hardware-fingerprint-catalog-2026-12-16.md`
- `docs/NEXRA-authorized-telemetry-onboarding.md`
- `docs/NEXRA-ASIC-chip-traceability-assessment-2026-12-16.md`
- `docs/NEXRA-pecpool-bgp-origin-validation-2026-12-16.md` (on the PECPool research branch)
- `docs/NEXRA-dns-rrset-asn-correlation-2026-12-15.md` (on the PECPool research branch)
- `docs/NEXRA-ripe-atlas-regional-coverage-refresh-2026-12-16.md`
- `docs/NEXRA-ripe-atlas-target-region-coverage-2026-12-15.md`
- `docs/NEXRA-pecpool-stratum-protocol-verification.md` (on the PECPool research branch)

## Latest validated state
See the machine-readable snapshot file beside this document. At capture time:
- Collector run #37 succeeded: 11 sources successful, 0 failed.
- Public pool infrastructure: 612 observations, 12 hostnames, 34 addresses; attribution to local miners is explicitly not established.
- Hardware lead catalog: 12 public listing leads, 4 service signals; ad locations are not verified device sites.
- Local detection: awaiting authorized telemetry; 0 registered sources, 0 flow records, 0 candidates, 0 verified local miners.
- CI had passed 80/80 tests for the CGMiner and WhatsMiner agent work.
- Collector and gateway deployments were previously verified successful. Re-check live health before relying on this historical status.

## Evidence and privacy rules
- Preserve evidence scope, source URL, observed timestamp, retrieval timestamp, confidence, and limitations.
- Keep `global`, `pool-level`, `public infrastructure`, `public listing lead`, and `authorized local telemetry` as separate evidence classes.
- Pool endpoint IP, ASN, DNS, RDAP, GeoIP, BGP peer location, RIPE Atlas probes, and marketplace ad location do **not** establish a miner's physical location.
- VPN/proxy egress location is distinct from device location. If direct authorized evidence is absent, device location remains `unknown`.
- Never commit bearer tokens, API keys, passwords, private IP/MAC/serials, wallet/worker identities, subscriber identifiers, or raw location coordinates.

## Recovery procedure
1. Clone the repository and checkout `research/public-infrastructure-intel`.
2. Read this index, the live-state JSON snapshot, and `mining-radar-worker/agent/README.md`.
3. Inspect the latest GitHub Actions checks and Railway deployments before changing production.
4. Reconnect to Railway PostgreSQL and MotherDuck using the account's secret manager; never put credentials in Git.
5. Run tests before deploying. Keep PostgreSQL as source of truth; verify MotherDuck mirror freshness separately.
6. For local miner detection, onboard an owner-authorized telemetry source; do not infer device location from public pool or VPN data.

## Backup status and remaining hardening
- Git history and the analytics mirror provide separate recovery surfaces. A private encrypted PostgreSQL backup is now deployed to a Railway private S3-compatible bucket; see the live update below.
- A full decrypt-and-restore drill is still outstanding. The owner must preserve the Age private identity offline in at least two protected locations. Owner-side isolated restore procedure: `docs/NEXRA-PRIVATE-POSTGRES-RESTORE-DRILL.md`.
- Do not merge research branches into `main` or merge open PRs without an explicit decision.


## Database backup hardening update — 2026-12-16
- Live Railway inspection found the primary PostgreSQL service is standalone, 500 MB volume, about 120.9 MB used at inspection time; PITR disabled; no volume backup schedule; no existing volume backups.
- Railway explicitly refused manual/scheduled volume backups because the workspace is not on the Pro plan. No setting or database content was changed by that attempt.
- Prepared a manual encrypted export workflow: `.github/workflows/nexra-postgres-backup.yml`.
- Runbook: `docs/NEXRA-POSTGRES-BACKUP-AND-RECOVERY-RUNBOOK.md`.
- Workflow requires owner-configured GitHub Actions secret `NEXRA_DATABASE_URL` and repository variable `NEXRA_BACKUP_AGE_RECIPIENT`. Keep the age private identity offline; never place it in chat, GitHub, or Railway.
- Workflow remains manual and has not been run. No encrypted dump or restore test is claimed. First run must verify GitHub runner connectivity to Railway and a separate isolated restore.
- MotherDuck remains an analytics mirror, not a full verified backup.


## Private encrypted PostgreSQL backup — live update 2026-12-17
- Private Railway bucket: `nexra-private-backups` (region `ams`); bucket is private/authenticated, not a public release asset.
- Dedicated cron service: `nexra-private-postgres-backup`; service ID `4af5a8fa-641d-4762-8e2a-5e1413236519`; production environment.
- Source branch: `nexra/private-postgres-backup`; deployment `73bb5f1a-a146-48ba-b92d-645a75c9834c` succeeded.
- Schedule at initial deployment: Sunday 02:15 UTC (`15 2 * * 0`); this was subsequently corrected to daily.
- First verified encrypted backup object: `nexra-postgres/daily/20261217T183213Z/nexra-postgres-20261217T183213Z.dump.age` (565,776 bytes).
- SHA-256: `a585929595c875087d840fc8eb7dac65fc3f794396517d5db7a98632f0acca54`; checksum sidecar uploaded and re-read from the bucket. Worker log confirmed remote object size and checksum match.
- Worker validates the PostgreSQL custom archive with `pg_restore --list` before encryption; plaintext temporary dump is removed after the run.
- Encryption recipient is the owner's AgeX25519 public recipient, stored as a Railway service variable. The private identity was not transferred to Railway or GitHub.
- No automatic object-retention/deletion policy is configured; backups remain in the bucket until a retention policy is chosen.
- Important limitation: this is a verified encrypted upload and checksum check, **not** a full decrypt-and-restore test. The private identity must be backed up offline and a separate recovery drill is still required.
- Implementation: root `Dockerfile`, `nexra-backup-worker/backup.sh`, and `nexra-backup-worker/README.md` on the dedicated source branch.


## Private backup schedule verification — 2026-12-17T18:47Z (superseded by daily schedule confirmation)
- Corrected the backup worker's Railway source to `nexra/private-postgres-backup`; latest deployment `493b52fb-f212-4910-aded-ec423bbc397e` succeeded from commit `ffb0c21073c32acc768d6d4d63b1b8e59f89531b`.
- Live service configuration independently reports cron schedule `15 2 * * *` (daily at 02:15 UTC / 05:45 Iran time). The daily schedule is now deployed, not merely staged.
- A manual post-deployment run completed sufficiently to create a second timestamped backup directory in the private bucket:
  - `nexra-postgres/daily/20261217T184647Z/nexra-postgres-20261217T184647Z.dump.age` — 565,776 bytes.
  - Matching sidecar `.sha256` — 65 bytes; its stored SHA-256 value was re-read from the bucket.
- The worker's backup script performs archive validation, encryption, upload, checksum-sidecar re-download/compare, remote-size verification, and plaintext-temp cleanup. The second object's presence and sidecar were independently confirmed in the bucket listing.
- Remaining recovery gap: no full decrypt-and-restore drill has been completed. Do not describe the system as disaster-recovery tested until a restore to an isolated non-production PostgreSQL instance succeeds.


## Private backup read-back verification — 2026-12-17T20:10Z
- Backup worker source is confirmed on `nexra/private-postgres-backup`; deployment `3825145a-3188-46d4-a146-ad9f6f4bc1ec` succeeded from commit `e903eaacf3007c7adfefacdd1291e1b2eac135ab`.
- Live Railway service config confirms daily cron `15 2 * * *` (02:15 UTC / 05:45 Iran time).
- Manual run completed at `20261217T201011Z`. New private object:
  - `nexra-postgres/daily/20261217T201011Z/nexra-postgres-20261217T201011Z.dump.age` — 582,477 bytes.
  - Sidecar: `nexra-postgres/daily/20261217T201011Z/nexra-postgres-20261217T201011Z.dump.age.sha256` — 65 bytes.
- The worker downloaded the uploaded ciphertext back from the private bucket, recomputed SHA-256, and checked downloaded byte count against the remote object size. Runtime log emitted `BACKUP_VERIFIED` with 582,477 bytes and SHA-256 `f8ac7b22f7183a79833f3e0b359c96a9dc80c0078a29210ff49425d35c95dc05`. The sidecar was independently re-read from the bucket and contained the same hash.
- PostgreSQL custom archive validation passed before encryption. The worker emitted Age's quantum-computer warning because the currently configured recipient is classical AgeX25519; this backup is encrypted, but **not post-quantum/hybrid encrypted**. Do not mix classical and PQ recipients in the same encryption operation. A future PQ migration must be tested separately and retain the existing private identity for decrypting older backups.
- This verifies archive validity, encrypted upload, ciphertext read-back integrity, and checksum consistency. It does **not** verify owner-side decryption or database restoration. Full isolated restore drill remains outstanding; owner must preserve the Age private identity offline in two protected locations.


### Second read-back verification — 2026-12-17T20:10:25Z
- The same deployed worker completed a second run during the manual verification window.
- Object: `nexra-postgres/daily/20261217T201025Z/nexra-postgres-20261217T201025Z.dump.age` — 582,477 bytes.
- Sidecar: `nexra-postgres/daily/20261217T201025Z/nexra-postgres-20261217T201025Z.dump.age.sha256` — 65 bytes.
- Runtime log emitted `BACKUP_VERIFIED` after downloading the ciphertext and checking byte count and SHA-256. Hash: `25d0f64eaeaf846ba4b5659c8cb793501d35e3ad889a046e8a4f6da838a479ee`; the sidecar was independently re-read and matched.
- The two successful runs are separate timestamped objects; no backup objects were deleted.


## Age v1.4.0 runtime hardening — 2026-12-17T20:18Z
- Backup worker now builds upstream Age CLI v1.4.0 from the tagged source with Go 1.27.0; Docker build log confirms the resulting binary reports `v1.4.0`.
- Backup script enforces the pinned engine version and logs the recipient class without exposing key material.
- Deployment `0f9f9d70-00ac-439e-b729-8bddd89424fa` succeeded from branch `nexra/private-postgres-backup`, commit `619630bd370ec73c2c99dd92f4565a9ecb80a461`.
- A post-deployment backup run completed and emitted `AGE_ENGINE version=v1.4.0 recipient_mode=legacy-x25519`, followed by `BACKUP_VERIFIED`.
- New verified object: `nexra-postgres/daily/20261217T201808Z/nexra-postgres-20261217T201808Z.dump.age` — 582,477 bytes.
- SHA-256: `d7497dd2bfd8858bf1a05df38a279089b9fd3920dac20e48f08c2428e436c623`; sidecar re-read from private bucket and matched the runtime log.
- The worker is now ready to encrypt to an `age1pq1...` hybrid ML-KEM-768 + X25519 recipient. The active Railway recipient remains the user's existing classic `age1...` identity, so new backups are still **not post-quantum**. Do not switch until the owner has safely backed up a separate PQ private identity in two locations. Keep the classic identity to decrypt historic objects.
- Upstream Age v1.4.0 release notes: https://github.com/FiloSottile/age/releases/tag/v1.4.0
- Full owner-side decryption and isolated PostgreSQL restore remain untested.
