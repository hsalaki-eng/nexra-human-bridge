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


## Public Stratum endpoint DNS and network observations — 2026-12-15

Provider-published endpoint sources:
- ViaBTC BTC: `btc.viabtc.io:3333/443`; Smart Mining: `bitcoin.viabtc.io:3333/443`. Official guide: https://support.viabtc.com/hc/en-us/articles/7207401012879-BTC-Mining
- AntPool BTC: `ss.antpool.com:3333/443/25`. Official help article: https://antpoolsupport-hc.zendesk.com/hc/en-us/articles/5984340865177-BTC-BCH-Mining-Tutorial
- Braiins: `stratum.braiins.com:3333/443`. Official monitoring/API guide: https://academy.braiins.com/braiins-pool/monitoring
- F2Pool: `btc.f2pool.com`; regional aliases must be checked against the provider's currently published account/help documentation before being treated as authoritative.
- OCEAN: `mine.ocean.xyz:3334`. Official setup guide: https://ocean.xyz/getstarted
- Luxor BTC: `btc-tls.global.luxor.tech:443` (TLS) and `btc.global.luxor.tech:700`; transfer endpoint `btc.transfer.luxor.tech:700`. Official guide: https://docs.luxor.tech/platform/mining/getting-started
- EMCD BTC: `gate.emcd.network:3333` (Russia), `eu.emcd.network:3333` (Europe), `kz.emcd.network:3333` (Kazakhstan), `cn.emcd.network:3333` (China), `us.emcd.network:3333` (America). Official guide: https://help.emcd.io/en/articles/16613290-how-to-connect-to-the-emcd-pool-and-start-mining-bitcoin-btc

Google Public DNS A-record observations:
| Provider endpoint | DNS answer / chain | Interpretation |
|---|---|---|
| `btc.viabtc.io` | CNAME to AWS Global Accelerator; A: `3.33.166.177`, `15.197.215.146` | Accelerator front door; not a verified backend host |
| `bitcoin.viabtc.io` | CNAME to AWS Global Accelerator; A: `3.33.166.177`, `15.197.215.146` | Same accelerator addresses in this observation |
| `ss.antpool.com` | CNAME chain to `*.pacloudflare.com`; A: `172.65.195.40` | Cloudflare edge; do not treat as AntPool origin |
| `stratum.braiins.com` | A: `172.65.65.63` | Cloudflare address range; edge/front door, not verified origin |
| `btc.f2pool.com` | CNAME chain through `btc.sr.f2pool.com`, `btc.geo.f2pool.com.cdn.cloudflare.net`; A: `172.65.196.131` | Cloudflare edge; regional routing is not exposed by this A record |
| `mine.ocean.xyz` | A: `20.157.66.196` | Direct A answer at observation time; network attribution below |
| `btc-tls.global.luxor.tech` | A: `34.36.110.93` | Google Cloud address range likely; IP alone does not establish backend placement |
| `btc.global.luxor.tech` | A: `34.117.46.215` | Google Cloud address range likely; IP alone does not establish backend placement |
| `btc.transfer.luxor.tech` | A: `136.81.72.101` | Requires independent routing/RDAP validation; do not infer service geography from the address alone |
| `gate.emcd.network` | CNAME to `gate.emcd.io`; 12 A records | Multi-address endpoint; geolocate individual addresses only as coarse hosting-network estimates |
| `eu.emcd.network` | CNAME to `eu.emcd.io`, then Cloudflare; A: `172.65.193.243` | Cloudflare edge; not verified backend |
| `kz.emcd.network` | CNAME to `kz.emcd.io`, then `gate.emcd.io`; resolves to same 12-address set | DNS alias currently converges on gate address pool |
| `cn.emcd.network` | CNAME to `cn.emcd.io`, then Cloudflare; A: `172.65.181.26` | Cloudflare edge; not verified backend |
| `us.emcd.network` | CNAME to `us.emcd.io`, then Cloudflare; A: `172.65.170.54` | Cloudflare edge; not verified backend |

Important: Cloudflare and AWS Global Accelerator addresses are service front doors, often anycast or regionally routed. Their GeoIP/ASN must not be used as the physical location of a mining pool backend. Likewise, a DNS A record is evidence of current name resolution, not proof that the IP hosts the actual Stratum process.

### Selected network/GeoIP checks

The IP intelligence lookup returned these network-level estimates:
| IP | ASN / network | Estimated location | Confidence boundary |
|---|---|---|---|
| `79.141.78.18` | AS61976, JSC Selectel, hosting | Novosibirsk, Russia | IP geolocation estimate for a public endpoint address |
| `185.161.64.44` | AS50340, JSC Selectel, hosting | Moscow, Russia | Same |
| `185.161.64.42` | AS50340, JSC Selectel, hosting | Moscow, Russia | Same |
| `91.210.170.31` | AS9123, JSC TimeWeb, hosting | Saint Petersburg, Russia | Same |
| `20.157.66.196` | AS8069, Microsoft, hosting | Boydton, Virginia, USA | Same |

These five addresses were selected from the EMCD `gate.emcd.io` multi-A record set (first four) and OCEAN's published Stratum endpoint (last). The gate endpoint's DNS response contained 12 A records total; only a subset was geolocated. This demonstrates that one provider-designated regional endpoint can be backed by multiple hosting networks and addresses. It does **not** show where any pool customer or mining device is located.

### New infrastructure insight

A naïve hostname-to-IP-to-city pipeline would be materially wrong for several major pools because DNS resolves to Cloudflare or AWS Global Accelerator front doors. NEXRA's schema should distinguish:
- `provider_hostname`
- `provider_region_label` (provider's own label, e.g. EMCD "Russia" or "Europe")
- `dns_rrset` and `cname_chain`
- `edge_provider` (Cloudflare, AWS Global Accelerator, etc.)
- `edge_ip`
- `origin_ip` (null unless independently established through public authoritative evidence)
- `asn`, `rdap_org`, `geoip_estimate`
- `observed_at`, `ttl`, `resolver`, `evidence_source`
- `backend_location_confidence` and `limitations`

Never copy an edge IP's city into the provider's server location. Never resolve hidden origins by bypassing provider controls. For NEXRA's purpose, the provider's explicit endpoint region label and the public DNS edge are separate facts.

## Source links added
- ViaBTC official BTC setup: https://support.viabtc.com/hc/en-us/articles/7207401012879-BTC-Mining
- AntPool official BTC/BCH setup: https://antpoolsupport-hc.zendesk.com/hc/en-us/articles/5984340865177-BTC-BCH-Mining-Tutorial
- Braiins Pool monitoring and API: https://academy.braiins.com/braiins-pool/monitoring
- OCEAN setup: https://ocean.xyz/getstarted
- Luxor BTC setup: https://docs.luxor.tech/platform/mining/getting-started
- EMCD BTC setup: https://help.emcd.io/en/articles/16613290-how-to-connect-to-the-emcd-pool-and-start-mining-bitcoin-btc
- Google Public DNS: https://dns.google/resolve
- IP network intelligence lookups recorded above (checked 2026-12-15 UTC).


## EMCD gate endpoint: multi-ASN hosting footprint

A RIPEstat network-info lookup was performed for all eight remaining addresses in the DNS RRset after the first four were sampled with the IP intelligence service. Combined with the four selected GeoIP/network reports, the 12-address `gate.emcd.io` RRset maps to five origin ASNs:

| IP address | RIPEstat origin ASN | Registered holder | Prefix |
|---|---:|---|---|
| `79.141.78.18` | AS61976 | SELECTEL-NSK JSC Selectel | `79.141.64.0/20` |
| `79.141.78.19` | AS61976 | SELECTEL-NSK JSC Selectel | `79.141.64.0/20` |
| `185.161.64.44` | AS50340 | SELECTEL-MSK JSC Selectel | `185.161.64.0/22` |
| `185.161.64.42` | AS50340 | SELECTEL-MSK JSC Selectel | `185.161.64.0/22` |
| `161.104.58.162` | AS50340 | SELECTEL-MSK JSC Selectel | `161.104.56.0/21` |
| `91.210.170.31` | AS9123 | TimeWeb-AS JSC "TIMEWEB" | `91.210.170.0/24` |
| `81.17.154.237` | AS9123 | TimeWeb-AS JSC "TIMEWEB" | `81.17.154.0/24` |
| `92.255.77.246` | AS9123 | TimeWeb-AS JSC "TIMEWEB" | `92.255.77.0/24` |
| `46.229.213.33` | AS9123 | TimeWeb-AS JSC "TIMEWEB" | `46.229.213.0/24` |
| `130.193.56.79` | AS200350 | YandexCloud Yandex.Cloud LLC | `130.193.32.0/19` |
| `147.45.185.147` | AS9123 | TimeWeb-AS JSC "TIMEWEB" | `147.45.185.0/24` |
| `2.59.81.70` | AS44677 | MTS-NGCLOUD-AS MTS PJSC | `2.59.80.0/22` |

### What this establishes

- The provider's officially published `gate.emcd.network` Russia Stratum hostname currently aliases to `gate.emcd.io` and returns a 12-address A RRset.
- RIPEstat identifies five announced origin ASNs behind that RRset: Selectel (AS61976 and AS50340), TimeWeb (AS9123), Yandex.Cloud (AS200350), and MTS NGCLOUD (AS44677).
- This is a multi-provider hosting footprint for the public endpoint's DNS answers. It is not proof that all 12 addresses run independent Stratum daemons; load balancing, failover, proxying, and shared front-end behavior remain possible.
- The four sampled IP geolocation records estimated three Selectel/TimeWeb locations in Novosibirsk, Moscow, and Saint Petersburg; these are hosting-IP estimates, not definitive physical server coordinates. No location claim is made for the other eight IPs.
- The provider labels this endpoint "Russia". The ASN evidence is consistent with Russian hosting networks, but does not locate any mining customer or hardware.

### Reproducible RIPEstat sources

- https://stat.ripe.net/data/network-info/data.json?resource=79.141.78.19
- https://stat.ripe.net/data/network-info/data.json?resource=161.104.58.162
- https://stat.ripe.net/data/network-info/data.json?resource=130.193.56.79
- https://stat.ripe.net/data/network-info/data.json?resource=147.45.185.147
- https://stat.ripe.net/data/network-info/data.json?resource=2.59.81.70
- https://stat.ripe.net/data/network-info/data.json?resource=81.17.154.237
- https://stat.ripe.net/data/network-info/data.json?resource=92.255.77.246
- https://stat.ripe.net/data/network-info/data.json?resource=46.229.213.33
- https://stat.ripe.net/data/as-overview/data.json?resource=AS61976
- https://stat.ripe.net/data/as-overview/data.json?resource=AS50340
- https://stat.ripe.net/data/as-overview/data.json?resource=AS200350
- https://stat.ripe.net/data/as-overview/data.json?resource=AS9123
- https://stat.ripe.net/data/as-overview/data.json?resource=AS44677

The full 12-address set comes from the Google Public DNS A response for `gate.emcd.network` captured in the preceding section. All observations are time-bound to 2026-12-15 UTC.
