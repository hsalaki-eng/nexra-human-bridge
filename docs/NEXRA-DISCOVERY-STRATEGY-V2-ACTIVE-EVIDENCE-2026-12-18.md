# NEXRA Discovery Strategy v2 — Active Evidence, Not Passive Waiting
Date: 2026-12-18
Status: strategy/design note; no new local miner detections claimed.

## Strategic premise
Do not optimize for collecting the largest number of weak signals. Optimize for the shortest path to a falsifiable, locally grounded conclusion. When passive observation is silent, distinguish target absent, target present but sensor blind, wrong sensor/time/scale, and evidence inaccessible. Silence is not a negative detection.

## Radar analogy translated safely
A radar transmits energy and measures a physical reflection. An internet-connected miner is not a passive radar reflector: arbitrary packets, scans, or probes do not reveal its physical location, and a response may come from a VPN exit, proxy, pool, hosting provider, or unrelated service. NEXRA's active pulse must be a consented, bounded challenge to an enrolled endpoint or a non-invasive measurement campaign with explicit authorization—not unsolicited probing of third-party devices or premises.

## Evidence acquisition modes
1. Passive public context (low cost, low specificity): public aggregate reports, public procurement/permit/inspection summaries, satellite night-light time series, public power-system reports. Use only as priors; never infer a private premise.
2. Authorized challenge-response (high specificity for enrolled devices): an owner-installed NEXRA agent receives a fresh random nonce, returns a signed response plus a minimal allowlisted telemetry summary, timestamp, consent receipt, and validity window. Reject replayed/stale responses. The signature proves key possession, not physical location or ASIC identity by itself.
3. Owner-authorized physical measurement (high local value): a qualified owner/electrician measures aggregate circuit/feeder power-quality or thermal/acoustic signals at an explicitly authorized boundary. Store coarse summaries, calibration metadata, duration, and uncertainty—not raw household traces or precise private locations.
4. Independent corroboration: require two genuinely independent local domains, persistence across multiple windows, alternative-explanation review, and explicit provenance. A pool endpoint, ASN, GeoIP, VPN exit, open port, or generic Stratum traffic is not a local evidence domain.

## Active-pulse design for voluntary endpoints
- Enrollment is initiated by the equipment owner; publish no unsolicited agent messages or registrations.
- Generate a cryptographically random one-time nonce with expiry and bind it to a consent receipt and device pseudonymous ID.
- Challenge only the endpoint explicitly registered by that owner, over its documented authenticated interface.
- Response fields: nonce, signature, coarse device family/model confidence, aggregate hashrate band, aggregate power band if measured, uptime band, firmware/software family, measurement time, sensor quality, and consent reference.
- Exclude serial numbers, MAC/IP addresses from analytical exports, worker names, wallet addresses, raw vendor payloads, and per-board fingerprints.
- Rate-limit; no port discovery, credential guessing, exploit attempts, or unsolicited traffic.
- A missing response means unknown (offline, blocked, expired, owner stopped service, network issue); never classify it as no miner.
- Challenge-response confirms a consenting endpoint's reported state; it does not prove its geographic location. Location needs a separately authorized and independently validated method.

## What to do when signals are silent
A. Check sensor health, coverage, calibration, timestamps, expected detection limits.
B. Change observation scale/time window (annual to monthly/daily; county to coarse regional aggregates) without drilling down to private premises.
C. Switch modality rather than intensify the same weak modality (night lights to authorized power-quality; public aggregates to voluntary endpoint attestation).
D. Run a control/negative-control test and compare with known non-mining loads.
E. If no lawful local evidence source exists, record not observable with current access and identify the minimum consented measurement needed. Do not convert uncertainty into a target list.

## Prioritization by expected information gain
Priority 1 — Voluntary owner-authorized telemetry pilot: fastest route to a direct, testable mining-state signal, but only for willing participants.
Priority 2 — Owner-authorized aggregate electrical measurement: strongest independent physical-domain corroboration where access exists; interpretation requires measurement-boundary and transformer context.
Priority 3 — Higher-temporal-resolution public VIIRS monthly/nightly products: useful for screening persistent area-level changes, but low specificity for ASICs and no premise-level attribution.
Priority 4 — Public aggregate administrative/energy evidence: useful for prioritization only; stale enforcement stories are not current detections.
Do not spend cycles expanding pool/ASN/IP inventories as a proxy for physical discovery.

## Decision thresholds
- Lead: one weak or non-local clue; no location claim.
- Authorized endpoint signal: fresh signed response from an enrolled endpoint; owner-reported operational status only.
- Local candidate: at least two independent local evidence domains, one of which is a physical measurement or independently validated local sensor; persistence and confounder review required.
- Verified local mining: evidence reviewed with documented chain of custody and a sufficiently precise, explicitly authorized measurement boundary. Never infer a private address from public telemetry.

## Immediate NEXRA work items
1. Correct VIIRS temporal-series handling: V22 is 2022 only; V21 covers 2013–2021; do not assume one collection contains 2012–2024. The 2012 special case must be sourced and handled separately.
2. Prefer monthly V1 composites for temporal screening where appropriate, with cf_cvg and product caveats retained; annual products remain context.
3. Add an opt-in challenge-response protocol specification and threat model before implementation.
4. Add an evidence-state taxonomy distinguishing unknown, not_observable, owner_reported_active, authorized_local_candidate, and verified_local.
5. Do not deploy probes or contact third parties. No external messages, registrations, or public posts are authorized by this design note.

## Known technical caveat: annual VIIRS collection
The Earth Engine catalog describes NOAA/VIIRS/DNB/ANNUAL_V22 as annual composite data for 2022; earlier years are in V21 (2013–2021). The current script's assumption of a single V22 collection filtered for all years 2012–2024 is invalid and must be fixed before extraction. V1 monthly composites are a distinct dataset with monthly coverage from 2012 onward, but they are not identically processed to annual V2.x and include different artifact handling. Preserve product/version metadata and do not silently splice series.