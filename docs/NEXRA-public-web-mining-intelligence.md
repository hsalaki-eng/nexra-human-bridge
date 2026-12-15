# NEXRA Public-Web Mining Intelligence

**Status:** independent research and engineering track. No outreach, correspondence, data request, or operational dependency on any company, ISP, operator, or government body inside Iran.

## Objective

Build a repeatable, evidence-led system that discovers public mining infrastructure and ranks observable mining-related assets in the target geography without claiming access to private subscriber telemetry.

## Workstreams

### 1. Provider-documented regional pool endpoints

Maintain a versioned catalog of pool hostnames, coin/protocol, documented ports, provider source, first/last seen timestamps, DNS answers, TTL, CNAME chain, BGP origin, RDAP metadata, and historical changes.

Initial provider-documented Iran-labelled leads:
- EMCD: `ir.emcd.io` and alternate `gate.emcd.io`; the provider's Persian public channel lists BTC and LTC/DOGE Stratum ports.
- PECPool: `btc-ir.pecpool.com` and alternate `btc.pecpool.cc`; provider documentation lists an Iran-designated BTC endpoint.

A provider's regional label is not proof of physical hosting location. A pool endpoint is never classified as a miner.

### 2. Publicly indexed exposed mining services

Use third-party internet-wide scan indexes (e.g. Censys/Shodan/FOFA/Netlas) as read-only data sources where access and terms permit. Query existing indexes; do not perform broad port scans or authentication attempts from NEXRA. Preserve each provider's observation timestamp, query provenance, banner/fingerprint, protocol, port, ASN, and location-confidence metadata.

Potential asset classes:
- Stratum-compatible public services (usually pool infrastructure, not miners).
- Publicly exposed miner management interfaces and device fingerprints (candidate device exposure only; do not log in).
- Public pool APIs and worker-stat pages.
- Publicly exposed proxy/relay services associated with mining.

### 3. Passive web and domain intelligence

Correlate:
- Certificate Transparency hostnames and certificate SANs.
- Public DNS and historical/passive DNS where legally accessible.
- Public code/configuration references to pool hostnames, wallet/worker patterns, and miner software.
- Malware and threat-intelligence feeds for miner binaries, configuration URLs, and C2 infrastructure.
- Public pool documentation and live read-only statistics APIs.

A domain or wallet mention is a lead, not proof of a physical miner.

### 4. Locality inference and scoring

Keep evidence classes separate:
- `pool_infrastructure`: documented pool endpoint or API.
- `public_mining_service`: publicly observed service with mining-protocol evidence.
- `exposed_miner_device_candidate`: public device-management fingerprint consistent with a miner; not proof it is mining.
- `geographic_candidate`: multiple independent, time-aligned public signals place the same asset in a coarse target area.
- `verified_local_miner`: unavailable from public web evidence alone unless independent endpoint evidence and a lawful, reliable location binding exist.

Do not infer a miner's location from a pool server's IP, a DNS resolver, an ASN registration address, a GeoIP point, or a provider's regional hostname. Carrier-grade NAT prevents reliable subscriber attribution from a pool-side public IP.

### 5. Evidence quality

Every observation must retain:
- exact source URL and source type;
- observation and source-publication timestamps;
- raw source snapshot or stable hash;
- parser/classifier version;
- evidence class and explicit limitations;
- corroborating and contradicting signals;
- expiry/refresh policy.

Do not turn absence of observations into zero mining activity. Do not combine pool hashrate, pool worker counts, public device exposure, and local miner counts into one metric.

## Current implementation boundary

The collector currently resolves a curated set of public pool hostnames and enriches DNS answers with RIPEstat BGP and RDAP data. The next engineering step is a separate public-host-intelligence adapter backed by licensed third-party scan-index APIs and passive datasets. It must remain disabled until a documented source and access method are configured.

## Sources used for the initial regional seeds

- EMCD Persian public channel: https://t.me/s/EMCDnewspersian?before=263
- PECPool announcement: https://pecpool.com/updates/17-new-bitcoin-pool-server-in-iran-powered-by-pecpool/
- PECPool support article: https://pecpool.com/fa/articles/96-%D8%AE%D8%B7%D8%A7%DB%8C-%D8%A7%D8%AA%D8%B5%D8%A7%D9%84-pool-%D8%AE%D8%B7%D8%A7%D9%87%D8%A7%DB%8C-%D8%B1%D8%A7%DB%8C%D8%AC-%D9%88-%D8%B1%D8%A7%D9%87-%D8%AD%D9%84-%D9%87%D8%A7/
- Censys platform overview: https://docs.censys.com/docs/the-censys-platform-under-800-words
- sMaSheD research implementation: https://github.com/kvetak/sMaSheD
- XMR-Ray network-metadata research: https://link.springer.com/article/10.1186/s13635-021-00126-1
