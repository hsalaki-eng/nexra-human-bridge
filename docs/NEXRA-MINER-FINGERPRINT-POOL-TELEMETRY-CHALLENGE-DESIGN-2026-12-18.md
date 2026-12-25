# NEXRA Mining Radar — Miner fingerprint, pool telemetry and cooperative challenge design
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Executive finding
The user's hypothesis is directionally correct: pools and fleet-management platforms can hold substantially richer device telemetry than public block-chain data. Official Braiins documentation confirms:
- Pool worker APIs expose per-worker state, last accepted share, hashrate windows and share counts.
- Braiins Manager v2 exposes worker details including hashrate, status, model and firmware; fleet structure includes locations/customers/groups/racks; fleet statistics are available.
- Braiins worker-detail documentation describes IP address, model, firmware, power, temperature, last-online time, fan RPM, per-hashboard metrics and command/event history.
- Braiins OS local API documents miner details including model-related identity, serial number, MAC address, firmware/kernel/platform and runtime stats including pool/hashrate/power.

These are not equivalent to unrestricted public data. Pool account APIs require an account access token; Braiins Manager requires a Provider Admin-generated API key and role-based permissions; the local miner API is a device-management interface, not a public discovery endpoint.

## What each source can and cannot prove

| Source | Potential fields | Access boundary | Evidentiary value |
|---|---|---|---|
| Public pool aggregate stats | pool hashrate, active workers, blocks, timestamps | public | proves pool-level activity only |
| Pool account worker API | worker label, online state, last share, hashrate, shares | account token / account owner | proves account worker activity, not physical location |
| Fleet manager API | model, firmware, worker status, fleet location/rack, power/temperature where supported | provider admin / authorized tenant | strong device identity and operator-reported location, not independent proof of current physical presence |
| Local miner management API | serial, MAC, firmware, model identity, power/hashrate/temperatures/errors | owner-authorized local admin access | strong hardware telemetry; still needs trustworthy chain of custody and location corroboration |
| Stratum protocol traffic | job/channel parameters, submitted shares, worker/account identifier depending on pool/protocol | pool endpoint / participating client | proves protocol participation; normally does not reveal serial/model/location |
| Manufacturer warranty/registration/support | model, serial, purchase/distributor, warranty/service region | manufacturer and authorized account workflows | may establish sale/service trail, not where the unit is operating now |

## Key sources
- Braiins Manager Public API v2: https://manager.braiins.com/api/docs/v2/description/introduction
- Braiins Pool monitoring and account worker API: https://academy.braiins.com/braiins-pool/monitoring
- Braiins Manager worker detail: https://academy.braiins.com/braiins-manager/workers/worker-details
- Braiins OS public REST API: https://developer.braiins-os.com/latest/openapi.html
- Stratum V2 Mining Protocol: https://stratumprotocol.org/specification/05-mining-protocol/

## Corrected hypothesis
1. A pool may know worker-level activity and account labels, but public pool aggregate endpoints do not identify individual devices.
2. Worker names are customer-chosen labels and may be arbitrary, reused, misleading, or contain location-like text. Never treat a label as verified location.
3. Stratum job/share exchanges are designed to distribute work and validate proof-of-work, not to expose ASIC serial numbers or GPS location.
4. A fleet platform can hold model/firmware and a location field, but the location may be operator-entered, stale, or coarse.
5. Manufacturer/distributor records can sometimes connect serial/model to a sales channel or warranty region; this does not establish current operation or a specific town.
6. No unauthenticated probing, endpoint scanning, forced payload, malware/trojan, credential harvesting, or attempts to access pool/manufacturer customer data.

## Safe "pulse" design: Cooperative Challenge–Response
The useful form of an active pulse is not a blind packet sent to arbitrary miners. It is a challenge issued through a pool/fleet operator or to a device owner who has opted in.

Protocol:
1. Owner enrolls a miner and explicitly authorizes telemetry collection.
2. NEXRA creates a random, single-use nonce with expiry and a declared purpose.
3. Owner-controlled agent reads a minimal local telemetry set: manufacturer, model, firmware, reported serial hash (prefer salted hash), hashrate, power, board count, board temperatures, fan RPM, uptime, pool connection state.
4. Agent signs the nonce and telemetry digest using an owner-controlled device key.
5. NEXRA verifies signature, nonce freshness, key enrollment, and replay protection.
6. Location is supplied separately by a trusted measurement source (e.g. owner-authorized on-site inspection or utility-meter boundary). Device GPS/IP/firmware metadata alone is not treated as physical-location proof.
7. NEXRA stores provenance, timestamp, precision, consent scope, and confidence for each field.

The challenge proves that the enrolled key/device agent responded at that time. It does not by itself prove the hardware is an ASIC, that reported telemetry is truthful, or that the device is physically in the claimed town. Independent corroboration is required.

## Hardware fingerprint hierarchy
- Tier A (strong): owner-authorized serial/board identifiers plus signed device attestation where supported; manufacturer/model/firmware corroborated against vendor reference.
- Tier B (useful): multi-signal operating signature (hashrate range, power draw, board count, board temperatures, fan RPM, firmware family) observed over time.
- Tier C (weak): pool worker name, pool hostname, IP geolocation, public port/banner, isolated hashrate estimate.
No Tier C signal can independently produce a local miner finding.

## NEXRA next actions
1. Build a vendor/model capability catalogue: model family, algorithm, nominal hashrate, rated power, hashboard count, management API availability, telemetry fields, firmware compatibility, known measurement signatures.
2. Build a pool capability matrix: public aggregate endpoints vs authenticated account endpoints vs operator-only fleet telemetry.
3. Create a consent-based telemetry JSON schema and challenge-response verifier test fixture using synthetic data.
4. Keep a separate "reported location" field and "independently verified location" field; never merge them.
5. Prioritize partnerships or public datasets only if they provide anonymized/coarse data under explicit authorization. Do not send requests or register accounts without separate authorization.

## Decision
Proceed with hardware/pool/fleet intelligence as the primary research branch. Keep VIIRS as a low-weight contextual layer only. Do not claim local mining until there are at least two independent local evidence domains and a lawful location-validation path.
