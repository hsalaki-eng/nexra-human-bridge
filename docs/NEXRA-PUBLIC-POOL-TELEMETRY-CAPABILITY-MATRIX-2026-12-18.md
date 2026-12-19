# NEXRA Mining Radar — public pool telemetry capability matrix
Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: documentation audit; no account APIs called and no third-party accounts queried.

## Executive result

Public pool telemetry is useful for measuring pool-wide mining activity and understanding each provider's data model. It does not, by itself, reveal which workers are in Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, or Pardis.

The strongest near-term public data path found in this audit is Foundry USA Pool's unauthenticated pool-level hashrate and stats endpoints. F2Pool offers worker/account-level records, but those APIs require an account token; its anonymous mining lookup is based on a wallet address already known to the investigator. No public endpoint discovered here maps arbitrary worker activity to a physical Iranian locality.

## Capability matrix

| Provider | Public without account credential | Account / worker data | Authentication boundary | Locality value |
|---|---|---|---|---|
| Foundry USA Pool | Pool hashrate, pool stats, active worker aggregate, time series by day | More detailed historical pool data requires authorization | Some endpoints no auth; historical/day endpoints documented with bearer token | Global pool baseline only; no worker location |
| F2Pool | Public documentation; anonymous mining lookup can be performed when wallet address is known | Account hashrate, worker list, per-worker history | API token with explicit permissions; API v1 requires legacy/api_v1 permission | Can validate a known account/worker; cannot discover arbitrary accounts or geolocate devices |
| Braiins Pool | Public docs and pool-level context | Worker state, last share, hashrate windows, shares | Account access profile token | Account-scoped activity, not public fleet discovery |
| ViaBTC | Public docs and some public watcher-style account views where owner shares a watcher URL | Worker list, hashrate and historical data | API key; IP whitelist; endpoint-specific signing rules | Known-account monitoring only; no arbitrary local discovery |

## Official sources

- Foundry Pool API: https://api.foundryusapool.com/
  - `/pool_hashrate`: 24-hour average pool hashrate; no authentication required.
  - `/pool_stats`: aggregate active workers, hashrate windows, last share time, update time; no authentication required.
  - `/pool_hashrate_day`: date-range pool history; bearer token required.
- F2Pool API v1: https://www.f2pool.com/api_doc
  - Account details and per-worker history endpoints require `F2P-API-SECRET` token with `legacy/api_v1` permission.
- F2Pool API v2: https://api.f2pool.com/v2/doc/en.html
  - Worker list and worker hashrate history are account-scoped and token-authenticated.
- F2Pool anonymous mining query: https://f2pool.zendesk.com/hc/en-us/articles/360058285892-Hashrate-and-Revenues-Query-for-Logged-in-Mining-and-Anonymous-Mining
  - Anonymous mining lookup is based on a wallet address; it is not an arbitrary worker directory.
- Braiins Pool monitoring: https://academy.braiins.com/braiins-pool/monitoring
- ViaBTC API overview: https://www.viabtc.com/en/blog/Mining-what-is-a-mining-pool-api-how-api-integration-supports-monitoring-and-reporting-934

## What can be done without private credentials

1. Poll only provider-documented public aggregate endpoints, respecting terms and rate limits.
2. Store time series for pool-wide hashrate, aggregate active workers, and last-share timestamps.
3. Use those series as background priors and temporal context—not as evidence of mining in a specific Iranian county.
4. For worker-level validation, require a wallet/account identifier supplied by its owner or an explicitly public watcher link.
5. For regional attribution, require a separate lawful source that ties a worker/account/device to a coarse physical area. Never infer this from worker names, pool server location, IP geolocation, or the user's target list.

## Evidence classification

- Foundry aggregate hashrate / worker count: `POOL_GLOBAL_AGGREGATE`.
- F2Pool wallet-based anonymous lookup: `KNOWN_WALLET_ACCOUNT_VIEW`.
- Authenticated F2Pool/Braiins/ViaBTC worker API: `OWNER_AUTHORIZED_ACCOUNT_TELEMETRY`.
- County-level physical presence: `NOT_ESTABLISHED_BY_POOL_API_ALONE`.

## Engineering implication for NEXRA

Do not build an "Iran miner locator" from pool-wide worker counts. Build a pool telemetry collector as a baseline layer, then keep local evidence as a separate channel. The next viable public-only task is to implement a small read-only collector for Foundry's documented aggregate endpoints and store timestamped JSON snapshots. It can establish mining-pool activity trends, but it cannot independently locate miners in Tehran Province.

## Execution status

This is a documentation and capability audit only. No pool API endpoint was called, no account token was requested, no wallet was queried, and no account data was accessed.
