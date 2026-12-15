# NEXRA collector coverage and freshness audit — 2026-12-16

## Scope

Read-only audit of the deployed NEXRA Mining Radar collector, its published read API, and public pool telemetry. No pool account access, miner authentication, share submission, wallet attribution, subscriber mapping, or contact with Iranian companies or authorities was performed.

## Findings

### 1. Collector execution is healthy, but published evidence is stale

Railway environment status reported:

- Service: `nexra-radar-collector`
- Cron schedule: hourly (`0 * * * *`)
- Last execution: `2026-12-15T20:03:44.567Z`
- Last execution status: `succeeded`
- Recent failed executions: 0
- Pending deployment/configuration work: none

The read API still publishes collector run #28:

- Started: `2026-12-15T20:02:39.641Z`
- Finished: `2026-12-15T20:03:25.739Z`
- Status: `success`
- Successful sources: 10
- Failed sources: 0
- Public infrastructure observations: 12 hostnames, 34 addresses
- Authorized local telemetry sources: 0
- Verified local miners: 0

A fresh API fetch at approximately `2026-12-15T20:55Z` showed the read API itself responding, but its latest collector run remained #28. Therefore API availability must not be confused with data freshness.

### 2. Production public-infrastructure seed inventory omits PECPool

A source audit of `mining-radar-worker/src/public-infrastructure-intel.js` on deployed branch `research/public-infrastructure-intel` found 12 configured hostnames:

- Rabid Mining public API
- ZeroPoint Pool
- EMCD EU and US
- Litecoinpool EU and US
- Luxor BTC TLS and LTC
- Nanopool XMR EU and US
- F2Pool BTC and ETC

The deployed seed list does **not** include PECPool, despite the separate research branch having successfully verified PECPool's public Stratum V1 endpoints.

Recommended candidate seeds for a future reviewed collector update:

| Hostname | Observed public IP | Protocol evidence |
|---|---|---|
| `btc-ir.pecpool.com` | `176.65.243.252` | Stratum V1 subscribe accepted on TCP 443 and 8443 |
| `btc-as.pecpool.com` | `176.65.243.251` | Stratum V1 subscribe accepted on TCP 443 and 8443 |
| `btc-tls.pecpool.com` | `176.65.243.254` | Stratum V1 subscribe accepted over TLS 1.3 on 443 |
| `btc.pecpool.cc` | `176.65.243.253` | Stratum V1 subscribe accepted on TCP 443 and 8443 |
| `btc.pecpool.com` | `84.16.240.212` | Stratum V1 subscribe accepted on TCP 443 and 3333 |

These are public pool service endpoints, not miner-client addresses. The .251-.254 addresses are associated with prefix `176.65.243.0/24`, origin AS43754, and RIPE RDAP registration `IR-ASIATECH-NET`. This is infrastructure attribution only.

#### Live DNS recheck

A separate Google Public DNS lookup revalidated the five A records:

| Hostname | A record | TTL at observation |
|---|---|---:|
| `btc-ir.pecpool.com` | `176.65.243.252` | 295 s |
| `btc-as.pecpool.com` | `176.65.243.251` | 300 s |
| `btc-tls.pecpool.com` | `176.65.243.254` | 290 s |
| `btc.pecpool.cc` | `176.65.243.253` | 21,600 s |
| `btc.pecpool.com` | `84.16.240.212` | 300 s |

RIPEstat network-info recheck returned prefix `176.65.243.0/24`, origin ASN `43754`. The response was marked cached and timestamped `2026-12-15T20:56:26Z`; it is a routing attribution, not a physical rack or miner location.

### 3. Public PECPool API timestamp quality is inconsistent

A fresh public API response was retrieved from `https://api.pecpool.com/public/v1/pool/stats`.

- API response generation time: `2026-12-15T20:55:42.968Z`
- Embedded `statsUpdatedAtUtc`: `2026-12-16T08:25:03.777Z`

The embedded statistics timestamp is later than the response generation timestamp. This is a timestamp-quality anomaly. Do not treat those statistics as current, trend-valid, or location evidence until the provider's timestamp semantics are independently validated.

The response contains account/worker-style public fields in addition to aggregate data. NEXRA should not ingest or retain wallet identifiers, worker labels, or session-level identity fields for this location-identification mission. If PECPool aggregate stats are later integrated, allowlist only aggregate pool/network metrics and timestamps.

### 4. Pool ranking is not geography

The public mempool.space 24-hour pool endpoint returned a pool-level block distribution including F2Pool, Foundry USA, AntPool, ViaBTC, SpiderPool, MARA Pool, SECPOOL, Luxor, OCEAN, Braiins Pool and Poolin. This is useful for selecting infrastructure research targets, but block attribution does not reveal the physical locations of miners or pool clients.

### 5. RIPE Atlas can add network-path context, not client location

RIPE Atlas supports public read access to public probes and measurements. Creating new measurements requires an API key with measurement-creation permission and may consume credits. No measurement was created and no key was requested.

A future NEXRA measurement should use only available authorized probes and bounded ping/traceroute/TLS checks to published pool endpoints. Results must be stored as vantage-point reachability/path observations, never as miner location. Probe coordinates are obfuscated by RIPE Atlas.

## Recommended next actions

1. Add the five PECPool hostnames above to a reviewed infrastructure-seed change, preserving `evidence_scope=public_pool_infrastructure` and `miner_attribution=not_established`.
2. Add explicit timestamp sanity checks: reject or quarantine provider timestamps materially later than collector observation time.
3. Expose data freshness in the read API: last successful run, age in minutes, latest observation timestamp per source, and stale/degraded state.
4. Investigate why Railway reports a successful hourly Cron execution while the read API's latest run remains #28. Check database run rows and deployed revision before changing schedules or triggering manual runs.
5. Keep the local-detection pipeline in `awaiting_authorized_telemetry` until an operator-authorized network-flow or endpoint source and a verified time-to-location mapping are registered.

## Evidence limitations

- The collector's successful Cron status proves process completion, not that every external source was refreshed correctly.
- The read API is a projection of persisted PostgreSQL data; an HTTP 200 response is not a freshness guarantee.
- DNS answers, BGP origin ASN, RDAP holder data, GeoIP estimates, pool endpoints, and pool-level statistics do not identify miner devices or their locations.
- VPN/proxy exits and CDN/anycast front doors must remain separate from device location.
- No local miner was identified or verified by this audit.
