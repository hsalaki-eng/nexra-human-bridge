# NEXRA Mining Radar — VIIRS fallback and preflight status
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Purpose
Keep the county-level nighttime-light screening reproducible even when Google Earth Engine access or an ADM2 asset is unavailable. This is a contextual lighting analysis only; it is not a miner detector and cannot identify individual buildings, devices, owners, or exact locations.

## New verified route that does not require Earth Engine
Earth Observation Group (EOG), Payne Institute, publishes monthly cloud-free VIIRS DNB composites as GeoTIFFs:
- Product landing page: https://eogdata.mines.edu/products/vnl/
- Monthly non-tiled download directory: https://eogdata.mines.edu/nighttime_light/monthly_notile/
- Monthly tiled download directory: https://eogdata.mines.edu/nighttime_light/monthly_tiled/

The EOG page documents:
- monthly file contents: avg_rade9h, cf_cvg, cvg;
- geographic CRS EPSG:4326 and 15 arc-second (~500 m at the Equator) grid;
- two configurations: vcm and vcmsl;
- the cf_cvg layer must be used for coverage QA; a zero radiance value alone does not establish that no lights were observed;
- VCMSL is a stray-light-corrected alternative with more coverage toward poles but potentially reduced quality;
- monthly V1 products are not a complete filter for temporary sources such as fires, boats, and aurora.

This route can be processed locally in QGIS/GDAL/Python after downloading the Iran-overlapping tile(s). It avoids dependence on a GEE account, but still requires the correct monthly files and a verified public ADM2 boundary dataset. It is not yet a completed extraction.

## Separate annual cross-check
EOG also publishes annual VNL products. Annual VNL V2.2 includes outlier-removal and background/lit-area processing, which can help flag whether persistent lighting patterns are stable rather than isolated monthly anomalies. This is a different processing product, not an independent sensor or independent evidence source. Do not treat agreement between monthly and annual EOG products as independent confirmation of mining.

## Boundary metadata located
The current geoBoundaries Open API endpoint for Iran ADM2 is:
https://www.geoboundaries.org/api/current/gbOpen/IRN/ADM2/

The API response reports:
- 432 ADM2 units;
- canonical unit name: Shahrestan;
- boundary ID: IRN-ADM2-26516999;
- source: OpenStreetMap, Wambacher;
- boundary year / represented year: 2017;
- source data update date: 2023-01-19;
- API build date: 2026-11-02;
- license: Open Data Commons Open Database License 1.0;
- full GeoJSON URL: https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IRN/ADM2/geoBoundaries-IRN-ADM2.geojson

Important: the 2026 API build date is not a claim that the underlying boundary geometry was updated in 2026; the metadata explicitly reports a 2017 boundary year and a 2023 source-data update. The API schema documents standardized fields including `shapeName`, but exact feature-name values for the seven target counties have not yet been inspected from the GeoJSON. Do not turn likely spellings into confirmed matches.

## County boundary gate
Target ADM2 areas remain:
Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, Pardis.
The exact GeoJSON property field and exact feature-name spellings have not yet been verified from the boundary file. Do not substitute guessed names or codes. Require exactly one match per target and exactly seven matched features before analysis.

## Script safety change
Updated `scripts/gee/nexra_viirs_adm2_screening.js`:
- Added `PREFLIGHT_CONFIRMED = false` as a manual export latch.
- Export task creation is blocked by default.
- Operator must inspect `nameAudit`, confirm seven rows each with `exact_match_count = 1`, confirm `targets.size() = 7`, then deliberately set the latch to true and rerun.
- Map centers on the complete boundary collection so an empty target match does not break map centering.
- This is a manual gate, not an automatic proof of correct geography.

## Data processing rules
1. Keep VCMCFG and VCMSLCFG as separate time series; compare only overlapping years.
2. Use cf_cvg for observation coverage and preserve coverage diagnostics in outputs.
3. Do not interpret radiance as a miner signal. Industrial facilities, greenhouses, roads, commercial lighting, construction, and seasonal activity are confounders.
4. Use county-level aggregates only in this stage; do not generate address- or building-level candidate lists.
5. A VIIRS anomaly may justify additional public-source review, never a claim that mining is present.
6. 2025 is the latest full calendar year in the current monthly catalog snapshot; 2026 is incomplete. Keep 2026 out of annual comparisons until all twelve monthly composites exist.

## Current status
- Script safety latch: committed and re-read from GitHub.
- EOG non-GEE download route: identified from the official EOG product page.
- Actual GeoTIFF downloads: not yet performed.
- Boundary file/property validation: not yet performed.
- County statistics/CSV: not yet generated.
- Mining presence in any target county: not confirmed.

## Next execution sequence
1. Obtain the public ADM2 boundary GeoJSON and inspect schema/name values.
2. Download a small test subset of EOG monthly files for a few representative months, both configurations only where available.
3. Verify file integrity, CRS, dimensions, band names, nodata and coverage.
4. Clip/aggregate to the seven verified county polygons; retain only county-level outputs.
5. Compare monthly weighted summaries with annual VNL V2.2 as a product-level sensitivity check.
6. Report anomalies only as lighting-context flags, with confounders and coverage caveats.
