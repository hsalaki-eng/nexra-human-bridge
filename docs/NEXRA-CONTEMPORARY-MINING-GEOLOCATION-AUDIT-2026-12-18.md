# NEXRA Mining Radar — Contemporary Geolocation Source Audit
Date: 2026-12-18
Target: Veramin, Pishva, Qarchak, Pakdasht, Pardis, Damavand, Firuzkuh and nearby settlements.

## New verified finding
The Cambridge 2025 Digital Mining Industry Report is not a live IP-geolocation feed. It surveyed 49 mining firms representing 268 EH/s (about 48% of implied network hashrate as of 2024-06-30), with operations reported across 23 countries. Its listed geographic results include UAE and other Middle East context, but no Iran-specific hashrate figure and no province/city-level data for Iran.
The report explicitly says the old CBECI pool-IP mining map's last available update was January 2022. It also explains that only pool operators can infer hashrate origin from their connected source IPs; outsiders generally see pool-server locations instead.
Sources:
- https://www.jbs.cam.ac.uk/wp-content/uploads/2025/04/2025-04-cambridge-digital-mining-industry-report.pdf (pp. 46–48)
- https://ccaf.io/cbnsi/cbeci/mining_map/methodology

## What this rules out
- Cambridge's public mining map cannot be used as a current 2026 locator for Varamin.
- The 2025 firm survey cannot establish presence or absence in Iran, much less Varamin.
- Public pool server IPs and public block/coinbase data cannot establish the source location of individual hashrate.

## Current target status
NO VERIFIED LIVE MINER IDENTIFIED in the target districts from the public evidence reviewed.
This is not evidence that no miners exist; it is a statement that the available public datasets do not resolve the target geography.

## Evidence needed to change status
At least one independent, time-bounded source:
1. Pool-side source-IP-derived aggregate hashrate explicitly covering Iran and preferably province/city granularity; or
2. Owner-authorized NetFlow/packet metadata tying active Stratum sessions to an owned network's source subnet, with no inference from destination IP alone; or
3. Read-only ASIC telemetry from devices/networks the operator owns or is authorized to administer, correlated with active accepted shares at a pool account the operator controls.

Do not identify or probe third-party ASIC interfaces, exposed management panels, or private pool accounts. VPN/proxy egress geolocation is not physical device geolocation.


## Additional country-level evidence found (2026-12-18)
A newer Q3 2026 Hashrate Index / Luxor heatmap update reports Iran at approximately 2 EH/s in June 2026, down from approximately 7 EH/s in June 2025 (about -71% YoY), and says Iran remained near a 2 EH/s floor through Q3 2026. This is a country-level estimate, not a local signal for Tehran province, Varamin, or any individual facility.
Source: https://hashrateindex.com/blog/global-hashrate-heatmap-update-q3-2026/ (published 2026-07-16).

A CoinShares article published 2026-04-02 cites Luxor's earlier estimate of approximately 9 EH/s / 0.8% for Iran, while noting Cambridge's IP-based estimate of 0.12% and explicitly acknowledging that Iran hashrate is difficult to verify. This is not a second independent measurement if both rely on Luxor/Cambridge; it documents disagreement between estimation methods and the VPN-related bias risk.
Source: https://coinshares.com/us/insights/research-data/bitcoin-is-predictably-popular-in-crisis-ridden-iran/ (published 2026-04-02).

A public Hugging Face dataset titled bitcoin-mining-pool-templates contains 277,000 timestamped Stratum job-template records, including pool/operator labels and coinbase/job fields, with sample records dated 2026-08-28. It contains no miner source-IP or worker-location field in the displayed schema. It can support pool/job/coinbase fingerprint research, but cannot geolocate miners.
Source: https://huggingface.co/datasets/dataforge-labs/bitcoin-mining-pool-templates

## Updated assessment
- Iran-wide Bitcoin hashrate likely remained non-zero in Q3 2026 according to Hashrate Index/Luxor's country estimate (~2 EH/s), but this does not imply any activity in Varamin.
- The large spread between estimates (0.12%, ~0.8%, and ~2 EH/s at different dates/methods) makes national estimates unsuitable as local proof.
- No verified public city/province dataset or individual miner endpoint was identified for Varamin.
- The Stratum template dataset is a new usable technical dataset for pool-side fingerprints, but it is not an origin-IP dataset.


## Latest available country-level update checked after the initial audit
Hashrate Index / Luxor's Q4 2026 heatmap update (published 2026-10-05) revises Iran's estimate to approximately 3 EH/s, up from ~2 EH/s in Q3 2026 and down 62% year over year from ~8 EH/s. It states Iran's hashrate ticked up for the first time since February 2026. This is the freshest Iran-specific estimate found in this review, but it is country-level and cannot locate activity in Tehran province or Varamin.
Source: https://hashrateindex.com/blog/global-hashrate-heatmap-update-q4-2026-c/ (lines 112–119, 160, 169).

The 277,118-row DataForge public Stratum job dataset is a seven-day sample (2026-08-28 to 2026-09-03) from one collection location. Its public schema includes pool/operator, observed timestamp, job/coinbase fields, reconnects and connection failures, but no source-IP, worker ID, or miner geolocation. The sample is useful for comparing pool job fingerprints and endpoint behavior only. Additional history is privately retained by the publisher; no public origin-IP feed is exposed.
Source: https://huggingface.co/datasets/dataforge-labs/bitcoin-mining-pool-templates

## Latest status
Country-level Iran estimate: ~3 EH/s in the Q4 2026 heatmap (not a local discovery).
Target districts: no verified device, worker, or source-IP evidence found in public datasets reviewed.


## Additional primary-source verification (2026-12-18)
### Cambridge public-data ceiling
The live Cambridge methodology page confirms that its published mining-map sample currently consists of three pools and captures roughly 32–38% of global Bitcoin hashrate historically. The published geographic regional breakdowns are for China and the United States; Iran/province-level regional coverage is not listed. The public visualization itself is frozen at January 2022, despite its CSV download capability. Therefore, downloading the public CSV can provide historical country/region context but cannot produce a current Varamin lead.
Sources:
- https://ccaf.io/cbnsi/cbeci/mining_map/methodology
- https://ccaf.io/cbeci/mining_map

### Exact authorized data interfaces
- Cambridge's geolocation contribution API accepts country and optional province-level average hashrate, but requires a pseudonymous contributor token issued after contacting CCAF. This is an ingestion route for participating pools, not an open endpoint for querying raw source IPs or arbitrary city-level miners.
  Source: https://ccaf.io/cbeci/api/docs/contribute/
- Braiins Pool exposes worker status, last accepted share, 5m/60m/24h hashrate and share counts through its Workers API, but the access token is created from an account access profile and must be sent in the Pool-Auth-Token header. It is not a public worker directory.
  Source: https://academy.braiins.com/braiins-pool/monitoring
- WhatsMiner's official API listens on TCP 4433; get.* commands are read-only and enabled by default, while set.* commands require separately enabled write access and token generation. This provides a concrete read-only telemetry path only for owner-authorized devices on a permitted network.
  Source: https://apidoc.whatsminer.com/

### Consequence for the current search
Public Cambridge data, public pool APIs, and pool-server DNS do not expose the three fields needed to identify a specific live miner in the target area: (a) a current worker/device identifier, (b) source-origin evidence, and (c) a defensible geographic location. The most direct technical route remains authorized pool-account worker telemetry correlated with authorized ASIC read-only telemetry or owner-network flow records. No third-party interface probing or account access is justified.

## Status after this verification
No new local miner has been identified. Cambridge's downloadable public data is historical and geographically too coarse for Varamin; authenticated pool worker APIs and local ASIC APIs are technically viable only within accounts/devices the operator is authorized to access.


## Follow-up fingerprint search (2026-12-18, current run)
Reviewed current Censys documentation and public search-indexed miner-fingerprint material:
- Censys continuously scans public IPv4 services and refreshes known service observations; its public documentation confirms that the platform can search host/service fingerprints, but this web-accessible review did not expose a query result set of Antminer/WhatsMiner hosts in the target districts.
- A targeted public-web search for Antminer/WhatsMiner fingerprints combined with Varamin, Pishva, Qarchak and Pakdasht (including Persian spellings) returned no indexed candidate records.
- Shodan's public exposure dashboard lists Iran as a country dashboard, but the page surfaced in this run does not expose a miner-specific Iran result or city-level device list.
- Historical OSINT articles describe miner web-interface fingerprints, but are not current host observations and some include unauthorized brute-force techniques; those techniques are explicitly excluded from this investigation.

Sources:
- https://docs.censys.com/docs/internet-scanning
- https://docs.censys.com/docs/censys-query-language
- https://exposure.shodan.io/
- https://inca.digital/intelligence/ip/

## Result of this follow-up
- New current Antminer/WhatsMiner IP candidates in target districts: 0.
- New verified live miner endpoints: 0.
- City-level public scan evidence retrieved: none.
- Censys documentation verifies the existence and cadence of the scan dataset, not the presence of miners in the target geography.


## Public Stratum-template dataset schema inspection (2026-12-18)
Inspected the Hugging Face dataset viewer rather than relying on its summary description. The visible dataset contains one train split with 277k rows and fields including observed timestamp, pool/operator, job ID, previous hash, ntime, version, nbits, coinbase fields, reconnects and connection failures.
Crucially, the displayed schema has no source IP, source ASN, worker/account ID, geolocation, or device fingerprint field. The first visible records are pool job-template observations from Braiins/Slushpool, ViaBTC, AntPool, F2Pool, Braiins and Poolin; they are not miner-origin observations.
This dataset can fingerprint pool-side Stratum jobs and compare pool/operator behavior, but it cannot produce a local miner IP or location. It is therefore excluded as a direct local-discovery source unless joined to a separately authorized network telemetry dataset.
Source: https://huggingface.co/datasets/dataforge-labs/bitcoin-mining-pool-templates

## Censys access constraint confirmed
Censys documentation states that unauthenticated users have limited actions and a limited dataset; host searches are available through the platform UI/API, but this run did not retrieve a miner-specific host result set. Do not treat general scan coverage as a search result.
Source: https://docs.censys.com/docs/platform-quickstart-guide

## Result
No local candidate IP or verified target-area miner was produced by this run.


## Public mining-router analytics surface reviewed (2026-12-18)
A public OpenMine Stratum Router dashboard and API documentation were located. Its public analytics endpoints expose bounded worker snapshots and time series for named operator datasets. The documentation explicitly states that source IPs are masked and that public raw-IP predicates are forbidden; selection is limited to worker names or an opaque saved IP-group selection created through authenticated access. Other fleet inventory endpoints are dated snapshots, not live local discovery feeds.
The dashboard's headline metrics are platform-wide router totals and cannot be interpreted as Iran, Tehran province, or target-district hashrate.
Sources:
- https://stratum.openmine.io/api-docs
- https://stratum.openmine.io/
- https://stratum.openmine.io/delivery-methodology

## Relevance to NEXRA target
This is not an independent public locator for Varamin/Pishva/Qarchak/Pakdasht/Pardis/Damavand/Firuzkuh. It provides no public source-IP-to-geography join and deliberately prevents anonymous raw-IP filtering. No worker identity or IP was extracted for targeting.
Result: zero new target-area candidates; retain only as evidence that some mining-router operators publish privacy-limited operational analytics.


## Key architectural finding: Stratum router is the observation point (2026-12-18)
OpenMine's delivery methodology confirms the data path:
1. ASICs connect to a provider-controlled Stratum router, not directly to the final pool account.
2. The router handles miner sessions, identifies worker names, maintains sessions separately, and records shares, miner software and route events.
3. The router then connects upstream to the configured pool account using the flow's pool URL, username, worker suffix and password.
This explains why the router operator can measure active sessions, accepted/rejected shares, worker-level hashrate and the connecting peer address: the router is the TCP/Stratum endpoint receiving the miners' connections. A peer IP observed there is still only the network egress address; NAT, VPN, proxy, or remote hosting can separate it from physical device location.
Source: https://stratum.openmine.io/delivery-methodology

## Public API scope clarified
OpenMine API docs expose narrowly scoped public worker snapshots for named operator datasets, including /public/minto/workers. The Minto roster is explicitly limited to account.worker names whose worker component starts with k2lx; the docs describe 168 roster names (167 workbook model references), and say missing Stratum observations remain not_observed. Worker snapshots can include opaque worker IDs, worker names, account-scoped identities, masked source IPs, source-last-seen and observation status. Worker histories are account-isolated and bounded to 24h or 30d. Raw-IP predicates are forbidden for public readers; IP-group selection requires authenticated creation.
Source: https://stratum.openmine.io/api-docs

## What this means for NEXRA
- OpenMine does not possess magical remote visibility into all miners. Its visibility comes from miners configured to connect to its router, plus the operator's own routing/control-plane and telemetry.
- We cannot obtain equivalent live visibility over unrelated miners by querying public websites. We would need an authorized pool account, an operator-provided observer/API credential, or flow telemetry from a network we control.
- Deploying our own Stratum router would observe only miners deliberately configured by their owner to connect through it; it would not discover arbitrary miners already connected to other pools.
- OpenMine's public worker roster is a bounded operator-specific dataset, not a geographic census. The k2lx prefix and model workbook references do not establish Iran or target-district location.
- Do not retrieve, deanonymize, or map individual worker identities to private people or locations. For NEXRA, use only explicitly public aggregate/region-level disclosures or operator-authorized telemetry.

## Updated conclusion
The decisive missing asset is not another scanner: it is an authorized observation point or operator-authorized telemetry feed. Public data currently reviewed does not supply source-IP-to-physical-location evidence for Varamin and nearby districts.


## Scheduled public-index check (2026-12-25)
Fresh public-web queries were run for Antminer/antMiner Configuration with Varamin, Pishva, Qarchak and Pakdasht (including Persian place names), plus Iran-focused Censys/Shodan/Netlas and WhatsMiner/Avalon fingerprint searches.

Result: no public search result in this run exposed an actual target-area host record, IP, service banner, observation timestamp, active Stratum session, or worker telemetry. Therefore no candidate was promoted.

Current technical references checked:
- Netlas cookbook (crawled 2026-12-25) documents the http.headers.www_authenticate:antminer product clue and states that API extraction requires a NETLAS_API_KEY; its example CIDR is documentation-only, not a result: https://netlas.io/resources/cookbook/
- Shodan current data-timeframe documentation says ordinary host search presents the most recent banner collected in the past 30 days, while historical IP lookups cover up to 90 days; this describes freshness semantics, not a miner observation: https://help.shodan.io/mastery/data_timeline
- Shodan API documentation describes host search/count query mechanics, but this run did not retrieve a miner-specific host result set: https://developer.shodan.io/api

Assessment: zero new target-area candidates; zero verified live miner endpoints; geographic confidence remains none. This is a negative search result, not evidence that mining is absent. No third-party host probing was performed.
