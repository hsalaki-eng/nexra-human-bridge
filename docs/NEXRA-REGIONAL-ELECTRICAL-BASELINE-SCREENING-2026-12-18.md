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



## Follow-up findings — Tehran source lineage and electrical control data

### Tehran Province hourly-load research (2006–2018)

- Open-access paper: Zahra Adel Barkhordar, Samaneh Habibzadeh, Nima Alizadeh, “Deriving electricity consumption patterns using a decomposition approach,” Results in Engineering 16 (2022), article 100628, DOI: https://doi.org/10.1016/j.rineng.2022.100628
- Full article: https://www.sciencedirect.com/science/article/pii/S2590123022002985
- The study says hourly distribution-network load data were supplied by national power-system operators; it decomposes Tehran Province aggregate load for 2006–2018 into estimated end-use sector profiles. It explicitly states sectoral data were not directly available and the sector loads are estimated using a decomposition model plus annual energy-balance billing totals.
- The cited source for the raw aggregate series is Tehran Regional Electric Company (TREC), https://www.trec.co.ir/ . The article does not publish the raw time series or an open download link.
- Classification: `documented_tehran_province_hourly_load_source_no_public_raw_series`. This is a credible source-lineage lead, but not a usable open dataset and not substation/county-specific evidence. Do not treat modeled sector curves as observed feeder loads or infer mining.
- Separate 2010 PhD thesis by Hossein Malakooti reports an hourly digital database scanned from electrical division posts and archived by TREC's Consumption Management Administration, with six Tehran-city districts treated separately. The thesis acknowledges TREC as data provider. This is historical source documentation, not public raw data; its six districts refer to Tehran city and must not be conflated with the six NEXRA target counties. Thesis: https://cerea.enpc.fr/fich/ThesisPDF-MALAKOOTI.pdf

### Open high-frequency electrical negative-control data

- Mendeley Data, DOI https://doi.org/10.17632/5jp4r7nnpw.2, “High-Frequency Waveforms and Continuous Power Log Data for Linear and Non-Linear Electrical Loads,” version 2, published 2026-05-21: https://data.mendeley.com/datasets/5jp4r7nnpw/2
- Contains 10 kHz voltage/current waveforms for a 330 W resistive load, 0.5 HP induction motor, aged ceiling fan, and SMPS charger, plus time-stamped power logs for an induction motor. CC BY 4.0.
- Classification: `measured_non_asic_electrical_negative_controls`. Potentially useful to test waveform parsing, harmonic extraction, and false-positive rejection for common non-ASIC loads. It is not a miner dataset and must not be represented as ASIC positive data.

### ASIC profile data source status update

- D-Central's current open-data hub advertises 493 power/tuning records across 37 ASIC models, with bench measurement provenance to date on S19k Pro and S17 Pro. Its separately described first-hand bench-measurement series still reports zero published bench-session records pending release. The broader profile catalog is mainly firmware-extracted/cross-referenced operating points, not raw waveform traces.
- Current hub: https://d-central.tech/data/ ; bench-measurement page: https://d-central.tech/data/bench-measurements/
- Classification remains `hardware_reference_and_limited_bench_points_no_public_raw_waveforms`; not an ASIC waveform training corpus.

## Revised screening conclusion

The Tehran paper/thesis improve the provenance map for historical aggregate electricity data, but neither supplies downloadable raw series. The Mendeley data provide real 10 kHz non-ASIC waveforms for negative controls only. The ASIC positive-control gap remains: no open raw labeled ASIC waveform series was verified. Do not upgrade local evidence status or CDRC readiness based on these discoveries.


## Live public API recheck — this continuation

- Public summary endpoint still reports latest collector run ID `79`, started `2026-12-17T21:13:33.962Z`, finished `2026-12-17T21:14:01.689Z`, status success, 11 successful sources, 0 failed sources. Summary `generatedAt` is `2026-12-17T21:36:03.828Z`; this is not a newer collection run.
- Local detection endpoint remains `awaiting_authorized_telemetry`: registered sources 0, active authorized sources 0, retained flow records 0, miner candidates 0, verified local miners 0.
- Public infrastructure totals remain 2,040 observations, 12 hostnames, 34 address rows and 720 events; last observation/event `2026-12-17T21:14:00.151Z`. These are pool infrastructure observations, not client or miner location evidence.
- No newer collector run or local evidence appeared in this recheck. Do not mark the hourly collector as operationally current based on a successful historical run.


## Follow-up verification — ASIC dataset schema and CI scheduling (2026-12-18)

### D-Central API schema inspection

- Public API root: https://d-central.tech/wp-json/dc/v1
- ASIC power profile endpoint: https://d-central.tech/wp-json/dc/v1/power-profiles
- Current endpoint metadata reports 493 operating-point records across 37 models (modified 2026-12-18). The endpoint explicitly labels these as extraction-verified operating points; bench-measured provenance to date is limited to S19k Pro and S17 Pro. The values are wall-power/hashrate/efficiency reference points, not raw voltage/current waveforms and not a complete independent measurement corpus.
- Separate first-hand bench dataset JSON: https://d-central.tech/data/bench-measurements.json
- The bench-measurement JSON currently reports `record_count: 0`, `records: []`, and status `first entries pending bench session`. Thus the advertised raw first-hand measurement series has no published records as of this check.
- Classification: `asic_operating_point_reference_limited_bench_provenance_no_raw_waveforms` for the 493-profile endpoint; `empty_first_hand_bench_dataset` for the separate bench JSON. Do not use the 493 profiles as raw waveform training data or describe the separate bench dataset as populated.

### GitHub Actions versus production cron

- Workflow file: https://github.com/hsalaki-eng/nexra-human-bridge/blob/research/public-infrastructure-intel/.github/workflows/nexra-public-infra-check.yml
- The workflow triggers on push and pull_request path filters only; it has no `schedule:` trigger. It validates syntax and runs Node tests, but it is not the production hourly collector.
- Worker README continues to document the intended Railway cron `0 * * * *`; that alone does not prove the deployed Railway schedule. Railway service-description access remains unavailable under the connected viewer role, so the live cron schedule remains unverified.
- Recent GitHub workflow runs inspected were pull_request/push validation events, not hourly collector runs. Do not treat GitHub CI success as proof of production data collection.

### Benchmark archive metadata

- Zenodo API metadata confirms CESNET-MINER22 is an open CC BY 4.0 dataset with one 350,444,029-byte archive; the record describes 2,024,903 anonymized design flows (Dec 2021–Feb 2022) and 1,075,576 anonymized evaluation flows (Mar 2022).
- CESNET-MINER22-TS is also open CC BY 4.0 and exposes four archives: design FTS 560,093,190 bytes; evaluation FTS 329,229,423 bytes; periodicity features 394,583,291 bytes; time_series 350,975,283 bytes. Its time-series records include arrays of packet counts, bytes, start/end times and Miner/Other labels.
- These archive sizes total well over 1 GB for the TS record alone. No archive was downloaded in this check. A small selective benchmark should be prepared only after confirming the archive's internal layout and a safe, reproducible way to sample without breaking design/evaluation/dependency grouping.
- These datasets remain external anonymized network benchmarks, not local telemetry or physical location evidence.

## Updated disposition

The D-Central schema inspection closes an ambiguity: 493 ASIC operating points exist, but the separately advertised first-hand bench-session dataset is currently empty. The GitHub CI workflow does not schedule the production collector. No new local miner evidence has been found; local detection remains dependent on authorized, time-aligned telemetry. No production ingestion, private scanning, external outreach, or runtime configuration change was performed.


## Live API recheck — 2026-12-18 05:51 UTC

- The public summary now reports collector run ID `87`, started `2026-12-18T05:04:44.990Z`, finished `2026-12-18T05:05:27.886Z`, status success, 11 successful sources and 0 failed sources. This is newer than the previously recorded run 79 and demonstrates a fresh successful cycle.
- The run's public hardware-listing lead source reports 12 listing observations/upserts and 4 service-signal upserts. These are explicitly classified `public_listing_lead`, with local scoring excluded and miner attribution `not_established`; they are not verified devices or location evidence.
- The public infrastructure summary reports 2,312 observations, 12 hostnames, 34 address rows and 816 change events, last observed `2026-12-18T05:05:25.219Z`. The 12 hostnames are public pool/API infrastructure. The API labels miner attribution `not_established`.
- Local-detection summary remains `awaiting_authorized_telemetry`: 0 registered sources, 0 active authorized sources, 0 retained flow records, 0 miner candidates and 0 verified local miners.
- This verifies a recent successful collector cycle, but not the live Railway cron configuration or indefinite hourly continuity. GitHub Actions CI remains push/PR-only and separate from the collector.


## New Iran-specific electrical evidence — 2026-12-18

### Sharif / Aalto IEEE Access study (2024)

- Paper: Mehran Hajiaghapour-Moghimi et al., “Investigating the Cryptocurrency Mining Loads’ High Penetration Impact on Electric Power Grid,” IEEE Access 12, 153643–153663 (2024), DOI: https://doi.org/10.1109/ACCESS.2024.3482098
- Open publisher-version repository copy: https://acris.aalto.fi/ws/portalfiles/portal/164417051/Investigating_the_Cryptocurrency_Mining_Loads_High_Penetration_Impact_on_Electric_Power_Grid.pdf
- The study includes a one-week power-quality measurement of one Bitmain Antminer S9j, with a 24-hour active/reactive-power and power-factor plot and a current-harmonic spectrum. It reports roughly constant day/night load, average power factor about 0.99, and current distortion above the referenced limit (up to 1.11 times the limit); the third harmonic is highlighted.
- The study also analyzes one year of hourly loading and ambient-temperature data from 40 residential distribution substations in Tehran Electricity Distribution Company, with substation capacities from 50 to 1,600 kVA. These are Tehran utility planning inputs, not public per-substation raw series and not Varamin/Pishva/Qarchak/Pakdasht/Damavand/Firuzkuh/Pardis measurements.
- The paper estimates Iran BTC mining power demand at about 2.1 GW in April 2024 and cites approximately 2.8% of national electricity consumption. The authors explicitly rely on Iran's estimated 4% BTC hashrate share, assumed CMD efficiency, and unofficial statistics. Treat this as a national model estimate, not a measured local miner count or county attribution.
- The paper's measured S9j plots and harmonic chart are useful as an empirical literature reference for feature hypotheses, but no raw waveform/CSV dataset or downloadable supplementary measurement file was identified in the repository copy. Digitizing figure images, if later done, must be labelled `figure_digitized_approximation`, not raw measured samples.
- License on repository copy: CC BY-NC-ND. Cite and link; do not redistribute or adapt the paper's figures/data into a public derivative without checking the license terms.
- Classification: `iran_empirical_single_device_power_quality_paper_no_raw_series` and `tehran_40_substation_aggregate_hourly_method_reference_no_public_raw_data`.

### Texas mining-facility thesis (2023)

- Sama Abdulsattar A. Almubarak, “Electric Power Quality Analysis in Bitcoin Mining Facilities in Texas,” Texas A&M University, thesis dated 2023-07-10; repository record lists a 55.43 MB primary PDF: https://oaktrust.library.tamu.edu/items/a14c1145-5dd2-4c59-86bc-34f23baad3fb
- Abstract describes measured voltage/current/power/current-harmonic data from grid-connected and standalone (flared-gas) facilities and an identical laboratory mining machine.
- The repository record currently exposes the thesis PDF as the primary file; no separate machine-readable raw dataset was confirmed in this check. Full thesis file was not downloaded.
- Classification: `multi_facility_empirical_power_quality_thesis_raw_data_availability_unconfirmed`. Potentially useful for methodology and independent control distributions, not Iranian location evidence.

### Cross-study implications for CDRC

- The S9j study supports testing a *combination* of persistent near-constant real-power demand, reactive-power/power-factor behavior, and harmonic features (especially low-order odd harmonics). None is unique to miners: switch-mode power supplies, UPS systems, server farms, LED drivers, and other nonlinear loads can overlap.
- Do not create a single-harmonic “miner detector.” A candidate needs multiple independent features, time persistence, local baseline residuals, and matched non-mining controls. Device-level signatures cannot be transferred directly to feeder-level measurements without accounting for aggregation, transformer topology, phase mix, and cooling loads.
- The Tehran 40-substation study gives a stronger source-lineage lead for potential regional aggregate-load research, but does not provide the raw feeder/substation time series required for local detection.

## Latest API recheck — 2026-12-18 06:xx UTC

- Public summary still reports latest collector run ID `87` (started 05:04:44.990Z, finished 05:05:27.886Z; 11 successful sources, 0 failed). No newer run was visible at this recheck.
- The API summary's `generatedAt` timestamp is 05:52:58.644Z, but it is not a new collection run; do not treat summary regeneration as fresh source collection.
- Local detection remains `awaiting_authorized_telemetry`: registered 0, active authorized 0, retained flows 0, candidates 0, verified local miners 0.
- Pool and global observations remain context only. The public hardware-listing source has 12 lead observations and 4 service-signal upserts with `localScoring=excluded` and `minerAttribution=not_established`.
- No production settings changed and no private scanning or external outreach performed.


## Figure-level extraction and methodological correction — 2026-12-18

### Antminer S9j reference values transcribed from the paper

The paper's searchable figure/table text permits a coarse published-reference transcription, not recovery of the original instrument time series:

| Quantity | Published value | NEXRA use |
|---|---:|---|
| Active power | min 1.22, mean 1.29, max 1.30 kW | device-level steady-load reference |
| Reactive power | min 0.27, mean 0.29, max 0.30 kVAr | device-level reference |
| Current | min 5.7, mean 6.08, max 6.2 A | device-level reference |
| Voltage | min 209.6, mean 216.89, max 222.9 V | measurement context |
| Current THD | mean 16.62%, min 15.7%, max 17.6%; stated limit 15% | harmonic-distortion reference |
| Voltage THD | mean 3.48%, min 2.6%, max 4.6%; stated limit 5% | voltage-distortion reference |
| Harmonic magnitudes (approx. % fundamental) | H3 13.2; H5 9.8; H7 5.5; H9 2.2; H11 3.3; H13 2.1; H15 2.8 | approximate chart transcription only |

Sources: article Table 5 and Figures 21–22, IEEE pp. 153659–153660. The experiment lasted one week, while the illustrated daily trace is one representative 24-hour day. Do not treat plotted traces as a seven-day raw time series.

### Internal inconsistency to preserve, not silently resolve

- The prose/abstract describes average power factor as approximately 0.99.
- Table 5 reports mean power factor 97.45% (with min 96.9%, max 97.7%).
- For NEXRA's reference record, retain both source statements and set `power_factor_consistency=conflicting_published_values`; do not normalize them into a single precise number.
- The approximate harmonic bars, if naively root-sum-squared, do not exactly reproduce the reported 16.62% current THD. This is sensitive to chart reading, omitted/rounded components and measurement conventions. Keep the table THD as the authoritative reported summary; never calculate a replacement THD from approximate chart pixels.

### Tehran 40-substation data: scope clarification

- The authors report one year of real-world data from 40 residential distribution substations, capacities 50–1,600 kVA, including coincident peak demand and connected-customer counts.
- What is exposed in the paper is a scatter plot (Fig. 16), a fitted ADMD equation `ADMD(n)=1.006 + 4.507/n` with R²=0.8986, and downstream aggregate/derived transformer-aging results. The underlying 40-substation hourly/raw records are not attached or linked as a downloadable machine-readable dataset in the paper/repository copy inspected.
- A separate paragraph describes hourly load and ambient-temperature data used in transformer-aging analysis; again, no raw per-transformer/per-hour file was found.
- These are Tehran Electricity Distribution Company case-study inputs, not evidence from Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh or Pardis. Do not transfer the fitted curve as a measured baseline for those localities.

### CDRC feature policy update

- Candidate device-level electrical reference vector: `[P_active≈1.29kW, Q≈0.29kVAr, I≈6.08A, PF=conflicted, current_THD≈16.62%, voltage_THD≈3.48%, H3≈13.2%, H5≈9.8%, H7≈5.5%]`.
- This is a single S9j literature reference, not a class distribution. It must not be used alone as a classifier threshold or to infer a miner at a feeder, building or geographic location.
- At feeder level, aggregation, phase cancellation, transformer response, other SMPS/UPS/server loads and cooling loads may substantially change the spectrum. A practical model needs multi-device positive samples and diverse measured negative controls at the same measurement boundary.
- Mendeley non-ASIC waveforms remain useful negative controls for parser/feature-pipeline testing only; the S9j literature transcription is not a substitute for raw positive waveform samples.
- The paper's CC BY-NC-ND license permits linking/citation but restricts distribution of adapted/derivative material. This document stores a factual textual transcription and provenance notes; it does not embed or redistribute paper figures.

Classification: `single_device_empirical_reference_transcribed_from_published_table_and_chart_no_raw_waveforms`; `tehran_40_substation_derived_summary_no_public_raw_hourly_data`.


## Independent operational-mine positive reference — Wheeler & Bowers (2019)

- Paper: K. A. Wheeler and A. W. Bowers, “A Comparative Power Quality Analysis of Cryptocurrency Mining Loads,” IEEE CCECE 2019. Public author-hosted PDF: https://keatonawheeler.wordpress.com/wp-content/uploads/2019/05/ccece-crypto-paper-2019-submit-r1.pdf
- This is stronger than a single-device bench reference in one respect: it reports actual measured data from a second operational mine site using AntMiner S9 units, approximately 400 kVA total load, alongside an earlier mine site.
- Metering: ION 7650 PQ meter, 1,024 samples/cycle. Site B was measured at both primary and secondary sides of the interconnecting transformer. The paper reports 15-minute load data over three days.
- Load: in 97.94% of measured cases, total power factor was at least 0.996 leading. Load exceeded 1.55 kVA per AntMiner unit in 90.91% of cases and never exceeded 1.66 kVA/unit in the reported sample.
- Harmonic comparison (percent of fundamental): site A H3 7.97%, H5 4.23%, H7 2.17%, H9 1.78%; site B H3 8.38%, H5 3.10%, H7 2.46%, H9 1.78%, H11 0.22%, H13 0.31%. The paper notes that site B was measured at the transformer, not at the load center, and background distortion could not be measured with the mine disconnected.
- Important topology effect: the primary-side delta winding nearly eliminates triplen harmonics (notably H3 and H9) at the utility-facing side. Reported PCC current THD changes from 9.45% without triplen filtering to 2.21% with filtering for site B. Therefore, a missing third harmonic at an upstream observation point cannot rule out mining; transformer winding configuration and measurement boundary matter.
- Frequency: this operational-site paper uses a 60 Hz system, unlike Iran's 50 Hz grid. Transfer harmonic *orders* (3rd, 5th, 7th, 9th), not absolute frequencies; map to 150/250/350/450 Hz for 50 Hz systems.
- No raw CSV/waveform files were identified in the paper. Its 15-minute records and plotted spectra are published summaries, not downloadable time series.
- Classification: `operational_mine_facility_measured_pq_summary_no_raw_series`; `positive_reference_facility_level_60hz_transformer_topology_sensitive`.

### Consequence for NEXRA's electrical detector

Do not define the positive class as “THD > 15%” or “large H3”. The Iran S9j table reports current THD mean 16.62%, whereas the operational mine paper reports facility/PCC THD 2.21% after delta triplen filtering (and 9.45% without it). These are not contradictory device signatures: they are different measurement boundaries, transformer topologies, and aggregation conditions.

A defensible feature schema must include at least:
- measurement boundary: device input / LV bus / transformer secondary / transformer primary / PCC;
- system frequency: 50 or 60 Hz;
- transformer vector group and winding topology, if known;
- per-order current and voltage harmonics, plus THD;
- active/reactive power, PF sign (leading/lagging), load factor and time resolution;
- aggregation scale and number of parallel devices, if known;
- source provenance and whether background load could be isolated.

Without these context fields, cross-study comparisons are not calibrated and any universal harmonic threshold is invalid.


## New Iran-network feeder-monitoring research lead — 2026-12-18

### Aliyari et al. (SSRN preprint, posted 2026-10-22)

- Title: “Non-intrusive load monitoring of persistent single-phase loads in distribution networks.”
- Authors listed by SSRN: Mostafa Aliyari, Mohsen Hatami, Abdul Ghafoor Nizamani, Yonas Zewdu Ayele.
- Public record: https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7654999
- DOI: https://doi.org/10.2139/ssrn.7654999
- The abstract describes routine feeder-head power-quality records and an Iranian distribution network covering 1,588 feeders. It reports 18 confirmed mining-positive feeder-phases and 114 inspected phases where no miner was found.
- Reported evaluation among inspected suspects: precision 0.50, recall 0.73, ROC-AUC 0.88. The paper also reports an estimated 156 kW total confirmed mining load and discusses inspection prioritisation. Injection tests showed poor sensitivity to small, intermittent and balanced three-phase loads.
- This is a posted SSRN research manuscript, not assumed peer-reviewed. The abstract does not identify the Iranian utility, province, counties, feeder identifiers, or whether any feeder overlaps the NEXRA target geography. No public raw feeder records, labeled feature table, or downloadable code/data repository was verified in this screening.
- Classification: `iran_network_feeder_mining_detection_preprint_geography_and_raw_data_unverified`.
- Research significance: a directly relevant methodological lead for feeder-head NILM and field-confirmed positive/negative labels. It does **not** establish miners in Varamin, Pishva, Qarchak, Pakdasht, Damavand, Firuzkuh, or Pardis. Do not reverse-geolocate anonymized feeders or infer their locations.
- Follow-up requirement: inspect the full manuscript and its data/code availability statements if a legitimate full-text route is available; establish network geography and dataset accessibility from published metadata only. No author outreach is authorized or planned.

## Corrected measured negative-control comparison — Katić et al. (IcETRAN 2022)

- Paper: V. A. Katić, Z. J. Čorba, A. M. Stanisavljević, “Effects of cryptocurrency mining rig operation on power quality in LV distribution network,” IcETRAN 2022, proceedings PDF: https://www.etran.rs/2022/zbornik/EEI-EE-22.pdf
- The paper reports seven-day continuous measurements at the LV distribution-cabinet busbars for one optimized 1 kW, six-GPU mining rig and a separate 28-computer PC cluster (42 computers connected in total). The PC-cluster measurements were taken in Nov/Dec 2019; the rig measurements are reported separately in the paper.
- Mining-rig table values: apparent power mean 956.1 VA (min 323.8, max 1007.0); active power mean 943.9 W (median 975.7 W, max 994.9 W); PF mean 0.986 (min 0.923); voltage THD mean 2.19%, 95th percentile 2.4%, max 3.2%; current THD mean 9.04%, 95th percentile 10.0%, max 17.2%.
- PC-cluster comparison: current THD mean 31.7%, 95th percentile 48.6%, max 51.9%; PF remained below 0.95. The authors conclude the mining rig drew a substantially higher and more nearly constant load, while its measured current distortion was lower than the PC cluster.
- This is an important measured negative-control lesson: high THD alone is not a mining indicator. A high-quality mining PSU can have lower THD than a conventional PC cluster. Persistence and near-constant real power are more discriminating candidate features, but are still not unique to mining (e.g. heating, servers, UPS and other continuous loads).
- The paper reports a single rig, not an ASIC farm; the six-GPU configuration must not be conflated with Antminer ASIC hardware. It is a 50 Hz-region European study and useful as a low-voltage measurement-boundary reference, not a local Iranian signature.
- No raw CSV/waveform download was identified in the proceedings.
- Classification: `measured_single_gpu_rig_and_pc_cluster_comparison_no_raw_series`; negative-control and feature-policy reference, not local NEXRA evidence.

### Detector policy reinforcement

Do not use a fixed THD cutoff or a single harmonic as a miner classifier. Compare time-persistent active-power residuals against a local, seasonally adjusted baseline and test competing explanations. Retain measurement boundary, phase, topology, voltage/frequency, aggregation and instrument-quality metadata. The SSRN preprint's reported moderate precision also reinforces the need for independent confirmation and careful false-positive control before any location-level conclusion.


## Full-text / data-access follow-up — 2026-12-18

### SSRN Iran feeder-NILM preprint: abstract-level facts corrected

- SSRN record: https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7654999; 29 pages, posted 2026-10-22.
- The current public abstract specifies that the retrospective top-ten inspection ranking placed an estimated **95 kW** of confirmed mining load in the first ten inspections, versus **79 kW** for probability-only ordering. The reported 95% interval for the power gain includes zero; therefore the apparent ranking improvement is not statistically conclusive at that interval.
- The abstract estimates 156 kW total confirmed installation power and about 1.3 GWh annualised consumption under observed operating shares. This is the study's estimate, not a NEXRA-area estimate.
- Precision 0.50, recall 0.73 and ROC-AUC 0.88 are reported among inspected suspects; these are not automatically population-wide metrics for all 1,588 feeders. The abstract describes 18 confirmed mining-positive feeder-phases and 114 inspected phases with no miner found.
- A direct page-open request to SSRN was inaccessible in this research interface. Search-indexed public metadata exposed the abstract and reference list, but did not expose a verifiable full-text PDF, data availability statement, code repository, utility name or geographic coverage beyond “an Iranian network.” Consequently the full manuscript and data have not been inspected.
- Classification remains `iran_network_feeder_mining_detection_preprint_geography_and_raw_data_unverified`.

### Texas A&M thesis: primary file is openly listed, but no separate data package

- OAKTrust item: https://oaktrust.library.tamu.edu/items/a14c1145-5dd2-4c59-86bc-34f23baad3fb/full
- The repository metadata identifies a single primary file, `ALMUBARAK-THESIS-2023.pdf`, 55.43 MB, plus a license file. The thesis was issued 2023-07-10; embargo lift date is listed as 2025-08-01.
- Abstract confirms measured laboratory Bitmain S19 Pro data and measured data from multiple grid-connected and standalone (flared-gas-powered) Texas facilities, including voltage, current, power, harmonics, energy use and PUE.
- The OAKTrust item page did not expose a separate machine-readable CSV, waveform bundle or supplementary dataset in its visible file listing. A direct DSpace REST API probe was not accessible through the web research interface. The PDF is a potentially valuable primary-source document, but raw-data availability remains unverified; no 55 MB file was downloaded in this check.
- Classification: `public_thesis_pdf_measured_s19pro_and_facility_analysis_no_separate_raw_dataset_verified`.

### Immediate research decision

The SSRN paper is the strongest Iran-specific lead discovered so far, but its geography and raw-data access remain unresolved. The Texas A&M thesis is a strong external positive-reference document, not a local dataset. Neither changes local detection status. Next useful work is full-text inspection through an authorized public download route and source metadata review; no author contact, utility contact, account login or private data access is planned.


## Manufacturer-derived ASIC hardware and network fingerprint research — 2026-12-18

### Strategic priority

Promote manufacturer-derived hardware fingerprints and public-internet metadata research to a primary NEXRA research track. The purpose is to improve recognition of mining-device families and mining-compatible network behavior, while keeping physical-location attribution separate. Public product specifications, firmware/API documentation, repair manuals and component catalogs are reference data; they are not evidence that a device is deployed in a target county.

### BITMAIN / ANTMINER — official product and management-interface evidence

- Official ANTMINER specifications index: https://support.bitmain.com/hc/en-us/sections/360002496253-ANTMINER-Specifications
- Official S21 XP specification: https://support.bitmain.com/hc/en-us/articles/35383015643673-S21-XP-Specifications
- Official product manual: https://file12.bitmain.com/shop-product-s3/firmware/68414f17-e491-4879-a0df-6619a994dbeb/2024/07/29/16/S21%20XP%20Product%20Manual%20V1.0.8.pdf
- Official API / management documentation: https://docs.bitmain.com/en/antminer/CONTENTS.html
- S21 XP official typical values: 270 TH/s SHA-256; 3,645 W at 25°C; 13.5 J/TH; 220–277 V AC; single-phase input, maximum 20 A; RJ45 Ethernet 10/100M; 76 dBA at maximum fan condition. Manufacturer tolerance notes: hashrate ±3%, wall power and efficiency ±5%.
- Official API documentation exposes a rich telemetry schema, including model/type and subtype, firmware build, pool connection/status and share counters, average/short-window hashrate, chain count and per-chain frequency, fan count and RPM values, power in watts, joules per terahash, ambient temperature, and system/network metadata.
- Example documented model-identification fields include \x60miner_type\x60, \x60subtype\x60, and \x60fw_version\x60; example operating telemetry includes \x60rate_5s\x60, \x60rate_30m\x60, \x60rate_avg\x60, \x60chain_num\x60, \x60fan_num\x60, \x60fan\x60, \x60watt\x60, \x60jt\x60, and \x60ambient_temp\x60.
- This is a strong *owner-authorized telemetry schema* for NEXRA integrations. It is not a public discovery endpoint: the documentation's examples use authenticated device management and private-network addresses. Do not query or attempt to log into third-party miners. Do not publish or reuse example default credentials.
- Official manuals index also lists PSU families (including APW8/APW9) and repair materials such as control-board setup and hashboard test-jig manuals. This supports a structured component taxonomy: PSU, control board, hashboards, ASIC chains, fans/cooling, Ethernet interface and enclosure.

### MICROBT / WHATSMINER — official M60-series manual and product listing

- Official M60-series manual PDF: https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/1698149442136M60S%20Series%20manual.pdf
- Official WhatsMiner M60S product page: https://shop.whatsminer.com/products/details/66
- The official M60S manual describes an air-cooled M60S range of 170–186 TH/s ±5%, 18.5 J/TH ±5%, wall power 3,145–3,441 W ±10%, Ethernet connectivity, 350 CFM airflow, and PSU models P221B/P222B at AC220–240V. The listed component classes are PSU, fan, control board, hashboard and case.
- The same official manual describes immersion models in the M60 series. M66S is listed at 270–298 TH/s ±10%, 18.5 J/T ±5%, AC380–480V PSU, Ethernet, liquid inlet temperature range and liquid flow of at least 24 L/min under the stated conditions. This provides a distinct cooling/power-infrastructure family for feature engineering.
- The official product listing gives M60S wall power as 3,478 W and confirms Ethernet, IEC C19 power cable and P221B/P222B PSU. Treat product-page variant figures and manual ranges as separate source records; do not silently force them into one exact value.
- Public repair-part listings associate KF1978E/KF1980E family chips with some M60-series hashboards, but these are third-party parts listings rather than manufacturer-confirmed silicon documentation. Keep them as low-confidence component leads only; do not treat them as verified model-to-chip mappings until corroborated by an official manual, board BOM or multiple reliable repair references.

### Network-facing fingerprint: what can and cannot be inferred

- A miner's Ethernet interface is ordinary 10/100 Ethernet; the physical interface alone is not unique to mining. The device's management API can expose highly discriminating model/firmware/telemetry fields when the owner authorizes access.
- On the public internet, NEXRA can passively catalogue already-published manufacturer firmware documentation, public product metadata, public DNS/certificate/service metadata from legitimate public datasets, and published pool infrastructure. Such records can identify infrastructure or software families, not prove a miner is physically located at an IP address.
- Do not perform internet-wide port scans, credential attempts, endpoint probing, login attempts, or requests to management paths on third-party devices. Do not enumerate exposed control panels or collect device serial numbers, usernames, pool account identifiers or other personal/operational identifiers.
- A public Stratum endpoint, pool hostname, pool API, ASN, geolocation result, or encrypted-flow resemblance is not a physical miner-location signal. VPN/proxy exits and pool-side infrastructure can be geographically unrelated to the miner.
- A defensible future network signal requires coarse, owner-consented flow metadata from a participating network/device owner, with time alignment and privacy-preserving aggregation. At most it can support an authorized network candidate until an independent local domain corroborates it.

### NEXRA manufacturer fingerprint schema proposal

Use one versioned record per manufacturer/model/variant, with explicit provenance:

- manufacturer, product_family, model, variant, algorithm
- typical_hashrate, hashrate_unit, hashrate_tolerance
- wall_power_w, power_tolerance, efficiency_j_per_th
- input_voltage_min_v, input_voltage_max_v, input_phase, input_frequency_hz
- network_interface, ethernet_speed
- cooling_type, fan_count, airflow_cfm, or liquid_flow_lpm and coolant/inlet constraints
- psu_model, control_board_family, hashboard_count, asic_chip_family (nullable unless verified)
- management_telemetry_fields (field names only; never credentials or live customer values)
- source_url, source_type, source_date, confidence, verification_status, notes

Confidence policy:
- A: manufacturer specification/manual/API documentation.
- B: manufacturer shop listing or manufacturer-hosted attachment with incomplete detail.
- C: multiple independent specialist repair references, clearly marked third-party.
- D: single reseller/forum claim; lead only, excluded from model training until corroborated.

### Immediate engineering consequences

1. Build the manufacturer catalog before changing CDRC classification logic.
2. Keep ASIC chip part numbers nullable unless verified from manufacturer BOM/manual or corroborated repair documentation. Chip-level part identifiers are not observable through ordinary internet traffic.
3. Separate hardware_reference from measured_positive_signature; product specs are not electrical waveform measurements.
4. Add a model-specific expected operating envelope (power/hashrate/efficiency tolerance) but never use it as a standalone feeder classifier.
5. For owner-consented integrations, collect coarse telemetry summaries (model family, power band, hashrate band, temperature band, fan RPM band, uptime/persistence) with identifiers removed before analysis.
6. Keep public-internet observations in public_infrastructure_context; do not promote them to local miner candidates or local score.
7. Test against measured negative controls (servers, UPS, SMPS, fans, HVAC, industrial drives) and account for measurement boundary, transformer topology, phase aggregation and cooling loads.

### Current disposition

- Manufacturer documentation now provides a concrete, high-value telemetry schema and component taxonomy, especially for BITMAIN ANTMINER.
- MICROBT official M60 documentation adds air-cooled versus immersion-cooled electrical/thermal distinctions.
- No live public device has been contacted or scanned. No owner credentials or private telemetry have been collected.
- This research does not establish a miner at any NEXRA target location and does not change local detection state. The local-detection gate remains dependent on independent, owner-authorized, time-aligned local evidence.


## Additional manufacturer families and telemetry references — 2026-12-18

### CANAAN / AVALON — official shop specifications and miner-log guidance

- Official Avalon A15Pro-218T product listing: https://shop.canaan.io/products/avalon-miner-a15pro
- Official Avalon A1566 listing: https://shop.canaan.io/products/avalon-miner-a1566-207t
- Official A1566HA hydro-cooling listing: https://shop.canaan.io/products/avalon-miner-a1566ha-480t
- Official Miner Log Technical Guidance PDF: https://static.canaan.io/uploads/supports_file/1_Miner_Log_Technical_Guidance.pdf
- A15Pro-218T listing: 218 TH/s, 3,662 W, 16.8 J/TH, air cooling, two 12050 fans, operating range -5°C to 35°C, maximum noise 75 dB.
- A1566 listing: 207 TH/s, 3,694–3,710 W, 17.8 J/TH, air cooling and two 12050 fans. A1566HA hydro variant listing: 480 TH/s, 8,064 W, 16.8 J/TH, hydro cooling. These variants should remain separate records.
- Canaan's official log guidance is especially valuable because it documents diagnostic telemetry fields: average error rate (DH), ambient temperature (Temp), maximum/average chip temperatures (TMax/TAvg), fan RPM (Fan1/Fan2), fan percentage (FanR), average chip voltage (Vo), PSU status (PS), core-frequency distribution (PLL/PLLCNT), theoretical hashrate (GHSmm) and adjusted hashrate (GHSspd).
- This gives NEXRA another owner-authorized telemetry schema with chip-temperature, fan, PSU and core-frequency dimensions. These fields are not publicly visible from ordinary internet traffic; use only with explicit owner authorization.
- Classification: manufacturer shop specification = manufacturer_product_reference; Miner Log Technical Guidance = manufacturer_telemetry_schema_reference.

### BITDEER / SEALMINER — official product and setup-guide evidence

- Official SEALMINER A2 product page: https://www.bitdeer.com/shop/product/P250414000002
- Official SEALMINER A2 Pro announcement: https://www.bitdeer.com/announcement/new-release-sealminer-a2-pro--achieves-power-efficiency-ratio-of-149-jth
- Official A2 setup guide: https://bitdeer.com/learn/how-to-set-up-sealminer-a2-series-air-cooling--full-user-guide
- A2 Air listing: 226 TH/s, 3,729 W, 16.5 J/TH.
- A2 Pro Air: 255–270 TH/s ±10%, 3,790–4,050 W ±10%, 14.9 J/TH ±5%. A2 Pro Hyd: 500–530 TH/s ±10%, 7,450–7,900 W ±10%, 14.9 J/TH ±5%.
- The official setup guide identifies component and interface classes: control board, fan ports, Ethernet port, IP button, power port, hashboard and PSU wiring. It also documents owner-side monitoring fields such as hashrate, temperature, fan speed and pool status, and a manufacturer management tool.
- The guide's mention of a local IP-discovery utility is documentation for owner setup on a local network, not authorization to discover or probe third-party devices.
- Classification: manufacturer_product_and_owner_telemetry_reference.

### Cross-manufacturer observation

The strongest recurring telemetry dimensions across BITMAIN, MICROBT, CANAAN and BITDEER are:
- model / variant / firmware identity;
- hashrate and per-chain/core frequency or error indicators;
- board/chip temperature;
- fan RPM / fan duty or airflow;
- PSU status and electrical operating values;
- pool connection state and accepted/rejected share counters;
- uptime and persistence.

These recurring dimensions are a much better basis for an owner-consented device telemetry adapter than attempting to identify ASIC silicon from ordinary public IP traffic. ASIC chip part numbers remain a separate bill-of-materials research problem and must not be inferred from Ethernet traffic or generic model names.


## 30-action manufacturer / component / protocol research batch — 2026-12-18

This batch completed 30 targeted web research queries across three groups: (1) manufacturer ASIC/PSU/component references; (2) repair and telemetry documentation; (3) firmware APIs and mining protocol/pool interfaces. Search results were reviewed for provenance and promoted only where their source quality supports it. A search result is a research action, not proof of a deployed device.

### A. New component-level findings

**BITMAIN PSU family references (manufacturer primary sources):**
- BITMAIN APW12 identification guide distinguishes APW121215 (12–15V output), APW121417 (14–17V output), and APW12A for 277V input. It explicitly warns that models/versions are not universally interchangeable. Source: https://support.bitmain.com/hc/en-us/articles/9608274659737-APW12-power-supply-version-and-model-identification-instructions
- BITMAIN PSU compatibility table maps selected miner models to PSU families and power-cord models, including S19/S21 air and S19/S21 hydro groups. Source: https://support.bitmain.com/hc/en-us/articles/47856379027737-Power-Supply-and-Power-Cord-Models-for-ANTMINER
- APW121417b published electrical characteristics include 200–240V AC input, 47–63Hz, PF >0.99 at full load, forced-air cooling, and high-current 14–17V DC output. Source: https://support.bitmain.com/hc/en-us/articles/32504538232217-APW121417b-14V-17V-EMC
- These PSU family/connector facts are strong equipment-reference metadata, but PSU labels are not remotely observable on the public internet and are not unique miner identifiers.

**BITMAIN ASIC families and board-level indicators (mixed primary/community evidence):**
- Official S19 XP manual describes dashboard fields including chip count, ASIC frequency, per-hashboard real hashrate, inlet/outlet temperature and chip state. Source: https://file12.bitmain.com/shop-product-s3/firmware/444850a5-d59e-499c-8ac1-b3b37110e97d/2023/07/27/16/S19%20XP%20Manual.pdf
- Official S19 XP troubleshooting documents distinguish PSU, fan, missing ASIC, high-temperature and temperature-sensor faults. Source: https://support.bitmain.com/hc/en-us/articles/10845468564633-S19-XP-log-diagnosis-and-processing-methods
- Public open-hardware/software projects associate BM1366 with S19 XP/S19k Pro, BM1368 with S21, and BM1370 with S21 Pro / Bitaxe Gamma family. These are community-derived references because Bitmain has not published full public datasheets for these ASICs. Sources: https://github.com/bitaxeorg and https://github.com/256foundation/mujina/blob/main/mujina-miner/src/asic/bm13xx/REFERENCE.md
- Community chip geometry reference reports BM1366 as 112 cores × 8 sub-cores and BM1370 as 128 × 16; BM1368 geometry is incomplete in that reference. Keep these details at community-verified partial confidence, not manufacturer-certified. Source above.
- Open hardware repositories expose KiCad PCB designs and bills of materials for single-chip and multi-chip SHA-256 miners. This provides a useful component taxonomy and electrical design context, but these low-power open miners are not equivalent to commercial multi-hashboard farms. Source: https://github.com/bitaxeorg/bitaxeSupra and https://github.com/bitaxeorg/foss-miner-list

**MICROBT ASIC replacement-part lead (third-party only):**
- A repair-parts supplier maps KF1978E to selected M50S/M60S/M63S hashboards and KF1980E to selected M60/M61 variants. This is not a MicroBT manufacturer BOM or official silicon datasheet. Store as low-confidence repair-market lead; do not use for model classification until corroborated by multiple independent board-level references or manufacturer documentation. Source: https://www.jinglemining.net/products/microbt-whatsminer-asic-chip

### B. New firmware / telemetry findings

**BITMAIN / cgminer:**
- BITMAIN's public cgminer API README describes report commands such as version, config, summary, pools, devs and stats, with fields for ASC counts, pool status, accepted shares and device hashrate. It documents access-control options and warns that network API exposure must be explicitly configured and restricted. Source: https://github.com/bitmaintech/cgminer/blob/master/API-README
- BITMAIN's open-source driver implementation includes fields for ASIC count, chain count, frequency, voltage, fan RPM, temperature, per-chain ASIC counts/status and hardware-error percentage. Source: https://github.com/bitmaintech/cgminer/blob/master/driver-bitmain.c
- These source-code fields are highly useful for an owner-consented telemetry adapter. They are not remotely enumerable on arbitrary IPs, and exposing a miner API to untrusted networks is not an acceptable discovery technique.

**Braiins OS:**
- Official public REST API documents /api/v1/miner/details, /api/v1/miner/stats, miner error reporting and log streaming. Details include hardware model, firmware, platform/control-board metadata and identifiers; stats include miner, pool and power summaries. Source: https://developer.braiins-os.com/latest/openapi.html
- Braiins API documentation also describes commands for per-ASIC data, chain details, pool stats, fan stats, temperature data and tuning status. Source: https://academy.braiins.com/braiins-os/papi-bosminer
- This is a second well-documented telemetry integration path. NEXRA should retain only coarse aggregates and discard serial numbers, MAC addresses, hostnames, UIDs, pool worker names and credentials.

**Canaan:**
- Canaan's official A10/A11/A12 log guide describes uptime, firmware version, unique miner DNA, pool disconnect/reconnect timing, active hashboard count, restart reason, local work, board error rate and hardware errors. Source: https://static.canaan.io/uploads/supports_file/1_Miner_Log_Technical_Guidance.pdf
- The unique DNA field is explicitly an identifying value: do not collect or retain it in NEXRA. Retain only anonymized model family and aggregate operational metrics when the owner authorizes telemetry.

### C. Protocol and pool-data boundaries

- Stratum V2 specification describes mining jobs, channels and device/pool/proxy roles. It is a protocol reference, not a location service. Sources: https://stratumprotocol.org/specification/03-protocol-overview/ and https://stratumprotocol.org/specification/05-mining-protocol/
- Braiins Pool API exposes account/worker data only through a user-generated access token and authenticated API calls. It is suitable for a participating account owner to export their own worker aggregates; it is not an unauthenticated public index of physical miners. Source: https://academy.braiins.com/braiins-pool/monitoring
- Protocol family, Stratum traffic, pool hostnames and public pool endpoints can support broad context only. Encrypted/proxied connections, pool proxies and VPN exits prevent reliable inference of a miner's physical location from remote endpoint metadata.

### D. NEXRA data model additions

Add the following separable entities rather than merging all evidence into a single miner fingerprint:
1. manufacturer_model_reference: model/variant, algorithm, hashrate, wall-power, efficiency, voltage, phase/frequency, cooling, airflow/liquid requirements, source and tolerance.
2. component_compatibility_reference: PSU family/version, connector/cable, control-board family, hashboard family, ASIC chip part number, compatibility relation, evidence grade and provenance.
3. firmware_telemetry_schema: firmware/API family, documented field names, meaning, units, privacy sensitivity, owner-consent requirement and source version.
4. owner_authorized_telemetry_aggregate: time bucket, anonymized model family, power/hashrate/temperature/fan bands, active-chain count band, error-rate band, uptime/persistence; no serial, MAC, IP, worker name, pool username, DNA or credentials.
5. public_network_context: public pool/protocol/software metadata with explicit label infrastructure_context_only, never a physical-location observation.

### E. Confidence and model rules

- Manufacturer manual/spec/API: grade A for documented fields.
- Manufacturer source-code implementation: grade A for the code's own API fields, but do not assume all commercial firmware versions expose them.
- Open hardware reverse-engineering/community references: grade C; useful for chip-family research, not definitive manufacturer BOM.
- Single repair-shop parts listing: grade D lead only.
- Do not use any ASIC chip identifier, PSU part number, Stratum endpoint, public IP, ASN, TLS certificate or GeoIP record as a standalone local-miner detector.
- Use component references to improve priors and interpret owner-authorized telemetry; use electrical measurements and independent corroboration for local detection.
- The current NEXRA local-detection state remains unchanged: no authorized local telemetry source and no verified local miner candidate.

### F. Action accounting

Completed 30 targeted research queries in this batch:
- Queries 1–10: BITMAIN/MICROBT/CANAAN/BITDEER component and PSU references; repair manuals; manufacturer API and firmware references.
- Queries 11–20: ASIC chip families and board mappings, including BM1366/BM1368/BM1370 and WhatsMiner KF1978E/KF1980E repair leads; open-hardware KiCad/BOM repositories.
- Queries 21–30: Braiins REST/API telemetry, cgminer report schemas and source code, Stratum V2 protocol references, pool API authentication and vendor log diagnostics.

No third-party miner was contacted, scanned, probed or authenticated. No private device identifiers or credentials were collected. No production service or CDRC logic was changed in this research-only batch.
