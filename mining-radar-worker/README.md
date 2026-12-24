# NEXRA Mining Radar — Research Collector

The Railway production environment runs an hourly collector, a read-only radar API, and a separate authorized-telemetry ingestion gateway. PostgreSQL remains the operational source of truth.

## Current collection scope

- Global Bitcoin network metrics and pool-level aggregate statistics.
- Public DNS/RDAP/BGP infrastructure observations for known public mining-pool endpoints.
- Public infrastructure snapshots and change events.
- Administrative-division and populated-place coverage for ورامین، پاکدشت، پیشوا، قرچک، دماوند، فیروزکوه، پردیس.

Global and pool-level measurements are not local miner detections. Public IP, ASN, RDAP, GeoIP, DNS, and endpoint addresses do not identify a miner or a subscriber. Public pool/proxy infrastructure is explicitly classified as infrastructure, not as a miner.

## Evidence boundary for local detection

Local miner attribution is disabled until a network operator or device owner explicitly authorizes telemetry collection and provides time-aligned supporting evidence. The gateway accepts approved NetFlow/IPFIX metadata and associated authorized mapping evidence. It does not scan private networks or collect packet payloads.

A local verified classification requires repeated mining-protocol evidence, confidence/score thresholds, a time-aligned authorized local mapping, and a verified in-scope location authorization. The owner-operated-router path accepts verified DHCP-lease, router-ARP, or switch-port mapping and does not require ISP subscriber or CGNAT records. The separate ISP-boundary path uses time-aligned subscriber and device mappings plus independent endpoint corroboration. Without those conditions, evidence remains unestablished or a non-local candidate.

See [Authorized Telemetry Onboarding](../docs/NEXRA-authorized-telemetry-onboarding.md) for the pilot contract and payload specification. This document is not authorization to collect data.

## Services and API

- Collector: scheduled hourly on Railway.
- Read API: read-only access to collection summaries, public infrastructure, geography, and local-detection readiness.
- Telemetry gateway: `POST /v1/telemetry/flows`, source-specific bearer authentication, body-size limit, rate limiting, and server-side validation.
- Operational store: Railway PostgreSQL.

Dashboard clients must use the read API, never the operational PostgreSQL connection string or telemetry ingest token.

## MotherDuck analytical mirror

An optional MotherDuck mirror is implemented for 13 operational tables. It uses a dedicated service-account read/write token, TLS verification, and a privacy-filtered projection. Raw client/destination IPs, flow IDs, subscriber/device reference hashes, precise authorized customer/device coordinates, location/authorization references, token hashes, and raw evidence metadata are excluded from the analytics mirror.

Required Railway variables:
- `MOTHERDUCK_TOKEN`: secret read/write token for the dedicated NEXRA sync service account.
- `MOTHERDUCK_HOST`: regional MotherDuck PostgreSQL endpoint.
- `MOTHERDUCK_DATABASE`: target database name. The target must be owned by `nexra_radar_sync`; the configured default is `nexra_analytics`.

The mirror is not considered active until the token is configured, the first connection/write succeeds, and source/destination row counts are reconciled. Until then PostgreSQL remains the only operational source of truth and the collector continues without failing when the mirror is unavailable.

## Runtime

- Node.js 20+
- `npm start` runs one collection cycle and exits.
- Railway cron: `0 * * * *`
- `DATABASE_URL` is required.
- Optional: `MEMPOOL_API_BASE`, `REQUEST_TIMEOUT_MS`, and `PGSSLMODE`.

## Validation

GitHub Actions runs syntax checks and the Node test suite for the research collector and telemetry modules. A passing CI run does not replace production connectivity, authorization, or data-reconciliation tests.
