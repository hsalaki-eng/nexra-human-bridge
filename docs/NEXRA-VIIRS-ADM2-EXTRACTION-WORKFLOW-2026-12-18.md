# NEXRA VIIRS county-level extraction workflow — 2026-12-18

## Status
This is a reproducible extraction workflow, not an extraction result. No target-region raster has yet been downloaded or scored, and no local miner is confirmed.

## Public inputs
- NOAA/EOG VIIRS annual V2.2 in Earth Engine: `NOAA/VIIRS/DNB/ANNUAL_V22`, 2012–2024, 463.83 m pixels.
- County (shahrestan) boundaries: geoBoundaries Iran ADM2, documented as 432 Shahrestan units (not ADM3 Bakhsh). The current metadata reports source year 2017 (OpenStreetMap/Wambacher) and a 2026 build date; build date does not mean the underlying geometry is 2026-current. Use this layer for an initial reproducible comparison, but flag boundary vintage and validate names against an independent administrative index.
- Alternative administrative name index: OpenAdminData Tehran province ADM2 list. Use it only to cross-check names, not as the authoritative geometry.

## Execution
1. Download the Iran ADM2 (Shahrestan) GeoJSON from geoBoundaries, not the OCHA COD-AB ADM2 layer (which is described as Bakhsh/districts).
2. Upload it to the operator's own Earth Engine Assets (Earth Engine access/account may be required).
3. Inspect the first feature's properties. The script defaults to geoBoundaries' standardized `shapeName` property. Confirm that this property exists and that the seven English target names match exactly; the script prints a pre-flight match-count table. Set `ASSET_ID` and `NAME_FIELD` if needed.
4. Run the script in the Earth Engine Code Editor. Confirm every target has exactly one match and total matched feature count is 7; do not export if any match is zero or duplicated. If the names differ, inspect source properties and update `TARGET_NAMES` only after confirming equivalent county identities.
5. Start the CSV export task manually. No account registration, asset upload, or export was performed by this repository change.
6. Review observation coverage and sensitivity to the cloud-free threshold before comparing years.

## Metrics and interpretation
The script calculates Shahrestan-level mean radiance and mean `cf_cvg` / `cvg` after masking pixels with fewer than 20 cloud-free observations. The threshold is a screening parameter, not a validated universal quality cutoff. Run sensitivity checks (e.g. 10, 20, 30) and preserve the threshold in every output.

VIIRS measures nighttime radiance, not ASIC hardware, mining protocols, or electrical load. County averages can be driven by urban growth, industrial lighting, roads, seasonal activity, fires, outages, snow, and sensor/product effects. An anomaly is only a weak contextual prior and cannot establish mining or physical location.

## Privacy and spatial resolution
Only ADM2 Shahrestan-level statistics are exported. Do not export, retain, or publish building-level or household-level candidate locations. Do not infer individual premises from bright pixels. Any later 5 km grid analysis must remain aggregated and must not be used to identify a private site.

## Independent confirmation standard
A local mining candidate requires at least two genuinely independent, locally grounded evidence domains, persistence, authorization/consent where telemetry is involved, and review of plausible alternative explanations. Public pool infrastructure, VPN exit locations, GeoIP, ASN, open ports, or global pool statistics are not local evidence.

## Source links
- Earth Engine catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_ANNUAL_V22
- EOG product page: https://eogdata.mines.edu/products/vnl/
- geoBoundaries Iran ADM2 (Shahrestan) boundaries: https://www.geoboundaries.org/
- OpenAdminData Tehran province (name cross-check): https://openadmindata.org/ir/provinces/tehran-ir028/
- World Bank BlackMarblePy workflow (NASA VNP46A4 alternative; requires Earthdata token): https://worldbank.github.io/blackmarblepy/notebooks/blackmarblepy.html

## Boundary provenance caveat
The current API metadata identifies 432 ADM2 Shahrestan units, source `OpenStreetMap, Wambacher`, boundary year 2017, source-data update date 2023-01-19, and metadata build date 2026-11-02. Treat the geometry as a 2017-vintage source with later packaging, not as a verified 2026 official boundary set. Preserve these provenance fields in downstream outputs and cross-check Tehran county names before interpreting any trend.

## Current blockers
- Earth Engine access and boundary asset upload are operator-side prerequisites.
- ADM2 name-field mapping must be inspected against the downloaded source before execution.
- No VIIRS extraction or target-county comparison has been completed.
