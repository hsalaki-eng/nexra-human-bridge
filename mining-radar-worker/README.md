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
