# NEXRA Mining Radar — Pool-Origin Geolocation Evidence Review
Date: 2026-12-18
Scope: public technical sources relevant to detecting active Bitcoin hashrate originating in Varamin and nearby districts.

## Result
No public source found in this review exposes individual miner IPs, worker identities, or live worker geolocation for Varamin. Public pool endpoints and public coinbase addresses do not provide miner-origin locations.

A technically valid source class does exist: participating mining pools can aggregate the geolocation of hasher source IPs (not pool-server IPs) and report regional hashrate. Cambridge CCAF documents this method. Its methodology says pool operators derive geolocation from the IPs of hashers connecting to pool servers, aggregate the results on the pool side, and share country/region average hashrate. CCAF says it does not receive raw IP addresses. It also says province-level data is optional and its published regional breakdowns have historically been available for China and the US, not all countries. Latest method page reports three pool contributors for the latest period and sample coverage around 32–38% of network hashrate.
Sources:
- https://ccaf.io/cbnsi/cbeci/mining_map/methodology
- https://ccaf.io/cbeci/api/docs/contribute/

## Implications for NEXRA
1. The decisive evidence needed for this target is source-IP-derived hashrate aggregation from a pool operator, or authorized network telemetry from the relevant network owner.
2. Public API documentation for EMCD and Braiins confirms worker/hashrate endpoints are authenticated and account-scoped; these are not public discovery feeds.
   - https://emcd.io/pool/api/
   - https://academy.braiins.com/braiins-pool/monitoring
3. The public sMaSheD project catalogs/probes pool-server endpoints and explains how an organization can correlate pool destinations with its own NetFlow. It does not magically reveal remote miner source IPs. Its useful application is on an authorized network where source/destination flow records exist.
   - https://github.com/kvetak/sMaSheD
4. Cambridge mining map visualisation search result shows Jan 2022 and historical country/region views; it is not a live 2026 district-level locator.
   - https://ccaf.io/cbnsi/cbeci/mining_map
5. CCAF explicitly warns VPN/proxy use can distort country/province estimates. A geolocated source IP is an indicator, not proof of physical hardware location.

## Current conclusion
Status: NO VERIFIED LIVE MINER DISCOVERED IN VARamin / target districts from public evidence in this review.
Confidence: high that public pool endpoints, public block tags, and public coinbase pool addresses alone are insufficient for device-level or district-level attribution.
Next viable evidence gate: obtain a pool-published regional aggregate covering Iran/provinces, or analyze source-IP NetFlow / ASIC management telemetry from an owner-authorized network. Do not treat pool destination IPs, VPN egress IPs, or coinbase payout flows as miner locations.
