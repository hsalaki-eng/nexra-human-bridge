# NEXRA Mining Radar — Contemporary Geolocation Source Audit
Date: 2026-12-18
Target: Veramin, Pishva, Qarchak, Pakdasht, Pardis, Damavand, Firuzkuh and nearby settlements.

## New verified finding
The Cambridge 2025 Digital Mining Industry Report is not a live IP-geolocation feed. It surveyed 49 mining firms representing 268 EH/s (about 48% of implied network hashrate as of 2024-06-30), with operations reported across 23 countries. Its listed geographic results include UAE and other Middle East context, but no Iran-specific hashrate figure and no province/city-level data for Iran.
The report explicitly says the old CBECI pool-IP mining map's last available update was January 2022. It also explains that only pool operators can infer hashrate origin from their connected source IPs; outsiders generally see pool-server locations instead.
Sources:
- https://www.jbs.cam.ac.uk/wp-content/uploads/2025/04/2025-04-cambridge-digital-mining-industry-report.pdf (pp. 46–48)
- https://ccaf.io/cbnsi/cbeci/mining_map/methodology

## What this rules out
- Cambridge's public mining map cannot be used as a current 2026 locator for Varamin.
- The 2025 firm survey cannot establish presence or absence in Iran, much less Varamin.
- Public pool server IPs and public block/coinbase data cannot establish the source location of individual hashrate.

## Current target status
NO VERIFIED LIVE MINER IDENTIFIED in the target districts from the public evidence reviewed.
This is not evidence that no miners exist; it is a statement that the available public datasets do not resolve the target geography.

## Evidence needed to change status
At least one independent, time-bounded source:
1. Pool-side source-IP-derived aggregate hashrate explicitly covering Iran and preferably province/city granularity; or
2. Owner-authorized NetFlow/packet metadata tying active Stratum sessions to an owned network's source subnet, with no inference from destination IP alone; or
3. Read-only ASIC telemetry from devices/networks the operator owns or is authorized to administer, correlated with active accepted shares at a pool account the operator controls.

Do not identify or probe third-party ASIC interfaces, exposed management panels, or private pool accounts. VPN/proxy egress geolocation is not physical device geolocation.
