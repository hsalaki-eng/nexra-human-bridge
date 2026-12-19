# NEXRA VIIRS county-level extraction workflow — 2026-12-18

## Status
This is a reproducible extraction workflow, not an extraction result. No target-region raster has yet been extracted or scored, and no local miner is confirmed. The current Earth Engine script uses monthly VIIRS V1 data; the workflow below supersedes the older annual-V2.2 wording in prior revisions.

## Public inputs and product choice
- Primary time series: `NOAA/VIIRS/DNB/MONTHLY_V1/VCMCFG` (monthly, bands `avg_rad` and `cf_cvg`, nominal pixel size 463.83 m). Earth Engine catalog availability currently extends from 2012-04-01 through 2026-09-01. 2012 is a partial calendar year (April–December); do not compare it as a complete year.
- Robustness/diagnostic series: `NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG`, the stray-light-corrected alternative, available from 2014-01-01. It also contains `avg_rad` and `cf_cvg`, at 463.83 m. It is not a drop-in continuation of VCMCFG: compare overlapping years (2014 onward) as a separate sensitivity series and do not splice the two products into one unqualified trend.
- Both V1 products are not fully artifact-clean: temporary lights such as fires, boats, and aurora are not filtered. VCMSLCFG corrects stray light but does not solve those other temporary-light confounders. The product documentation recommends using `cf_cvg`; a zero radiance value alone does not establish that no lights were observed.
- County (Shahrestan) boundaries: geoBoundaries Iran ADM2, 432 units. Current metadata reports source OpenStreetMap/Wambacher, boundary year 2017, source-data update 2023-01-19, and metadata build date 2026-11-02. The later build date does not make the underlying geometry current to 2026. Preserve this provenance and independently validate Tehran county names.

## Execution
1. Download the Iran ADM2 (Shahrestan) GeoJSON from the exact `gjDownloadURL` in the current geoBoundaries API response. Do not substitute an ADM3 or Bakhsh layer.
2. Upload it to the operator's own Earth Engine Assets (Earth Engine access/account may be required).
3. Inspect the first feature's properties. The script defaults to geoBoundaries' standardized `shapeName` property. Confirm that it exists and that the seven English target names match exactly; the script prints a pre-flight match-count table. Set `ASSET_ID` and `NAME_FIELD` if needed.
4. Run the script in Earth Engine Code Editor. Confirm every target has exactly one match and total matched feature count is 7; do not export if any match is zero or duplicated. If names differ, inspect source properties and update `TARGET_NAMES` only after confirming equivalent county identities.
5. Start the CSV export task manually. No account registration, asset upload, or export was performed by this repository change.
6. Review observation coverage and sensitivity to the cloud-free threshold before comparing years. The script now exports two separate product series: VCMCFG from 2012 and VCMSLCFG from 2014. It does not splice them. Each annual row includes the observed month count and a calendar-year completeness flag. The latest complete calendar year configured is 2025; 2026 is intentionally excluded because the catalog currently ends during that year. Retain the monthly inputs and coverage diagnostics where possible.

## Metrics and interpretation
The current script aggregates monthly radiance to calendar-year Shahrestan statistics using a coverage-weighted mean:
`sum(avg_rad × cf_cvg) / sum(cf_cvg)`.
It also records annual coverage diagnostics and masks pixels below the configured cloud-free observation threshold (default 20). The threshold is a screening parameter, not a validated universal quality cutoff. Run sensitivity checks (e.g. 10, 20, 30) and preserve the threshold in every output. Treat the partial 2012 year separately.
For the 2014-onward overlap, compare VCMCFG and VCMSLCFG independently; disagreement is a product-sensitivity flag, not evidence of mining.

VIIRS measures nighttime radiance, not ASIC hardware, mining protocols, or electrical load. County averages can be driven by urban growth, industrial lighting, roads, seasonal activity, fires, outages, snow, and sensor/product effects. An anomaly is only a weak contextual prior and cannot establish mining or physical location.

## Privacy and spatial resolution
Only ADM2 Shahrestan-level statistics are exported. Do not export, retain, or publish building-level or household-level candidate locations. Do not infer individual premises from bright pixels. Any later gridded analysis must remain aggregated and must not be used to identify a private site.

## Independent confirmation standard
A local mining candidate requires at least two genuinely independent, locally grounded evidence domains, persistence, authorization/consent where telemetry is involved, and review of plausible alternative explanations. Public pool infrastructure, VPN exit locations, GeoIP, ASN, open ports, or global pool statistics are not local evidence.

## Source links
- Earth Engine VCMCFG catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_MONTHLY_V1_VCMCFG
- Earth Engine VCMSLCFG catalog: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_MONTHLY_V1_VCMSLCFG
- geoBoundaries Iran ADM2 API: https://www.geoboundaries.org/api/current/gbOpen/IRN/ADM2/
- EOG product page: https://eogdata.mines.edu/products/vnl/
- OpenAdminData Tehran province (name cross-check only): https://openadmindata.org/ir/provinces/tehran-ir028/
- World Bank BlackMarblePy workflow (NASA VNP46A4 alternative; requires Earthdata token): https://worldbank.github.io/blackmarblepy/notebooks/blackmarblepy.html

## Boundary provenance caveat
The current API metadata identifies 432 ADM2 Shahrestan units, source `OpenStreetMap, Wambacher`, boundary year 2017, source-data update date 2023-01-19, and metadata build date 2026-11-02. Treat the geometry as a 2017-vintage source with later packaging, not as a verified 2026 official boundary set. Preserve these provenance fields in downstream outputs and cross-check Tehran county names before interpreting any trend.

## Name cross-check status
The independent OpenAdminData Tehran ADM2 index lists all seven target counties with matching English spellings: Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, and Pardis. This confirms the target-name vocabulary against an independent county index, but it does not prove that the geoBoundaries GeoJSON `shapeName` values match exactly. Direct retrieval of the GeoJSON payload was unavailable in this run; the script's exact-match preflight remains mandatory after the asset is uploaded.

## Current blockers
- Earth Engine access and boundary asset upload are operator-side prerequisites.
- Exact geoBoundaries `shapeName` values have not yet been inspected; the independent county index is a cross-check, not a substitute.
- No VIIRS extraction or target-county comparison has been completed.
- No VIIRS extraction or target-county comparison has been completed.
