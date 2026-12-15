# NEXRA geographic identification strategy: mining-device evidence vs infrastructure evidence

Status: research design, 2026-12-15
Branch: research/pecpool-stratum-handshake-probe
Scope: public infrastructure evidence and voluntary/authorized telemetry only.

## 1. Core distinction

A mining ASIC normally maintains a long-lived outbound TCP/TLS session to a pool's Stratum endpoint. The pool can observe the network source address of that session and the worker/account context. A third-party observer probing the pool endpoint sees the pool server, not the miners connected to it.

The following are different objects and must never be collapsed into one location:
- `mining_device_location`: physical location of the ASIC or mining rig.
- `subscriber_access_egress`: public address observed by the pool after ISP NAT/CGNAT.
- `vpn_or_proxy_exit_location`: public egress of a tunnel or proxy, if identified.
- `pool_frontend_location`: CDN, anycast, load-balancer, or Stratum frontend.
- `pool_origin_or_hosting_location`: backend/hosting network, only when independently evidenced.

A live `mining.subscribe` response proves a Stratum service is available. It does not reveal the service's connected clients. Public DNS, BGP, RDAP, GeoIP, TLS, and traceroute describe infrastructure and paths, not customer devices.

## 2. Why a continuously connected miner is not publicly locatable

- The pool sees the source IP of each client connection, but that telemetry is generally private to the pool operator and/or account owner.
- With CGNAT, many subscribers share one public IPv4 address. A public observer cannot map that address to a household or exact street.
- With VPN/proxy, the pool sees the exit address. The physical miner can be elsewhere.
- With a CDN, anycast, or cloud edge, the address returned to a probe may identify only the edge node.
- A worker name, wallet address, payout transaction, or hashrate is not a reliable physical locator.
- A regional latency measurement can constrain a network path only weakly; it cannot establish that a device is inside that region.

Therefore, the fact that devices must communicate continuously does not imply that their client-side connection records are public.

## 3. Evidence collection lanes

### Lane A — Public pool infrastructure (high confidence for endpoint, zero direct confidence for device)
1. Maintain a curated list of official pool Stratum hostnames and ports.
2. Resolve A/AAAA/CNAME records with timestamp and resolver provenance.
3. For exact published endpoints only, perform one bounded protocol handshake (`mining.subscribe`) and record response type, TLS version, certificate fingerprint, and connected IP.
4. Attribute connected IPs using BGP origin ASN, RDAP allocation, RIR data, reverse DNS, and multiple GeoIP vendors where available.
5. Detect Cloudflare, AWS Global Accelerator, CDN, anycast, and shared hosting. Label such addresses as frontdoors; do not infer origin city.
6. Reconcile pool operator documentation with observed DNS and protocol results.

### Lane B — Public network geography (moderate confidence for network footprint, not device)
1. Track Iranian ISP ASN and prefix inventories with source timestamps.
2. Validate route origin and prefix visibility through RIPEstat, RouteViews, or other public BGP collectors.
3. Use RIPE Atlas or other distributed measurement platforms to measure reachability/latency to known pool endpoints from probes whose published metadata places them in target regions.
4. Store probe location as measurement vantage point only. Never relabel it as a miner location.
5. Use reverse DNS and public facility/provider records only as corroborating evidence.

### Lane C — Direct local-device evidence (the only dependable route to device-level geography)
1. Build an opt-in NEXRA sensor for a device owner, site owner, or authorized network administrator to run locally.
2. The sensor may report only explicitly consented device facts: device class/model, locally configured pool hostname, local timestamp, and coarse site location selected/confirmed by the owner.
3. Prefer a site-level geofence or named facility selected by the operator over collecting a household street address.
4. Hash or rotate device identifiers; do not collect passwords, wallet secrets, account tokens, IMSI/IMEI, private subscriber records, or packet payloads.
5. Keep raw local IP/MAC addresses on-device unless essential and separately consented. Upload minimal aggregates.
6. Require proof of control/authorization for every monitored network and provide a clear disable/delete control.

### Lane D — Pool-owner/account-owner integrations (high confidence for session egress, not necessarily device)
1. Offer a voluntary integration where a pool account owner exports their own worker/session history through official account APIs.
2. Capture observed source IP, timestamp, worker label, pool endpoint, and account-owner consent scope.
3. Classify source IP as residential/mobile/datacenter/VPN/proxy/Tor/unknown using reputable public datasets.
4. If the source is CGNAT or a tunnel exit, preserve location as unknown or exit-only. Do not attempt subscriber deanonymization.
5. Never ask for pool passwords or private keys; use scoped, revocable API credentials if the account owner chooses to connect them.

## 4. Target-area hypothesis handling

Target study areas: Varamin, Pishva, Qarchak, Pakdasht, Damavand, Pardis.

The proposition that substantial mining activity exists in these areas is a hypothesis, not a measured fact. Store it as a research hypothesis with:
- `hypothesis_area`
- `hypothesis_source`
- `hypothesis_created_at`
- `independent_evidence_count`
- `status = unverified | weakly_supported | corroborated | confirmed`

Do not seed the map with assumed miner counts. A regional ISP prefix, a pool endpoint in Tehran, or a VPN exit in Iran is not evidence that a miner is present in any target municipality.

## 5. Evidence model and confidence rules

Required fields:
- `observation_id`, `observed_at`, `valid_from`, `valid_until`
- `subject_type`: `pool_frontend | pool_origin | network_prefix | vpn_exit | miner_device | measurement_probe`
- `subject_id`, `hostname`, `ip`, `prefix`, `asn`, `rdap_holder`
- `geo_role`: `device | access_egress | tunnel_exit | frontend | origin | vantage_point | unknown`
- `geo_value`, `geo_precision`, `geo_source`, `source_timestamp`
- `evidence_method`, `source_uri`, `raw_artifact_hash`
- `consent_scope`, `authorization_basis`
- `confidence`, `limitations`, `review_status`

Rules:
- Device location can be `confirmed` only with direct owner-authorized device/site telemetry or equivalently strong independent evidence that explicitly ties the device to the site.
- IP GeoIP alone is never sufficient for device-level confirmation.
- ASN/prefix attribution is network-level evidence only.
- CDN/anycast IPs are frontend evidence only unless origin is separately established.
- Conflicting sources lower confidence; do not average contradictory city estimates into a false coordinate.
- No source means `unknown`, not a guessed municipality.

## 6. Safe operational limits

Allowed:
- Public DNS, BGP, RDAP, RIR, public GeoIP, certificate transparency, official pool documentation, bounded tests of exact published endpoints, public measurement-platform results, and opt-in owner-authorized telemetry.
- Low-rate, finite, repeatable checks with timestamps and provenance.

Out of scope:
- Broad scans of residential/mobile address ranges, mass probing of subscriber IPs, brute force, unauthorized access, traffic interception, VPN bypass, IP leak exploitation, private ISP subscriber mapping, IMSI/IMEI/CDR access, or attempts to identify people behind shared IPs.
- Contacting Iranian companies, operators, or government entities on the user's behalf.

## 7. Immediate implementation sequence

1. Add the separate geo-role fields and confidence constraints to the NEXRA data model.
2. Enrich existing 21 Stratum observations with frontend/origin distinctions and retain the current device location as unknown.
3. Build a small public-network geography collector for official pool endpoints, BGP/RDAP/DNS/TLS provenance, and target-region measurement vantage points.
4. Build a voluntary site-sensor specification and privacy-minimized payload.
5. Add a map layer selector: pool infrastructure / network footprint / measurement vantage points / consented miner sites. Never merge these layers into a single "miner map".
6. Only publish a target-area miner count when deduplicated, time-bounded, direct device-level observations support it.

## 8. Current evidence boundary

The 2026-12-15 NEXRA run established 21 valid Stratum V1 subscription endpoints across 11 pool brands. It established selected pool-frontdoor/network footprints. It did not establish the presence, count, or physical location of mining devices in Varamin, Pishva, Qarchak, Pakdasht, Damavand, or Pardis.

The next meaningful leap is not another endpoint handshake. It is an authorized source of client-session telemetry or voluntary local sensors, combined with public network-geography evidence. More AI agents can help validate and correlate available sources, but cannot manufacture visibility into private CGNAT/VPN client sessions.
