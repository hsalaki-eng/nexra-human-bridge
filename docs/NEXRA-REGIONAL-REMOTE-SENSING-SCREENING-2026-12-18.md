# NEXRA Regional Remote-Sensing Screening Plan
Date: 2026-12-18
Status: source review and analysis design; no imagery has yet been extracted or scored.

## Objective and boundary
Assess only broad, non-personal regional changes in electricity-use proxies across Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, Pardis and surrounding settlements. This layer is for prioritizing lawful, consent-based follow-up—not identifying buildings, households, occupants, or individual facilities.

## Verified public sources
1. NOAA/Earth Observation Group VIIRS DNB annual composites in Google Earth Engine: `NOAA/VIIRS/DNB/ANNUAL_V22`. The catalog lists 2012–2024 annual coverage, 463.83 m pixels, average/median/maximum radiance, cloud-free coverage (`cf_cvg`) and total coverage (`cvg`). The annual products are cloud-filtered composites; residual light sources can include fires and other non-grid illumination. Source: https://developers.google.com/earth-engine/datasets/catalog/NOAA_VIIRS_DNB_ANNUAL_V22
2. World Bank Light Every Night: VIIRS DNB 2012–2020 and DMSP-OLS 1992–2013, cloud-optimized GeoTIFF and STAC access, ODbL. This is a useful historical/nightly archive but is not current beyond its stated coverage. Source: https://registry.opendata.aws/wb-light-every-night/
3. Iran mining-load research (SSRN, posted 2026-10-22) reports a study using 1,588 feeders, 18 confirmed mining-positive feeder-phases and 114 inspected negative phases; reported precision 0.50, recall 0.73, ROC-AUC 0.88 among inspected suspects. The study is a methodological lead only: it does not provide verified public target-county feeder observations, and its reported metrics do not establish location for this project. Source: https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7654999
4. IEEE Access 2024 Iran grid paper provides national/model context and one measured Antminer S9j profile; its national and Tehran estimates are not observations for the target counties. DOI: 10.1109/ACCESS.2024.3482098.

## Proposed screening pipeline
- Define public administrative-region polygons for the named counties/settlements; preserve provenance and boundary version.
- Retrieve VIIRS annual composites for 2012–2024; retain average, median, maximum, `cf_cvg`, and `cvg`.
- Exclude/flag low-coverage cells using documented coverage bands; do not impute cloud-obscured observations as zero.
- Aggregate pixels to coarse regional cells (target >= 5 km) and county/settlement summaries. Do not retain or publish building-level heat/light candidates.
- Calculate year-on-year radiance residuals and robust trend/change-point indicators, stratified by settlement class and cloud-free coverage.
- Cross-check broad changes against population/urban expansion, industrial/commercial development, road construction, seasonal lighting, fires, snow, outages and sensor/product version changes.
- Use VIIRS only as a weak contextual prior. It cannot identify ASICs, prove mining, infer electrical load, or distinguish mining from other continuous industrial/commercial loads.
- A regional anomaly may only prioritize independent, lawful, consented measurements. Candidate status requires at least two independent local evidence domains plus persistence and confounder review under CDRC policy.
- Never combine GeoIP/VPN endpoint geography, public pool infrastructure, or aircraft/cloud patterns as physical miner location evidence.

## What is needed to move from design to a real regional result
- Download/process the actual VIIRS raster stack or execute the published Earth Engine collection for the defined regional polygons.
- Obtain legally accessible, non-personal regional feeder/transformer aggregates or owner-consented electrical measurements. No utility outreach is authorized by this plan.
- Add a reproducible extraction manifest (source version, dates, polygon version, coverage masks, processing code, checksums) before scoring.
- Report results only at county or coarse-grid scale and label them as radiance/load-context anomalies, never miner detections.

## Quantum/cloud-computing note
No quantum-cloud algorithm is required for this workload. VIIRS regional zonal statistics, robust time-series residuals and change-point screening are conventional geospatial/time-series tasks. Earth Engine or ordinary cloud CPU processing is sufficient; quantum methods would add complexity without a demonstrated detection advantage.

## Current evidence state
No VIIRS image stack has been extracted for the target region in this commit. No target-county anomaly score has been computed. No local miner has been confirmed. This file records a reproducible next-step method, not a discovery.
