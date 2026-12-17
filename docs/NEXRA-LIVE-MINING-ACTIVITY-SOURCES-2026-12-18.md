# NEXRA live mining-activity sources and evidence limits — 2026-12-18

## Mission filter
Use live, timestamped mining activity indicators. Historical seizures and old advertisements are not evidence of present activity and must not count as progress toward current discovery. Scope includes lawful and unlawful mining, but collection must remain passive/public or explicitly owner-authorized. No unauthorized access, broad scanning, interception, subscriber identification, VPN bypass, or attempts to identify private individuals or premises.

## Live public snapshot captured 2026-12-18

### PECPool public statistics API
- Endpoint: https://api.pecpool.com/public/v1/pool/stats
- API documentation: https://api.pecpool.com/
- API field updated_at: 2026-12-18T08:00:04.237Z.
- Reported active mining accounts: 6,565.
- Reported connected workers: 18,410 (24-hour workers: 20,109).
- Reported pool hashrate: 1,855,677.42 TH/s over 5 minutes; 1,848,225.63 TH/s over 1 hour; 1,699,166.89 TH/s over 24 hours.
- Reported reject rate: 0.1%.
- API advertises Stratum endpoint groups labelled global, US, EU, RU, Asia, IR, and IR-alt.
- API payout history includes recent payout records dated 2026-12-17 and earlier.
- Evidence interpretation: strong evidence that PECPool reports live aggregate mining activity at pool scope. It is not evidence that 6,565 accounts, any specific worker, or any device is physically in Iran or NEXRA's target counties. The `ir` endpoint label describes a connection endpoint/region, not the physical location of clients.

### Bitcoin network / pool attribution
- API: https://mempool.space/api/v1/mining/pools/24h
- API: https://mempool.space/api/v1/mining/hashrate/24h
- Snapshot: 126 blocks attributed over the trailing 24 hours; reported network hashrate estimate about 951.94 EH/s.
- Evidence interpretation: global Bitcoin mining is active. Pool attribution is aggregate and cannot geolocate individual workers or infer activity in Varamin, Pakdasht, Pishva, Qarchak, Damavand, Firuzkuh, or Pardis.

### Independent continuously refreshed pool index
- Source: https://miningpoolindex.com/about
- Describes 109 operators and 436 pool/coin feeds across 65 coins; refresh cadence is approximately three minutes.
- Distinguishes pool-reported hashrate/workers, chain-derived hashrate, and measured read-only Stratum metadata. These evidence types must not be conflated.

## What this proves and what it does not
- Proven: live pool-level mining activity exists at the queried pool(s) at the timestamp reported by the public API.
- Not proven: geographic location of any worker, client IP, device, farm, or miner in Iran or target counties.
- Not proven: whether a worker is an ASIC, GPU rig, proxy, mining gateway, or other pool-connected service.
- A read-only Stratum subscribe/handshake proves endpoint availability, not active shares or a local miner.
- Pool-reported active workers and hashrate are aggregate source claims; they are not independent device-level observations.

## Required evidence model for a current local finding
1. Timestamped observation from an owner-authorized router, firewall, switch, host, or miner telemetry agent.
2. Repeated flow/session metadata showing sustained communication to a known mining pool or mining proxy; payload interception is not required.
3. Where the owner controls the miner or pool account, corroborating worker status, share counters, or accepted-share records, with secrets and account identifiers excluded from the NEXRA dataset.
4. Device-to-network mapping from the owner's own DHCP/asset inventory or explicit device enrollment.
5. Physical site association supplied by the owner/operator or an authorized on-site observer. Do not infer a private address from public IP geolocation.
6. Independent corroboration and confidence scoring. A current finding must expire or downgrade when evidence becomes stale.

## PQ cryptography
Post-quantum cryptography protects stored/transmitted telemetry against future cryptanalytic risk; it does not reveal miners, decrypt arbitrary network traffic, or improve geolocation. Keep the existing classical Age backup path for now. When PQ migration is resumed, use it for telemetry-at-rest/in-transit protection, not as a detection technique.

## NEXRA system state at last verified collector run
- Railway collector run 76: 11 sources successful, 0 failed.
- Public infrastructure: 12 pool hostnames, 34 address rows, 12 infrastructure change events.
- Public hardware catalog: 12 listing observations, 4 service signals; attribution not established; excluded from local miner scoring.
- Authorized telemetry sources and local miner detections remained at zero in the latest database audit. Therefore no local active miner is currently verified by NEXRA.

## Next engineering priority
Add a distinct live_pool_activity layer that polls documented public pool APIs and public chain-derived pool metrics at conservative documented intervals, stores raw source timestamps and provenance, and labels every record `pool_scope_only`. Keep it strictly separate from `local_miner_detection`. Do not promote pool-level records into local detections. In parallel, prepare an owner-consent telemetry enrollment path for routers/miners and test with a consenting device.

## Source links
- PECPool API docs: https://api.pecpool.com/
- PECPool live stats: https://api.pecpool.com/public/v1/pool/stats
- Mempool mining pools API: https://mempool.space/api/v1/mining/pools/24h
- Mempool hashrate API: https://mempool.space/api/v1/mining/hashrate/24h
- Mining Pool Index methodology: https://miningpoolindex.com/about
- HashRadar API docs: https://hashradar.live/api-docs
- ZeroPoint Pool open data: https://zeropointpool.com/developers/
