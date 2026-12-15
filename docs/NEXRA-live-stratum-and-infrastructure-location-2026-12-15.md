# NEXRA live Stratum and infrastructure-location evidence

Observation window: 2026-12-15 20:03:32–20:03:39 UTC (GitHub Actions runner)
Workflow: https://github.com/hsalaki-eng/nexra-human-bridge/actions/runs/49634749779
Branch: research/pecpool-stratum-handshake-probe
Commit: 7deb99a7d9c2d347a4464ea4a2abc69dcd5e22c0
Artifact: nexra-public-btc-stratum-discovery (7-day retention)

## Scope and method

A single unauthenticated JSON-RPC `mining.subscribe` request was sent to each exact public endpoint/port listed below. No `mining.authorize`, `mining.submit`, credentials, account APIs, shares, wallet access, brute force, or broad port scanning were used. A valid JSON-RPC response with a non-null subscription result confirms a live Stratum V1-speaking service at the tested frontend at observation time. It does not prove a worker was submitting shares or identify any mining device.

## Confirmed Stratum V1 endpoints

All 21 endpoint/port tests returned a valid subscription response (21/21):

| Pool | Hostname | Port | Transport | Connected IP |
|---|---|---:|---|---|
| PECPool | btc-tls.pecpool.com | 443 | TLS 1.3 | 176.65.243.254 |
| PECPool | btc-as.pecpool.com | 443 | TCP | 176.65.243.251 |
| PECPool | btc-ir.pecpool.com | 443 | TCP | 176.65.243.252 |
| ViaBTC | btc.viabtc.io | 3333 | TCP | 172.65.24.253 |
| ViaBTC | btc.viabtc.io | 443 | TCP | 172.65.24.253 |
| ViaBTC | btc-ssl.viabtc.io | 551 | TLS 1.3 | 172.65.172.230 |
| AntPool | ss.antpool.com | 3333 | TCP | 172.65.195.40 |
| AntPool | ss.antpool.com | 443 | TCP | 172.65.195.40 |
| F2Pool | btc.f2pool.com | 1314 | TCP | 172.65.196.131 |
| F2Pool | btc-asia.f2pool.com | 3333 | TCP | 172.65.196.131 |
| Braiins | stratum.braiins.com | 3333 | TCP | 172.65.65.63 |
| Braiins | stratum.braiins.com | 443 | TCP | 172.65.65.63 |
| EMCD | gate.emcd.network | 3333 | TCP | 130.193.56.79 |
| EMCD | eu.emcd.network | 13339 | TLS 1.3 | 172.65.193.243 |
| Luxor | btc.global.luxor.tech | 700 | TCP | 34.117.46.215 |
| OCEAN | mine.ocean.xyz | 3334 | TCP | 20.157.66.196 |
| TrustPool | btc.trustpool.cc | 3333 | TCP | 109.73.195.243 |
| Kryptex | btc.kryptex.network | 7014 | TCP | 142.132.135.164 |
| SpiderPool | btc-as.spiderpool.com | 3333 | TCP | 202.170.88.6 |
| CloverPool | us.ss.cloverpool.com | 3333 | TCP | 172.65.255.162 |
| CloverPool | eu.ss.cloverpool.com | 3333 | TCP | 172.65.255.162 |

## IP geolocation and network attribution

The following are GeoIP estimates for selected directly observed endpoint IPs, not verified physical server addresses. They locate the endpoint's network registration/egress estimate, never a miner or customer.

| Connected IP | Pool endpoint | GeoIP estimate | ASN / network | Network type |
|---|---|---|---|---|
| 130.193.56.79 | EMCD gate | Moscow, Russia | AS200350 Yandex.Cloud LLC | Cloud/hosting |
| 79.141.78.18 | EMCD DNS RRset | Novosibirsk, Russia | AS61976 JSC Selectel | Hosting |
| 185.161.64.44 | EMCD DNS RRset | Moscow, Russia | AS50340 JSC Selectel | Hosting |
| 91.210.170.31 | EMCD DNS RRset | Saint Petersburg, Russia | AS9123 JSC TimeWeb | Hosting |
| 2.59.81.70 | EMCD DNS RRset | Moscow, Russia | AS44677 MTS PJSC | ASN classification requires more detail |
| 202.170.88.6 | SpiderPool Asia | Hong Kong | AS136907 Huawei International Pte. Ltd. | ASN country HK |

The EMCD `gate.emcd.network` DNS RRset contained 12 addresses across five ASNs in the earlier RIPE/RDAP mapping: Selectel (AS61976, AS50340), TimeWeb (AS9123), Yandex.Cloud (AS200350), and MTS (AS44677). This is evidence of a multi-provider public frontend/hosting footprint. It does not prove all 12 IPs independently run Stratum or that any mining hardware is physically in those cities.

## Frontend versus origin caution

The tested IPs in 172.65.0.0/16 resolve to Cloudflare address space for several providers (ViaBTC, AntPool, F2Pool, Braiins, EMCD EU, CloverPool). Treat these as edge/front-door addresses. Their GeoIP/ASN must not be interpreted as the pool backend's physical location. AWS Global Accelerator and CDN/anycast addresses have the same limitation.

## Location conclusions and evidence limits

1. Confirmed: 21 live Stratum V1 subscription endpoints across 11 pool brands at the observation timestamp.
2. Confirmed at coarse infrastructure level: PECPool's Iranian-designated endpoints resolve to 176.65.243.251–254, previously mapped to AsiaTech AS43754 and IR-ASIATECH-NET; the .254 TLS endpoint accepted Stratum over TLS 1.3. This locates an advertised service endpoint in an Iranian network allocation, not mining devices or customers.
3. Confirmed at coarse infrastructure level: EMCD's tested gate endpoint connected to a Yandex.Cloud IP GeoIP-estimated in Moscow; its DNS RRset spans Russian hosting/cloud networks and cities.
4. Confirmed at coarse infrastructure level: SpiderPool Asia endpoint connected to a Hong Kong ASN/IP GeoIP estimate.
5. The remaining major pool frontends in this run were Cloudflare edges or cloud-hosted endpoints. Additional origin-side location cannot be inferred from those edge IPs.
6. No evidence in this run identifies a miner in Varamin, Tehran Province, Iran, or any other end-user location. Set `mining_device_location=unknown` and `vpn_or_proxy_exit_location=unknown` absent independent consented telemetry. A pool endpoint, VPN exit, public IP, payout transaction, or ASN is not a device locator.

## Suggested evidence schema

Store each observation with:
- `pool_name`, `hostname`, `port`, `transport`, `connected_ip`
- `protocol_detection=stratum_v1_subscribe_reply`
- `observed_at`, `probe_method`, `source_workflow`, `artifact_id`
- `asn`, `rdap_holder`, `geoip_estimate`, `network_type`
- `evidence_scope=pool_infrastructure`
- `mining_device_location=unknown`
- `vpn_or_proxy_exit_location=unknown`
- `confidence`, `limitations`

Do not promote endpoint geolocation into a mining-device location. Future local attribution requires independent, lawful, consent-based device telemetry or other evidence that directly ties a mining device to a location.
