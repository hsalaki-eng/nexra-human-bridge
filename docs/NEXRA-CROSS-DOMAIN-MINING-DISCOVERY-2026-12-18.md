# NEXRA Cross-Domain Mining Discovery — Research Design
Date: 2026-12-18
Status: research design; not a detection result

## Objective
Develop a discovery path independent of known pool IP lists, open ports, historical seizure reports, or a single network signature. Detect candidate mining activity by testing whether independent physical and digital side effects co-occur in time and space. Never infer a device or household identity from public aggregate data.

## Core hypothesis: cross-domain residual coincidence
Mining creates partially independent effects:
1. Electrical: persistent high-load behavior, load-factor changes, harmonic/current-distortion patterns, and characteristic transitions. These are not unique to mining.
2. Network: repeated low-payload, long-lived or regularly recurring bidirectional sessions; timing/size distributions; protocol negotiation evidence where visible to an authorized observer. VPNs change destination attribution but do not necessarily erase endpoint-side activity or all flow timing structure.
3. Thermal/acoustic: only coarse, lawful, non-identifying observations at facility/industrial scale or owner-authorized sensors. Not suitable for identifying private homes or people.
4. Public mining infrastructure: pool-side aggregate worker/share changes and protocol endpoint changes. Context only, never local attribution.
The proposed signal is not any one effect. It is the time-aligned residual after removing normal baselines, weather/seasonality, known industrial schedules, and common network usage.

## Novel analytic method: Cross-Domain Residual Coincidence (CDRC)
For each authorized geographic unit and time bucket:
- Build a seasonal baseline for each permitted signal.
- Convert each observation to a robust residual (median/MAD or quantile residual), with missingness explicitly represented.
- Detect persistent change points and periodicity, not merely high absolute values.
- Compute pairwise lagged dependence across electrical, network, and coarse thermal aggregates.
- Compare observed coincidence against a null distribution built from shuffled time windows and matched control areas.
- Penalize correlated/duplicated sources and shared upstream infrastructure.
- Output a calibrated likelihood band and evidence ledger, not a binary verdict.

Illustrative components:
- E: electrical persistence + harmonic residual (requires utility/owner-authorized measurements).
- N: flow timing/size residual from authorized NetFlow/IPFIX; payload inspection is not required.
- T: coarse thermal/industrial anomaly from lawful aggregate imagery or owner-authorized sensors.
- P: pool-side aggregate context (low weight; no geographic attribution).
- X: confounders: weather, industrial shift, construction, data-center load, VPN/proxy concentration, outages, public events.

A candidate requires at least two independent local domains (for example E+N or E+T), persistence across multiple windows, and comparison against controls. P alone can never create a local candidate. N alone can at most create an authorized-network candidate.

## Why this may outperform a conventional IOC list
- It can surface unknown pools, private Stratum servers, and VPN-routed mining where destination reputation is weak.
- It does not require the miner to expose a public listening port.
- It uses deviations from local baselines rather than assuming a universal ASIC signature.
- It makes confounders and uncertainty explicit.
- It can identify a search area without identifying a subscriber or private residence.

## Critical limitation
There is currently no verified local electrical, network, thermal, or endpoint dataset for the target counties in the operational database. Therefore CDRC is a proposed model, not an active finding. No current miner location is established.

## Data acquisition gates
Allowed: public aggregate grid/energy data with suitable geographic/time resolution; measurements supplied by an authorized utility/network operator under documented authority; telemetry from a device/network owner who explicitly enrolled their equipment; public pool APIs and public blockchain data as context; coarse public satellite/thermal products where licensing, resolution, and privacy constraints permit.
Not allowed: unauthorized access, credential or key cracking against third-party systems, packet interception, subscriber mapping, private-network scanning, bypassing VPNs, or identifying private households.
IP geolocation, ASN, a pool endpoint, or an IR endpoint label are not proof of physical miner location.

## Crypto and quantum workstream
Cryptanalysis is useful for protocol research, implementation audits, and testing NEXRA's own cryptographic storage. Quantum algorithms do not reveal encrypted sessions or physical locations by themselves. Post-quantum cryptography protects NEXRA's records; it is not a sensor. Keep the existing Age X25519 archive configuration unchanged until a separately tested migration plan exists. Code-breaking research must use public test vectors, synthetic captures, open-source implementations, or systems for which written authorization exists.

## Implementation sequence
1. Add a separate cross_domain_candidates schema; never mix it with local_miner_detection.
2. Add source provenance, authorization scope, temporal resolution, geographic resolution, and uncertainty fields to every observation.
3. Implement robust baseline/residual and change-point modules with synthetic fixtures.
4. Implement time-shifted null tests and matched-control comparison.
5. Add an evidence ledger recording supporting signals, counter-evidence, confounders, and missing domains.
6. Only activate local scoring when two independent authorized local domains exist.
7. Validate against synthetic known-positive and known-negative scenarios; report precision/recall and calibration before any field claim.

## Initial evidence and research references
- Dindar & Gül, 2021: harmonic/noise signatures from mining loads; field measurements on neutral conductor. DOI: 10.1177/0958305X211045066.
- Eshaghi et al., 2025: harmonic state estimation for locating harmonic pollution from mining farms; validated in simulated test networks, not a field deployment in the target region. DOI: 10.1007/s00202-025-03170-z.
- Hajiaghapour-Moghimi et al., 2024: power-quality impacts and an Iran grid case study; not evidence of a specific local site. DOI: 10.1109/ACCESS.2024.3482098.
- GVTMC, IEEE TrustCom 2025 (added to IEEE Xplore 2026): encrypted mining traffic classification using time/packet and TLS-graph features; research result, not a guarantee of VPN-resistant geolocation. DOI: 10.1109/Trustcom66490.2025.00323.
- XMR-RAY, 2021: mining detection from aggregated flow metadata. DOI: 10.1186/s13635-021-00126-1.

## Acceptance criteria
- global_pool_activity: aggregate pool evidence only.
- authorized_network_candidate: authorized network metadata suggests mining behavior, location not established.
- cross_domain_candidate: at least two independent authorized local domains coincide; location remains an area-level hypothesis.
- verified_local_miner: owner-authorized device/asset mapping plus independent evidence and time-aligned location authorization.
No label may be upgraded solely by a model score.

## CDRC-0.2 implementation hardening — 2026-12-18
The executable research engine now requires each local series to declare:
- a non-empty source identifier;
- a domain matching the series (electrical, network, or thermal);
- an independence-group identifier;
- owner-consented authorization; and
- coarse aggregation.

Electrical and network inputs are rejected as insufficiently independent when either the source identifier or independence group is shared. This prevents a single feed relabeled twice from satisfying the two-domain gate. Time axes must still match exactly and sampling cadence must be regular. Small samples remain statistically inconclusive.

Important limitation: these provenance fields are declarations, not cryptographic proof that two instruments, organizations, or upstream feeds are independent. The evidence ledger must audit source ownership, collection path, shared upstream dependencies, and consent outside the engine. A statistically significant coincidence is still only a candidate for human review; it does not prove mining, causation, or device location.

CI on 2026-12-18 ran the full Node test suite after this change: 90 tests passed, 0 failed. The workflow also ran JavaScript syntax checks. The CDRC fixtures are synthetic and validate software behavior only; they are not field validation or evidence of local mining.
