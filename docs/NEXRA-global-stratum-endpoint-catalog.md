# NEXRA Mining Radar — Global Stratum Endpoint Discovery (BTC)

Observation date: 2026-12-15 UTC

## Purpose

This document adds provider-documented public Bitcoin Stratum endpoints to the passive infrastructure-discovery candidate set. It is an endpoint inventory, not a miner-location dataset. Provider region labels are recorded as claims made by the provider and must not be interpreted as physical server placement or customer/miner geography.

## Newly documented candidates

| Provider | Region label | Hostname | Port / protocol | Evidence |
|---|---|---|---|---|
| Kryptex | Global | `btc.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | Europe | `btc-eu.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | North America | `btc-us.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | South America | `btc-br.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | Singapore | `btc-sg.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | China (Hong Kong) | `btc-hk.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | Russia | `btc-ru.kryptex.network` | TCP 7014 | Official BTC pool page |
| Kryptex | Middle East | `btc-ae.kryptex.network` | TCP 7014 | Official BTC pool page |
| SpiderPool | North America | `btc-us.spiderpool.com` | TCP 2309; TLS 2310; documented backups 3333, 1800, 443 / TLS 2311 | Official support article |
| SpiderPool | Asia | `btc-as.spiderpool.com` | TCP 2309; TLS 2310; documented backups 3333, 1800, 443 / TLS 2311 | Official support article |
| SpiderPool | South America | `btc-sa.spiderpool.com` | TCP 2309; TLS 2310; documented backups 3333, 1800, 443 / TLS 2311 | Official Russian-language support article |
| SpiderPool | Europe | `btc-eu.spiderpool.com` | TCP 2309; TLS 2310; documented backups 3333, 1800, 443 / TLS 2311 | Official support article |
| SpiderPool | Africa | `btc-af.spiderpool.com` | TCP 2309; TLS 2310; documented backups 3333, 1800, 443 / TLS 2311 | Official support article |

### SpiderPool source discrepancy

The English support article lists South America with `btc-as.spiderpool.com`, duplicating the Asia hostname. The official Russian-language guide instead lists `btc-sa.spiderpool.com` for South America. The provider's live BTC tutorial currently displays four regions (North America, Asia, Europe, plus a duplicated Europe panel) and does not resolve the discrepancy. Keep both source claims with their language/source provenance; treat `btc-sa` as a documented candidate, not as independently verified live routing.

## Primary sources

- Kryptex BTC pool page: https://pool.kryptex.com/btc
- Kryptex BTC setup guide (published 2026-10-11): https://pool.kryptex.com/en/articles/btc-mining-en
- SpiderPool English Bitcoin mining setup: https://support.spiderpool.com/bitcoin-mining
- SpiderPool Russian-language BTC guide: https://support.spiderpool.com/russkii/rukovodstvo-po-mainingu-btc
- SpiderPool live BTC tutorial: https://www.spiderpool.com/coinDetail/btc

## Discovery and ingestion rules

1. Store each provider-published hostname, region label, port and protocol separately from DNS observations.
2. Resolve A, AAAA, CNAME and TTL using a named resolver; retain the raw response and observation timestamp.
3. Enrich resolved IPs with RDAP, BGP origin ASN and PTR. Record the data source and timestamp for each enrichment.
4. Classify CDN, reverse-proxy, anycast and global-accelerator front doors separately from origin infrastructure. Do not assign edge IP geolocation to the pool backend.
5. Re-resolve periodically; DNS answers and endpoint inventories are mutable.
6. Do not run unauthorized Stratum authorization attempts, brute force, broad port scans or subscriber/device tracking. A DNS answer or open TCP port alone does not establish a running mining service.
7. Do not infer miner presence or location from a pool endpoint, its provider region label, its ASN, or an exchange/payout transaction.
8. No outreach to companies, operators or authorities inside Iran.

## NEXRA evidence classification

- `provider_documented_endpoint`: hostname and port published by the provider.
- `dns_observation`: timestamped DNS response and CNAME chain.
- `network_registration`: RDAP allocation and BGP origin ASN.
- `edge_front_door`: CDN/accelerator/proxy address; not treated as origin location.
- `service_reachability`: only from a separately authorized and policy-compliant measurement.
- `local_miner_detection`: requires independent, lawful, local evidence and cannot be triggered by endpoint or ASN metadata.

## Current limitations

This addition contains provider documentation only. DNS, RDAP and BGP observations for the new Kryptex and SpiderPool hostnames have not yet been collected in this document. It therefore makes no claims about their current IP addresses, hosting providers, origin ASNs, physical server locations, Iranian reachability or local miners.
