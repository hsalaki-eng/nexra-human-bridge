# NEXRA Mining Radar — 50-step execution plan and forecast
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Executive status
This document completes the next 50-step work plan, its decision gates, forecasts, and stop conditions. It is a plan and execution control, not a claim that 50 field or Earth Engine operations have already run. Public-source research and repository corrections listed under "Completed in this planning cycle" were actually performed. Data extraction, asset upload, field measurement, and local-miner verification remain unperformed.

## Mission and evidence standard
Objective: assess whether there is defensible, locally grounded evidence of cryptocurrency mining activity across Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, Pardis, and surrounding rural areas. The current public VIIRS product is a coarse contextual screen only. A local candidate requires persistent evidence from at least two genuinely independent local domains, one of which must be physical or otherwise independently local. Verified local mining additionally requires lawful measurement boundaries, authorization/consent where applicable, provenance, and chain of custody.

Never equate pool infrastructure, public IP geolocation, VPN exits, ASN, open ports, global pool statistics, night-light radiance, or a public hardware listing with a miner's physical location. No private-network scans, unsolicited probing, access to third-party devices, household-level targeting, or outreach to Iranian authorities/telecoms.

## Completed in this planning cycle
1. Re-read the current VIIRS extraction script and workflow document from the project branch.
2. Rechecked the current Earth Engine catalog records for both monthly products.
3. Confirmed monthly cadence, bands `avg_rad` and `cf_cvg`, and nominal 463.83 m pixel size.
4. Confirmed the documented limitations: temporary lights are not comprehensively filtered and `cf_cvg` is needed for observation quality.
5. Rechecked the independent Tehran county index and confirmed the seven target county English names occur in that index.
6. Confirmed this does not prove exact spelling in the geoBoundaries GeoJSON `shapeName` property.
7. Corrected the dual-product FeatureCollection merge in the GEE script to use an explicit `merge()` rather than constructing a collection from an array of computed collections.
8. Updated the extraction script and fetched it back from GitHub to verify the committed source.
9. Preserved separate product identities and overlap-only comparisons.
10. Set the extraction horizon to complete calendar years through 2025; 2026 remains excluded because the current monthly catalog endpoint is September 2026, not a full year.

## The next 50 controlled steps

### Phase A — Input integrity and reproducibility
1. Retrieve the live geoBoundaries Iran ADM2 API metadata.
2. Capture the exact `gjDownloadURL` returned by that API response.
3. Download the ADM2 GeoJSON without substituting an ADM3/Bakhsh layer.
4. Validate that the payload is parseable GeoJSON.
5. Record the dataset release, source, source vintage, and retrieval timestamp.
6. Inspect feature count and geometry types.
7. Inspect all property names, especially `shapeName`.
8. Extract the seven target county names from the GeoJSON itself.
9. Compare those names against the independent Tehran county index.
10. Stop the extraction if any target name is absent, duplicated, or ambiguous; correct the mapping only from source evidence.

### Phase B — Earth Engine preflight
11. Confirm the operator's Earth Engine access and project context.
12. Upload the validated ADM2 boundary asset to the operator-controlled account.
13. Set the exact asset identifier in the script.
14. Set the verified name property.
15. Run the preflight exact-match count for all seven targets.
16. Require exactly one match per county and exactly seven total features.
17. Confirm no geometry is empty or invalid.
18. Confirm all seven geometries are in the intended Tehran-province geography.
19. Run a small one-year, one-product smoke test before the full export.
20. Stop if the asset, name audit, or smoke test fails; do not export partial or misidentified counties.

### Phase C — VIIRS extraction and quality controls
21. Query monthly VCMCFG and VCMSLCFG separately.
22. Confirm the month count for each requested calendar year and product.
23. Keep the 2012 VCMCFG partial year flagged and out of full-year trend comparisons.
24. Keep VCMSLCFG's 2014 start separate; do not backfill it with VCMCFG.
25. Use `cf_cvg` as the observation-coverage diagnostic.
26. Compute the coverage-weighted annual radiance for each pixel.
27. Apply the documented coverage threshold and retain threshold metadata.
28. Run sensitivity variants at thresholds 10, 20, and 30.
29. Export county-level statistics only, retaining product, year, coverage, threshold, scale, and aggregation metadata.
30. Verify expected row counts, missing values, month counts, and export integrity before analysis.

### Phase D — Screening, confounders, and independent corroboration
31. Compare the two products only in their shared years.
32. Quantify county-level changes without treating small differences as meaningful by default.
33. Test persistence across multiple months/years rather than one-off brightness spikes.
34. Flag likely urban-growth, road, industrial-lighting, seasonal, fire, outage, snow, and product artifacts.
35. Compare the target counties with suitable non-target/control counties at the same administrative level.
36. Separate county-wide mean radiance from robust summaries (median/quantiles) if the chosen export supports them.
37. Record uncertainty and data coverage alongside every anomaly.
38. Treat any VIIRS anomaly as a weak contextual prior only.
39. Seek a second independent, locally grounded evidence domain only through lawful public aggregate data or explicit owner-authorized measurement.
40. Do not elevate a location to "local candidate" unless independent evidence, persistence, and alternative-explanation review all pass.

### Phase E — Validation, reporting, and decision
41. Audit provenance and independence groups for every evidence item.
42. Verify that no source is merely a derivative of the same upstream dataset.
43. Review whether evidence actually localizes activity or only infrastructure/traffic.
44. Apply the classification ladder: lead → authorized endpoint signal → local candidate → verified local mining.
45. Keep endpoint challenge-response strictly opt-in, owner-authorized, nonce-protected, time-limited, and privacy-minimized.
46. Keep challenge-response claims limited to endpoint key possession and reported state; it does not prove physical location.
47. Require lawful physical measurement and chain of custody before "verified local mining".
48. Produce a county-level report with evidence, uncertainty, limitations, and explicit unknowns.
49. Update the project archive with source snapshots, scripts, output checksums, and a reproducibility manifest.
50. Stop and request the user's decision at the first unmet external prerequisite or after the 50-step plan is completed; do not silently proceed into account actions, external contact, spending, or field intervention.

## Forecasts and hypotheses (not findings)
- Most likely immediate outcome: VIIRS will characterize broad nighttime-light patterns, but will not isolate mining as a unique signal at county scale.
- Likely source-data issue: exact `shapeName` values may differ in punctuation, transliteration, or spelling from the independent county index; the exact-match preflight is therefore a real gate, not ceremony.
- Likely analytical issue: urban, industrial, transport, and seasonal lighting will dominate county-level radiance variance. A high or rising value is not a mining-specific signature.
- Product comparison may reveal differences around stray-light correction and twilight artifacts; disagreement should lower confidence rather than create a mining lead.
- A strong mining-specific conclusion from VIIRS alone is unlikely. The realistic value is prioritizing where independent, lawful, aggregated evidence might be useful.
- The highest-value route to local confirmation remains owner-authorized telemetry combined with an independent, lawful physical/aggregate measurement domain. Without such access, the honest status remains "not observable with current access".
- No defensible probability of a miner being present in any named county can be assigned from the evidence currently available. No county ranking is justified before the actual extraction and confounder review.

## Decision gates
- Gate 0: exact boundary asset and county-name audit.
- Gate 1: successful smoke test and complete, validated county export.
- Gate 2: stable anomalies across quality thresholds and both products where overlap exists.
- Gate 3: independent local evidence domain and persistence.
- Gate 4: authorized verification with chain of custody.
Failure at any gate returns the status to "unknown / not observable"; it does not imply absence.

## Current blockers and handoff
- Earth Engine execution requires the operator's account and a valid ADM2 asset identifier.
- The geoBoundaries GeoJSON payload and exact `shapeName` values were not retrievable in the current planning cycle; the independent county index is not a substitute.
- No VIIRS CSV has been generated or analyzed.
- No local telemetry source is registered and no local miner has been verified.
- No external party was contacted; no account was changed; no paid service was used.

## Source references
- Earth Engine VCMCFG catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_MONTHLY_V1_VCMCFG
- Earth Engine VCMSLCFG catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_MONTHLY_V1_VCMSLCFG
- geoBoundaries Iran ADM2 API: https://www.geoboundaries.org/api/current/gbOpen/IRN/ADM2/
- Independent Tehran county index: https://openadmindata.org/ir/provinces/tehran-ir028/
