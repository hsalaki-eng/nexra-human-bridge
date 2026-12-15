# NEXRA Mobile-Operator Telemetry Pilot

**Status:** proposed integration specification. This document is not legal authorization to collect or process subscriber data.

## Objective

Test whether mobile-access networks operated by MCI (Hamrah-e Aval), MTN Irancell, or Rightel carry mining-related flows in the target counties: Varamin, Pakdasht, Pishva, Qarchak, Damavand, and Firuzkuh. The hypothesis that most unauthorized miners use mobile internet is unverified; the pilot is designed to measure it rather than assume it.

## Legal and privacy gate

- A mobile operator must voluntarily participate under its documented legal authority and written authorization, or provide data under a valid request from the competent public authority.
- NEXRA must not query operator subscriber systems, SIAM/LI systems, subscriber records, or location systems independently.
- No subscriber name, phone number, IMSI, IMEI, MSISDN, raw subscriber IP, exact cell coordinates, or packet payload may be exported to NEXRA.
- The operator retains all subscriber, CGNAT, RADIUS, DHCP, and radio-network mappings. NEXRA receives only operator-generated pseudonymous references and the minimum geographic granularity authorized for the pilot.
- The operator must approve purpose, geography, fields, retention, access, deletion, audit, and incident handling before production ingestion.

## Minimum data product

Preferred input is operator-side IPFIX/NetFlow or equivalent flow metadata, pre-filtered by the operator against a maintained list of independently verified mining-pool endpoints and protocol classifiers.

Each exported record should contain:
- operator-issued source ID and stable, non-identifying flow ID;
- observed start/end timestamps in UTC and transport protocol;
- destination IP/port or a controlled endpoint-catalog reference;
- protocol classification, classifier name/version, and confidence;
- repeated-session count and, only where protocol parsing is authorized and technically reliable, accepted-share or job-submission indicators;
- access type cellular;
- operator-generated pseudonymous session reference;
- coarse authorized geography (county/locality or approved coverage zone), not exact cell coordinates;
- evidence that the operator validated the session-to-geography association for the relevant time interval.

## CGNAT and mobile-network correlation

Mobile users commonly share public IPv4 addresses through carrier-grade NAT. A public IP address alone cannot identify a subscriber, device, cell, or county. If correlation is legally authorized, the operator performs the time-bounded join internally using its own CGNAT translation logs and session records. The operator then exports only a pseudonymous reference and approved coarse geography. NEXRA does not receive the raw mapping table.

Where the operator cannot reliably provide time-aligned NAT/session correlation, the record remains network-level evidence and must not be attributed to a local subscriber or county.

## Detection logic and evidence levels

1. Pool infrastructure signal: destination belongs to a known pool/proxy. This is not proof of mining by a subscriber.
2. Mining-flow candidate: repeated, sustained flow pattern plus a verified protocol signature or high-confidence classifier. Port number, traffic volume, or destination IP alone is insufficient.
3. Operator-correlated mobile candidate: candidate flow is associated by the operator with a cellular access session and an approved coarse geography.
4. Verified local evidence: multiple independent signals, time-aligned operator correlation, valid written scope, and NEXRA scoring threshold are all satisfied. This is still an evidence classification, not a legal finding of wrongdoing.

A user browsing a pool website, exchange, wallet, VPN, proxy, or cloud service must not be classified as a miner without mining-protocol evidence.

## Sampling and pilot design

- Begin with an operator-approved, time-limited pilot in one target county; expand only after validation.
- Use an agreed observation window and a comparison group of non-mining traffic to measure false positives.
- Report counts as aggregate sessions/candidates by county and operator, with confidence intervals and data-coverage notes.
- Compare operator totals only when sampling methods, retention, NAT handling, and classifier versions are comparable.
- To test the claim that mobile networks carry a majority of unauthorized mining, obtain a defensible denominator and representative coverage across mobile and fixed access networks. Do not extrapolate from one operator or one county.

## Security and retention

- Use source-specific ingest credentials and TLS.
- Keep raw flow IPs and all subscriber/device/NAT mapping data at the operator wherever possible.
- If a temporary raw field is strictly necessary for ingestion, isolate it in the operational store, restrict access, set a short operator-approved TTL, and exclude it from the analytics mirror.
- Export no packet payloads.
- Record authorization reference, data provenance, classifier version, retention deadline, and audit events for every source.
- Disable ingestion immediately when authorization expires or is withdrawn.

## Pilot acceptance checklist

- [ ] Written operator authorization and named data owner.
- [ ] Legal/privacy review of purpose, scope, fields, retention, and deletion.
- [ ] Operator confirms cellular access and CGNAT architecture.
- [ ] Operator performs NAT/session correlation internally; no raw subscriber mapping is exported.
- [ ] Mining endpoint catalog and classifier are versioned and independently validated.
- [ ] Synthetic test data passes the NEXRA gateway before production.
- [ ] False-positive review and comparison cohort agreed.
- [ ] First output is aggregate and explicitly marked provisional.
- [ ] No local attribution is made from pool endpoints, public IP geolocation, or traffic volume alone.