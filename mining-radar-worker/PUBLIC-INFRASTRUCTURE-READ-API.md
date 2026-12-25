# Public infrastructure read API

The Railway read API has a staged, read-only extension for the public infrastructure inventory. The staged source adds these GET/HEAD routes:

- `/v1/radar/public-infrastructure/summary`
- `/v1/radar/public-infrastructure/events`
- `/v1/radar/public-infrastructure/snapshots`
- `/v1/radar/public-infrastructure/observations`
- `/v1/radar/local-detection/readiness`
- `/v1/radar/local-detection/summary`

## Response and evidence contract

Every response is explicitly scoped to `public_pool_infrastructure`. The API returns `minerAttribution: "not_established"` and must not present pool endpoints, DNS answers, ASN, RDAP, or BGP origins as miner-client identities or physical device locations.

The events endpoint supports bounded `limit` (1–100), `offset` (0–50000), and an optional exact `hostname` filter. Snapshots and observations use the same bounded pagination. The existing read API method allowlist, rate limiter, JSON security headers, and cache policy apply to these routes.

## Required database tables

The collector creates and maintains:

- `radar_public_infrastructure_observations`
- `radar_public_infrastructure_snapshots`
- `radar_public_infrastructure_events`

The snapshots and events tables are created by the research-branch worker migration. The readiness route is static and documents the required authorized telemetry inputs; it does not fabricate detections. The local-detection summary route exposes aggregate source/flow/candidate counts only and never returns subscriber IPs, device references, or exact locations. The read API extension must not be deployed ahead of that migration, or requests will return HTTP 503 because the tables do not exist yet.

## Deployment ordering

1. Validate the worker branch and its tests.
2. Deploy the worker migration/collector first, allowing it to create the snapshot and event tables.
3. Verify that at least one baseline snapshot exists.
4. Deploy the staged read API extension.
5. Connect the dashboard to the summary, events, snapshots, and observations routes.

No production deployment is performed by this branch workflow. The Railway read API route changes are staged only; they are not live until an explicit deployment action.
