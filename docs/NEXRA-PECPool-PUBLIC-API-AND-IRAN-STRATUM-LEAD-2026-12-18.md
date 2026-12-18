# NEXRA Mining Radar — PECPool public API and Iran Stratum lead
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Verified public interfaces
PECPool publishes Bitcoin Stratum endpoints with an Iran-labelled destination:
- `btc-ir.pecpool.com:8443`
- `btc.pecpool.cc:8443` (Iran alternative)
The provider also lists Asia endpoint `btc-as.pecpool.com:8443`.
Source: https://pecpool.com/articles/86-how-to-choose-the-best-pecpool-stratum-server/
Persian setup guide: https://pecpool.com/fa/articles/83-%D9%86%D8%AD%D9%88%D9%87-%D8%A7%D8%AA%D8%B5%D8%A7%D9%84-antminer-%D8%A8%D9%87-pecpool/

## Public API
PECPool documents an unauthenticated read-only endpoint:
- `GET https://api.pecpool.com/public/v1/pool/stats`
Documented aggregate fields include active workers, active mining accounts, current/1h/24h hashrate, reject percentage, reward metrics, BTC/USD price, Stratum endpoints, and a six-month public payout transaction list.
Source: https://api.pecpool.com/
The indexed API documentation shows an example response timestamped 2026-10-05; those example metrics are NOT current live observations and are not recorded as current facts.

## Authenticated farm telemetry
The API documents signed, farm-authorized endpoints for accounts, workers, miners, hashrate charts, earnings and payouts. Requests require a farm API key and secret using HMAC-SHA256. These endpoints are not a public directory and must only be used with an authorized farm credential.
Source: https://api.pecpool.com/

## Interpretation for NEXRA
- Iran-labelled Stratum hostname identifies a pool-side destination/route, not the physical location of a connecting miner.
- Public aggregate statistics can confirm pool activity at pool-wide level, but do not expose worker source IPs or regional distribution.
- Public payout transaction IDs may support aggregate on-chain reconciliation, but cannot independently identify source IPs or physical miner locations.
- Authenticated farm endpoints could expose worker last-share/hashrate and payout telemetry only for a farm account whose owner has authorized access.
- Do not infer a miner's location from the destination hostname, endpoint IP, public pool-wide worker count, or payout transaction.

## Current evidence result
New verified lead: PECPool explicitly publishes Iran-labelled Stratum destinations and a public aggregate statistics API.
New Iranian miner source IPs discovered: 0.
New Varamin/target-district miner locations verified: 0.
This lead is a pool-specific correlation path, not a local miner discovery.


## Follow-up public dashboard observation (web indexed 2026-12-18)
The PECPool public homepage search index displayed the following pool-wide figures: 1.87 EH/s 5-minute hashrate, 1.85 EH/s 1-hour, 1.70 EH/s 24-hour, 18,509 active workers, 6,618 connected accounts, and 0.09% rejected shares. The page showed its last available data time as 2026-12-17 22:18 UTC. These are pool-wide figures and not Iran-specific. Another localized page snapshot showed slightly different figures and a different last-fetched time, so preserve as separate page snapshots rather than merging them as one exact observation.
Source: https://pecpool.com/ (search result captured 2026-12-18).

## Critical correction to interpretation
The provider's Iran-labelled Stratum hostname is a connectivity endpoint recommendation for users in Iran / networks affected by regional connectivity interruptions. It does NOT prove that a connected worker is physically in Iran. The provider's public API exposes aggregate workers and pool hashrate, not worker source IP or regional worker counts. Therefore this remains a pool-side infrastructure lead only.
Source: https://pecpool.com/articles/96-pool-connection-failed-common-errors-and-solutions/
