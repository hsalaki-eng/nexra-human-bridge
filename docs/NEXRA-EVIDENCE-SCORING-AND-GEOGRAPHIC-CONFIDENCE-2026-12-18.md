# NEXRA Mining Radar — evidence scoring and geographic confidence policy
Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: scoring policy v1; thresholds are decision rules, not calibrated statistical probabilities.

## 1. Two independent outputs
Never collapse device-family confidence and geographic confidence into one score.

- `device_family_confidence`: how strongly authorized evidence supports a miner model/family.
- `geographic_confidence`: how strongly independent lawful evidence supports a physical area.

A high device score cannot raise geographic confidence. A strong geographic signal cannot identify an ASIC model.

## 2. Device-family evidence ladder

| Level | Evidence | Permitted interpretation |
|---|---|---|
| D0 | Pool global aggregate, generic traffic, public pool hostname | No local device-family inference |
| D1 | Worker label, client-declared vendor/model/firmware, unverified device_id | Self-reported claim only |
| D2 | Authorized time-series telemetry with hashrate + power + efficiency and timestamp/provenance | Candidate family match; alternatives retained |
| D3 | D2 plus board count/thermal/fan profile and firmware/build details, consistent over multiple windows | Strong family-level evidence |
| D4 | D3 plus manufacturer/operator attestation or independently verified device identity | High-confidence device identity, subject to attestation scope |

Hard rules:
- One model string or one hashrate/power point cannot exceed D1.
- A worker is not automatically one physical device.
- Proxy, gateway, merged workers, tuning, firmware, cooling, PSU and environmental effects must be recorded.
- A mismatch is not silently discarded; preserve competing candidates and contradiction reasons.

## 3. Geographic evidence ladder

| Level | Evidence | Permitted interpretation |
|---|---|---|
| G0 | Global pool statistics, pool hostname/IP, generic public internet observation | No site inference |
| G1 | GeoIP/ASN of a public peer or endpoint | Network endpoint geography only; not miner site |
| G2 | Owner-reported site or coarse pool/fleet region with lawful basis and aggregation | Reported/coarse area only |
| G3 | Authorized local measurement tied to a defined area and time window, with calibration and confounder checks | Candidate area evidence |
| G4 | Independent corroboration from a second method/source, with documented uncertainty and chain of custody | High-confidence area-level finding |

Hard rules:
- VPN, proxy, NAT, relay and pool gateway invalidate direct physical-location inference from peer IP.
- A town name in a worker label is not location evidence.
- VIIRS radiance is contextual infrastructure evidence, not proof of mining.
- Electricity consumption anomalies are not mining-specific without independent workload evidence.
- Do not identify individual homes, people, or private devices.

## 4. Decision thresholds (ordinal, not probability)
- `unobservable`: no eligible evidence source or sensor coverage.
- `insufficient`: only D0/D1 or G0/G1 evidence.
- `candidate`: at least D2 for device family or G3 for geography, with no unresolved critical contradiction.
- `corroborated`: D3/G4 with independent provenance.
- `verified`: D4 for device identity; G4 plus documented independent validation for area. Keep the two statuses separate.

These labels are not percentages and must not be presented as statistical probabilities.

## 5. Contradiction and missingness handling
Each record must retain:
- `evidence_level`
- `source_type` and source provenance
- `observed_at` and clock uncertainty where known
- `coverage_status` (complete / partial / unknown)
- `confounders` (VPN, proxy, NAT, shared gateway, tuning, cooling, non-mining load)
- `contradictions` and unresolved alternatives
- `decision_status` and reason

Absence of an observation is not evidence of absence unless the sensor's coverage, sensitivity, timing, and expected detectability are established.

## 6. Operational gate before any active challenge
Active challenge is allowed only for an endpoint explicitly enrolled by its owner/operator and only within the agreed scope. Use a one-time random nonce, short expiry, replay protection, signed response, minimal telemetry, and a published privacy/retention policy. The response proves control of a key and the contents of the response; it does not prove physical location unless a separate location-validation method exists.

No unsolicited probing, scanning, forced payloads, malware/trojans, credential collection, or access to third-party pool/manufacturer accounts.

## 7. Current NEXRA interpretation
At the present evidence state:
- no real miner has been identified in Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, Pardis or nearby settlements;
- public pool aggregates remain global context only;
- VIIRS remains a contextual screen, not a miner detector;
- device catalogue and offline parser are enabling components, not field observations;
- geographic status remains `unobservable_with_current_access` until lawful local evidence becomes available.

## 8. Next data product
The next machine-readable record should carry independent device and geography statuses, evidence provenance, coverage, confounders and contradiction arrays. Do not output a ranked list of suspected sites from weak proxies.
