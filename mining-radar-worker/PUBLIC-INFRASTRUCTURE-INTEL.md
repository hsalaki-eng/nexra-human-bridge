# NEXRA Public Infrastructure Intel (research branch)

This isolated module is the first technical building block for the network-intelligence track.

## What it does
- Resolves explicitly documented mining-pool hostnames through public DNS-over-HTTPS.
- Enriches public A/AAAA addresses with RIPEstat network information and RDAP registration data.
- Records observation time, DNS TTL, source URL, role and provenance.
- Labels these results as `public_pool_infrastructure`, never as miner IPs.

## What it deliberately does not do
- No internet-wide scanning, port probing or exploitation.
- No attempts to identify clients behind a pool endpoint.
- No inference that an ASN/RDAP country or hosting location is the location of a miner.
- No private-network access or collection of subscriber identifiers.

## Current seed
`pool.rabidmining.com` is included because the existing NEXRA worker already consumes its public pool summary API. It is a verified pool/API hostname in the project code, not a discovered local miner.

## Next integration steps
1. Add a dedicated database table for infrastructure observations, keeping it separate from miner candidates.
2. Run the module in a staging collector job and validate DNS/RDAP/RIPEstat responses.
3. Add a dashboard layer titled “Public Mining Infrastructure” with ASN, prefix, DNS, observation time and evidence links.
4. Only add a “Miner Candidate” when authorized network-flow or endpoint telemetry supports that classification.


## First public-DNS / routing validation (2026-12-15)
The seed hostname `pool.rabidmining.com` resolved to `158.220.102.184` (A record; TTL 374 seconds in the observed answer). No AAAA answer was returned in that lookup.

Independent enrichment:
- RIPEstat network-info: prefix `158.220.96.0/20`, announcing ASN `51167`.
- RIPEstat ASN overview: holder `CONTABO Contabo GmbH`.
- RDAP: registered range `158.220.96.0 - 158.220.111.255`, country code `DE`, organization `Contabo GmbH`.

Interpretation: this is a public pool/API host on a Contabo-announced network. The country code and hosting provider describe network registration/hosting context only. They do not prove the physical server location, and they provide no information about where miners connecting to the pool are located.


## Expanded seed inventory (research branch)

The DNS inventory now includes 12 operator-documented hostnames across seven providers:
- Rabid Mining: `pool.rabidmining.com` (public pool API).
- ZeroPoint Labs: `stratum.zeropointpool.com`.
- EMCD: `eu.emcd.network`, `us.emcd.network`.
- Litecoinpool: `eu.litecoinpool.org`, `us.litecoinpool.org`.
- Luxor: `btc-tls.global.luxor.tech`, `ltc.global.luxor.tech`.
- Nanopool: `xmr-eu1.nanopool.org`, `xmr-us-east1.nanopool.org`.
- f2pool: `btc.f2pool.com`, `etc.f2pool.com`.

Each hostname is included because the corresponding operator's own public documentation identifies it as a pool/API or Stratum connection endpoint. These are seed sources for DNS, ASN/prefix and RDAP enrichment—not observed client IPs, not evidence that a miner exists in the six-county target area, and not a geographic attribution.

Primary operator documentation:
- ZeroPoint Labs network: https://zeropointpool.com/network/
- EMCD ETC connection guide: https://help.emcd.io/en/articles/16624296-how-to-connect-to-the-emcd-pool-and-start-mining-ethereum-classic-etc
- Litecoinpool help: https://www.litecoinpool.org/help
- Luxor getting started: https://docs.luxor.tech/platform/mining/getting-started
- Nanopool Monero connection page: https://xmr.nanopool.org/
- f2pool mining support: https://f2pool.io/mining/support/

The inventory is intentionally representative rather than exhaustive. Regional aliases and backup endpoints can be added after independent source verification. DNS answers are time-dependent and must be treated as observations with TTL and timestamp, not permanent host-to-IP mappings.


## Live DNS spot-check and proxy classification (2026-12-15)

A public Google DNS-over-HTTPS A-record spot-check returned successful answers for all 10 checked hostnames. Examples from that observation:
- `pool.rabidmining.com` → `158.220.102.184` (TTL 900 seconds in this later lookup; DNS TTL is time-varying).
- `stratum.zeropointpool.com` → `192.99.246.184` (TTL 300).
- `eu.emcd.network` and `us.emcd.network` returned CNAME chains through `*.pacloudflare.com`, ending at Cloudflare edge addresses `172.65.193.243` and `172.65.170.54`.
- `eu.litecoinpool.org` returned four A records; `xmr-eu1.nanopool.org` returned multiple A records.

This confirms why DNS answers must be role-labelled: a Cloudflare edge address is an intermediary/front door, not a verified origin server. The collector now marks addresses reached through recognized proxy/CDN CNAME aliases as `cdn_or_proxy_edge`; other DNS addresses remain `pool_endpoint_address_unverified`. Neither role implies a miner/client IP. The database persists this distinction in `address_role`.

The DNS snapshot is point-in-time evidence only. No port scans were performed, and no origin IP was inferred from CDN records.


## Representative routing enrichment (2026-12-15)

A five-address sample was enriched through RIPEstat network-info and ASN overview:
| DNS address | Announced prefix | ASN | Registered/announced holder |
|---|---|---:|---|
| `192.99.246.184` (ZeroPoint) | `192.99.0.0/16` | AS16276 | OVH SAS |
| `172.65.193.243` (EMCD Cloudflare alias) | `172.65.192.0/20` | AS13335 | Cloudflare, Inc. |
| `149.210.234.234` (Litecoinpool EU) | `149.210.128.0/17` | AS20857 | TransIP / Signet B.V. |
| `34.36.110.93` (Luxor Bitcoin TLS) | `34.32.0.0/11` | AS396982 | Google Cloud Platform |
| `54.37.137.114` (Nanopool EU) | `54.37.0.0/16` | AS16276 | OVH SAS |

The two f2pool endpoints were also DNS-checked: `btc.f2pool.com` and `etc.f2pool.com` both resolve through Cloudflare CNAME chains, with edge answers `172.65.196.131` and `172.65.254.95`. This is another confirmed case where the visible DNS address is a proxy edge, not an origin server.

RDAP lookups for several sample addresses timed out during this spot-check; their RDAP enrichment remains pending and is not inferred from the ASN. Network registration/ASN ownership is not a physical geolocation claim.


## Public index screening and false-positive controls (2026-12-15)

Public Censys search results containing the word `Stratum` included NTP time-header fields (for example, Stratum 3/11), not cryptocurrency mining protocol evidence. Those records are rejected as mining evidence. A Shodan public host record tagged `cryptocurrency` exposed Bitcoin/Monero/Dogecoin node services and TCP/3333, but did not expose a verified Stratum mining handshake; it is therefore not a miner candidate. An Iran-located Shodan result inspected in this pass was in Shiraz, outside NEXRA's six-county scope, and showed only ordinary web services. No local miner candidate was established from these public-index checks.

The Censys host dataset is an index of internet-facing hosts/services, not a source of subscriber identity or reliable physical location. Public index matches must be checked at the service/banner level; a port number, a broad `cryptocurrency` tag, or the word `Stratum` alone is insufficient.

## Miner-candidate scoring contract

The separate `src/miner-candidate-scoring.js` module scores only authorized network/endpoint telemetry. Current evidence weights:
- 40 points: directly observed mining-protocol method sequence.
- 30 points: flow classifier confidence at least 0.90 (e.g. a validated Stratum traffic classifier).
- 15 points: repeated sessions.
- 10 points: destination independently matches a documented pool endpoint.
- 20 points: accepted-share evidence.
- 15 points: corroborating endpoint telemetry.
- Maximum score: 100. A candidate requires at least 70 points, protocol-level evidence (direct sequence or high-confidence classifier), and repeated sessions.

**A score never establishes a physical location.** The status `verified_local_miner` is emitted only when the evidence also contains authorized, time-aligned subscriber attribution, device mapping, and independent endpoint evidence. Pool/proxy endpoints are explicitly excluded. Open ports, ASN, RDAP country, and geographic IP databases are not scoring inputs.

Automated tests cover port-only false positives, pool/proxy exclusion, candidate thresholds, and the extra requirements for local verification.
