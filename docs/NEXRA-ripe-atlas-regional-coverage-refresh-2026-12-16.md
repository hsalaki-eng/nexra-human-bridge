# NEXRA — RIPE Atlas regional coverage refresh and radar service check

Observation window: 2026-12-16 (live public API fetch; RIPE Atlas last_connected fields refreshed during this check).  
Purpose: refresh public measurement-sensor coverage in the six target areas and verify the current state of NEXRA's read API and authorized telemetry gateway.

## 1. NEXRA service health

Live fetches returned HTTP-success payloads:
- Read API health: `{"ok":true,"service":"nexra-radar-read-api"}`
- Authorized telemetry gateway health: `{"ok":true,"service":"nexra-authorized-telemetry-gateway"}`

The read API summary endpoint still reports its latest collector run as run 28, completed at `2026-12-15T20:03:25.739Z`, with 10 successful sources and 0 failed sources. Its summary generation timestamp is `2026-12-15T20:45:14.835Z`. These data are now stale relative to this 2026-12-16 check; service health must not be confused with data freshness.

Current API evidence counters in that last published snapshot:
- `verifiedLocalCount=0`
- public infrastructure: 306 observations, 12 hostnames, 34 addresses
- public infrastructure evidence explicitly says `minerAttribution=not_established`
- address roles: 54 CDN/proxy edge records and 252 unverified pool endpoint address records
- local detection endpoint: `awaiting_authorized_telemetry`; 0 registered sources, 0 active authorized sources, 0 retained flow records, 0 miner candidates, 0 verified local miners.

No local-miner claim is supported by this snapshot. A fresh collector run is needed before treating public infrastructure aggregates as current.

## 2. RIPE Atlas connected probe inventory

Live RIPE Atlas API:
- `/api/v2/probes/?country_code=IR&status=1&page_size=200` returned 101 connected probes nationwide.
- The separate RIPEstat Atlas probe listing returned 585 total records for Iran across statuses; this is a different population and must not be added to or compared directly with the connected-only count.

## 3. Connected probe counts around target areas

Queries use RIPE Atlas `radius=<latitude>,<longitude>:<km>`, `country_code=IR`, `status=1`. Counts are currently connected RIPE Atlas probes, not miners, subscribers, or general internet devices.

| Reference area | Within 25 km | Within 50 km |
|---|---:|---:|
| Varamin | 0 | 37 |
| Pishva | 0 | 1 |
| Qarchak | 0 | 52 |
| Pakdasht | 0 | 52 |
| Damavand | 0 | 1 |
| Pardis | 1 | 52 |

The 50-km circles overlap heavily around Tehran. Counts cannot be summed into unique sensors or interpreted as city-level device density. Zero within 25 km means only that no connected RIPE Atlas probe was returned in that radius at query time; it does not mean there are no miners or internet devices there.

## 4. Pardis-area probe 61627

A fresh direct fetch of `https://atlas.ripe.net/api/v2/probes/61627/` returned:
- status: Connected
- public: true
- ASN: AS44244 (Irancell)
- description: `MIAF-MTNIrancell-HOME`
- coordinates as returned by RIPE: longitude 51.7585, latitude 35.7305
- prefix: `5.114.224.0/20`
- last_connected field was current at the time of this fetch.

RIPE Atlas deliberately obfuscates probe coordinates; the displayed point is not a verified installation address. This is a measurement sensor, not a miner. Its presence gives a potential public measurement vantage near the Pardis reference area, but does not demonstrate mining activity.

## 5. NEXRA evidence interpretation

Keep three independent location fields:
- `pool_infrastructure_location`: pool frontend/origin network and hosting attribution.
- `vpn_or_proxy_exit_location`: only the observed egress/exit location, when supported.
- `mining_device_location`: unknown unless direct owner-authorized or otherwise consented device/site telemetry exists.

RIPE Atlas probes may be used for public reachability/latency measurement only where measurement permissions and credits allow. Latency and route observations are not device geolocation. Do not attempt to infer original IPs behind VPNs or identify private subscribers.

## Sources

- RIPE Atlas connected probe API: https://atlas.ripe.net/api/v2/probes/?country_code=IR&status=1&page_size=200
- RIPE Atlas Probe 61627: https://atlas.ripe.net/api/v2/probes/61627/
- RIPE Atlas target-area query examples:
  - https://atlas.ripe.net/api/v2/probes/?radius=35.325,51.647:25&country_code=IR&status=1&page_size=100
  - https://atlas.ripe.net/api/v2/probes/?radius=35.430,51.570:50&country_code=IR&status=1&page_size=100
  - https://atlas.ripe.net/api/v2/probes/?radius=35.740,51.820:25&country_code=IR&status=1&page_size=100
- NEXRA read API: https://nexra-radar-read-api-production.up.railway.app/v1/radar/summary
- NEXRA local detection summary: https://nexra-radar-read-api-production.up.railway.app/v1/radar/local-detection/summary
- NEXRA public infrastructure summary: https://nexra-radar-read-api-production.up.railway.app/v1/radar/public-infrastructure/summary
