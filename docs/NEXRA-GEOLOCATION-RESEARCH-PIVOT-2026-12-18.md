# NEXRA Mining Radar — Geolocation Research Pivot
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Objective
Identify current Bitcoin mining activity in the Varamin–Pishva–Qarchak–Pakdasht–Damavand–Firuzkuh–Pardis target area using independently checkable technical evidence, not press reports.

## Finding A — Pool-side geolocation is the only public, technically meaningful regional signal found
Cambridge CCAF's CBECI methodology states that participating pools aggregate the IP geolocation of their own hasher connections and submit average hashrate by country and, optionally, province. CCAF does not receive raw IP addresses. The latest published methodology describes only three pool data contributors for the latest period and says regional breakdowns are available for China and the United States; additional country-level granularity was planned.
Source: https://ccaf.io/cbnsi/cbeci/mining_map/methodology
API contribution documentation: https://ccaf.io/cbeci/api/docs/contribute/

Implication: the public CBECI map cannot currently resolve Iran, much less Tehran Province or Varamin. Pool endpoint DNS/IP addresses are not a substitute for pool-side hasher-origin data.

## Finding B — Public Iran hashrate estimates materially conflict
- Hashrate Index Q3 2026 update reports Iran falling from roughly 9 EH/s to about 2 EH/s and remaining near that level through Q3 2026.
  Source: https://hashrateindex.com/blog/global-hashrate-heatmap-update-q3-2026/
- CoinShares 2026 research cites a Luxor estimate around 0.8% / 9 EH/s and argues that VPN usage causes IP-based datasets to undercount Iran.
  Source: https://coinshares.com/ro-en/insights/research-data/bitcoin-is-predictably-popular-in-crisis-ridden-iran/

These figures are not reconcilable from the public material reviewed here. They are country-level estimates, not evidence for the target district. NEXRA must not choose one as fact or allocate either figure to Varamin.

## Finding C — Network metadata can detect mining traffic, but only where flow telemetry is available
Peer-reviewed research describes XMR-RAY, which detects Stratum-like sessions from aggregated NetFlow metadata and is designed to remain useful under encryption, tunneling, and proxies. It requires flow records from a network vantage point; it cannot reconstruct a target site's traffic from public pool endpoint lists.
Source: https://link.springer.com/article/10.1186/s13635-021-00126-1

## Decision / next technical gate
1. Stop spending effort on expanding pool-server IP lists as a geolocation method.
2. Keep public pool endpoint inventory only as a protocol/service reference.
3. Prioritize a lawful data source that already aggregates hasher-origin telemetry at pool side or a network owner-authorized NetFlow sensor.
4. A regional lead is not a site discovery. A site discovery requires correlated time-stamped mining-flow or pool-worker evidence plus an authorized site association.
5. No scanning of arbitrary public IPs, access to third-party pool accounts, or inference of private premises from IPs/wallets.

## Current conclusion
No publicly accessible dataset found in this research pass can technically pinpoint an active miner in Varamin or nearby towns. The best-supported next method is pool-side hasher-geolocation aggregation or authorized NetFlow analysis. This is a real data-access gap, not a remaining coding step.
