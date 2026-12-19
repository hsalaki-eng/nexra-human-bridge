# NEXRA Mining Radar — ADM2 crosswalk and VIIRS source audit (2026-12-18)

## Purpose
Record independently checked public source metadata and county identifiers for the seven Tehran Province target counties. This is a data-preparation note only; it is not evidence of mining activity.

## geoBoundaries source metadata
The live geoBoundaries Open API endpoint is:
https://www.geoboundaries.org/api/current/gbOpen/IRN/ADM2/

The API response reports:
- ADM2 feature count: 432
- Canonical unit: Shahrestan
- Boundary ID: IRN-ADM2-26516999
- Source: OpenStreetMap / Wambacher
- Boundary reference year: 2017
- Source data update date: 2023-01-19
- API build date: 2026-11-02
- License: Open Data Commons Open Database License 1.0
- Full GeoJSON URL: https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IRN/ADM2/geoBoundaries-IRN-ADM2.geojson

Important: API build date is not the boundary source-data update date.

## Independent county-name / identifier crosswalk
OpenAdminData's Tehran Province county index lists these county names and IDs:
| County | ID |
|---|---|
| Damavand | IR028002 |
| Firuzkuh | IR028003 |
| Qarchak | IR028004 |
| Pakdasht | IR028007 |
| Pardis | IR028008 |
| Pishva | IR028009 |
| Varamin | IR028016 |

Source: https://openadmindata.org/ir/provinces/tehran-ir028/

This crosswalk confirms the administrative names and IDs in a separate index, but it does NOT establish the exact geoBoundaries feature-property values. Do not copy these IDs into the geoBoundaries NAME_FIELD or assume shapeName spelling until the actual GeoJSON attributes have been inspected.

## VIIRS source audit
Official Earth Observation Group page:
https://eogdata.mines.edu/products/vnl/

Relevant verified details:
- Monthly cloud-free DNB composites provide avg_rade9h, cf_cvg, and cvg.
- The VCM and VCMSL configurations differ in treatment of stray-light-affected observations; VCMSL uses stray-light-corrected data and can have more coverage but reduced quality.
- EOG explicitly warns that zero radiance must not be interpreted as no lights when cloud-free observation coverage is absent or inadequate.
- Monthly files are GeoTIFF in EPSG:4326, nominal 15 arc-second resolution (~500 m at the Equator).
- Annual VNL V1 applies further filtering for ephemeral lights/background; annual VNL V2 documents outlier filtering aimed at removing fires and other ephemeral lights.

Method decision:
1. Keep VCM and VCMSL/VCMSLCFG product series separate.
2. Use cf_cvg as an observation-coverage diagnostic.
3. Do not infer miner presence from radiance changes.
4. Review seasonal, industrial, agricultural, road, construction, fire, and other lighting confounders.
5. The EOG page describes the monthly V1 configurations as vcm/vcmsl. The Earth Engine collection names VCMCFG/VCMSLCFG should be matched carefully to the downloaded file products before comparing results; do not assume naming equivalence without checking metadata.

## Current gate
- County names and independent IDs: cross-checked.
- geoBoundaries exact property names / feature values: not yet inspected from the GeoJSON bytes.
- VIIRS files downloaded and processed: not yet done.
- County-level VIIRS CSV: not yet produced.
- Any local mining activity: not verified.

## Next reproducible action
Retrieve the GeoJSON bytes from the API-provided download URL, inspect the schema and exact values for the seven county features, then lock the Earth Engine NAME_FIELD and TARGET_NAMES. Only after exact one-to-one matching should exports be enabled.
