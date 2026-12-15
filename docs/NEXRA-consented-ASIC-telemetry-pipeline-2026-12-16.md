# NEXRA — Consented ASIC Telemetry and Mining-Confidence Pipeline
Date: 2026-12-16
Status: research implementation specification; schema committed, not deployed

## Objective
Add a safe, auditable path from an owner's explicitly enrolled miner to device-level ASIC-family evidence. Keep public network observations, pool infrastructure, tunnel egress and physical device location as separate evidence domains.

## Implemented artifact
- `schemas/consented-miner-telemetry-v1.schema.json`: strict JSON Schema for owner-consented, read-only device telemetry.
- Raw serials, QR payloads, MAC addresses, wallet addresses, worker names, pool credentials and subscriber identifiers are deliberately excluded.
- Device identity uses a locally keyed pseudonymous `asset_token`.
- Location defaults to `unknown`; only owner opt-in GPS, authorized site inventory or authorized physical inspection can upgrade it.
- VPN/proxy egress is represented as network-path metadata and is explicitly prohibited from becoming device-origin location.

## Collection contract
1. Enrollment must be initiated by the owner/operator and record a consent receipt, scope, validity interval and revocation state.
2. The adapter is read-only. It must not issue pool authorization, submit shares, alter firmware, reboot devices, change pool settings or enumerate unrelated LAN hosts.
3. Collect only model, firmware, controller/hashboard descriptors, ASIC family/count, temperatures, fan RPM, uptime, hashrate and accepted/rejected-share deltas where the device API exposes them.
4. Normalize serial/QR locally with a per-installation secret (HMAC-SHA-256); discard the raw value before transmission. Never use an unsalted hash.
5. Sign each observation at the collector; reject expired/revoked consent and invalid signatures.
6. Apply retention limits and role-based access. Public dashboards expose aggregates only.

## Detection pipeline and evidence tiers

### A. Public network metadata
Use only already-public endpoint catalogues and aggregate flow telemetry from a network owner who has authorized collection. No broad address-space probing, payload interception, subscriber lookups or VPN deanonymization.

Features may include flow duration, bidirectional byte/packet counts, periodicity, connection reuse, endpoint role, transport/TLS metadata and repeated observations. A model may output `mining_traffic_likely`, never ASIC family or physical location.

### B. Owner-consented device telemetry
ASIC family is set only when the device API/local bus explicitly reports it or an authorized physical inspection records it. Accepted-share deltas plus device hashrate and ASIC/hashboard inventory provide stronger evidence than a Stratum-looking flow alone.

### C. Location evidence
- `unknown`: default; no reliable site tie.
- `coarse_verified`: owner opt-in GPS or authorized site inventory, with stated accuracy.
- `site_verified`: authorized physical inspection tied to a site token and timestamp.
Pool server location, ASN registration, DNS answers, RIPE Atlas probes, VPN exit IPs and public Stratum handshakes never upgrade device location.

## Decision logic
- `pool_endpoint_live`: service endpoint only.
- `mining_traffic_likely`: repeated flow-level mining classifier evidence with calibrated false-positive rate; does not establish hardware or site.
- `asic_family_observed`: explicit trusted telemetry or physical inspection only.
- `active_mining_confirmed`: trusted device hashrate plus accepted-share evidence, or equivalent independent owner-authorized evidence.
- `local_device_confirmed`: site-verified location plus device-level mining confirmation. Otherwise do not count as a locally confirmed miner.

Do not combine all dimensions into one opaque score. Store separate confidence values for network classification, device identity, mining activity and location.

## VPN and proxy handling
A tunnel hides the inner endpoint from an outside observer. Flow metadata may still support a probabilistic mining-traffic classification, but it does not reveal the device's original IP or physical location. Store the observed egress role and mark device-origin location as not inferred. If a consented gateway operator supplies inner-flow labels, use only the authorized aggregate/device pseudonym supplied by that operator; do not attempt to reverse the tunnel.

## Validation plan before deployment
- Unit tests for expired/revoked consent, missing consent, malformed asset tokens, invalid signatures, and forbidden raw identifiers.
- Schema tests for unknown location, coarse verified location and site verified location.
- Golden flow dataset with benign long-lived traffic (VoIP, chat, backups, telemetry) and mining flows; split by site/device to prevent leakage.
- Report precision, recall, false-positive rate, calibration and performance separately for plaintext, TLS and VPN-labelled test cohorts.
- Shadow-mode deployment with no enforcement and human review of candidate classifications.
- Security review of key handling, signed timestamps, retention and access audit.

## Current evidence boundary
NEXRA's previous public Stratum handshakes verified pool endpoints, not miners. Existing public endpoint and RIPE Atlas observations do not provide authorized telemetry from devices in Varamin, Pishva, Qarchak, Pakdasht, Damavand or Pardis. Consequently the current verified local miner count remains zero; this is an evidence gap, not evidence that no miners exist.

## Explicit non-actions
No contact with Iranian companies, ISPs, agencies or individuals. No unauthorized access, port scanning of residential ranges, traffic interception, VPN deanonymization, credential collection, mining authorization or share submission.
