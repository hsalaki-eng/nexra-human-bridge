# NEXRA Mining Radar — Stratum V2 device-metadata observability and ASIC fingerprint catalogue
Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: research design + offline normalizer + synthetic fixtures committed; tests are authored but not yet executed; no live miner traffic collected.

## 1. Concrete protocol finding

Stratum V2 has distinct subprotocols, but the device-information fields are defined in the common `SetupConnection` handshake (not exclusively in Job Declaration). The client selects a protocol in that handshake; the common message also carries a device-information structure with fields:
- `vendor` (example in specification: Bitmain)
- `hardware_version` (example: S9i 13.5)
- `firmware`
- `device_id`

The specification says clients not configured to provide telemetry SHOULD set `device_id` to an empty string; vendor and firmware version MUST be provided, and hardware_version SHOULD be provided. This is a protocol-level declaration, not proof that every real-world implementation complies, that a third party can read the encrypted session, or that a pool exposes the values publicly.

Important distinction:
- The common Stratum V2 `SetupConnection` message defines vendor / hardware / firmware / device_id fields for the selected protocol connection.
- These are client-declared metadata fields; they are not GPS, physical location, or independently attested serial identity.
- Stratum V2 uses authenticated encryption for transport messages; after session setup, passive network observers cannot read SetupConnection payload fields from ciphertext. The protocol security specification says remote access to upstream nodes requires the secure handshake. Therefore metadata extraction requires endpoint-side access or a capture supplied by an authorized operator—not internet-wide passive sniffing.
- `device_id` is not guaranteed to be a globally unique serial number.
- A proxy may sit between miner and pool; observed network endpoint may identify the proxy, not the physical farm.
- A protocol identity field is self-reported unless cryptographically attested and independently validated.

Official specification:
- https://stratumprotocol.org/specification/03-protocol-overview/
- https://stratumprotocol.org/specification/04-protocol-security/
- https://stratumprotocol.org/specification/05-mining-protocol/

## 2. Observable-field matrix

| Signal | Where it may appear | What it supports | What it does NOT prove |
|---|---|---|---|
| vendor | common Stratum V2 SetupConnection device info | manufacturer family claim | authenticity or location |
| hardware_version | SetupConnection device info | model/version claim | exact unit identity |
| firmware | SetupConnection device info | software family/version claim | untampered firmware |
| device_id | SetupConnection device info | vendor-defined device identifier, if populated | globally unique serial or physical location |
| user_identity / worker label | Mining Protocol channel/account context | pool-side account/session association | person, machine model, or location |
| nominal_hash_rate | Mining Protocol channel context | expected/cumulative hashrate hint | measured real-time hashrate or count of physical devices |
| accepted shares / share timing | pool-side telemetry | work participation over time | physical endpoint location |
| IP observed by pool | pool logs, if operator has access | network peer or proxy address | miner location when NAT/VPN/proxy is used |

## 3. Vendor specification anchors (reference values, not detection thresholds)

| Maker | Model | Algorithm | Nominal hashrate | Rated wall power | Efficiency | Evidence |
|---|---|---|---:|---:|---:|---|
| Bitmain | Antminer S19 (240-Ca reference variant) | SHA-256 | 95 TH/s ±3% | 3250 W ±5% | 34.5 J/TH ±5% | Official Bitmain support page |
| Bitmain | Antminer S21 | SHA-256 | 200 TH/s | 3500 W | 17.5 J/TH | Official Bitmain support page |
| Canaan | AvalonMiner 1246 | SHA-256 | 90 TH/s | 3420 W | 38 J/TH | Official Canaan product page |
| Canaan | AvalonMiner 1266 | SHA-256 | 96 TH/s | 3420 W | 36 J/TH | Official Canaan product page |
| MicroBT | Whatsminer M60 (air-cooled) | SHA-256 | 150–172 TH/s ±5% | 3104–3422 W ±10% | 19.9 J/TH ±5% | Official M60 Series manual |

Sources:
- https://support.bitmain.com/hc/en-us/articles/900000253583-S19-Specifications
- https://support.bitmain.com/hc/en-us/articles/23794895251609-S21-Specification
- https://www.canaan.io/miner/A12/
- https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/1698149442136M60S%20Series%20manual.pdf

Caveat: manufacturer values are controlled-condition nominal specifications. Real fleet values vary with firmware, tuning, temperature, PSU, aging, dust, voltage, and operating mode. Do not use a single hashrate or wattage threshold as a unique ASIC classifier.

## 4. Practical NEXRA detection design

### Track A — passive protocol evidence
Use only already-public protocol documentation, voluntarily published captures, or traffic supplied by an authorized operator. Parse metadata only when present. Record:
- protocol and subprotocol
- field name and raw value
- source/capture provenance
- timestamp and clock uncertainty
- whether a proxy/stratum gateway is known
- whether identity is self-reported or attested

Do not scan random endpoints, initiate unsolicited sessions, or attempt to elicit data from third-party miners.

### Track B — pool/operator telemetry
For an authorized pool or fleet operator, request an anonymized aggregate export with:
- model family / firmware family
- time-bucketed worker count
- hashrate distribution
- last-share recency distribution
- coarse region only where operator has a lawful basis and sufficient aggregation
- explicit distinction between worker, physical device, and account

Never treat worker count as device count without validating pool accounting semantics. A worker can represent one miner, several miners behind a proxy, or an arbitrary logical label.

### Track C — hardware signature model
For each model/firmware operating point, build a feature vector:
`[algorithm, hashrate_window, watts, J_per_TH, board_count, board_temp_vector, fan_RPM_vector, uptime, firmware_family]`

Use a distribution, not a point value. Require several simultaneous features and time-series consistency. Power and thermal data are only usable when they come from a lawful sensor or authorized management API; they are not inferred from internet metadata.

### Track D — location validation
Keep three separate fields:
- `network_observation_location`: geolocation of the observed public IP / ASN, with VPN/proxy caveat.
- `operator_reported_site`: location asserted by pool/fleet/device owner.
- `independently_verified_area`: area supported by an independent lawful measurement or inspection.

Never promote one field into another. Town-level findings require independent local evidence, not a pool hostname, worker suffix, or GeoIP result.

## 5. Synthetic test fixture plan

Create synthetic records only (no real addresses, accounts, credentials, or device identifiers):
1. Stratum V2 SetupConnection handshake with vendor=Bitmain, hardware_version=S21, firmware=example-build, device_id empty.
2. Same metadata behind a proxy; verify parser records proxy ambiguity.
3. Empty device_id; ensure no fabricated serial.
4. Conflicting metadata (vendor says Bitmain, hardware_version says Avalon); flag inconsistency, do not auto-resolve.
5. Mining Protocol-only session with worker label and nominal_hash_rate; ensure model and location remain unknown.
6. Worker label contains a town name; ensure it is not interpreted as verified location.
7. Pool endpoint geolocates outside Iran while operator-reported site is in Iran; preserve both fields and mark network location as non-localization evidence.

Acceptance criteria:
- Missing fields remain null / unknown.
- Self-reported values are tagged as claims.
- No parser output invents serial number, device count, or physical location.
- Proxy, VPN, NAT, and pool-gateway uncertainty is retained.
- Model classification requires multi-feature evidence; protocol labels alone are insufficient.

## 6. Next engineering tasks

1. Implement a read-only parser for saved, authorized Stratum V2 Job Declaration captures (offline input only).
2. Add JSON Schema validation for normalized evidence records.
3. Build synthetic fixtures and unit tests for the seven cases above.
4. Extend vendor catalogue with model-specific official Whatsminer documentation before populating M-series values.
5. Add an evidence scoring layer with separate scores for device-family confidence and geographic confidence.

## 7. Current execution boundary

This document is a research/design artifact. No third-party endpoint was contacted, no network scan or probing was performed, no pool or manufacturer account data was accessed, and no real miner was identified. The protocol finding is sourced from the public Stratum V2 specification; the ASIC values are manufacturer-published reference specifications.


## 8. Offline parser implementation status

Committed artifacts:
- `scripts/stratumv2/nexra_stratumv2_normalize.py`: normalizes already-decoded, authorized SetupConnection JSONL into evidence records.
- `scripts/stratumv2/test_nexra_stratumv2_normalize.py`: five unit tests for claim-vs-attestation, empty device_id, proxy/IP ambiguity, conflicting model claims, and message-type rejection.
- `data/synthetic/stratumv2_setupconnection_fixtures.jsonl`: five synthetic records.

The parser deliberately does not implement packet capture, TLS/Noise decryption, active probing, or endpoint discovery. It does not infer a serial number or physical location. It is an offline evidence-normalization component.

Run from the repository root:
```bash
python -m unittest discover -s scripts/stratumv2 -p 'test_*.py' -v
python scripts/stratumv2/nexra_stratumv2_normalize.py data/synthetic/stratumv2_setupconnection_fixtures.jsonl -o /tmp/nexra-normalized.jsonl
```

Execution status: files have been created and fetched back from GitHub for integrity confirmation. The unit tests and parser have not yet been executed in a Python runtime in this workflow; do not mark them as passing until run.
