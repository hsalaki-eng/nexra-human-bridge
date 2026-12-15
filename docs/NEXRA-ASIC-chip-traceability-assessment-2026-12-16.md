# NEXRA — ASIC Chip Traceability and Miner Identification Assessment
Date: 2026-12-16
Branch: research/pecpool-stratum-handshake-probe
Status: research architecture; not deployed

## Executive finding

A Bitmain BM13xx ASIC exposes a chip-family identifier through its local chip-discovery protocol (for example BM1370 reports chip type bytes 13 70; BM1362 reports 13 62). This is a type identifier, not a globally unique serial number. The chip address is assigned during board initialization. Therefore, the observed CHIP_ID mechanism cannot independently track one physical die across sites or networks.

Physical traceability is possible only where a unique board/device identifier (serial, QR, manufacturing lot, or asset tag) has been recorded in a trusted inventory and later observed through an authorized inspection or owner-provided telemetry. A PCB family/part code (e.g. BHB family) identifies a board design/revision, not an individual board.

## Critical clarification: the ASIC chip itself is not an Internet endpoint

In a conventional Antminer architecture, the Ethernet/RJ45 interface and IP stack are on the control board. The control board obtains network configuration, communicates with the pool, and distributes work to the hashboards over internal board-level links. ASIC chips perform hashing; they do not each receive a public IP address or independently establish Internet sessions.

Evidence:
- BITMAIN S21 User Guide, server components/controller panel: Ethernet connector is part of the controller panel, separate from hashboards: https://assets-product.bitmain.com.cn/shop-product-s3/firmware/c17a60d7-51c8-41a3-8365-b7e5d1506caa/2025/04/10/14/S21%20User%20Guide-V1.2.5.pdf
- U.S. Customs ruling describing Antminer S9: one RJ45 Ethernet port on the controller board, hashboards populated with ASICs and connected to controller by ribbon cable; miner communicates with pool: https://www.customsmobile.com/rulings/docview?doc_id=HQ+H309938
- BITMAIN support: Antminers connect via Ethernet cable: https://support.bitmain.com/hc/en-us/articles/360001836994-Do-s-and-Don-ts-of-a-New-ANTMINER
- Technical control-board description: network and pool connection are handled by control board, which communicates with hashboards: https://pcpraha.cz/en/blogs/mining-wiki/ridici-deska-control-board

Consequences for NEXRA:
1. There is no meaningful public-IP-to-ASIC-chip lookup. A miner's network flow belongs to the controller/device network interface, not to each ASIC die.
2. Finding a publicly reachable IP, Stratum connection, or control-board web interface does not identify a chip family by itself.
3. A public Stratum endpoint is normally the pool server side, not a list of clients. A successful subscribe handshake proves the server speaks Stratum, not that any particular ASIC is connected.
4. To identify a chip family, NEXRA needs authorized device telemetry or physical inspection. To identify a physical location, it needs an independently authorized observation tying the whole miner to that location.
5. The same control board may manage multiple hashboards and many ASICs; device-level telemetry is the appropriate unit of analysis.

## Evidence reviewed

1. Open-source BM13xx reference documents CHIP_ID and related chip-local registers:
   https://github.com/256foundation/mujina/blob/main/mujina-miner/src/asic/bm13xx/REFERENCE.md
   The reference shows BM1370 as 13 70 and BM1362 as 13 62, and describes the chip address as assigned during initialization. Treat this as protocol implementation documentation, not a manufacturer guarantee.
2. ASIC.es chip knowledge base describes identifying chips by model, package marking, hashboard code and miner logs; chip markings may be obscured by heatsinks:
   https://asic.es/en/knowledgebase/asic-chips/
3. D-Central hashboard part-number reference describes BHB board families and model associations:
   https://d-central.tech/antminer-hashboard-part-numbers/
   Treat third-party board mappings as indicative; revisions must be verified against the actual board.
4. Bitmain cgminer API documentation includes device-detail and stats interfaces. Availability and fields vary by firmware and are not a public internet-wide discovery service:
   https://github.com/bitmaintech/cgminer/blob/master/API-README
5. XMR-Ray research demonstrates network-metadata-based Stratum detection from NetFlow, including robustness tests against encryption, proxies and tunneling. It detects mining-like protocol behavior, not a chip identity or a device's physical location:
   https://link.springer.com/article/10.1186/s13635-021-00126-1
6. Crypto-Aegis research reports traffic-feature classification under encrypted and VPN-shaped traffic; its metrics are paper-specific and must not be assumed for NEXRA's environment:
   https://www.sciencedirect.com/science/article/pii/S0140366421000797

## What can and cannot be traced

| Signal | What it can establish | What it cannot establish |
|---|---|---|
| ASIC CHIP_ID (e.g. 13 70) | Chip family/model class on a locally accessible board | Unique physical die identity or geographic location |
| Chip package laser marking | Exact part/variant when physically inspected | Remote identification or unique global serial |
| Hashboard PCB code (e.g. BHB family) | Board family/revision class | Individual board identity |
| Board/device serial or QR | Individual asset, if authentic and previously enrolled | Location unless a trusted observation ties it to a place and time |
| Firmware API/kernel logs | ASIC count, chain health, temperatures, hashrate and device-reported model details, depending on firmware | Independent proof if device is untrusted; internet-wide access |
| Stratum/NetFlow metadata | Mining-protocol likelihood and communication behavior | ASIC model, unique chip, or miner location |
| Power/thermal telemetry | Sustained load and plausible mining operating profile | Mining-specific proof without corroboration |

## Recommended NEXRA evidence model

Keep separate entities and confidence dimensions:

- chip_family: BM1362, BM1366, BM1368, BM1370, BM1398, BM1489, etc.
- chip_id_bytes: observed protocol bytes, only from authorized local/device telemetry.
- hashboard_family: PCB code and revision.
- device_model: model reported by owner telemetry or corroborated firmware evidence.
- device_asset_id: salted/pseudonymous internal identifier derived from an enrolled serial/QR; never publish raw serials.
- device_observation: source, timestamp, authorization basis, location precision, integrity status.
- mining_activity_evidence: Stratum classification, accepted-share evidence when lawfully supplied, hashrate telemetry, duration and quality.
- network_path: ISP/ASN, VPN/proxy/CDN/hosting classification and observation vantage.
- device_location: unknown unless a trusted, authorized sensor or physical inventory event directly ties the asset to a place.
- pool_infrastructure_location and tunnel_exit_location remain distinct from device_location.

## Practical identification strategy

### Tier A — public, non-invasive infrastructure research
- Maintain verified public Stratum endpoint catalog and timestamped DNS/BGP/RDAP evidence.
- Use protocol handshake only to establish that a public endpoint speaks Stratum; do not infer active workers or local miners from a handshake.
- Analyze only aggregate/public network metadata and label the measurement vantage.
- Do not use pool IP geolocation as device geolocation.

### Tier B — consented device telemetry
For devices whose owner explicitly enrolls them, collect a minimal signed telemetry record:
- manufacturer/model and firmware version;
- hashboard PCB code/revision if exposed;
- chip-family and ASIC count per chain;
- board/device serial transformed locally into a keyed pseudonymous asset token;
- uptime, temperature, fan RPM, hashrate and accepted/rejected share counters;
- timestamp and coarse location from an explicitly authorized source.
Avoid collecting pool account credentials, wallet identifiers, worker names, raw serial numbers, or unrelated device/network data.

### Tier C — authorized physical inventory
Where a device is lawfully inspected, record photographs of the board code and serial/QR, chip markings only if already safely exposed, inspection time and documented site authorization. Do not remove heatsinks or dismantle live equipment merely to read a chip marking.

## Scoring and decision rules

- pool_endpoint_live: proves service protocol availability only.
- mining_traffic_likely: requires multiple Stratum-specific flow features, duration and repeated observations; report false-positive calibration.
- asic_family_observed: requires trusted device telemetry or physical inspection; never infer from a pool endpoint alone.
- active_mining_confirmed: requires trusted hashrate/share evidence or equivalent independent proof, not merely a TCP connection.
- local_device_confirmed: requires a direct authorized observation tied to a location; otherwise keep location unknown.
- VPN/proxy egress, CDN/Anycast and pool frontend IPs must never be substituted for the miner's physical location.

## Immediate implementation priorities

1. Add ASIC/hashboard/device-telemetry fields and evidence-scope constraints to the research schema.
2. Add a confidence-separated classifier for Stratum metadata; keep ASIC family inference disabled unless device telemetry exists.
3. Add an owner-consented, read-only telemetry adapter with local serial pseudonymization and signed timestamps.
4. Create an inventory enrollment workflow for serial/QR/asset tags, with role-based access and audit trail.
5. Keep all raw identifiers private and out of public reports.
6. Do not change production collection or deployment until schema and privacy review are complete.

## Conclusion

The strongest discovery is not a globally trackable ASIC serial. It is the combination of (a) a chip-family ID available only on the local chip bus, (b) hashboard/model identifiers, (c) read-only device telemetry, and (d) independent mining-activity evidence. This can identify an enrolled device and its ASIC family when authorized data is available. It cannot reveal a miner's location merely from public Stratum traffic, chip type, pool infrastructure, or a VPN exit IP.

No Iranian company, operator, agency or individual was contacted. No unauthorized device access, scanning, traffic interception, account access, mining authorization or share submission was performed. This document is research-only and has not been deployed.
