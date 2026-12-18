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
