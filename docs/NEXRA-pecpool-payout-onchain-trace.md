# NEXRA PECPool payout and on-chain trace track

**Status:** public-source research; findings are leads, not miner attribution. No contact or correspondence with any company, ISP, exchange, or government body inside Iran.

## Why this track exists

The public PECPool API exposes a rolling archive of outgoing BTC payout transaction IDs. This creates a verifiable bridge between pool-level activity and public Bitcoin ledger data. It does not expose the recipient's physical location or prove that any recipient is in Iran or Varamin.

Primary API documentation:
- https://api.pecpool.com/index.html
- Public endpoint: https://api.pecpool.com/public/v1/pool/stats
- The documentation describes `payouts[]` as outgoing BTC transactions recorded by PECPool in the last six calendar months, newest first; each item contains `txid`, `dateUtc`, and an explorer link. The archive normally refreshes every five minutes.
- The same public response includes aggregate pool hashrate, distinct active mining accounts, connected workers, and Stratum endpoint list.
- The provider's public docs distinguish public aggregate stats from authenticated farm-level information. Account, worker, miner, earnings, and account payout details require an authorized Farm API credential. NEXRA must not attempt to obtain or bypass such access.

## Live observation — 2026-12-15 UTC

An earlier public stats fetch contained:
- `pool.miners = 6578`
- `pool.workers = 18468`
- `hashrate5mThs = 1,854,488.33`
- `hashrate1hThs = 1,844,154.43`
- `hashrate24hThs = 1,711,525.51`
- `rejectPercent = 0.18`
- Stratum entries explicitly included `btc-ir.pecpool.com` as region `ir` and `btc.pecpool.cc` as `ir-alt`, with documented ports 8443, 443 and 25.

## Repeat live observation — 2026-12-15 fetch

A fresh public fetch later returned:
- `pool.miners = 6570`
- `pool.workers = 18469`
- `hashrate5mThs = 1,859,393.3`
- `hashrate1hThs = 1,848,554.89`
- `hashrate24hThs = 1,711,638.55`
- `rejectPercent = 0.13`
- The Iran-designated endpoints remained in the published Stratum directory: `btc-ir.pecpool.com` (region `ir`) and `btc.pecpool.cc` (region `ir-alt`).
- The payout archive included a continuing sequence of TXIDs with provider timestamps, including new entries after the earlier sample.

**Data-quality warning:** in the repeat response, `generatedAtUtc` was 2026-12-15T18:29:17.9107966Z while `updated_at` and `statsUpdatedAtUtc` were 2026-12-16T05:55:03.383Z. This repeats the future-timestamp anomaly (about 11.4 hours). Preserve fetch time, both provider timestamps, and a quality flag; do not silently select the later timestamp as authoritative. The values above are snapshots, not a durable current baseline.

## Cross-pool public API inventory

### PowerHash — public stats, no authentication

The public PowerHash developer documentation exposes a MiningBoard-compatible index and per-coin statistics endpoints:
- Index: https://powerhash.org/api/stats/index.json
- BTC stats: https://powerhash.org/api/btc/v2/stats
- Documentation: https://powerhash.org/developers

A live fetch of the BTC stats endpoint returned:
- `updated_at = 2026-12-15T18:29:39.651Z`
- `pool.hashrate = 26,828,083,717,734.4 H/s` (about 26.83 TH/s)
- `pool.miners = 1`, `pool.workers = 5`
- `payout_scheme = SOLO`
- Six listed Stratum endpoints, all in region `eu` (EU), with TCP and TLS variants.

This is a useful public schema and a control example for an internationally scoped endpoint directory. The observed response did not list an Iran region or Iran-designated endpoint. One live snapshot is not proof that no other endpoint exists or that the pool has no users in Iran. PowerHash documentation asks clients not to poll more frequently than once per 10 seconds; NEXRA should use a much more restrained interval.

### F2Pool — authenticated worker telemetry

Official API documentation:
- https://api.f2pool.com/v2/doc/en.html
- https://www.f2pool.com/api_doc

The current API reference defines worker telemetry with a `host` field described as the worker's public IP address. The same worker object includes status, last-share time and hashrate information. However, the API requires an account API secret and account/sub-account context. This is **not a public pool-wide IP directory**.

NEXRA may use this field only in a consented, authorized integration where an account owner deliberately grants read-only access for their own farm. Do not solicit, guess, scrape, or bypass account tokens; do not use it to identify unrelated pool users. The existence of this field proves only that the pool can expose a worker host to its authorized account owner, not that NEXRA can see all miners' IPs.

### Braiins Pool — token-authenticated account API

Official monitoring/API guide: https://academy.braiins.com/braiins-pool/monitoring

Braiins documents JSON endpoints for pool stats, profile, workers and payouts. The access token is created by the account owner through an access profile with web API access enabled and sent in the `Pool-Auth-Token` or `X-Pool-Auth-Token` header. The documentation recommends approximately one request per five seconds as a safe limit. This is account-authorized telemetry, not an unauthenticated global worker-IP feed. No private account endpoints should be queried without explicit owner authorization.

### AntPool — private API

Official API guide: https://v3.antpool.com/userApiGuide

AntPool documents private API calls requiring an API key, coin, increasing nonce and HMAC-SHA256 signature. Its pool-stat endpoint is also listed among private functions. Treat this as authenticated account data; no attempt should be made to bypass authentication or obtain another operator's API key.

### ViaBTC — account/worker/payment API

Official documentation context:
- API integration overview: https://www.viabtc.com/en/blog/Mining-what-is-a-mining-pool-api-how-api-integration-supports-monitoring-and-reporting-934
- BTC Stratum endpoint guidance: https://www.viabtc.com/en/blog/Mining-mining-pool-connection-troubleshooting-fix-stratum-errors-offline-workers-and-rejected-shares-946

ViaBTC documents account, hashrate, worker and wallet/payment API capabilities, with API-key authentication and optional IP allowlisting. Its Stratum endpoint is a separate service from the HTTP reporting API. Classify any account/worker data as private and use only with explicit account-owner authorization. Public Stratum hostnames are infrastructure metadata, not miner IPs.

### Inventory conclusion

At this stage:
- PECPool: public aggregate statistics, public Stratum endpoint directory and public payout TXID archive; no public per-worker IP data established.
- PowerHash: public aggregate stats and public Stratum endpoint directory; current sample showed EU endpoints only.
- F2Pool: account-scoped worker host IP field documented, but requires authorized account credentials.
- Braiins Pool: token-authenticated account stats/workers/payouts API.
- AntPool: private authenticated API.
- ViaBTC: account/worker/payment API with key authentication.
- No public evidence from these checks supports assigning a private miner IP or city from a payout transaction.

The next provider candidates for public endpoint and stats discovery include Luxor, OCEAN, Foundry USA, SpiderPool and CloverPool. Their account APIs must be classified separately from public aggregate endpoints; do not assume public access or worker IP visibility.

## Initial payout transaction validation

Three TXIDs from the public payout archive were checked against Mempool:
- https://mempool.space/tx/3b2618f611ff46d3e4e5f48a76323a2caded1292c2a4030cfc671e27d5e9b426
- https://mempool.space/tx/8c05f239e6969f7dbc819142907d0863d1f42d09eb64089da8ecaff3ae19b7d0
- https://mempool.space/tx/6731db47cedb745231bec99ebb388a2c09561efbced67c5a7ba3cf07d8fd0479

The explorer confirms these are Bitcoin mainnet transactions. The first is a batch-style transaction with one input and many outputs (the page indicates 56 additional outputs beyond those initially rendered). The second and third also show multi-output distributions. This is consistent with payout batching, but the public explorer's `Miner` field identifies the pool that mined the containing block, not the sender of the transaction and not the payout pool. Do not confuse those fields.

Only a small sample has been inspected. No input-wallet cluster has been attributed to PECPool, no recipient has been attributed to a person or location, and no exchange cash-out has been established from these samples.

## Transaction-to-IP attribution: hard technical boundary

A confirmed on-chain Bitcoin transaction does not contain the sender's IP address, recipient's IP address, or a reliable geographic field. The blockchain records transaction and script data; IP addresses are not carried as transaction metadata. Therefore:
- Never populate an IP field from a TXID, wallet address, output script, block-miner label, or exchange label.
- Never describe a wallet-to-IP association as established from blockchain data alone.
- Keep wallet/entity clustering separate from network observations and from geographic attribution.
- Historical transaction propagation research describes probabilistic network-level inference based on observing P2P relay timing and topology. The first peer seen by an observer is not necessarily the originator; relay delays, trickling, NAT, VPNs, Tor, wallet-provider broadcasting, and network topology can confound attribution.
- NEXRA's permitted scope is public infrastructure intelligence: identify and classify public pool endpoints, mining-service hosts, publicly documented Stratum infrastructure, and independently observable service infrastructure. Do not build a system to identify or track private individuals' IP addresses from their wallet activity or transaction broadcasts.

For any future network evidence, use a separate record with source, collection method, timestamp, vantage limitations, and confidence. It must not be joined to a wallet or person unless there is a lawful, explicit, independently verified basis and a legitimate need. A public node's IP is evidence about that node, not automatically about the wallet owner.

References on the technical boundary:
- Bitcoin Optech, transaction origin privacy: https://bitcoinops.org/en/topics/transaction-origin-privacy/
- Bitcoin.org explanation of relay ambiguity and IP logging: https://bitcoin.org/en/protect-your-privacy
- Research on limits and caveats of IP/transaction correlation: https://www.frontiersin.org/journals/computer-science/articles/10.3389/fcomp.2020.600596/full
- Research on privacy-preserving Bitcoin transaction relay: https://link.springer.com/article/10.1007/s12083-021-01241-z

## Wider Iran-linked mining-to-exchange evidence

Independent public blockchain-analytics research confirms that mining-pool payout flows can sometimes be connected to Iranian exchange clusters when the analyst has reliable entity labels:
- TRM Labs reports more than USD 154 million across approximately 4.47 million transfers from ViaBTC-linked mining payout flows to Nobitex-linked wallets since 2018. It also describes later wallet consolidation activity. This is a methodological precedent for tracing mining payouts into exchange-labelled clusters, not evidence about PECPool or Varamin: https://www.trmlabs.com/resources/blog/how-coinex-became-irans-primary-gateway-to-global-cryptocurrency-markets
- TRM Labs separately describes mining-linked wallets whose funds were consolidated into a Nobitex hot wallet, with upstream sources including EMCD and ViaBTC: https://www.trmlabs.com/resources/blog/understanding-nobitex-irans-largest-crypto-exchange
- Chainalysis' 2022 Crypto Crime Report visualized flows from multiple mining pools to Nobitex and onward to mainstream exchange deposit addresses. Its figures are historical and must not be treated as current: https://www.chainalysis.com/blog/iran-crypto-sanctions-evasion-2022/
- CoinGlass publishes a pool-attributed Bitcoin miner-to-exchange inflows series for selected major pools. Its own methodology notes that an exchange deposit is not proof of a sale and may represent custody, collateral or settlement: https://www.coinglass.com/pro/onchain/bitcoin-miner-exchange-inflows-by-pool

These sources establish that the pool → wallet → exchange pathway is analytically viable at aggregate/entity-cluster level. They do not establish that the public PECPool payout transactions inspected here flow to any Iranian exchange.

## Next analysis steps

1. Poll public APIs at restrained intervals and store immutable snapshots with fetch time, provider timestamps, response hash, aggregate stats, endpoint list, and payout TXIDs. Deduplicate TXIDs.
2. Validate every payout TXID with a public Bitcoin explorer API: confirmation status, block time, input/output counts, total input/output values, fee, and script types. Keep explorer block-miner labels in a separate field.
3. Examine repeated input-side funding patterns across multiple PECPool-listed payout transactions. Treat common-input clustering as a heuristic, not proof of common ownership; CoinJoin, custodial wallets, batching services and wallet consolidation can invalidate naive attribution.
4. Follow recipient outputs only to publicly labelled exchange/service clusters from reputable, cited analytics sources. Record the label source, confidence, observation date and alternative explanations. An exchange deposit is not proof of a completed sale or fiat cash-out.
5. Search other providers' public APIs and payout archives for Iran-designated endpoints, using provider-published evidence and the same separation of pool, wallet, exchange and geography.
6. Do not infer city or county from a wallet, exchange deposit, IP GeoIP, pool endpoint, or exchange's registration address. A local geographic claim requires an independent lawful locality binding.

## Proposed storage model

Keep this stream separate from local miner detections:
- `radar_public_pool_snapshots`: provider, observed_at, provider_updated_at, generated_at, raw_payload_hash, aggregate metrics, endpoint list, data-quality flags.
- `radar_public_pool_payouts`: provider, txid (unique), provider_recorded_at, first_seen_at, explorer_url, validation status, explorer block time, confirmation status, input/output counts, fee, aggregate values, raw evidence metadata.
- `radar_public_onchain_edges`: txid, direction, address hash or public address where needed, value, script type, entity label only when supported by a reputable public source, label source, confidence, and limitations.

Every row must carry `evidence_scope='Pool-level'` or `'Public-on-chain'` and `miner_attribution='not_established'` unless an independent, lawful, reliable binding supports a stronger classification. Do not merge pool-level worker counts with city-level counts.

## Sources

- PECPool API reference: https://api.pecpool.com/index.html
- PECPool public pool stats: https://api.pecpool.com/public/v1/pool/stats
- PECPool professional API overview (authenticated farm data): https://pecpool.com/updates/76-pecpool-professional-api-is-now-available-for-mining-operations/
- PowerHash public API and documentation: https://powerhash.org/developers
- F2Pool API v2 documentation: https://api.f2pool.com/v2/doc/en.html
- F2Pool API v1 documentation: https://www.f2pool.com/api_doc
- Braiins Pool API guide: https://academy.braiins.com/braiins-pool/monitoring
- AntPool API guide: https://v3.antpool.com/userApiGuide
- ViaBTC API overview: https://www.viabtc.com/en/blog/Mining-what-is-a-mining-pool-api-how-api-integration-supports-monitoring-and-reporting-934
- Mempool transaction pages linked above.
- TRM Labs research on ViaBTC/Nobitex flows: https://www.trmlabs.com/resources/blog/how-coinex-became-irans-primary-gateway-to-global-cryptocurrency-markets
- TRM Labs research on Nobitex and mining-linked wallets: https://www.trmlabs.com/resources/blog/understanding-nobitex-irans-largest-crypto-exchange
- Chainalysis 2022 Crypto Crime Report: https://www.chainalysis.com/blog/iran-crypto-sanctions-evasion-2022/
- CoinGlass miner-to-exchange flow data: https://www.coinglass.com/pro/onchain/bitcoin-miner-exchange-inflows-by-pool
