# NEXRA ASIC miner hardware fingerprint and evidence architecture

Date: 2026-12-16
Status: research design; not deployed
Scope: public infrastructure research and consent-based telemetry only.

## Executive finding

The current evidence establishes that multiple public pool frontends accept Stratum V1 subscriptions. It does not establish that a miner is actively submitting shares from a target locality. The next detection layer should identify *ASIC-miner-like activity* from independent, privacy-preserving evidence sources, while keeping physical device location unknown unless directly supported.

A chip inside a miner cannot normally be remotely tracked as a unique physical object. ASIC model markings and board topology are hardware-family identifiers, not globally unique radio beacons or network identifiers. A control board's network behavior is observable only where authorized network telemetry exists.

## 1. ASIC miner hardware anatomy

Typical air-cooled SHA-256 ASIC appliance:
- Hashboards: multiple PCBs populated with dedicated SHA-256 ASICs; perform hashing.
- ASIC dies: model/family identifiers such as BM1368/BM1370 in selected Antminer generations. Families and board revisions vary.
- Control board / SoC: runs embedded firmware, communicates with pool endpoints, schedules work to hashboards, reads sensors and controls fans.
- Board-management components: EEPROM or other board identity/configuration storage, clock/crystal, reset and signal-chain components. Presence and function vary by generation.
- Power subsystem: high-current PSU and DC conversion/regulation stages.
- Thermal subsystem: fans or liquid cooling, heatsinks/cold plates, temperature sensors.
- Network interface: commonly Ethernet on industrial ASIC appliances.

Do not assume a component is present on every generation. Maintain a versioned bill-of-materials table by manufacturer, exact model, board revision and source. Do not treat chip family as a unique device identifier.

## 2. Observable signatures and their evidentiary value

| Signal family | Observable features | What it can support | What it cannot prove |
|---|---|---|---|
| Stratum protocol | Session duration, message sequence, job notifications, share submissions where authorized flow metadata is available | Mining-client activity on a monitored network | Exact ASIC model or physical location |
| Pool-side aggregate telemetry | Aggregate workers/hashrate, timestamps, pool region | Pool activity at provider level | Client geography or identity |
| Authorized endpoint telemetry | Device-reported model, firmware, board count, temperatures, fan RPM, hashrate, uptime | Strong hardware-family and activity evidence for the consenting device | Location unless separately attested |
| Authorized power telemetry | Sustained load profile, duty cycle, power factor/harmonics if meter exposes them | ASIC-like electrical load at a metered site | Unique device identity; other industrial loads can overlap |
| Authorized thermal/acoustic measurements | Heat rejection, fan RPM/noise periodicity | Corroboration of a high-power cooling appliance | Miner-specific identity without calibrated reference data |
| Public routing/DNS/RDAP | Pool frontend, origin ASN, prefix, hosting/CDN/proxy classification | Pool infrastructure topology | Miner-client location |

### Priority

1. Authorized endpoint/device telemetry and site-bound power telemetry, when available.
2. Network-flow metadata from a network operator or owner-authorized gateway.
3. Protocol-level public endpoint verification and pool aggregate statistics.
4. Thermal/acoustic/RF methods only as controlled, consent-based validation research; do not use covert monitoring or attempt to identify occupants.

Research precedent: network metadata can expose Stratum-like patterns even when application payloads are encrypted or tunneled, but this depends on visibility into the relevant traffic path. It does not bypass a VPN to reveal the original device address.

## 3. Location model: never collapse these entities

Store three distinct location objects:
- `pool_infrastructure_location`: public pool frontend/origin/hosting location estimate.
- `tunnel_or_proxy_exit_location`: VPN, proxy, CDN, cloud or other egress location estimate.
- `mining_device_location`: only from consented endpoint/site telemetry or independently verified physical evidence.

If traffic exits through a VPN/proxy, record the observed egress and classify it as such. Set device location to `unknown` unless an authorized source directly binds the device to a site. Do not infer the original IP, subscriber, household or person.

## 4. Proposed evidence schema

Each observation should include:
- `observation_id`, `observed_at_utc`, `source_id`, `source_type`
- `evidence_scope`: `pool_infrastructure`, `network_flow_metadata`, `authorized_endpoint`, `authorized_power_meter`, `controlled_environmental_measurement`
- `signal_family`, `features_version`, `raw_data_retained=false` by default
- `device_class_hypothesis`, `algorithm_hypothesis`, `hardware_family_hypothesis`
- `mining_activity_state`: `not_observed`, `possible`, `probable`, `verified`
- `device_location_status`: `unknown`, `coarse_site_bound`, `verified_site_bound`
- `pool_infrastructure_location`, `tunnel_or_proxy_exit_location` (separate fields)
- `confidence`, `independent_evidence_count`, `limitations[]`, `provenance[]`
- `consent_basis`, `retention_expires_at` for authorized telemetry

Never store subscriber identity, personal IP-to-person mapping, credentials, wallet labels, worker names, or session secrets for this mission.

## 5. Evidence states and verification gates

- `pool_service_verified`: public endpoint completed a valid protocol handshake. This is a service property, not evidence of active miners.
- `mining_traffic_observed`: authorized flow metadata matches a validated mining-protocol signature.
- `mining_work_observed`: authorized endpoint or pool-account owner telemetry reports accepted shares / active hashing, with trustworthy timestamps.
- `asic_hardware_verified`: consented endpoint telemetry reports a model/board/chip family and is corroborated by independent device diagnostics.
- `site_bound_miner_verified`: hardware/activity evidence is bound to a known site by an authorized, auditable source.

Do not promote a candidate to `site_bound_miner_verified` using DNS, ASN, GeoIP, BGP, pool endpoint location, VPN exit location, a single power signature, or pool aggregate hashrate alone.

## 6. Detection feature engineering

For authorized flow metadata, calculate only coarse features:
- destination service class and known Stratum endpoint category;
- connection duration and reconnect cadence;
- bidirectional byte/packet ratios and burst periodicity;
- flow timing around server job-notification patterns where metadata permits;
- concurrency and stability over a minimum observation window;
- tunnel/proxy/hosting classification of the observed egress.

For authorized device telemetry:
- model and firmware family;
- reported board count and board health;
- reported hashrate and algorithm;
- fan RPM and temperature trajectories;
- uptime and share-acceptance counters;
- device-reported serials should be tokenized locally and never exported unless strictly necessary and explicitly authorized.

For authorized energy telemetry:
- interval load and baseline delta;
- stability, duty cycle and start/stop transitions;
- optional power-quality features only when the meter and installation are designed to provide them.
A power pattern alone is a candidate signal, not miner proof.

## 7. NEXRA implementation plan

Phase A — public infrastructure (existing):
- Keep pool endpoints, DNS, BGP, RDAP and provider roles.
- Add PECPool seeds only in a reviewed change; retain `evidence_scope=public_pool_infrastructure`.
- Expose freshness and quarantine future-dated provider timestamps.

Phase B — detection logic (design before deployment):
- Add a feature dictionary and signature-version registry.
- Add an evidence-state machine with explicit promotion gates.
- Add proxy/VPN/CDN/Anycast classifications and preserve unknown device location.
- Add synthetic test fixtures for Stratum-like and non-mining flows; validate false-positive rates before production.

Phase C — authorized telemetry:
- Accept network-flow, endpoint and power-meter data only from registered, owner-authorized sources.
- Bind site identity through an auditable site registration, not IP geolocation.
- Minimize retention and avoid raw payload capture.

Phase D — controlled hardware validation:
- In a lab or consenting site, collect reference measurements from known ASIC models and non-mining equipment.
- Compare network, power and thermal features.
- Report sensitivity, false-positive rate, device-family coverage and confidence intervals.
- Do not extrapolate a lab signature directly to an unobserved town or household.

## 8. Current NEXRA status and immediate gap

Existing research has confirmed public Stratum V1 service responses from 21 endpoint/port combinations across 11 pools. The deployed public-infrastructure collector currently has 12 hostnames and omits the five PECPool hostnames already verified in the research branch. The read API's latest known collector run was #28; authorized local telemetry sources and verified local miners were both zero in the last audited snapshot.

Therefore the immediate engineering objective is not “track the ASIC chip remotely.” It is to build a multi-signal detector that can distinguish:
1. live pool infrastructure;
2. mining-protocol traffic on an authorized network;
3. actual accepted mining work from a consenting endpoint/account owner;
4. ASIC hardware family;
5. independently verified site location.

Until levels 2–5 are supported by evidence, local miner status and location remain unknown.

## 9. Safety and privacy constraints

- No scanning of residential IP ranges, port sweeps, packet interception, covert RF/acoustic surveillance, or attempts to defeat VPN/proxy anonymity.
- No contacting Iranian companies, ISPs, pool operators, government bodies or other domestic entities.
- No credentials, account identifiers, wallet identities or worker labels.
- No public map pin or claim naming a local miner site without independently verified, lawful evidence.
- All public infrastructure findings must be labelled as infrastructure, never re-labelled as miner locations.
