# NEXRA — Stratum / ASIC Detection Method
Date: 2026-12-18
Status: research method; not a claim of discovered miners

## New finding: ASIC telemetry is more discriminating than VPN-flow duration

Bitmain's public cgminer API documentation describes read-only requests including:
- `version`: cgminer/API version
- `config`: ASC/PGA counts, pool count, current pool strategy, OS/device code
- `summary`: elapsed time, found blocks, getworks and hashrate-related summary
- `pools`: configured pool URL and pool status
- `devs`: per-device accepted work and hashrate-related fields

Source: https://github.com/bitmaintech/cgminer/blob/master/API-README

The API is a local miner-management interface. The documentation says it listens on a TCP socket; network access requires `--api-network`, and access restrictions can be configured with `--api-allow`. NEXRA must not probe or access third-party devices. This interface is useful only on devices/networks whose owner has authorized inspection. Do not expose the API to the public Internet.

## Stratum protocol evidence

Stratum V1 commonly begins with `mining.subscribe`; its parameters can include a miner software/user-agent string. The worker identity is then provided through `mining.authorize`, and work submissions use `mining.submit`.
Sources:
- https://en.bitcoin.it/wiki/Stratum_mining_protocol
- https://docs.rs/sv1_api/latest/sv1_api/methods/client_to_server/index.html

Interpretation:
- A visible, valid Stratum exchange on an authorized sensor is strong evidence of mining-client activity.
- A user-agent string is a client claim, not cryptographic proof of a specific ASIC model.
- With TLS or a VPN tunnel, a passive observer outside the tunnel generally cannot read these method names or worker fields.
- A long-lived TCP/TLS flow to a known pool endpoint is only a candidate signal, not proof of mining.

## Proposed evidence pipeline

1. **Network candidate:** From authorized flow telemetry only, identify long-lived/recurrent flows to independently verified pool endpoints. Retain timestamps, duration, bytes in/out, packet counts, protocol and destination. Do not infer a person or exact device location from a shared IP.
2. **Protocol confirmation:** On an authorized endpoint or approved sensor, confirm Stratum method sequence or collect miner-side logs. If encrypted and no authorized endpoint telemetry exists, mark protocol as unobserved.
3. **Device confirmation:** On an owner-authorized miner, collect cgminer API read-only `version`, `config`, `summary`, `pools`, and `devs` outputs. Redact worker/account names, wallet addresses, public IPs and secrets before retention.
4. **Pool accounting:** Use only owner-authorized pool account exports/API records to verify accepted shares and credited work. Public pool block attribution is not a substitute.
5. **Payment corroboration:** Compare authorized payout records with public transaction IDs and public entity labels. Do not assume every miner uses a second wallet or that a labeled exchange deposit proves physical origin.
6. **Geographic corroboration:** Require independent, lawful site-level evidence before assigning a physical area. VPN exit location and pool endpoint location are not miner location.

## Initial scoring (triage only; not statistically validated)

- Confirmed Stratum messages from an authorized sensor: +40
- Owner-authorized ASIC API reports configured pool and active device/hashrate: +35
- Authorized pool account shows accepted shares in the same time window: +25
- Flow-only duration/periodicity/destination match: +5 to +15
- Public payout pattern alone: +0 to +5
- Independent, lawful geographic evidence: separate location-confidence field; never replace it with VPN GeoIP.

Do not label a site or person a miner from flow-only or blockchain-only evidence. Scores prioritize follow-up; they are not probabilities.

## Immediate conclusion

The most useful technical discriminator found in this research is not another VPN fingerprint. It is the combination of (a) authorized network flow candidate, (b) Stratum confirmation where visible, and (c) owner-authorized cgminer/ASIC telemetry showing configured pool plus active devices/hashrate. The public Internet alone does not provide global source-flow records or private pool worker logs, so this method cannot by itself identify a specific hidden miner in Varamin or nearby counties.

## Research references
- Bitmain cgminer API README: https://github.com/bitmaintech/cgminer/blob/master/API-README
- Bitcoin Wiki Stratum V1: https://en.bitcoin.it/wiki/Stratum_mining_protocol
- Rust Stratum V1 method reference: https://docs.rs/sv1_api/latest/sv1_api/methods/client_to_server/index.html
- ViaBTC payout reconciliation explanation (account-level records required): https://www.viabtc.net/en/blog/Mining-how-to-verify-mining-pool-payout-accuracy-shares-settlement-records-and-on-chain-payments-957?category=0


## Additional manufacturer API findings (2026-12-18)

### MicroBT WhatsMiner
Official API documentation (version 3.0.5; release notes dated 2026-06-05) describes:
- API TCP port 4433, maximum 10 concurrent clients.
- Read-only `get.*` commands enabled by default; write commands require separate enablement and authentication.
- `get.device.info` returns device/network/hardware/firmware status.
- `get.miner.status` returns real-time miner status, with hashrate in TH/s.
- `get.miner.setting` can expose configured power and operating settings.
- Pool configuration is represented in the API schema, including pool URL and worker fields.

Source: https://apidoc.whatsminer.com/

Official support Q&A confirms `get.device.info` can indicate whether the miner is working:
https://support.whatsminer.com/en-US/article/521?title=What+command+in+API+can+I+use+to+know+if+the+miner+has+stopped+mining%3F

### Canaan Avalon
Canaan's official Avalon API documentation describes a local TCP API (default port 4028). Its `pools` response can include pool URL, active status, accepted/rejected shares, last share time, and Stratum status. The documentation also shows miner work mode and device API operations.
Sources:
- https://www.canaan.io/resource/api/getting-started
- https://www.canaan.io/resource/api/avalon-mini-3

### Revised technical conclusion
Three major ASIC families now have public manufacturer-documented management interfaces with high-value operational fields:
- Bitmain/cgminer: pool URL, device counts, accepted work, hashrate/status.
- MicroBT/WhatsMiner: device and firmware status, hashrate, settings, pool configuration.
- Canaan/Avalon: pool URL, Stratum active state, accepted/rejected shares, last share time, work mode.

These interfaces are substantially stronger confirmation signals than passive VPN-flow duration. They are local/management APIs and must only be queried on owner-authorized equipment or networks; do not scan public IP ranges or attempt access to third-party miners. Keep credentials, worker IDs and wallet addresses redacted.


## Pool-side API confirmation: EMCD (official API, checked 2026-12-18)

Official API reference: https://emcd.io/pool/api/

The documented EMCD Pool API provides:
- account hashrate time series, including selectable aggregation intervals (5m, 10m, 1h, 6h, 1d, 1w);
- worker list with current status and hashrate;
- per-worker hashrate history;
- read-only master role `master_readonly` with `master:read:*` permissions, including hashrate, workers, balance, earnings, payouts, subaccounts and addresses;
- HMAC-SHA256 authentication and optional subaccount selection.

This is a high-value confirmation source, but it is account-scoped and authenticated. It is not a public endpoint for discovering arbitrary miners. NEXRA can use it only when the pool account owner explicitly supplies a least-privilege read-only integration through a secure credential channel. Never request API secrets in chat or attempt to enumerate accounts.

Source: https://emcd.io/pool/api/

## ViaBTC pool API distinction (official ViaBTC explanation)

ViaBTC explicitly distinguishes the persistent Stratum connection used by ASICs/proxies to receive jobs and submit shares from the separate HTTP pool API used for account, hashrate, worker and payment reporting. The API is a reporting layer; it does not operate the miner or expose arbitrary users' account records.

Source: https://www.viabtc.com/en/blog/Mining-what-is-a-mining-pool-api-how-api-integration-supports-monitoring-and-reporting-934?category=0

## Revised highest-confidence confirmation chain

For an owner-authorized account/device, the strongest practical chain is:
1. ASIC management API confirms configured pool + working device + local hashrate/status.
2. Pool's authenticated read-only API confirms worker online state + pool-estimated hashrate over matching timestamps.
3. Pool payout history confirms account-level payout and transaction ID.
4. Public blockchain confirms the transaction and subsequent public flows.
5. Geography remains a separate evidence requirement; none of the above alone establishes a target county.

For arbitrary third-party miners, only public infrastructure and public chain evidence are available; authenticated worker/device APIs cannot be used to discover them.


## ViaBTC and Braiins worker/payout API comparison (official docs checked 2026-12-18)

### ViaBTC
Official ViaBTC documentation distinguishes Stratum from its HTTP reporting API. Stratum is the persistent ASIC/proxy connection that receives jobs and submits shares; HTTP API is account reporting after activity.
Documented account API categories include:
- account and subaccount data;
- account and worker hashrate, including 10-minute, 1-hour and 24-hour views;
- worker status, last-active timestamp and rejection rate;
- profit/reward summaries;
- payment history with amount, destination address, transaction ID and creation time.
API access is account-key based and IP-whitelist restricted; these endpoints do not expose arbitrary customers' workers.
Sources:
- https://www.viabtc.com/en/blog/Mining-what-is-a-mining-pool-api-how-api-integration-supports-monitoring-and-reporting-934
- https://www.viabtc.com/en/blog/Mining-missing-workers-in-your-mining-dashboard-check-api-data-before-declaring-an-outage-1025

### Braiins Pool
Official Braiins monitoring documentation describes authenticated JSON endpoints for:
- pool-wide stats;
- account profile and rewards;
- worker list with worker state, last accepted share timestamp, 5m/60m/24h hashrate and share counts;
- payout records including amount, destination, status and transaction ID.
Every account-specific request requires the account's access-profile token in the `Pool-Auth-Token` or `X-Pool-Auth-Token` header. The API has a conservative request rate of approximately one request per five seconds.
Source: https://academy.braiins.com/braiins-pool/monitoring

### Consequence for NEXRA discovery
These APIs provide exceptionally useful ground-truth labels for a consenting pool-account owner: active worker, accepted shares, hashrate window and payout transaction. They do not provide a searchable directory of all pool users, public source IPs for arbitrary workers, or geographic location of miners. Public pool-wide stats must not be mistaken for per-worker telemetry.

## Matching rule refinement
For any future authorized data import, match device telemetry to pool-worker telemetry using:
- same pool and coin;
- same owner-authorized account/subaccount pseudonym;
- matching worker pseudonym (stored as keyed hash locally, not raw worker name);
- overlapping time windows, accounting for pool hashrate averaging window;
- compatible hashrate units and plausible tolerance band.

Do not match merely because two records share a pool hostname and timestamps. Do not retain raw worker names, wallet addresses, account emails, or API tokens in the analysis archive.
