# NEXRA Telemetry Normalizer v1

Date: 2026-12-18  
Status: research implementation; not deployed to production.

## Purpose
Convert an owner-consented canonical device observation into a strict allowlisted, coarse-grained record compatible with the current ASIC telemetry ingest contract. This is a privacy minimization layer, not a miner detector or location estimator.

## Files
- `src/telemetry-normalizer.js`: pure normalization functions.
- `test/telemetry-normalizer.test.js`: Node built-in test coverage.

## Normalization policy
- Requires explicit, unrevoked owner consent with a valid time window.
- Retains only manufacturer/model/firmware, pseudonymous asset token, coarse board count, known ASIC family/source, coarse ASIC-count band, coarse hashrate/power/voltage/current/temperature/fan/uptime bands, and permitted location-evidence status.
- Drops per-hashboard records, vendor chip-data codes, pool-work deltas, raw API payloads, serials, MAC/IP, worker names, usernames, credentials and arbitrary metadata.
- Quantization: hashrate 5 TH/s; power 100 W; voltage 5 V; current 1 A; temperatures 5 °C; fan speed 250 RPM; uptime 1 hour; counters and ASIC count in bands of 10.
- Location is unknown unless separately supported by an approved owner-authorized inventory or physical-inspection process. A VPN/IP/ASN/GeoIP value is never a location input.

## Integration boundary
The current gateway's `prepareAsicTelemetryObservation` accepts the canonical observation shape and persists a subset of it. This normalizer is intentionally not wired into the production agents or gateway in this commit. Before integration, align database classification semantics: current ingest labels a record `active_mining_confirmed` when hashrate and accepted-share deltas are positive. That label must not be interpreted as a verified physical miner location or independently verified mining attribution; consider renaming it to an owner-reported operational state in a separately tested migration.

## Run tests
From `mining-radar-worker`:
```sh
node --test test/telemetry-normalizer.test.js
```

## Limitations
- Quantization reduces precision but does not guarantee anonymity; stable pseudonymous tokens can still enable longitudinal linkage.
- The owner-consent receipt and provenance declarations are assertions and require external audit.
- This module has not been connected to Railway or the live database. No production configuration or live telemetry was changed.
