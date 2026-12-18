# NEXRA VIIRS county-level extraction workflow — 2026-12-18

## Status
This is a reproducible extraction workflow, not an extraction result. No target-region raster has yet been downloaded or scored, and no local miner is confirmed.

## Public inputs
- NOAA/EOG VIIRS annual V2.2 in Earth Engine: `NOAA/VIIRS/DNB/ANNUAL_V22`, 2012–2024, 463.83 m pixels.
- Public Iran ADM0–ADM2 boundaries from HDX/OCHA COD-AB. The dataset has ADM1 and ADM2 divisions and was reviewed for accuracy/completeness in October 2024; its boundary geometry was last edited in May 2019.
- Alternative administrative name index: OpenAdminData Tehran province ADM2 list. Use it only to cross-check names, not as the authoritative geometry.

## Execution
1. Download the Iran ADM2 GeoJSON from the HDX dataset page.
2. Upload it to the operator's own Earth Engine Assets (Earth Engine access/account may be required).
3. Inspect the first feature's properties. Set `ASSET_ID` and `NAME_FIELD` in `scripts/gee/nexra_viirs_adm2_screening.js`.
4. Run the script in the Earth Engine Code Editor. Confirm that all seven target ADM2 names match; do not proceed if any are missing or duplicated.
5. Start the CSV export task manually. No account registration, asset upload, or export was performed by this repository change.
6. Review observation coverage and sensitivity to the cloud-free threshold before comparing years.

## Metrics and interpretation
The script calculates county-level mean radiance and mean `cf_cvg` / `cvg` after masking pixels with fewer than 20 cloud-free observations. The threshold is a screening parameter, not a validated universal quality cutoff. Run sensitivity checks (e.g. 10, 20, 30) and preserve the threshold in every output.

VIIRS measures nighttime radiance, not ASIC hardware, mining protocols, or electrical load. County averages can be driven by urban growth, industrial lighting, roads, seasonal activity, fires, outages, snow, and sensor/product effects. An anomaly is only a weak contextual prior and cannot establish mining or physical location.

## Privacy and spatial resolution
Only ADM2 county-level statistics are exported. Do not export, retain, or publish building-level or household-level candidate locations. Do not infer individual premises from bright pixels. Any later 5 km grid analysis must remain aggregated and must not be used to identify a private site.

## Independent confirmation standard
A local mining candidate requires at least two genuinely independent, locally grounded evidence domains, persistence, authorization/consent where telemetry is involved, and review of plausible alternative explanations. Public pool infrastructure, VPN exit locations, GeoIP, ASN, open ports, or global pool statistics are not local evidence.

## Source links
- Earth Engine catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_ANNUAL_V22
- EOG product page: https://eogdata.mines.edu/products/vnl/
- HDX/OCHA Iran boundaries: https://data.humdata.org/dataset/cod-ab-irn
- OpenAdminData Tehran province: https://openadmindata.org/ir/provinces/tehran-ir028/
- World Bank BlackMarblePy workflow (NASA VNP46A4 alternative; requires Earthdata token): https://worldbank.github.io/blackmarblepy/notebooks/blackmarblepy.html

## Current blockers
- Earth Engine access and boundary asset upload are operator-side prerequisites.
- ADM2 name-field mapping must be inspected against the downloaded source before execution.
- No VIIRS extraction or target-county comparison has been completed.
