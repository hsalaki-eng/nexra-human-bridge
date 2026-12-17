# NEXRA regional electrical-baseline source screening — 2026-12-18

## Executive result

A public Iranian hourly electricity-demand dataset was identified, but it is **not geographically suitable as a direct baseline for Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, or Pardis**. It is a Shahrekord city dataset. It may be useful only as a methodological test fixture for weather-aware load forecasting and anomaly-residual code.

No public, open, sub-hourly feeder/substation waveform dataset for the NEXRA target counties was verified in this screening. No target-area electricity dataset was imported into production, and no mining inference is made from these sources.

## Source A — Shahrekord Electricity Demand Dataset

- Repository: https://github.com/sardarimohsen/Shahrekord-Electricity-Demand-Dataset
- Dataset directory: https://github.com/sardarimohsen/Shahrekord-Electricity-Demand-Dataset/tree/main/Dataset
- License file: https://github.com/sardarimohsen/Shahrekord-Electricity-Demand-Dataset/blob/main/LICENSE
- Claimed coverage: Shahrekord, Iran; 2015-03-03 through 2019-03-03.
- Claimed cadence/size: hourly; 30,768 observations.
- Variables: hourly demand, calendar/holiday/load-period fields, and meteorological variables (temperature, humidity, precipitation, snow, wind).
- Repository README identifies a CSV named `94_95_96_97_all .csv`; the directory listing exposes a README and loader script but did not expose the CSV as a directly listed file in the rendered listing. Availability and integrity of the full data file therefore remain to be independently verified.
- Repository LICENSE is MIT (copyright notice dated 2026). **Do not assume the dataset itself is separately licensed under MIT** without confirming the data-specific terms or author statement.
- Classification: `external_city_hourly_load_reference`; not local NEXRA telemetry, not sub-hourly power-quality evidence, not ASIC-labelled data.
- Allowed research use if file and data rights are confirmed: test weather/calendar-aware forecasting, robust residual baselines, seasonal decomposition, and anomaly false-positive controls on an unrelated Iranian city.
- Prohibited inference: no claim about mining presence, prevalence, or location in any NEXRA target county.

## Source B — IEA Real-Time Electricity Tracker

- URL: https://www.iea.org/data-and-statistics/data-tools/real-time-electricity-tracker
- Describes historical, daily, or hourly electricity demand/generation/price/trade/emissions from 50+ sources at country or regional levels.
- This is a possible high-level Iran-wide context source only if Iran coverage, time resolution, and data export are actually present in the tool. It is not a feeder-level or county-level source and cannot identify a miner.
- Classification: `national_or_regional_context_candidate`; not local detection evidence.


### Source B1 — Iran national hourly demand series via IEA / IREMA

- Source inventory: https://github.com/open-energy-transition/Awesome-Electricity-Demand and its machine-readable https://open-energy-transition.github.io/Awesome-Electricity-Demand/sources.json
- The inventory lists Iran (IRN) with IEA as source, 2014–2026 coverage, 60-minute resolution, public access, CC BY 4.0, and an explicit note that the underlying IREMA terms also apply.
- The row has no subdivision code/name. Treat it as national-level context only; it cannot provide Tehran Province, county, feeder, or device localization.
- Classification: `iran_national_hourly_context_candidate`. Verify current downloadable series, actual coverage endpoint, and IREMA upstream terms before reuse. It may help contextualize nationwide demand changes, but must never generate a local miner candidate.
- IEA tracker overview: https://www.iea.org/data-and-statistics/data-tools/real-time-electricity-tracker

## Network benchmark reproducibility note

- CESNET-MINER22 source data: https://zenodo.org/records/7189293
- CESNET-MINER22-TS periodicity features: https://zenodo.org/records/8033351
- Reproduction reference: https://github.com/plnyrich/CNSM2023
- CESNET DataZoo documentation: https://cesnet.github.io/cesnet-datazoo/
- The DataZoo project currently documents four other encrypted-traffic datasets (TLS22, QUIC22, TLS-Year22, QUICEXT-25); it is not itself the loader for CESNET-MINER22. Do not assume the generic DataZoo API loads the MINER22 archives.
- The paper-specific CNSM2023 repository is a short reference README, not a complete benchmark harness.
- Any NEXRA benchmark must retain the Zenodo design/evaluation split and dependency/time-series grouping, avoid flow-level leakage, and report precision, recall, false-positive rate, PR-AUC, and per-dependency/time-window errors.
- CESNET remains an **external, anonymized network positive control only**. It is not owner-consented NEXRA telemetry, cannot be fed into CDRC as local evidence, and provides no physical location attribution.

## Production boundary

- Do not ingest these datasets into the production local-detection tables.
- Do not synthesize owner-consent provenance for external datasets.
- Do not use Shahrekord or national electricity curves to assign a mining candidate to a NEXRA target county.
- CDRC remains fail-closed and research-only until genuine, coarse, owner-consented, time-aligned local measurements from at least two independent domains exist.

## Runtime access note

A fresh read-only Railway service-description request for the NEXRA collector was denied with a viewer-role permission error on the alternate connected Railway account as well. No service configuration, cron schedule, or deployment was changed. The last independently verified collector run remains the 2026-12-17 21:14 UTC run until a later run is confirmed.


## Follow-up runtime configuration inspection

- The worker README documents the intended Railway cron expression as `0 * * * *` (hourly at minute 0), and `npm start` executes one collection cycle then exits.
- The GitHub branch contains no `mining-radar-worker/railway.toml` or `railway.json`; therefore the repo alone does not independently prove the live Railway schedule.
- A fresh `describe_service` request was denied with `viewer` role on the alternate connected Railway identity; the primary identity had previously been denied as well. Runtime schedule and service config remain unverified. No manual cron trigger or configuration mutation was attempted in this follow-up.
- The live public read API still reports latest run `79`, started `2026-12-17T21:13:33.962Z`, finished `2026-12-17T21:14:01.689Z`, with 11 successful sources and 0 failed. The latest summary generation timestamp is `2026-12-17T21:29:58.947Z`; that is not a newer collector run. Local detection remains `awaiting_authorized_telemetry`, with 0 registered sources, 0 retained flow records, 0 candidates, and 0 verified local miners.

## Screening disposition

| Source | Disposition | Why |
|---|---|---|
| Shahrekord hourly load | Methodological reference only | Wrong city; hourly aggregate; no miner labels; data-file availability/terms need confirmation |
| IEA tracker | National/regional context candidate | Too coarse for county/device localization |
| CESNET-MINER22 / TS | External network benchmark | Anonymized network flows; not physical location or local telemetry |
| CESNET DataZoo | Tooling reference | Current documented datasets differ from MINER22 |
| Raw target-county ASIC electrical waveforms | Not found in this screening | No verified open raw measured dataset |

