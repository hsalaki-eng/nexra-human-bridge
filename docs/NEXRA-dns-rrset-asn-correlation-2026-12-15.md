# NEXRA DNS RRset and ASN correlation — 2026-12-15

Observation window: 2026-12-15 20:29:34–20:29:46 UTC
Scope: public DNS A records and RIPEstat network-info lookups for already documented public BTC Stratum endpoints. No subscriber data, authentication, share submission, port scanning, or private network access.

## New DNS observations

| Pool | Hostname | A records observed | DNS observation time |
|---|---|---|---|
| TrustPool | btc.trustpool.cc | 136.234.14.160; 109.73.195.243 | 20:29:34 UTC |
| Kryptex | btc.kryptex.network | 142.132.135.164; 57.129.64.37 | 20:29:34 UTC |
| OCEAN | mine.ocean.xyz | 44.205.75.83 | 20:29:36 UTC |
| Luxor | btc.global.luxor.tech | 34.117.46.215 | 20:29:34 UTC |
| Luxor TLS | btc-tls.global.luxor.tech | 34.36.110.93 | 20:29:40 UTC |
| SpiderPool Asia | btc-as.spiderpool.com | 202.170.88.6 | 20:29:35 UTC |
| PECPool IR | btc-ir.pecpool.com | 176.65.243.252 | 20:29:xx UTC (DNS Inspector lookup in same run) |
| PECPool Asia | btc-as.pecpool.com | 176.65.243.251 | 20:29:xx UTC |
| PECPool TLS | btc-tls.pecpool.com | 176.65.243.254 | 20:29:xx UTC |

The DNS Inspector returned no AAAA records for the six non-PECPool domains in this observation. This is a point-in-time resolver result, not proof that IPv6 is unsupported everywhere.

## RIPEstat network-info correlation

| IP | Endpoint context | Origin ASN | Announced prefix |
|---|---|---:|---|
| 136.234.14.160 | TrustPool DNS RRset | AS49505 | 136.234.12.0/22 |
| 109.73.195.243 | TrustPool DNS RRset; earlier successful Stratum handshake | AS9123 | 109.73.195.0/24 |
| 142.132.135.164 | Kryptex DNS RRset; earlier successful Stratum handshake | AS24940 | 142.132.128.0/17 |
| 57.129.64.37 | Kryptex DNS RRset | AS16276 | 57.129.0.0/17 |
| 44.205.75.83 | OCEAN current DNS answer | AS14618 | 44.192.0.0/11 |
| 20.157.66.196 | OCEAN IP seen in prior runner handshake | AS8069 | 20.157.64.0/21 |
| 34.117.46.215 | Luxor global endpoint | AS396982 | 34.116.0.0/14 |
| 34.36.110.93 | Luxor TLS endpoint | AS396982 | 34.32.0.0/11 |
| 202.170.88.6 | SpiderPool Asia | AS136907 | 202.170.88.0/21 |
| 130.193.56.79 | EMCD gate endpoint | AS200350 | 130.193.32.0/19 |
| 176.65.243.251–254 | PECPool IR/Asia/TLS endpoint family | AS43754 | 176.65.243.0/24 |


## BGP route-visibility cross-check (RIPE RIS)

RIPEstat `routing-status` returned a last-seen origin and RIS visibility at query time 2026-12-15 16:00 UTC:

| Prefix | Last-seen origin | RIS peers seeing | Route objects |
|---|---:|---:|---|
| 176.65.243.0/24 (PECPool) | AS43754 | 322/323 | RADB, RIPE |
| 109.73.195.0/24 (TrustPool) | AS9123 | 323/323 | RIPE |
| 142.132.128.0/17 (Kryptex) | AS24940 | 322/323 | RIPE |
| 57.129.0.0/17 (Kryptex) | AS16276 | 323/323 | RIPE |
| 44.192.0.0/11 (OCEAN current DNS IP) | AS14618 | 323/323 | RADB |
| 34.116.0.0/14 (Luxor global IP) | AS396982 | 322/323 | RADB |

RIPEstat notes that routes with visibility below 10 full-feed peers are excluded. The PECPool /24 is visible to 322 of 323 RIS peers, with a less-specific 176.65.240.0/22 also originated by AS43754. TrustPool's 109.73.195.0/24 is visible to all 323 peers. These are strong observations that the endpoint prefixes are globally announced by the mapped ASNs; they still locate only network infrastructure.

For OCEAN, the 44.192.0.0/11 route has origin AS14618 while a less-specific 44.192.0.0/10 is originated by AS16509. Keep the more-specific route and its origin as the relevant BGP observation; do not collapse it to the less-specific route.

For Luxor, the prefix 34.116.0.0/14 was first seen with origin AS15169 in 2018 and last seen with AS396982 on 2026-12-15 16:00 UTC. RIPEstat also lists more-specific routes inside the aggregate, mostly AS396982. This supports a current origin-AS attribution, while the history shows why timestamped BGP provenance matters.

## Interpretation

1. TrustPool and Kryptex each returned two A records spanning two origin ASNs. This is a concrete multi-network DNS footprint. The second IP in each RRset has not yet been independently protocol-tested in this observation; DNS resolution alone does not establish that each address is a working Stratum backend.
2. OCEAN's DNS answer differed from the IP observed by the previous runner: current resolver answer 44.205.75.83 (AS14618) versus prior runner connection 20.157.66.196 (AS8069). Possible causes include DNS geo-steering, resolver/vantage differences, load balancing, or temporal change. Do not select one as the unique origin. Preserve resolver, vantage, and timestamp on every future observation.
3. Luxor's global and TLS hostnames map to different Google-origin prefixes within AS396982. This supports a shared ASN/provider classification, not a common physical facility.
4. PECPool's four observed regional IPs remain within one /24 and AS43754. This strengthens the shared-network allocation relationship between its advertised Iran/Asia/TLS frontends; it still does not establish miner locations.
5. The endpoint IP and its announced prefix identify the pool-facing infrastructure path. They do not reveal the source IPs of miners or the physical locations of customers.

## Public PECPool API timestamp quality warning

The public stats response fetched at approximately 2026-12-15 20:28 UTC contained aggregate fields including 6,627 miners, 18,574 active workers, 5-minute hashrate 1,854,250.17 TH/s, 1-hour hashrate 1,841,369.32 TH/s, 24-hour hashrate 1,709,944.35 TH/s, and 0.49% rejected shares.

However, the same payload reported:
- `generatedAtUtc = 2026-12-15T20:28:39.263363Z`
- `updated_at = 2026-12-16T07:55:07.24Z`
- `statsUpdatedAtUtc = 2026-12-16T07:55:07.24Z`

The stats timestamp is in the future relative to the generated timestamp and the observation window. Treat these aggregate values as **quarantined / timestamp-invalid**, not as verified current metrics. Do not feed them into trend charts or location inference until the provider's timestamp behavior is reconciled. The same API reports region labels for endpoints, but region labels are provider configuration, not device geolocation.

## RIPE Atlas probe 61627 recheck

The public RIPE Atlas API returned probe 61627 as Connected, public, country IR, ASN 44244, description `MIAF-MTNIrancell-HOME`, with displayed coordinates 35.7305 N, 51.7585 E. The API status-since field was 2026-12-14T07:36:19Z. RIPE Atlas coordinates are intentionally approximate; this is a network measurement probe, not a mining device.

## Evidence model updates

Keep the following independent fields:
- `dns_rrset[]`, `dns_resolver`, `dns_observed_at`
- `connected_ip`, `connected_from_vantage`, `handshake_observed_at`
- `origin_asn`, `announced_prefix`, `rdap_holder`
- `endpoint_role`: `edge`, `regional_frontend`, `pool_service`, or `unknown`
- `pool_infrastructure_location` (coarse, source-backed only)
- `vpn_or_proxy_exit_location=unknown` unless independently established
- `mining_device_location=unknown` absent lawful, consent-based device telemetry
- `timestamp_quality`: `valid`, `stale`, `future_dated`, or `conflicting`
- `confidence`, `limitations`, `source_url`, `observed_at`


## Bounded DNS RRset protocol recheck — workflow run #6

Workflow: https://github.com/hsalaki-eng/nexra-human-bridge/actions/runs/49640308173
Observation window: 2026-12-15 20:30:55–20:31:28 UTC
Result: workflow completed successfully; the second-stage fanout made 9 bounded TCP attempts across 7 hostnames.

| Hostname | IP attempted | Port | TCP | Stratum response |
|---|---|---:|---|---|
| btc-ir.pecpool.com | 176.65.243.252 | 8443 | Connected | Unconfirmed |
| btc-as.pecpool.com | 176.65.243.251 | 8443 | Connected | Unconfirmed |
| btc.trustpool.cc | 109.73.195.243 | 3333 | Connected | Unconfirmed |
| btc.trustpool.cc | 136.234.14.160 | 3333 | Connected | Unconfirmed |
| btc.kryptex.network | 142.132.135.164 | 7014 | Connected | Unconfirmed |
| btc.kryptex.network | 57.129.64.37 | 7014 | Connected | Unconfirmed |
| mine.ocean.xyz | 20.157.66.196 | 3334 | Connected | Unconfirmed |
| btc-tls.global.luxor.tech | 34.36.110.93 | 443 | Connected; TLS 1.3 | Unconfirmed |
| btc-as.spiderpool.com | 202.170.88.6 | 3333 | Connected | Unconfirmed |

The fanout established TCP reachability to all nine addresses, but none returned a parseable JSON-RPC reply during this immediate second pass. This is not a negative Stratum finding. The same workflow's first stage had already received valid Stratum V1 subscribe replies from the provider endpoints, including TrustPool, Kryptex, OCEAN, Luxor, and SpiderPool. Possible explanations include provider-side rate limiting, connection policy, or behavior triggered by the immediate repeat; the cause is not established. Do not repeatedly retry. Keep the second-pass result as `tcp_reachable_protocol_unconfirmed`.

A notable resolver-vantage difference was reproduced: the DNS Inspector returned OCEAN `mine.ocean.xyz -> 44.205.75.83` (AS14618), while the GitHub Actions runner resolved `mine.ocean.xyz -> 20.157.66.196` (AS8069) in the same general observation window. This supports a multi-vantage DNS observation model; it does not prove a specific origin or facility.

## Sources

- RIPEstat network-info API: https://stat.ripe.net/docs/data_api
- RIPE Atlas probe API: https://atlas.ripe.net/api/v2/probes/61627/
- PECPool public API: https://api.pecpool.com/public/v1/pool/stats
- DNS Inspector public resolver lookups performed at the observation timestamps above.
