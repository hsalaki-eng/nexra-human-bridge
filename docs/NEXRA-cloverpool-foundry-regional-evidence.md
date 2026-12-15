# NEXRA — CloverPool, Foundry and regional endpoint evidence

Observation date: 2026-12-15  
Scope: public provider documentation only. No endpoint probing or private account access.

## CloverPool BTC

CloverPool's current public site and help-center documentation publish:

| Provider region label | Hostname | Ports |
|---|---|---|
| America / US | `us.ss.cloverpool.com` | 1800, 443, 3333 |
| Europe / EU | `eu.ss.cloverpool.com` | 1800, 443, 3333 |
| Southeast Asia / SG | `sg.ss.cloverpool.com` | 1800, 443, 3333 |

Sources:
- Current pool page: https://cloverpool.com/
- Help-center mining addresses: https://help.cloverpool.com/hc/en-us/articles/360020105472-Mining-Address
- Brand migration notice: https://help.cloverpool.com/hc/en-us/articles/37617380694425-Announcement-on-Brand-Upgrade-to-CloverPool

The provider explicitly states that legacy btc.com mining addresses stopped service in October 2024. NEXRA must not retain old btc.com endpoints as current. Published region labels describe service routing, not miner geography.

## Foundry USA Pool

Foundry's public FAQ states that its Stratum servers are geographically dispersed across the continental United States and Europe, with regional backup servers. Exact mining addresses are exposed on the authenticated Account Overview page under Mining Addresses / Region, not in the public FAQ.

Source: https://pool-faq.foundrydigital.com/where-are-foundrys-stratum-servers-located

NEXRA classification:
- Provider and regional footprint: publicly documented.
- Exact hostnames/IPs: not publicly disclosed in the cited FAQ; do not guess or scrape private account data.
- Server physical placement: provider-claimed regions, not independently verified.
- Miner/customer locations: unknown.

## Kryptex — Middle East service label

The current BTC pool page lists these regional endpoints, all on port 7014:

- Global: `btc.kryptex.network`
- Europe: `btc-eu.kryptex.network`
- North America: `btc-us.kryptex.network`
- South America: `btc-br.kryptex.network`
- Singapore: `btc-sg.kryptex.network`
- Hong Kong: `btc-hk.kryptex.network`
- Russia: `btc-ru.kryptex.network`
- Middle East: `btc-ae.kryptex.network`

Source: https://pool.kryptex.com/en/btc

An older 2024 launch announcement listed `btc.kryptex.network:7777`; the current live instructions list port 7014. Preserve the older record as historical and prefer the current page for current published configuration, subject to future revalidation.

## SpiderPool regional naming discrepancy

SpiderPool's BTC page currently documents North America, Asia and Europe hostnames. Its support article lists an Africa hostname as well, but labels the South America section with the Asia hostname `btc-as.spiderpool.com`. This is an apparent documentation inconsistency, not grounds to invent a South America hostname.

Sources:
- https://www.spiderpool.com/coinDetail/btc
- https://support.spiderpool.com/bitcoin-mining

Keep the conflicting claim in a data-quality note until the provider publishes an unambiguous correction.

## Evidence and safety rules

1. Store provider label, hostname, port, source URL, fetch time and source freshness independently.
2. DNS A/AAAA/CNAME, TTL, RDAP holder and BGP origin must be separate observations with timestamps.
3. Classify CDN, anycast and global-accelerator front doors separately from origin infrastructure.
4. A provider's regional endpoint label does not establish server physical location or customer/miner location.
5. Do not infer private miner IPs, subscriber identities or local mining sites from pool endpoints, wallet flows or payout transactions.
6. No credential attempts, broad port scans, private account APIs or outreach to Iranian organizations.
