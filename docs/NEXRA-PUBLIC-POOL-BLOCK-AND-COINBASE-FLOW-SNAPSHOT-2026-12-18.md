# NEXRA public pool block and coinbase-flow snapshot — 2026-12-18

## Scope and method

This snapshot uses public Mempool.space REST endpoints for pool-attributed blocks and transaction histories of publicly attributed pool coinbase reward addresses. Collection was read-only. No miner accounts, worker APIs, private IP logs, personal wallets, or private exchange data were accessed.

Sources:
- [Mining pools, trailing one-month block counts](https://mempool.space/api/v1/mining/pools/1m)
- [Foundry USA recent blocks](https://mempool.space/api/v1/mining/pool/foundryusa/blocks)
- [AntPool recent blocks](https://mempool.space/api/v1/mining/pool/antpool/blocks)
- [F2Pool recent blocks](https://mempool.space/api/v1/mining/pool/f2pool/blocks)
- [Mempool REST API documentation](https://mempool.space/docs/api/rest)

Raw structured snapshot: [mempool_live_pool_snapshot_2026-12-18.json](../data/pool_telemetry/mempool_live_pool_snapshot_2026-12-18.json).

## New observations

### Pool block attribution

The one-month endpoint returned 4,233 known pool-attributed blocks. Top entries:
- Foundry USA: 1,009
- AntPool: 928
- F2Pool: 662
- ViaBTC: 371
- SpiderPool: 355

These are global pool block counts, not counts of miners in Iran or any Iranian county.

### Recent block cadence

For the most recent 100 blocks returned per pool:
- Foundry USA: 100 blocks spanning 70.72 hours; mean inter-block gap 42.9 minutes; median 29 minutes.
- AntPool: 100 blocks spanning 92.72 hours; mean 56.2 minutes; median 38.5 minutes.
- F2Pool: 100 blocks spanning 124.04 hours; mean 75.2 minutes; median 44 minutes.

These are intervals between blocks attributed to a pool. They are not payout schedules. The coinbase reward in a block is also not equivalent to a miner's later pool payout.

### Coinbase-address transaction-history sample

The 25 most recent confirmed transactions were inspected for the pool coinbase addresses observed in recent blocks:
- Foundry USA: one outgoing spend was visible in the sampled history, with 139 outputs and total output value 117.09870126 BTC. This is a candidate distribution/batch transaction, but the outputs were not classified as miner payouts or exchange deposits.
- AntPool: on the two observed coinbase addresses, the primary address had no outgoing spend in the sampled 25 records; the secondary address had two spends, each with two outputs, totalling 84.52537081 BTC.
- F2Pool: on the two observed coinbase addresses, the primary address had no outgoing spend in the sampled 25 records; the secondary address had two spends, each with two outputs, totalling 137.34077525 BTC.

The sampled records are incomplete histories and do not establish the pools' complete payout architecture. Output counts and values alone do not reveal recipient identity or purpose.

## Iranian exchange-label cross-check

Chainalysis publicly states that its commercial product suite labels addresses associated with Nobitex, Wallex, Bitpin and Ramzinex. The public page does not disclose the underlying address set. Therefore, this snapshot does not invent or infer exchange wallet addresses, and no pool output is marked as an Iranian exchange transfer.

Reference: [Chainalysis — OFAC sanctions Nobitex and Iranian cryptocurrency exchanges](https://www.chainalysis.com/blog/OFAC-sanctions-iranian-crypto-exchanges-june-2026/).

## Data-quality warning

The Mempool pool-hashrate endpoint fetch returned a latest weekly-series timestamp of 2026-09-14. It is stale relative to this 2026-12-18 snapshot and is excluded from current-status claims. The pool block endpoint itself returned blocks timestamped on 2026-12-18.

## Conclusions

1. Live public pool block attribution and recent coinbase-address histories are now confirmed as retrievable.
2. Foundry's sampled coinbase address showed a large multi-output spend; this is a useful candidate for a pool-level distribution-pattern study, not proof of individual miner payouts.
3. AntPool and F2Pool use multiple coinbase reward addresses in the observed samples; sampling only one address would miss activity.
4. Public data currently available from the inspected sources does not provide a defensible link between these pool flows and Iranian exchange entities.
5. Nothing in this dataset establishes a miner's source IP, static VPN use, MAC address, physical location, or presence in Varamin or nearby counties.

## Next technical branch

Continue only with public entity labels and pool-level transaction classifications. Require an independently published or licensed, verifiable exchange label before assigning any output to an Iranian exchange. Keep pool block cadence, coinbase reward flows, downstream distribution transactions, and exchange deposits as separate event types.
