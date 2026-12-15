# NEXRA — F2Pool, ViaBTC and AntPool BTC endpoint catalog

Observation date: 2026-12-15  
Scope: current provider-published public setup documentation. No active probing, private account access, or credential use.

## F2Pool BTC

F2Pool's help-center table was updated December 9, 2026 and lists:

| Provider label | Hostname | Primary port | Failover ports |
|---|---|---:|---|
| General | `btc.f2pool.com` | 3333 or 1314 | 25, 3333 |
| Asia | `btc-asia.f2pool.com` | 1314 | 25, 1315, 3333 |
| Europe | `btc-euro.f2pool.com` | 1314 | 25, 1315, 3333 |
| North America | `btc-na.f2pool.com` | 1314 | 25, 1315, 3333 |
| Africa | `btc-africa.f2pool.com` | 1314 | 25, 1315, 3333 |
| Latin America | `btc-latin.f2pool.com` | 1314 | 25, 1315, 3333 |
| SSL | `btcssl.f2pool.com` | 1300 | 1301 |

Sources:
- Updated pool list: https://f2pool.zendesk.com/hc/en-us/articles/360058887912-Mining-pools-info-payout-schemes-and-thresholds-at-f2pool
- Official support list: https://f2pool.io/mining/support/
- BTC setup guide: https://f2pool.zendesk.com/hc/en-us/articles/360058669631-BTC-mining-guide

The public regional list does not publish a Middle East-specific BTC endpoint. Do not infer that no Middle East customers exist.

## ViaBTC BTC

ViaBTC's current help-center connection list publishes:

| Provider label | Hostname | Port |
|---|---|---:|
| Global | `btc.viabtc.io` | 3333; failover 443 |
| Global alternate | `btc.viabtc.cc` | 3333; failover 443 |
| Global alternate | `btc.viabtc.top` | 3333; failover 443 |
| Europe | `btc.powhashing.com` | 3333; failover 443 |
| SSL-labelled | `btc-ssl.viabtc.io` | 551 |
| SSL-labelled Europe | `btc-ssl.powhashing.com` | 3333 |

Sources:
- Updated connection address list (Nov 26, 2026): https://support.viabtc.com/hc/en-us/articles/14367481714191-Mining-Connection-Address-Information
- BTC mining setup: https://support.viabtc.com/hc/en-us/articles/7207401012879-BTC-Mining

**Documentation caveat:** the connection-address list labels two entries as SSL but renders their URI prefix as `stratum+tcp://`. Preserve the source's literal claim and flag protocol ambiguity; do not silently rewrite the scheme. The separate BTC setup guide documents the global host on ports 3333 and 443.

## AntPool BTC

AntPool's public BTC/BCH tutorial publishes one shared hostname with three ports:

- `ss.antpool.com:3333`
- `ss.antpool.com:443`
- `ss.antpool.com:25`

Source: https://antpoolsupport-hc.zendesk.com/hc/en-us/articles/5984340865177-BTC-BCH-Mining-Tutorial

The cited public tutorial does not provide region-specific hostnames. Keep the provider's shared endpoint classification; do not manufacture a region from DNS/GeoIP without separate evidence.

## NEXRA evidence handling

For each hostname, DNS resolution (A/AAAA/CNAME), TTL, resolver, RDAP holder, BGP origin ASN, CDN/anycast classification and observation timestamp remain separate evidence records. Provider region labels are routing/service claims, not proof of server placement or miner/customer location. Public endpoint documentation is not proof that a port is currently reachable or that a specific miner is connected.

No private worker APIs, credential attempts, broad port scans, subscriber identification, wallet-to-IP attribution, or outreach to Iranian organizations.
