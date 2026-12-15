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


## Live DNS recheck — 2026-12-15 19:16 UTC

Resolver-backed DNS Inspector observations (A/AAAA/CNAME; these are DNS answers, not port-reachability tests):

| Hostname | A / AAAA | CNAME / interpretation |
|---|---|---|
| `btc.viabtc.io` | A `172.65.24.253`; no AAAA returned | CNAME `2cddb48050f840aba73f826849829d84.pacloudflare.com`; Cloudflare front door |
| `ss.antpool.com` | A `172.65.175.9`; AAAA `2606:4700:90:0:da97:3578:3919:3771` | CNAME `ap-eu.apvipabc.com.cdn.cloudflare.net`; Cloudflare edge |
 
No NS/SOA answers were returned by this resolver for these names; that is a resolver observation, not evidence that the DNS zones lack authoritative records.

## Cross-provider regional DNS observations — 2026-12-15 19:16 UTC

| Provider endpoint | A records | CNAME | Evidence interpretation |
|---|---|---|---|
| Kryptex EU `btc-eu.kryptex.network` | `142.132.135.164`, `57.129.64.37` | none returned in this lookup | Two hosting-network addresses; region label does not prove customer/miner geography |
| Kryptex Singapore `btc-sg.kryptex.network` | `57.129.64.37`, `142.132.135.164` | `btc.kryptex.network` | Shared global address set in this observation |
| Kryptex Hong Kong `btc-hk.kryptex.network` | `154.81.14.114`, `47.238.135.69` | `edge-hk.kryptex.network` | Region-specific edge alias; two A records |
| Kryptex Russia `btc-ru.kryptex.network` | `158.255.5.205`, `5.180.174.162`, `158.255.5.154` | `edge-ru.kryptex.network` | Region-specific edge alias; three A records |
| SpiderPool EU `btc-eu.spiderpool.com` | `52.28.105.80`, `3.64.120.210`, `63.181.206.8` | AWS ELB `eu-central-1` | AWS regional load-balancer front end |
| SpiderPool US `btc-us.spiderpool.com` | `54.241.30.190`, `50.18.58.32` | AWS ELB `us-west-1` | AWS regional load-balancer front end |
| SpiderPool Africa `btc-af.spiderpool.com` | no A/AAAA returned | AWS ELB `af-south-1` | CNAME exists but this resolver returned no address records |
| CloverPool EU `eu.ss.cloverpool.com` | `172.65.255.162` | none returned | Cloudflare-range address; not origin attribution |
| CloverPool SG `sg.ss.cloverpool.com` | `172.65.255.162` | none returned | Same edge address as EU in this observation |
| SECPOOL RU `ru.secpool.com`, `ru2.secpool.com` | `165.154.215.213`, `165.154.215.49` | none returned | Shared A set for both published hostnames |
| PECPool alternate `btc.pecpool.cc` | `176.65.243.253` | none returned | Matches previously observed AsiaTech AS43754 / Iran-registered prefix evidence |

### Limited IP intelligence enrichment

Three lookups returned basic location and ASN data before the IPGeolocation developer allowance was exhausted:

- `154.81.14.114`: UCloud Information Technology (HK) Limited, AS135377; GeoIP estimate Hong Kong.
- `63.181.206.8`: Amazon.com, Inc., AS16509; GeoIP estimate Frankfurt, Germany.
- `50.18.58.32`: Amazon.com, Inc., AS16509; GeoIP estimate San Jose, United States.

These observations are consistent with provider edge/hosting infrastructure, not proof of physical Stratum process placement. The tool did not provide security or detailed network fields under the current developer allowance. Other IPs in the batch were not enriched; no inference is made for them.

### Data-quality and privacy guardrails

- Resolver output is timestamped but did not expose TTL or resolver identity; do not treat it as a complete authoritative DNS trace.
- A missing A/AAAA answer alongside a CNAME can reflect resolver behavior, transient state or DNS response handling; retain the raw status.
- Cloudflare and AWS ELB addresses are front doors. Do not assign their GeoIP locations to the pool origin or mining devices.
- Provider region labels describe the intended service endpoint, not the physical location of a miner.
- Keep `pool_infrastructure_location`, `tunnel_or_proxy_exit_location`, and `mining_device_location` separate; set device location to `unknown` absent lawful independent evidence.


## Additional live DNS recheck — 2026-12-15 19:16:56 UTC

| Hostname | A | AAAA | CNAME | Interpretation |
|---|---|---|---|---|
| `btc.f2pool.com` | `172.65.196.131` | `2606:4700:90:0:dfdc:ec63:837f:96af` | `btc.sr.f2pool.com` | Cloudflare edge |
| `btc-asia.f2pool.com` | `172.65.196.131` | same as global | `btc.sr.f2pool.com` | Same edge/alias as global in this observation |
| `btc-euro.f2pool.com` | `172.65.196.131` | same as global | `btc.sr.f2pool.com` | Same edge/alias as global in this observation |
| `btc-na.f2pool.com` | `172.65.196.131` | same as global | `btc.sr.f2pool.com` | Same edge/alias as global in this observation |
| `btc-africa.f2pool.com` | `172.65.196.131` | same as global | `btc.sr.f2pool.com` | Same edge/alias as global in this observation |
| `btc-latin.f2pool.com` | `172.65.196.131` | same as global | `btc.f2pool.com` | Same edge/alias as global in this observation |
| `btcssl.f2pool.com` | `172.65.194.186` | `2606:4700:90:0:353e:fe49:316a:738e` | `btcssl.f2pool.com.cdn.cloudflare.net` | Cloudflare edge |
| `btc.global.luxor.tech` | `34.117.46.215` | none returned | none returned | Public A answer; hosting/origin attribution not established in this lookup |
| `btc-tls.global.luxor.tech` | `34.36.110.93` | none returned | none returned | Public A answer; hosting/origin attribution not established in this lookup |
| `mine.ocean.xyz` | `20.157.66.196` | none returned | none returned | Public A answer; previous network evidence associates address with Microsoft hosting ASN, not miner location |

F2Pool's regional BTC hostnames all converged on the same Cloudflare A/AAAA and canonical alias in this resolver snapshot. This does **not** prove that the pool has a single backend or that regional routing is absent; Cloudflare edge routing can conceal origin and region selection. No TTL was exposed.

DNS Inspector returned no NS answers and SOA lookup errors for these names. These resolver-level results are retained as observations only, not as evidence of absent authoritative DNS records.
