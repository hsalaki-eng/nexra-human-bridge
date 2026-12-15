# NEXRA Mining Radar — collector (prototype)

This isolated worker collects public Bitcoin network and mining-pool statistics from mempool.space and stores raw observations in PostgreSQL.

## Evidence boundaries

- `Global`: network-wide statistics.
- `Pool-level`: aggregate mining-pool statistics.
- These sources do **not** locate miners in Varamin or prove local mining activity.
- No private-network scanning, device identification, or personal data collection is performed.

## Required environment

- `DATABASE_URL`: PostgreSQL connection string.
- Optional: `PGSSLMODE=disable` for a trusted private network only.
- Optional: `MEMPOOL_API_BASE`, default `https://mempool.space/api`.
- Optional: `REQUEST_TIMEOUT_MS`, default 20000.

The process creates the `radar_sources`, `radar_collection_runs`, and `radar_observations` tables if absent. It runs once and exits. Configure Railway cron as `0 * * * *` (hourly).

## Not yet integrated

This worker writes to its own PostgreSQL database. The existing Floot dashboard uses a separate database, so its UI will not show these records until an explicit, authenticated integration is implemented. Do not label the dashboard as live or automated before that integration and a successful production run are verified.


## MotherDuck analytics mirror

The hourly collector can mirror the seven public/aggregate radar tables to the separate MotherDuck warehouse after a successful PostgreSQL collection run. PostgreSQL remains the operational source of truth; MotherDuck is an analytics copy.

Required Railway variables on `nexra-radar-collector`:
- `MOTHERDUCK_TOKEN`: the Read/Write token for service account `nexra_radar_sync`.
- `MOTHERDUCK_HOST`: `pg.ap-southeast-2-aws.motherduck.com` (Sydney organization region).
- `MOTHERDUCK_DATABASE`: `Nexra _analytics` (use the exact database name shown in MotherDuck).

The token is passed as the password over verified TLS and is never logged. The sync uses MotherDuck's PostgreSQL-wire endpoint with the existing `pg` driver. The mirror is a full snapshot of the current seven tables on each hourly run; it does not copy subscriber/device telemetry or infer local miners from global/pool metrics. A failed MotherDuck sync is logged separately and does not invalidate the PostgreSQL collection run.

Do not enable this on production until the token is stored as a Railway secret and the endpoint/database access test succeeds.
