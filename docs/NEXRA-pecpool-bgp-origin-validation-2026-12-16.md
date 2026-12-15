# NEXRA — PECPool Iran endpoint BGP and registry validation

Observation: 2026-12-15 20:41:51–20:42:09 UTC  
Purpose: validate the network attribution of PECPool's advertised Iran Stratum frontend. This is infrastructure attribution only, not miner-device detection.

## Findings

### 1. Prefix and origin ASN

RIPEstat `network-info` queried for `176.65.243.252` returned:
- Prefix: `176.65.243.0/24`
- Origin ASN: `AS43754`

The same /24 is used by the previously tested PECPool regional frontends:
- `btc-as.pecpool.com` → `176.65.243.251`
- `btc-ir.pecpool.com` → `176.65.243.252`
- `btc-tls.pecpool.com` → `176.65.243.254`
- `btc.pecpool.cc` → `176.65.243.253`

Prior bounded unauthenticated Stratum V1 handshakes confirmed that these published endpoints accepted `mining.subscribe` at the recorded observation time. No authorization or share submission was attempted.

### 2. BGP looking-glass corroboration

RIPEstat `looking-glass` for `176.65.243.0/24` returned multiple route observations with origin `AS43754`. One route was observed by RIPE RIS peer `2.188.185.1`, with peer location reported as Tehran, IR, and AS path:

`49666 41689 43754`

Other RIS peers in the same response observed the same origin through international paths (including Europe, North America, Asia and other regions). These peer locations describe the route-observation vantage points, not the physical location of the advertised service or any miner.

This is useful independent BGP evidence that the prefix is originated by AS43754 and is visible through a Tehran-based route-observation peer. It does not prove a specific server rack, facility, or customer location.

### 3. RIR/RDAP allocation

RIPE RDAP for `176.65.243.252` returned:
- Range: `176.65.243.0–176.65.243.255`
- CIDR: `176.65.243.0/24`
- Registered name: `IR-ASIATECH-NET`
- Country field: `IR`
- Status: `active`
- Allocation type: `ASSIGNED PA`

The RDAP remarks identify Asiatech Data Transmission Co. and a Tehran postal address. This is registry/holder information; it is not proof that the endpoint hardware is physically at that registered address.

RIPEstat abuse-contact-finder returned the network abuse role address `abuse@asiatech.ir`. No contact was made and none is planned.

### 4. Data-quality and failed checks

- Certificate Transparency query to crt.sh failed with HTTP 404 in this fetch; no CT conclusion is drawn.
- RIPEstat country RIR-stats query with the attempted parameter returned HTTP 400; omitted from analysis.
- RIPEstat looking-glass includes multiple peer observations and timestamps. The route evidence is stronger than a standalone GeoIP result, but remains network-layer evidence.
- Previously observed GeoIP estimates of Tehran for PECPool endpoints remain coarse estimates and are not promoted to exact physical server locations.

## NEXRA classification

| Field | Value |
|---|---|
| subject_type | pool_frontend / network_prefix |
| hostname | btc-ir.pecpool.com |
| observed_ip | 176.65.243.252 |
| prefix | 176.65.243.0/24 |
| origin_asn | AS43754 |
| rdap_holder | IR-ASIATECH-NET |
| registry_country | IR |
| BGP_vantage | Tehran peer observed; international RIS peers also present |
| evidence_scope | pool_infrastructure |
| infrastructure_geo | Iran / Tehran-associated network registration and route evidence; coarse only |
| mining_device_location | unknown |
| vpn_or_proxy_exit_location | unknown |
| confidence | high for prefix/origin/holder attribution; medium for coarse Iran network association; none for miner-device location |

## Sources

- RIPEstat network-info: https://stat.ripe.net/data/network-info/data.json?resource=176.65.243.252
- RIPEstat looking-glass: https://stat.ripe.net/data/looking-glass/data.json?resource=176.65.243.0/24
- RIPEstat abuse-contact-finder: https://stat.ripe.net/data/abuse-contact-finder/data.json?resource=176.65.243.252
- RIPE RDAP: https://rdap.db.ripe.net/ip/176.65.243.252
- Prior protocol evidence and run: https://github.com/hsalaki-eng/nexra-human-bridge/actions/runs/49634749779

## Conclusion

The PECPool Iran-designated Stratum endpoint is hosted on a prefix registered as IR-ASIATECH-NET and originated by AS43754. RIPE's BGP looking-glass also showed the route at a Tehran-based peer. This is now corroborated network-infrastructure evidence, not merely a GeoIP city label.

It still does not identify a miner, a subscriber, a VPN origin, or the physical location of mining hardware. Keep `mining_device_location=unknown` until direct owner-authorized or otherwise consented device/site telemetry exists.
