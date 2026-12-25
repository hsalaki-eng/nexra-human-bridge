# NEXRA — NASA Black Marble direct LAADS access

Date: 2026-12-18  
Branch: `research/public-infrastructure-intel`

## Verified source and product

NASA's Data.gov catalogue identifies VNP46A3 Collection 2 as a public monthly, moonlight- and atmosphere-corrected nighttime-lights product, global at 15 arc-second grid spacing, beginning 2012-01-01. The catalogue reports the dataset updated 2026-12-01 and temporal coverage through 2026-11-23:
- https://catalog.data.gov/dataset/viirs-npp-lunar-brdf-adjusted-nighttime-lights-monthly-l3-global-15-arc-second-linear-lat-
- DOI/product identifier: 10.5067/VIIRS/VNP46A3.002
- Product archive: https://ladsweb.modaps.eosdis.nasa.gov/archive/allData/5200/VNP46A3/

The official LAADS archive uses year / Julian-day directories. The 2026 directory was observed to contain monthly starting-day folders (001, 032, 060, 091, 121, 152, 182, 213, 244, 274, 305). The 2026/001 listing contains Collection 002 HDF5 granules, including:
`VNP46A3.A2026001.h23v05.002.2026041165516.h5` (91.91 MB).
This confirms that the h23v05 granule is present for January 2026; it does not yet prove that h23v05 alone covers every target county. Tile coverage must be validated against authoritative county geometries before final processing.

LAADS archive listing page gives the download pattern and states that an Earthdata Download Token can be used as a bearer token. A LAADS-specific token may improve speed, but the page reported that LAADS token generation was temporarily unavailable; an Earthdata Download token is the documented fallback.

## Implemented

Added:
- `scripts/viirs/nexra_blackmarble_inventory.py`

Commit:
- `18ab43b3f05cf925def301d5fab109e448e9fbc9`

The script:
- inventories monthly VNP46A3 directories (default 2012–2026);
- filters filenames by requested tile IDs (default h23v05, provisional);
- writes a JSON manifest;
- is read-only unless `--download` is explicitly supplied;
- requires `NASA_EARTHDATA_TOKEN` from the environment for downloads;
- records listing/download failures and warns against interpreting missing granules or zero radiance as absence of mining.

GitHub read-back verification completed; fetched file SHA:
`23aa27201e9b70312ed29e52d405a8281397461b`.

## Important limitations / next gates

1. No satellite granule has been downloaded by this workflow yet.
2. The script has not yet been executed against LAADS from the user's Termux/device or another authorized runtime.
3. Validate tile footprint intersection with the seven county polygons; expand the tile list if required.
4. Inspect the HDF-EOS5 SDS names, scale factors, fill values, and mandatory QA layers using the official Black Marble Collection 2 user guide before calculating statistics.
5. Produce county-level monthly statistics with valid-observation counts and QA coverage; do not make property-level or individual-level inferences.
6. Nighttime lights are contextual infrastructure/activity indicators, not a miner-specific signature. A detected radiance anomaly cannot independently establish mining.

## Independent corroboration

VIIRS Nightfire is a separate product for thermal/combustion-source detection using infrared bands and Planck-curve fitting. Its access is subject to a data-use license (effective 2025-01-10). It is not a direct ASIC/miner detector and should not be treated as one:
- https://eogdata.mines.edu/products/vnf/

## Current status

- Product and official archive access path: verified.
- Monthly directory structure: verified.
- One 2026 h23v05 granule listing: verified.
- Downloader/inventory script: committed and read back.
- Actual download, HDF inspection, county extraction, and mining-specific corroboration: pending.


## Collection 2 processing rules confirmed from NASA User Guide

Official guide:
https://landweb.modaps.eosdis.nasa.gov/data/userguide/BlackMarbleUserGuide_Collection2.0_20241203.pdf

For VNP46A3, the relevant monthly SDS families include:
- `NearNadir_Composite_Snow_Free` and corresponding `_Num`, `_Quality`, `_Std`;
- `OffNadir_Composite_Snow_Free` and corresponding ancillary layers;
- equivalent snow-covered and all-angle families.

The `NearNadir_Composite_Snow_Free_Quality` values are:
- 0 = good quality;
- 1 = poor quality;
- 2 = gap-filled;
- 255 = fill value.

The corresponding `_Num` layer reports the number of observations; `_Std` reports standard deviation. These are required quality/coverage context, not optional decoration. A defensible primary monthly statistic should prioritize quality 0 pixels and report quality 1/2 coverage separately rather than silently mixing gap-filled values into a current-activity estimate.

NASA notes that the monthly composite can include temporal gap filling and, for remaining outliers, monthly climatology; the quality flag and latest high-quality observation metadata are necessary to judge recency. The guide also documents 15 arc-second geographic grid cells and approximately 10° x 10° non-overlapping land tiles.

Source citations for implementation:
- Guide overview and monthly-composite behavior: sections 2.3 and 3.3.
- SDS names and quality definitions: section 5.3 and Appendix C.
- Dataset attributes identify `NearNadir_Composite_Snow_Free` in nW/(cm² sr), `_Num`, `_Quality`, and `_Std`.

This reinforces the limitation: Black Marble is a night-light time series, not a direct miner detector. Any anomaly must be interpreted with industrial/urban lighting, seasonal conditions, fires, gas flares, outages, and data-quality artifacts considered.

## Archive verification update (2026-12-18)

Direct LAADS archive pages were independently opened for:
- 2025-01 monthly directory: `/archive/allData/5200/VNP46A3/2025/001/`
- 2026-01 monthly directory: `/archive/allData/5200/VNP46A3/2026/001/`

Both listings contain an `h23v05` granule:
- 2025: `VNP46A3.A2025001.h23v05.002.2026064125012.h5` (89.51 MB).
- 2026: `VNP46A3.A2026001.h23v05.002.2026041165516.h5` (91.91 MB).

This upgrades the archive evidence from one monthly example to two annual examples, but it is still only a granule-availability check—not a tile-footprint intersection or evidence of any miner.

### API compatibility correction

NASA's current LAADS documentation states that LAADS Web Service Classic was retired on 2026-08-31 and replaced by API-V2. New automation should use API-V2 rather than the retired Classic API. The archive's human-readable directory index remains useful for manual verification. Scripted downloads require an Earthdata/LAADS download token; no token has been accessed or embedded in this repository.

Official references:
- LAADS API-V2 quick start: https://ladsweb.modaps.eosdis.nasa.gov/tools-and-services/api-v2/quick-start-guide/
- LAADS API migration notice: https://ladsweb.modaps.eosdis.nasa.gov/learn/using-laads-apis/
- Verified 2025 monthly index: https://ladsweb.modaps.eosdis.nasa.gov/archive/allData/5200/VNP46A3/2025/001/
- Verified 2026 monthly index: https://ladsweb.modaps.eosdis.nasa.gov/archive/allData/5200/VNP46A3/2026/001/

### Next technical gate

Before downloading a 15-year time series, establish the seven-county polygon-to-tile intersection from the actual boundary geometries, then request only the necessary tile/month granules through API-V2. This avoids downloading unrelated global tiles and reduces storage and processing cost.

## Seven target county centroids and provisional tile check

OpenAdminData's Tehran province API returns these county centroid coordinates (WGS84) for the seven target counties:

| County | ID | Latitude | Longitude |
|---|---|---:|---:|
| Damavand | IR028002 | 35.618 | 52.169 |
| Firuzkuh | IR028003 | 35.637 | 52.703 |
| Qarchak | IR028004 | 35.417 | 51.572 |
| Pakdasht | IR028007 | 35.443 | 51.777 |
| Pardis | IR028008 | 35.670 | 51.786 |
| Pishva | IR028009 | 35.328 | 51.752 |
| Varamin | IR028016 | 35.140 | 51.730 |

Source: https://api.openadmindata.org/api/v1/ir/province/tehran-ir028.json

All seven centroids fall in the same nominal 10-degree VIIRS tile cell, provisionally h23v05. This is a centroid-based candidate check only. It does not replace intersection of full county polygons with the exact sinusoidal tile footprint; county edges and source geometry must still be checked before declaring one tile sufficient.

geoBoundaries current ADM2 metadata was also rechecked:
- 432 Iranian ADM2 units; boundary source OSM/Wambacher.
- Boundary reference year 2017; source data update 2023-01-19; API build date 2026-11-02.
- Full GeoJSON: https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IRN/ADM2/geoBoundaries-IRN-ADM2.geojson

Do not confuse the API build date with the boundary source-data date. The seven centroids are useful for a preliminary tile selection, but not a claim that county boundaries are current or legally authoritative.

## Polygon-to-tile preflight tool added

Added:
- `scripts/viirs/nexra_blackmarble_tile_preflight.py`

The tool obtains the public geoBoundaries IRN ADM2 metadata/GeoJSON, matches the seven named county polygons, projects them into the MODIS/VIIRS sinusoidal grid, and reports the exact tile polygons intersecting each county. It writes a JSON manifest and exits nonzero if any county cannot be uniquely matched or has invalid geometry. It requires geopandas, shapely, and pyproj; it does not download any VNP46A3 science granules.

Commit:
- `d426a7a4b955e9e8e63396548821df808c25f574`

GitHub read-back verification:
- Blob SHA: `eaa5ed8bb27245488c6bd7541903e51496a4eee4`
- File exists at the expected branch path.

Run from repository root:
```bash
python scripts/viirs/nexra_blackmarble_tile_preflight.py --out data/blackmarble/tile_intersection_preflight.json
```

Execution status: source creation and GitHub read-back are verified; the script has not yet been executed against the live GeoJSON in a Python GIS runtime. Therefore h23v05 remains a provisional tile candidate until the geometry preflight produces its manifest.

## API-V2 implementation migration (2026-12-18)

NASA's API-V2 content specification confirms:
- `GET /api/v2/content/archives` accepts product, temporal-range and geographic-region filters.
- Region filters support `[TILE]HxxVyy`, WKT, polygon and bounding-box forms.
- The API returns HTML for archive listings; metadata endpoints return JSON.
- Automated downloads require a valid access token. Interactive browser downloads require a signed-in session.
- NASA states LAADS Classic retired on 2026-08-31; API-V2 is the supported replacement.

Official documentation:
- https://ladsweb.modaps.eosdis.nasa.gov/tools-and-services/api-v2/specs/content
- https://ladsweb.modaps.eosdis.nasa.gov/tools-and-services/api-v2/quick-start-guide/
- https://ladsweb.modaps.eosdis.nasa.gov/learn/using-laads-apis/

The inventory script was migrated from manually enumerating retired-style year/day directory URLs to the API-V2 archive search endpoint. It now queries by product, month range and tile, while retaining token-gated download mode. The code was fetched back from GitHub after update:
- Commit: `2764e3347cdd0ef61f1f8e20c8335722335b9e22`
- Blob SHA: `d3f3c8cd9dc2b22e9cc0f7f4ff480d9791e0394e`

Important: API-V2 migration is code-level only. The updated script has not yet been executed against NASA's live endpoint, so listing success and response-link parsing remain to be tested. No granule download is claimed.


## Independent EOG monthly-VNL fallback review (2026-12-18)

The Earth Observation Group's official VNL product page documents a separate monthly cloud-free DNB composite route:
- Monthly directory links exposed by the official page: https://eogdata.mines.edu/nighttime_light/monthly/v10/ and https://eogdata.mines.edu/nighttime_light/monthly_notile/
- Monthly VNL data are GeoTIFF (internally DEFLATE-compressed) or gzipped GeoTIFF, with avg_rade9h, cf_cvg, and cvg layers; geographic CRS EPSG:4326 and 15 arc-second resolution.
- EOG explicitly warns that a zero radiance value must not be interpreted as no light when cloud-free observation coverage is inadequate. The cf_cvg layer must therefore be retained in every monthly statistic.
- VCM and VCMSL are separate processing configurations; VCMSL includes stray-light-corrected observations but can have reduced quality. Do not silently merge the two series.
- EOG says many VNL datasets are available under CC BY 4.0; check the applicable product/readme terms for the exact file before redistribution.

Official source: https://eogdata.mines.edu/products/vnl/ (monthly product specifications and caveats).

This is a plausible independent data route, but not yet an operational fallback: the directory links were exposed by the official page, while direct directory enumeration/download was not successfully verified in this run. The local execution environment also could not resolve external hosts, so no live HTTP request or file transfer was completed. Do not claim that EOG files have been downloaded or that their current directory listing is accessible without authentication.

### Live API validation status

The API-V2 OpenAPI documentation confirms the archive query parameters and examples, including product, temporal range, and [TILE]HxxVyy region filters. However, attempts in this run to open the live VNP46A3 temporal-range endpoint and the filtered archive endpoint were not accessible through the available web retrieval path; the local runtime likewise failed DNS resolution. Therefore, the API-V2 code migration remains unvalidated against a live response. The next runtime test must record HTTP status, content type, response body shape, and matched granule count before the parser is considered validated.

Official references:
- https://ladsweb.modaps.eosdis.nasa.gov/tools-and-services/api-v2/specs/content
- https://ladsweb.modaps.eosdis.nasa.gov/tools-and-services/api-v2/quick-start-guide/
