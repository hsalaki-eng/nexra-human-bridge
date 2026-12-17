# NEXRA Mining Radar — Alternate-Path Runtime Verification (2026-12-18)

## Why this check was performed

The Context retrieval path was unavailable. The production environment was checked independently through Railway's service status/log view and the public read-only NEXRA API, fetched through an alternate public-page reader. No private device, subscriber, or third-party network was accessed.

## Production runtime

Railway production status:
- Collector service: `nexra-radar-collector`
- Latest cron state: `cronSucceeded`
- Last execution timestamp: `2026-12-17T21:14:26.671Z`
- Running replicas: 0 after completion; crashed replicas: 0
- Active deployment: `0081dcc1-d1e9-4933-bcfa-30d92dfdad64`, status SUCCESS
- No pending Railway environment work.
- Read API and authorized telemetry gateway were online.
- Gateway `/health`: `{"ok":true,"service":"nexra-authorized-telemetry-gateway"}`

The runtime log query showed container startup and JavaScript syntax-check output, but no useful per-source lines in the returned message field. The public read API's latest-run record is therefore the better completion/evidence check.

## Latest collector run (public read API)

Endpoint: `/v1/radar/summary`

- Latest run ID: `79`
- Started: `2026-12-17T21:13:33.962Z`
- Finished: `2026-12-17T21:14:01.689Z`
- Status: `success`
- Successful sources: 11
- Failed sources: 0
- Verified local miner count: 0

The latest-run details include:
- public hardware listing leads: 12 listing observations/upserts and 4 service signals/upserts; attribution not established; excluded from local scoring;
- public infrastructure intelligence: 34 address rows, 12 change events, 12 hostnames/observations in the run; miner attribution not established;
- populated-place context: 324 features, unchanged;
- public pool/global statistics: successful source responses.

## Current evidence counters

Endpoint: `/v1/radar/public-infrastructure/summary`

- Observation rows: 2,040
- Hostnames: 12
- Address rows: 34
- Infrastructure events: 720
- Last observation/event: `2026-12-17T21:14:00.151Z`
- Address roles: 360 CDN/proxy-edge rows; 1,680 unverified pool-endpoint-address rows.
- Explicit policy: pool endpoints, DNS answers, ASN and RDAP do not identify miner clients or physical device locations.

Endpoint: `/v1/radar/local-detection/summary`

- Status: `awaiting_authorized_telemetry`
- Registered authorized sources: 0
- Active authorized sources: 0
- Retained authorized flow records: 0
- Miner candidates: 0
- Verified local miners: 0
- No last-seen timestamp.

Endpoint: `/v1/radar/geography/summary`

- Scope counties: Varamin, Pakdasht, Pishva, Qarchak, Damavand, Firuzkuh.
- Mapped settlement features: 324 total — Pakdasht 52, Pishva 41, Damavand 71, Firuzkuh 74, Qarchak 9, Varamin 77.
- Source: HOT / OpenStreetMap populated places snapshot 2026-12-02, ODbL-1.0.
- Coverage is volunteer-mapped and may omit remote settlements; points are not official administrative boundaries and are not mining detections.

## Interpretation

The collector is now confirmed to have completed run 79 successfully with 11 successful sources and zero source failures. This verifies collection pipeline operation, not local mining detection.

The latest production state still has zero authorized telemetry sources, zero retained authorized flow records, zero miner candidates, and zero verified local miners. Public pool and infrastructure records remain context-only. No county or village can currently be named as a verified miner location.

## Next technical priority

The most direct path to a defensible local candidate remains owner-consented coarse telemetry from an actual device/site, combined with an independent authorized electrical or network domain. Improve the acquisition/ingestion workflow and keep the evidence classes separate; do not promote pool or IP infrastructure records into device locations.


## Freshness caveat (checked 2026-12-18)

The completed run above is the latest run exposed by the public API, but it is not fresh relative to the 2026-12-18 check: its completion time is 2026-12-17T21:14:01.689Z (approximately 17 hours before the check). Railway reports the cron service as `cronSucceeded`, which means its last execution succeeded; it does not prove that the expected hourly schedule continued firing. Treat the collector as operational on its last observed run but currently stale until the schedule/trigger cadence is inspected and a newer run is observed. No overlapping manual run was started during this check.
