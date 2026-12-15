# NEXRA access-network fingerprinting and operator metadata

**Status:** research/design specification. This layer classifies public network infrastructure and consented/local test observations; it does not identify subscribers or prove that a miner is present. No contact or correspondence with any company, ISP, operator, or government body inside Iran.

## Objective

Add a bounded evidence layer that can improve the interpretation of public IP, ASN, DNS, and mining-pool infrastructure observations in Varamin and nearby areas. It records which access technology or public operator/network family an observation is consistent with, while keeping operator identity, device identity, and physical miner location as separate concepts.

The layer is designed for passive public sources and measurements from equipment the operator owns or is explicitly authorized to test. It is not a method for obtaining ISP subscriber/session records.

## Identifier semantics

| Field | What it can support | What it cannot establish |
|---|---|---|
| MCC + MNC / PLMN | Public mobile network identity (subject to current allocation data) | Subscriber identity, exact device location, or mining activity |
| LTE TAC | Tracking-area context | A unique cell or a precise address |
| LTE ECI / ECGI | Cell identity within a PLMN; ECGI combines PLMN identity and ECI | That a particular miner used the cell |
| 5G TAC / NCI / NCGI | Tracking-area and NR cell identity context | Subscriber identity or physical miner presence |
| VPI / VCI | ATM virtual-path/channel identifiers on applicable DSL access segments | A globally unique ISP, subscriber, or geographic identifier |
| Access technology | Whether an observation is consistent with ADSL/ATM, VDSL/Ethernet, FTTH, LTE, NR, etc. | The identity of the user or endpoint behind NAT |
| ASN / prefix / RDAP organisation | Public routing-origin and allocation context | The physical location of a particular customer |
| PTR / DNS history / TLS certificate metadata | Service and infrastructure relationships over time | Proof of a miner or a physical server location |

### VPI/VCI handling

VPI/VCI belongs to ATM forwarding context. Values such as 0/35 may be common in a particular DSL provisioning environment, but are not unique identifiers and must never be treated as a subscriber key. Record them only when directly observed on a lawfully accessible modem/test line or in an openly published configuration, with source and observation time. Do not infer VPI/VCI from an IP address.

Where the access network uses Ethernet-based VDSL or FTTH, VPI/VCI may not exist in the relevant access path. Store the access technology separately and allow VPI/VCI to be null.

Reference: RFC 5687, https://www.rfc-editor.org/rfc/rfc5687.html

### Mobile network identifiers

Use the current ITU-T E.212 allocation material and ITU Operational Bulletins as the authoritative source for MCC/MNC assignments. Treat third-party MCC/MNC lookup sites and static code lists as discovery aids only; record their publication/retrieval date and verify against ITU material before promoting an assignment to high confidence.

- ITU-T E.212 (in-force edition): https://www.itu.int/rec/T-REC-E.212/en
- ITU Operational Bulletins: https://www.itu.int/ituob/
- 3GPP TS 23.003 / ETSI specifications define the relevant PLMN and cell-identity structures. Example LTE ECGI definition: https://www.etsi.org/deliver/etsi_ts/123000_123099/123003/15.07.00_60/ts_123003v150700p.pdf

For any cell dataset, retain the original publisher, licensing/terms, cell record timestamp, coordinate precision, and whether the data is operator-published or crowdsourced. A crowdsourced cell coordinate is an estimate, not authoritative tower surveying. TAC is an area-level identifier and must not be plotted as if it were one cell. ECI/ECGI and NCI/NCGI can identify a cell within a PLMN, but their geographic coordinates still require an independent, sourced cell-location record.

#### Iran MCC/MNC seed reference — dated, not assumed current

ITU Operational Bulletin No. 1260 (2023), reproducing a CRA notification dated 28 August 2022, published the following Iran MCC/MNC assignments. This is a dated seed dataset for discovery and parser tests, not a guarantee that every assignment remains active today. The importer must preserve the bulletin identifier and date and reconcile later bulletins before marking a code current.

| MCC-MNC | Network name in ITU bulletin |
|---|---|
| 432-11 | MCI (Mobile Communications of Iran) |
| 432-20 | RIGHTEL |
| 432-32 | TCI (Telecommunication Company of Iran) |
| 432-35 | IRANCELL |
| 432-70 | TCI (Telecommunication Company of Iran) |
| 432-52 | ASIATECH |
| 432-44 | ERTEBATAT MOBIN NET |
| 432-45 | FARABORD DADEHAYE IRANIAN |
| 432-50 | SHATEL |
| 432-51 | PISHGAMAN TOSE-E ERTEBATAT |
| 432-71 | ERTEBATAT KOOHE NOOR |
| 432-93 | ERTEBATAT FARZANEGAN PARS |
| 432-01 through 432-09, 432-12 through 432-14, 432-46, 432-49 | Additional entries listed in the same bulletin; retain exact per-code names from the source rather than collapsing them into a single operator |

Source: ITU Operational Bulletin No. 1260, Iran MNC update, https://www.itu.int/dms_pub/itu-t/opb/sp/T-SP-OB.1260-2023-OAS-PDF-E.pdf#page=9 ; corroborating annex: ITU OB No. 1280, https://www.itu.int/dms_pub/itu-t/opb/sp/T-SP-OB.1280-2023-OAS-PDF-E.pdf#page=45

Do not assume that a SIM's home PLMN necessarily equals the visited radio network or the ISP carrying a particular public IP. Roaming, MVNO arrangements, private APNs, multi-access routing, VPNs and carrier-grade NAT can all break a naive one-to-one mapping.

## Permitted data inputs

1. Public ITU allocation records and bulletins for MCC/MNC.
2. Public standards documents for identifier semantics.
3. Public RDAP, RIR, BGP/ASN, DNS, PTR, TLS-certificate-transparency and passive-DNS observations, subject to source terms.
4. Publicly available cell-location datasets where licensing permits; preserve provider and confidence.
5. Measurements from the user's own modem/router or test SIM/device, only with explicit local authorization and without collecting other subscribers' traffic or identifiers.
6. Public pool endpoints and public aggregate pool APIs, kept in a separate evidence scope.

Do not collect, infer, buy, scrape, or attempt to access IMSI, IMEI, MSISDN, private CDRs, GTP identifiers tied to individuals, subscriber account data, private operator session logs, credentials, or non-public cell/session mappings. Do not bypass authentication or access controls.

## Suggested normalized schema

### `radar_access_network_observations`

- `observation_id` — stable internal ID.
- `observed_at` — UTC timestamp of observation.
- `source_type` — `itu_allocation`, `public_cell_dataset`, `owned_router_test`, `public_routing`, `rdap`, `dns`, `tls_ct`, etc.
- `source_name`, `source_url`, `source_record_id`, `source_license`.
- `access_technology` — enum: `ADSL_ATM`, `VDSL_ETHERNET`, `FTTH`, `LTE`, `NR5G`, `UNKNOWN`.
- `mcc`, `mnc`, `plmn`, `tac`, `eci`, `ecgi`, `nci`, `ncgi` — nullable, only when legitimately observed or sourced.
- `vpi`, `vci` — nullable, only for applicable ATM contexts.
- `asn`, `ip_prefix`, `rdap_org`, `ptr_name`, `dns_name`, `tls_cert_fingerprint` — public infrastructure fields; minimize retention and avoid personal data.
- `geo_scope` — `none`, `country`, `region`, `cell_estimate`; never silently upgrade precision.
- `latitude`, `longitude`, `geo_accuracy_m` — nullable and only populated from a sourced location record.
- `evidence_scope` — e.g. `Public-network-metadata`, `Owned-device-test`, `Public-cell-dataset`.
- `confidence` — calibrated value or ordinal; do not imply statistical calibration until validated.
- `limitations`, `review_status`, `raw_evidence_hash`.

### Separation from mining detections

Keep this table separate from `radar_local_miner_detections` and from pool/chain observations. A network-operator match is contextual metadata, not a mining detection. A local miner finding requires a separate direct and lawful evidence item, such as a user-authorized device observation or a credible independently published local incident report.

## Evidence scoring rules

- MCC/MNC match alone: operator-context only; no local-miner score.
- ASN/RDAP/GeoIP match alone: network-allocation context only; no local-miner score.
- TAC alone: tracking-area context only; no exact-cell or address claim.
- ECI/ECGI/NCI/NCGI plus a licensed, timestamped cell-location record: cell-level geographic context with source-specific uncertainty; still no miner attribution.
- VPI/VCI alone: no operator or subscriber attribution.
- A public pool endpoint labelled `ir` by its provider: provider-designated region evidence only.
- A public pool endpoint plus a network allocation and geolocation estimate: stronger infrastructure context, still not evidence that miners are physically in that city.
- Mining evidence must be independently observed and separately linked to the local geography. Never add scores by counting multiple fields derived from the same underlying source as independent evidence.

## Quality and anti-correlation controls

1. Store raw source URL, retrieval timestamp, source publication timestamp, and content hash.
2. Track stale records and changed MCC/MNC assignments; never overwrite history.
3. Distinguish provider-published, registry-published, crowdsourced, and inferred data.
4. Detect duplicate/derived observations so one source cannot inflate confidence.
5. Record uncertainty radius and coordinate precision for cell datasets.
6. Do not interpret a public IP's GeoIP as the physical position of a NATed subscriber.
7. Do not merge pool worker counts, public payout flows, mobile cell counts, or access-network observations into a city-level miner count.
8. Keep all claims reproducible from cited source records.

## Implementation sequence

1. Add a versioned MCC/MNC reference importer sourced from ITU records; preserve source version and retrieval date.
2. Add a schema migration for the observation table; nullable identifier fields and explicit evidence scope are mandatory.
3. Add source adapters for public RDAP/BGP and permitted cell datasets; do not add active scanning.
4. Add validation tests: VPI/VCI cannot create subscriber attribution; TAC cannot be rendered as a cell point; GeoIP cannot set local-miner=true; an operator match cannot raise local miner confidence; unknown/stale MNC assignments remain unresolved.
5. Add a dashboard layer for access-network context, visually distinct from local detections and pool infrastructure.
6. Only after data provenance and tests are in place, consider a limited Varamin-area pilot using public data and the user's own authorized equipment measurements.

## Acceptance criteria

- No private subscriber/session identifiers or records are ingested.
- No domestic Iranian company or authority is contacted.
- Every displayed operator/cell label has a source and as-of date.
- Every cell coordinate has provenance and uncertainty.
- VPI/VCI values are never used as unique identifiers.
- Network context cannot independently trigger a local miner detection.
- The API and dashboard expose evidence scope and limitations alongside each observation.

## Research references

- ITU-T E.212 (06/2024), in force: https://www.itu.int/rec/T-REC-E.212/en
- ITU Operational Bulletin No. 1260, Iran MNC update: https://www.itu.int/dms_pub/itu-t/opb/sp/T-SP-OB.1260-2023-OAS-PDF-E.pdf#page=9
- ITU Operational Bulletin No. 1280: https://www.itu.int/dms_pub/itu-t/opb/sp/T-SP-OB.1280-2023-OAS-PDF-E.pdf#page=45
- RFC 5687, https://www.rfc-editor.org/rfc/rfc5687.html
- ETSI TS 123 003 / 3GPP TS 23.003 (LTE ECI/ECGI structure): https://www.etsi.org/deliver/etsi_ts/123000_123099/123003/15.07.00_60/ts_123003v150700p.pdf
