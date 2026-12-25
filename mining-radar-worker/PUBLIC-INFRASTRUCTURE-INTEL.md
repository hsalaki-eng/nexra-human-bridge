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


## BGP routing intelligence (RIPEstat)

The collector now enriches each public endpoint address with two additional RIPEstat datasets:

1. **Routing Status** — current RIS-observed routed prefix, first/last seen timestamps, origin ASN and RIS peer visibility.
2. **Routing History** — a bounded 365-day history query for the encompassing prefix, limited to 10 rows and at least 20 RIS peers; the collector stores a compact summary of origin ASNs, prefix counts, observation timelines, latest end time and peer visibility rather than retaining the full response.

The summaries are persisted in `radar_public_infrastructure_observations.bgp_metadata`. Existing rows are upgraded with an additive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, so this does not delete or rewrite historical records.

Primary documentation:
- RIPEstat Routing Status: https://stat.ripe.net/docs/data-api/api-endpoints/routing-status
- RIPEstat Routing History: https://m.stat.ripe.net/docs/data-api/api-endpoints/routing-history.html
- RIPEstat Data API overview: https://stat.ripe.net/docs/data-api/ripestat-data-api

A live sample for the ZeroPoint address `192.99.246.184` returned prefix `192.99.0.0/16`, origin AS16276, first seen in 2013, last seen at the 2026-12-15 08:00 UTC RIS collection, and visibility from 323/323 IPv4 RIS peers. This describes the public hosting network's BGP history, not the mining clients or their location.

## Public host-index API access decision

Censys Platform API search requires authenticated API access, and its free plan's documented endpoints are limited to asset lookups rather than global search. Shodan's free InternetDB supports IP lookups for open-port/service metadata, while its full host search API requires an API key and an eligible paid plan. NEXRA will not pretend unauthenticated open-web snippets are equivalent to a systematic index query. The architecture keeps provider adapters optional; only add authenticated Censys/Shodan integrations when an authorized API credential is explicitly configured in the deployment secret store. Never commit credentials or attempt to bypass plan limits.

References:
- Censys API access and plan capabilities: https://docs.censys.com/reference/get-started
- Censys global search endpoint: https://docs.censys.com/reference/v3-globaldata-search-query
- Shodan InternetDB: https://internetdb.shodan.io/docs
- Shodan API: https://developer.shodan.io/api

These sources index public internet-facing infrastructure; they do not identify subscribers behind NAT/CGNAT and cannot alone verify a local miner.


## Request deduplication and RIPEstat client identification

The collector now shares in-flight and completed enrichment requests within each hourly collection run:
- Repeated appearances of the same public IP reuse one network-info, RDAP and routing-status enrichment result.
- Different IPs announced under the same prefix reuse one 365-day routing-history request for that prefix.
- RIPEstat requests include the project identifier `sourceapp=nexra_mining_radar` for source identification.

This is an in-memory, per-run optimization; it does not cache results across hourly runs or suppress fresh hourly observations. The RIPEstat routing-history API documents the resource as a prefix/IP/ASN and describes `max_rows` as a soft limit, so the stored summary retains warnings and should not be interpreted as a complete route-event ledger. See the [official Routing History documentation](https://m.stat.ripe.net/docs/data-api/api-endpoints/routing-history.html) and [RIPEstat Data API overview](https://stat.ripe.net/docs/data-api/ripestat-data-api).


## Infrastructure change-event engine

The collector now builds a normalized snapshot per documented pool hostname and compares it with the previous successful snapshot. It persists:
- `radar_public_infrastructure_snapshots`: latest normalized state per hostname.
- `radar_public_infrastructure_events`: baseline and subsequent change events with previous/current snapshots and changed field names.

Tracked fields include DNS A/AAAA/CNAME answer sets, public address roles (including CDN/proxy classification), routing prefixes, network-info ASNs, observed BGP origin ASNs and holder metadata. DNS TTL is deliberately excluded from the change fingerprint because TTL variation alone is not a meaningful infrastructure change and would create noisy alerts.

Event types:
- `baseline_created`: first observed state for a hostname; not an alert.
- `infrastructure_snapshot_changed`: at least one tracked field differs from the previous snapshot.

The event scope is constrained to `public_pool_infrastructure`. These events describe changes to documented pool infrastructure only; they do not imply local mining activity or reveal pool clients. A failed DNS/RIPEstat lookup must remain a data-quality failure, not be reinterpreted as a miner or a geographic event.

The change detector is covered by tests for initial baselines, identical snapshots, DNS answer changes and suppression of TTL-only noise.


## Authorized local telemetry ingestion

The research branch now includes an authorization-gated normalizer in `src/authorized-telemetry-ingest.js` and database tables:

- `radar_authorized_telemetry_sources` — source type, operator label, authorization reference, explicit verified/enabled flags.
- `radar_authorized_flow_evidence` — normalized flow metadata, classifier evidence, time-aligned pseudonymous subscriber/device references, candidate classification and score.
- `radar_authorized_locations` — private, authorization-verified location references with county and coordinates; a flow cannot be stored as `verified_local_miner` unless its location reference is registered, verified, in-scope, and matches its location authorization reference.

The persistence function refuses any source not already registered with matching verified authorization. It stores flow metadata only; packet payloads are not stored. Rows expire after 30 days and are purged during collector runs.

A flow can become a candidate only with repeated sessions plus either a verified mining-protocol sequence or a high-confidence classifier. A verified local result additionally requires time-aligned subscriber mapping, device mapping with a location reference, and independent endpoint evidence. Port numbers, ASN, RDAP, GeoIP and pool-server IPs are not protocol evidence.

The current cloud collector does not receive telemetry from the target counties. This ingestion path is prepared for an owner-operated router/exporter or an ISP that explicitly authorizes and supplies NetFlow/IPFIX plus NAT/DHCP/RADIUS mapping. It does not create that access by itself.


### HTTP ingestion gateway

A dedicated Node HTTP gateway is included at `src/telemetry-gateway.js` and starts with `npm run start:telemetry`. It accepts only `POST /v1/telemetry/flows` with a per-source bearer token, a registered source ID, and a batch of 1–1000 normalized flow records. It applies a 1 MB body limit and per-source rate limit. Health is exposed at `GET /health`.

The database stores only a SHA-256 hash of each source token (`ingest_token_hash`); the plaintext token is never stored. The gateway compares tokens using a constant-time comparison, verifies the source is enabled and authorization-verified, then persists normalized evidence in a transaction. The gateway has been staged as a separate Railway service, but it has not been deployed and has no active ingest endpoint yet.

After a network owner has granted and documented authorization, an administrator must register that exact source in `radar_authorized_telemetry_sources` with `authorization_verified = TRUE`, `enabled = TRUE`, and the SHA-256 token hash. Do not mark a source verified or enable it until the authorization record has been checked. The router/exporter then sends flow batches to the gateway over HTTPS with `Authorization: Bearer <token>`. No ISP credentials, subscriber records, or device identifiers should be sent through chat.


Example source onboarding (execute only after the network owner has granted and documented access):

```sql
INSERT INTO radar_authorized_telemetry_sources
  (source_id, source_type, operator_label, authorization_reference,
   ingest_token_hash, authorization_verified, enabled)
VALUES
  ('router-east-01', 'ipfix', 'Network owner label', 'APPROVAL-REFERENCE',
   'SHA256_HASH_OF_RANDOM_TOKEN', TRUE, TRUE);
```

Generate a high-entropy token locally with Node.js `crypto.randomBytes(32).toString("base64url")`, calculate its SHA-256 hash locally, and store only the hash in the database. Keep the plaintext token in the router/exporter's secret store; never put it in chat, source control, or ordinary logs. Disable the source and rotate its token if authorization expires or is revoked.


### Normalized flow batch contract

The gateway expects JSON produced by an authorized exporter/classifier, not raw packet captures. Each flow record includes stable `flowId`, observed start/end timestamps, client/destination IPs, transport, destination port, protocol signature and classifier confidence, repeated-session count, and optional accepted-share/endpoint corroboration. Subscriber and device mappings must be verified and time-aligned with the flow. A verified device mapping also carries a registered `locationRef` and its separate location-authorization reference.

The gateway does not infer a Stratum session from a port number. A producer may set `protocolSequenceVerified` only when its classifier has actually observed the required protocol sequence. For encrypted sessions, a port/TLS flow alone remains insufficient; an authorized endpoint or pool-side corroboration is needed.

No packet payload, username, wallet address, subscriber name, or street address is part of the ingestion contract. Subscriber and device references are pseudonymous hashes. Exact coordinates are stored only in the private authorized location registry and are not returned by the public read API.


### NetFlow feature extraction (research implementation)

`src/mining-flow-features.js` now extracts bidirectional session features from authorized unidirectional NetFlow/IPFIX records: flow duration, directional bytes/packets, byte ratios, mean packet sizes, packet rates, inter-flow timing median and interval variability. It does not inspect packet payloads and explicitly labels output as feature extraction only, not a miner verdict. It is a reusable feature layer for a later validated one-class Stratum classifier; it is not itself a trained XMR-Ray model and must not be presented as one.

The feature selection is informed by the peer-reviewed XMR-Ray research, which demonstrates that Stratum-specific statistical regularities can be reconstructed from NetFlow metadata even under encryption/proxying. Its reported experimental detection rates are paper-specific and must not be assumed for NEXRA or for the Varamin region. NEXRA must collect representative, authorized labelled mining and benign traffic before calibrating thresholds or publishing accuracy claims.
