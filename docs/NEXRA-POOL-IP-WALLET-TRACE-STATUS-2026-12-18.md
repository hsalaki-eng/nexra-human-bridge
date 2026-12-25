# NEXRA — Pool infrastructure, Bitcoin pool labels, and wallet-flow research

Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: first live public aggregate observation and public-label registry committed; no miner source IPs, private accounts, or private-person identities collected.

## 1. Live public pool telemetry observation

Foundry USA Pool's documented unauthenticated `/pool_stats` endpoint was opened successfully on 2026-12-18. Returned JSON:

- activeWorkers: 903941
- hashrate5minAvg: 213944562163
- hashrate15minAvg: 214095401319
- hashrate1hrAvg: 214148524736
- hashrate24hrAvg: 230004880799
- lastShareTime: 2026-12-18 15:44:47 UTC
- updatedAt: 2026-12-18 15:44:48 UTC

These are pool-wide aggregate fields. Preserve raw values and source units; do not infer regional or Iran-specific hashrate. The API docs mark `/pool_stats` and `/pool_hashrate` as public/no-auth; historical `/pool_hashrate_day` requires bearer authorization.

Source: https://api.foundryusapool.com/ and https://api.foundryusapool.com/pool_stats

## 2. Published Stratum endpoints — initial registry

A source-backed registry was added at:
- `data/pool_telemetry/nexra_pool_endpoint_registry.json`

It currently records published BTC endpoints for:
- ViaBTC: `btc.viabtc.io:3333`, `btc.viabtc.cc:3333`, `btc.viabtc.top:3333`, and Europe endpoint `btc.powhashing.com:3333`.
- Braiins Pool: `stratum.braiins.com` on documented Stratum V1, TLS, and Stratum V2 ports.
- AntPool: `ss.antpool.com` on documented ports 3333, 443, and 25.

Official endpoint sources:
- ViaBTC: https://support.viabtc.com/hc/en-us/articles/14367481714191-Mining-Connection-Address-Information
- Braiins: https://academy.braiins.com/braiins-pool/btc-mining-setup
- AntPool: https://antpoolsupport-hc.zendesk.com/hc/en-us/articles/5984340865177-BTC-BCH-Mining-Tutorial

Interpretation:
- DNS resolution of these hostnames would identify pool-side infrastructure only.
- It does not reveal the source IP of any miner.
- Anycast, CDN, load balancing, regional routing, and DNS rotation can change answers.
- A VPN exit IP may be visible to a pool operator in its own connection logs, but it is not publicly attributable to a physical miner without authorized pool-side records. A static VPN IP is not proof of a miner or a location.
- No third-party endpoint scanning, port probing, or miner-client enumeration is part of this workflow.

## 3. Bitcoin pool coinbase labels and reward-receiving addresses

A public label dataset was added:
- `data/pool_telemetry/bitcoin_pool_coinbase_labels.json`

It was derived from the public mempool/mining-pools `pools-v2.json` source at commit:
- `38b68c4c6b5401148e0ac1fa367eae3d4dc84082`

The source README explains that:
- coinbase tags are matched against the coinbase transaction's scriptSig;
- listed addresses are matched against the coinbase transaction output address;
- these labels identify the pool attributed with finding a Bitcoin block.

Initial selected registry coverage:
- AntPool: 37 coinbase reward-receiving addresses
- Foundry USA: 5
- F2Pool: 2
- Braiins Pool: 2
- Poolin: 7
- Binance Pool: 7
- Luxor: 3
- MARA Pool: 3
- SpiderPool: 3
- EMCDPool: 1
- ViaBTC: tag labels available; no payout address in this dataset snapshot

Source:
- https://github.com/mempool/mining-pools
- https://github.com/mempool/mining-pools/blob/master/README.md
- https://github.com/mempool/mining-pools/blob/master/pools-v2.json

Critical distinction:
These are pool coinbase reward-receiving addresses, not the individual wallets that receive downstream pool payouts. A pool can also rotate addresses or use intermediate wallets.

## 4. Wallet-flow research: what can and cannot be established

A public blockchain graph can support a cautious, pool-specific flow analysis:
1. Attribute mined blocks to a pool using coinbase tags and known coinbase reward-output addresses.
2. Follow public on-chain spending from those pool reward outputs.
3. Identify recurring collector / payout transaction structures and timing.
4. Compare downstream outputs only with independently published, high-confidence exchange/entity labels.
5. Report aggregate amounts, transaction counts, timing distributions, and confidence—not private-person identity.

Important failure modes:
- pools use different payout architectures;
- rewards may pass through multiple collection or distribution addresses;
- exchanges can internally credit users without a distinct public on-chain deposit per user;
- deposit addresses may be unique, reused, swept, or rotated;
- a transaction graph pattern alone does not prove that an address belongs to an Iranian exchange or an individual miner.

A peer-reviewed/academic analysis describes pool-specific multi-layer payout heuristics and notes that exchange-integrated pools can make individual miner attribution difficult:
- https://economics-static.uchicago.edu/sites/economics.uchicago.edu/files/Blockchain%20Analysis%20of%20the%20Bitcoin%20Market.pdf
- https://eprints.cs.univie.ac.at/7104/1/WEIS_2019_paper_30.pdf

For NEXRA, downstream tracing should remain at public entity/aggregate level. Do not construct a watchlist of private wallet owners or infer a person's identity, location, or unlawful conduct from a wallet cluster.

## 5. MAC addresses and VPN/static IPs

- MAC addresses are link-layer identifiers and are not routed across the public Internet. A remote observer generally sees the peer IP at the network boundary, not the miner's Ethernet/Wi-Fi MAC.
- Pool Stratum host IPs are destination infrastructure, not miner origin addresses.
- Pool operators may possess client source-IP and account/worker telemetry, but this is private service-side data and requires the operator's lawful disclosure or the account owner's consent.
- Public VPN exit-node lists can classify an IP as a known VPN/proxy service with uncertainty; they cannot establish which miner used it or where that miner physically sits.

## 6. Implemented collector

Added:
- `scripts/pools/nexra_public_pool_snapshot.py`
- `data/pool_telemetry/nexra_pool_endpoint_registry.json`

The collector is read-only. It requests Foundry's documented public aggregate endpoints and resolves only the published pool hostnames in the local registry. It writes timestamped JSON and records errors. It does not scan ports or connect to miner endpoints.

Execution status:
- Source files created and fetched back from GitHub successfully.
- The live Foundry `/pool_stats` endpoint was independently read through a browser retrieval path.
- The Python collector itself has not yet been executed in a network-enabled runtime.
- DNS answers for the listed pool endpoints have not yet been captured by this collector.

## 7. Immediate next engineering tasks

1. Execute the public snapshot collector in an authorized network-enabled runtime and retain timestamped Foundry/DNS observations.
2. Extend the documented endpoint registry with other major pools only from their official setup documentation.
3. Add a mempool public API collector for pool-attributed blocks and block timestamps.
4. Build pool-specific payout-pattern statistics using public blockchain data; retain aggregate entity labels and confidence, not private wallet-owner identities.
5. Add a maintained public entity-label source for exchanges and distinguish confirmed labels from heuristic candidates.
6. Keep regional attribution separate: none of the pool stats, Stratum destination IPs, coinbase tags, or pool reward addresses proves a miner is physically in Varamin or elsewhere in Tehran Province.

## Current conclusion

The public data path is now materially more concrete: a live Foundry aggregate response has been observed, official Stratum hostnames/ports have been catalogued, and a public Bitcoin pool coinbase label/address registry has been committed. This is infrastructure and attribution groundwork, not yet evidence of a miner in the target counties.


## Public pool endpoint DNS snapshot (2026-12-18)

A read-only DNS-over-HTTPS lookup was performed for nine officially documented BTC pool hostnames. The observed A records are stored in `data/pool_telemetry/nexra_pool_endpoint_registry.json` together with CNAME chains and TTLs.

Observed examples:
- ViaBTC `btc.viabtc.io` -> `172.65.24.253` (CNAME under `pacloudflare.com`).
- ViaBTC `btc.viabtc.cc` and `btc.viabtc.top` -> `75.2.34.137`, `166.117.236.161` (AWS Global Accelerator CNAME).
- ViaBTC Europe-labelled `btc.powhashing.com` -> `51.250.126.82`, `170.33.216.28`, `166.117.236.161`.
- Braiins `stratum.braiins.com` -> `172.65.65.63`.
- AntPool `ss.antpool.com` -> `172.65.195.40`; `stratum.antpool.com` -> `172.65.222.236`.
- F2Pool `btc.f2pool.com` -> `172.65.196.131`; `btcssl.f2pool.com` -> `172.65.194.186`.

Interpretation:
- These are destination-side DNS answers for pool endpoints, not miner source IPs.
- Cloudflare and AWS Global Accelerator CNAMEs indicate CDN/edge/load-balancing layers. The resolved addresses must not be treated as dedicated pool server origins or geolocated as miner sites.
- DNS answers are time-sensitive; TTLs are recorded and the snapshot is not a permanent IP inventory.
- No TCP port scan, Stratum handshake, miner endpoint probe, or source-client enumeration was performed.

## Exchange address-label availability check

Official U.S. Treasury / OFAC publications identify Nobitex, Wallex, Bitpin, Ramzinex and Aban Tether as designated digital-asset exchanges/entities in 2026. Chainalysis states that its commercial product labels addresses associated with Nobitex, Wallex, Bitpin and Ramzinex, but the public article does not publish the actual address set. Therefore, the current public-source pass confirms entity names but does not provide an independently verifiable public wallet-address list for those exchanges. No address is inferred or assigned from transaction shape, Iranian IP geolocation, or amount patterns.

Sources:
- https://ofac.treasury.gov/faqs/added/2026-06-02
- https://www.govinfo.gov/content/pkg/FR-2026-06-08/html/2026-11417.htm
- https://www.chainalysis.com/blog/OFAC-sanctions-iranian-crypto-exchanges-june-2026/


## High-value historical lead: mining-linked BTC consolidated to Nobitex (TRM, 2026-03-03)

TRM Labs publicly reports that, after the June 2025 Nobitex breach, it identified a newly created Bitcoin address associated with Nobitex that received approximately USD 2.7 million from more than 100 previously dormant mining-linked wallets over a ten-day period. The source says those wallets had accumulated mining rewards in 2021 and 2022, and that most upstream flows traced to the global mining pools EMCD and ViaBTC.

Source: https://www.trmlabs.com/es/resources/blog/understanding-nobitex-irans-largest-crypto-exchange (published 2026-03-03; see the sections “Dormant mining reserves helped stabilize operations” and “2025 hack showed Nobitex inner workings”).

### Why this matters to NEXRA

This is the strongest newly found public lead so far that directly joins mining-reward provenance, named mining pools (EMCD and ViaBTC), and a named Iranian exchange. It changes the pool research priority: EMCD and ViaBTC deserve deeper review of payout architecture and historical pool-to-exchange consolidation patterns, rather than treating every pool as equally promising.

### What it does not prove

- The article does not publish the exact receiving wallet address or transaction IDs in its text.
- The underlying upstream wallet list and full transaction graph are not public in the article.
- “Mining-linked” does not independently establish the physical location of the mining devices.
- It does not establish that the devices were in Iran, Tehran Province, Varamin, or any target county.
- The ten-day consolidation period is not a pool payout schedule; it is the reported downstream consolidation window.

Structured lead: `data/pool_telemetry/trm_nobitex_dormant_mining_reserves_lead_2026.json`.

### Next evidence gate

Only promote this lead to transaction-level verification if a public, independently verifiable transaction ID or address is disclosed by a reliable source. Do not guess the undisclosed address from article graphics, wallet shapes, or transaction amounts. Keep pool attribution, miner location, and exchange custody as separate claims.


## Focused follow-up: EMCD and ViaBTC payout rules + EMCD endpoint DNS

Because TRM's historical lead specifically names EMCD and ViaBTC, these two pools were prioritized for official payout-rule research.

### EMCD BTC (official help center)

- Reward method: FPPS.
- Rewards are typically credited around 06:00–09:00 UTC.
- Payout preparation starts around 12:00 UTC.
- External BTC wallet payouts are usually processed around 13:00–14:00 UTC.
- Published BTC minimum payout: 0.0001 BTC.
- A newly added/changed payout address triggers a 24-hour hold.
- The pool describes its payout model as non-custodial, sending accrued rewards directly to the external wallet set by the account owner.
- Official Stratum hosts published by EMCD: `gate.emcd.network` (Russia), `eu.emcd.network` (Europe), `kz.emcd.network` (Kazakhstan), `cn.emcd.network` (China), and `us.emcd.network` (America), port 3333.

Sources:
- https://help.emcd.io/en/articles/16613316-free-mining-payouts-to-wallet
- https://help.emcd.io/en/articles/16613290-how-to-connect-to-the-emcd-pool-and-start-mining-btc-bitcoin
- https://help.emcd.io/en/articles/16344471-essential-information-about-the-emcd-pool

### ViaBTC BTC (official help center)

- PPS+ is the default method; PPLNS is also supported.
- Under PPS+, the block-subsidy component is credited hourly; the transaction-fee component follows PPLNS and is calculated when a block reaches six confirmations.
- Under PPLNS, the reward calculation uses the last five difficulty rounds when a block reaches six confirmations.
- External auto-withdrawal runs once daily, typically between 10:00 and 18:00 UTC+8 (02:00–10:00 UTC).
- The current published minimum BTC auto-withdrawal amount is 0.0001 BTC.
- ViaBTC supports payout by account balance or by previous complete-day earnings.

Sources:
- https://support.viabtc.com/hc/en-us/articles/7207397084047-How-are-profits-calculated
- https://support.viabtc.com/hc/en-us/articles/7207389319567-What-Is-Auto-Withdrawal-How-to-Set-Up-and-Manage-It
- https://support.viabtc.com/hc/en-us/articles/16445070414607-How-to-Choose-an-Auto-Withdrawal-Payout-Mode

### EMCD DNS observation

A DNS-over-HTTPS lookup of EMCD's five officially documented Stratum hostnames returned:
- `gate.emcd.network` -> CNAME `gate.emcd.io` and 12 A records (TTL 120 s).
- `kz.emcd.network` -> CNAME chain through `kz.emcd.io` / `gate.emcd.io` and an overlapping set of 12 A records (TTL 120 s).
- `eu.emcd.network` -> `172.65.193.243` via Cloudflare CNAME.
- `cn.emcd.network` -> `172.65.181.26` via Cloudflare CNAME.
- `us.emcd.network` -> `172.65.170.54` via Cloudflare CNAME.

Full answers and TTLs are in `data/pool_telemetry/nexra_pool_endpoint_registry.json`. These are pool destination addresses. Shared/edge infrastructure, regional aliases, and short TTLs mean the results must not be interpreted as physical server locations or miner source IPs.

### What this adds to the TRM lead

The TRM report supplies a historical link from mining-linked wallets through EMCD and ViaBTC to a Nobitex-associated BTC consolidation wallet. Official pool documentation now supplies the payout mechanics and timing windows that can guide a future transaction-level validation:
- EMCD: daily payout window around 13:00–14:00 UTC.
- ViaBTC: daily external auto-withdrawal window around 02:00–10:00 UTC, distinct from hourly PPS+ reward accounting.

These windows are hypotheses for pattern validation, not a way to identify wallets by timing alone. Account thresholds, payout mode, wallet settings, and manual withdrawals can change observed timing. The 10-day TRM consolidation window is not a pool payout schedule.

Structured rules: `data/pool_telemetry/nexra_emcd_viabtc_btc_payout_rules_2026-12-18.json`.


## 2026-12-18 follow-up: routine payout focus (not large transfers)

User direction: prioritize ordinary, small, repeated miner payouts and recurring cadence; do not optimize the search around large transfers.

### Current EMCD payout schedule correction

A newer official EMCD notice says the standard BTC payout window is now **12:00–14:00 UTC**, replacing the older 13:00–14:00 UTC window recorded above. The same current help-center page says transaction preparation starts at 12:00 UTC and the BTC minimum payout is 0.0001 BTC. EMCD also states that the payout history report in the user's own account contains completed on-chain payout transactions and their transaction links; this is account-scoped information, not a public global recipient list.

Sources:
- https://emcd.io/articles/news-en/emcd-mining-and-coinhold-wallet-are-now-separate-products/
- https://help.emcd.io/en/articles/16613316-free-mining-payouts-to-wallet
- https://help.emcd.io/en/articles/16613422-mining-reports-and-data-exports

### Public address-label check — important separation

Two publicly indexed reward-receiving addresses were rechecked:

- ViaBTC: `1PuJjnF476W3zXfVYmJfGnouzFDAXakkL4`
- EMCDPool: `1BDbsWi3Mrcjp1wdop3PWFNCNZtu4R7Hjy`

Both are **coinbase reward-output addresses** used to receive block rewards attributed to the pool. They are not verified lists of individual miner payout addresses. The ViaBTC address appears in public pool-label evidence; the EMCD address is corroborated by multiple public pool-label datasets, but its visible historical activity in the indexed address summary is concentrated in 2021–2023. Neither should be used as a proxy for a miner's wallet or geographic location.

Sources:
- https://github.com/mempool/mining-pools
- https://mempool.space/mining/pool/emcdpool
- https://chainquery.com/address/1BDbsWi3Mrcjp1wdop3PWFNCNZtu4R7Hjy
- https://btcintel.io/entities/viabtc

### Transaction-level sample inspected

A public ViaBTC-attributed coinbase transaction was inspected:
- Txid: `2d285bb6b287cb0e2a53ae21c9689dbe2519abb67d9f74a9dd0e19d310171616`
- Block height: 955954
- Coinbase script tag: `/ViaBTC/Mined by 3440826406/`
- The coinbase output pays the pool reward address above; it is not itself a miner payout transaction.

AnChain.AI's public forensic article describes a ViaBTC graph over 2026-05-26 through 2026-06-29 with downstream distributions to 400+ addresses, while explicitly noting that recipients may be pool participants, payout beneficiaries, or related settlement wallets and need independent validation. The example is useful as a method reference, but it does not publish a validated list of small miner payout recipients or their locations.

Source:
- https://www.anchain.ai/blog/mining

### Revised operational method

1. Keep the two pool coinbase reward addresses only as pool-attribution anchors.
2. Do not equate any output of a pool spend with an individual miner until independent public evidence establishes that role.
3. For public transaction samples, calculate aggregate distributions: output-count bands, median/quantiles of output values, transaction frequency, time-of-day histogram, and repeated batch intervals. Exclude address-level profiling and geographic inference.
4. Prioritize small and routine outputs only after confirming the transaction is actually a pool payout batch rather than a pool treasury sweep, consolidation, custody transfer, or exchange rebalance.
5. For EMCD, the strongest verifiable payout evidence is currently account-specific: the operator says each account can export a completed on-chain payout report with TxIDs. No public global payout address set was found in this pass.
6. For ViaBTC, the public coinbase reward address is known, but a miner-level payout mapping remains unverified. Keep searching for independently published payout-flow datasets or source documentation; do not guess recipients.

### Current result

This pass corrected the EMCD payout window and confirmed the distinction between pool coinbase addresses and downstream miner payout addresses. It did **not** establish a public, validated set of small EMCD/ViaBTC miner payout transactions. The next valid evidence step is a pool-attributed, independently labelled payout-batch dataset or an account-owner-authorized payout export—not amount-based wallet guessing.


## Live public-chain sample: pool-labelled reward-address spend behavior (2026-12-18)

A fresh read-only snapshot was taken from mempool.space for the two publicly labelled pool coinbase reward-output addresses already recorded above. The API returned the latest 50 address-related transactions for each address. This is a bounded sample, not the full lifetime history and not a miner-payout dataset.

### ViaBTC-labelled coinbase reward address
- Address aggregate: 16,754 funded outputs; 16,740 spent outputs; 29,638 total address transactions. One spend was pending in mempool at observation time.
- In the latest 50 address-related transactions: 34 coinbase receipts and 16 spends.
- The 16 sampled spends span 2026-12-16 02:59:52 UTC through 2026-12-18 12:53:52 UTC.
- Median positive output count per sampled spend: 3.
- Only 1 of 16 sampled spends contained any positive output below 0.001 BTC; only 1 contained an output below 0.01 BTC.
- The latest pending spend consumed one 0.00313499494 BTC input and created two outputs (3.03499494 BTC and 0.09998870 BTC), with a 1,130-sat fee. This is a small number of outputs, not a broad fan-out payout batch; recipient roles are not independently established.

### EMCD-labelled coinbase reward address
- Address aggregate: 310 funded outputs; 310 spent outputs; 442 total address transactions; no mempool activity at observation time.
- In the latest 50 address-related transactions, all 50 were spends; the sample spans 2022-01-08 14:03:23 UTC through 2026-01-17 04:40:36 UTC.
- Median positive output count per sampled spend: 5.
- 29 of 50 sampled spends contained at least one positive output below 0.01 BTC; none contained a positive output below 0.001 BTC.
- The latest sampled spend (2026-01-17) consolidated 100 inputs into one output. This looks like a consolidation-style transaction structure, not evidence of a current small-miner payout batch.
- This labelled address has no recent 2026-12 activity in the latest-50 sample; it may be a historical/rotated pool reward address and must not be treated as a complete current EMCD payout feed.

### Interpretation / evidence result
- The public sample does not currently reveal a reliable, recurring set of small miner payouts from either labelled coinbase address.
- ViaBTC's address is actively receiving recent block rewards, but the sampled spends are mostly low-output-count transactions; this does not establish that the outputs are individual miner payments.
- The EMCD-labelled address appears stale relative to current date and its latest sampled activity includes a large-input single-output consolidation. It is not a suitable proxy for current EMCD payout behavior.
- Do not infer miner identity, geography, or exchange affiliation from these output structures. Keep this result at pool-address aggregate level.

Data source:
- https://mempool.space/api/address/1PuJjnF476W3zXfVYmJfGnouzFDAXakkL4
- https://mempool.space/api/address/1BDbsWi3Mrcjp1wdop3PWFNCNZtu4R7Hjy
- https://mempool.space/api/tx/d7495817ed857c953a2c3f25df5a28e0fac70440e58bcdc56fdbc6916a628f9a

## Documentation corrections — payout thresholds and times

Two earlier notes in this report should be treated as superseded/corrected:
- EMCD's currently accessible official help article says payouts are usually sent **13:00–14:00 UTC**, with preparation starting at 12:00 UTC. The prior note saying 12:00–14:00 UTC as the payout window was incorrect; 12:00 is preparation, not the standard broadcast window.
- ViaBTC's official Dec 4, 2026 blog says the minimum external BTC auto-withdrawal is **0.001 BTC**, while older help-center/API materials still show **0.0001 BTC**. This is an unresolved source/version discrepancy. For any present-day threshold modelling, mark 0.001 BTC as the newer published figure but do not assume all account configurations use it; account UI/current terms are authoritative for an account.

Sources:
- https://help.emcd.io/en/articles/16613316-free-mining-payouts-to-wallet
- https://www.viabtc.com/en/blog/Mining-bitcoin-mining-pool-payouts-and-utxos-why-withdrawal-frequency-matters-1115?category=0
- https://support.viabtc.com/hc/en-us/articles/7207389319567-What-Is-Auto-Withdrawal-How-to-Set-Up-and-Manage-It

## ViaBTC account API — useful but authenticated boundary

The official ViaBTC API wiki documents payment history at `GET /res/openapi/v1/wallet/payment/history`. Records include coin, amount, destination address, transaction ID, and creation time, with date filtering and pagination. Although the endpoint does not require request signing, it requires the account API key and configured IP whitelist. It is therefore not a public global payout feed and must only be used with an account owner's explicit authorization and a read-only key.

Source:
- https://github.com/viabtc/viapool_api/wiki/acquire_payment_history

## Next evidence gate

The public-chain pass has reached the limit of what can be responsibly inferred from pool coinbase reward addresses. To identify genuine routine miner payout transactions, the next useful evidence is either:
1. an independently published pool payout-batch dataset with recipient roles labelled by a credible source; or
2. an account-owner-authorized, read-only ViaBTC payment-history export / EMCD payout-history export.

Without one of those, continuing to follow unlabeled outputs would produce wallet guesses rather than a defensible mining-location finding.


## Follow-up: independent pool-label registry and coinbase miner-tag example (2026-12-18)

A second public pool-label source was checked directly through the connected GitHub integration: `bitcoin-data/mining-pools`, a maintained repository of per-pool JSON records containing known coinbase output addresses and coinbase tags. The repository README explicitly warns that its per-pool JSON schema may change and is intended as source data for generated downstream files.

Current records fetched:
- EMCDPool (`pools/emcdpool.json`): one known coinbase reward address, `1BDbsWi3Mrcjp1wdop3PWFNCNZtu4R7Hjy`; tags `/EMCD/`, `/one_more_mcd/`, `get___emcd`, `emcd.io`.
- ViaBTC (`pools/viabtc.json`): one known coinbase reward address, `1PuJjnF476W3zXfVYmJfGnouzFDAXakkL4`; tags `/ViaBTC/`, `viabtc.com deploy`.
- F2Pool (`pools/f2pool.json`): four known coinbase reward addresses and tags including `F2Pool`, the Chinese pool tag, and fish emoji marker.

Sources:
- https://github.com/bitcoin-data/mining-pools
- https://raw.githubusercontent.com/bitcoin-data/mining-pools/master/pools/emcdpool.json
- https://raw.githubusercontent.com/bitcoin-data/mining-pools/master/pools/viabtc.json
- https://raw.githubusercontent.com/bitcoin-data/mining-pools/master/pools/f2pool.json

Important limitation: the current EMCD record still contains only the same single known reward address previously inspected. This is not proof that EMCD has never rotated addresses; it means this registry snapshot does not supply additional EMCD coinbase addresses. Treat its coverage as incomplete.

### Independently published ViaBTC coinbase example

AnChain.AI's public forensic article (2026-07-19) identifies Bitcoin block 955954 and gives its coinbase scriptSig, which decodes to:
`/ViaBTC/Mined by 3440826406/`.
The corresponding block explorer record independently shows:
- Block height: 955954
- Timestamp: 2026-06-29 16:26:20 UTC
- Pool attribution: ViaBTC
- Coinbase tag: `/Mined by 3440826406/`
- Block reward: 3.125 BTC plus 0.04354913 BTC transaction fees.

The numeric suffix may be a pool-side miner/account/worker/campaign identifier, but its meaning is not documented by ViaBTC in the cited public material. It is not a geographic identifier and cannot be mapped to a real-world miner or county from public evidence alone. This is a useful proof that some ViaBTC coinbase tags carry an additional internal-looking identifier; it is not evidence of an Iranian or Varamin miner.

Sources:
- https://www.anchain.ai/blog/mining
- https://bitaps.com/955954

### Operational implication

Keep decoding coinbase tags across publicly attributed blocks as a pool-level telemetry method. Record tag strings and block metadata in aggregate; do not treat opaque numeric suffixes as personal identifiers or infer their owners/locations. The current public evidence still does not establish a miner physically operating in Varamin, Tehran Province, or the surrounding target counties.
