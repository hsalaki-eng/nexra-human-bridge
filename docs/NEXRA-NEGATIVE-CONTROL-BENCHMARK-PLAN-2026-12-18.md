# NEXRA Mining Radar — Negative-Control Benchmark Plan
Date: 2026-12-18
Status: benchmark design and public dataset inventory; no model-performance claim

## Purpose
Measure whether NEXRA's electrical anomaly pipeline mistakes ordinary industrial, data-center, HVAC, or EV loads for cryptocurrency mining. The central risk is false positives: sustained high power, nonlinear loads, harmonic distortion, cooling demand, and periodic duty cycles are not mining-specific.

This benchmark is a research-only validation layer. It does not identify people, homes, subscribers, or precise device locations. Use public datasets under their published terms or owner-authorized measurements.

## Public negative-control datasets

| Dataset | Load class | Publicly described coverage | Signals | NEXRA use | Limitations |
|---|---|---|---|---|---|
| SPARK (KIT), DOI 10.35097/bjdg3m3rg5jv3skk | Industrial machines | 22 machines; 5-second measurements; spans from 1 to 7 years | Voltage, current, active/reactive power, harmonics, THD, frequency | Primary industrial negative-control set | Not mining data; check exact per-machine availability and license before ingestion |
| University of Córdoba data-center dataset | Data center / servers / UPS / HVAC | Three-phase system; 77 days; 10-minute samples; 11,088 records | Active/reactive/apparent power, phase currents/voltages, harmonics through order 11 | Data-center negative-control set | Dataset is described in a public GitHub repository; verify source files, license, and measurement polarity issue before feature extraction |
| REFIT | Residential mixed appliances | 20 homes; about 2 years; 6–8 second readings | Aggregate and appliance-level active power | Background variability / ordinary appliance controls | Not a mining or industrial dataset; limited harmonic detail |
| IMDELD | Industrial poultry-feed factory | Multi-month appliance-level measurements | Aggregate and appliance loads | Industrial schedule and motor/process confounders | Verify original data terms and channel definitions before ingestion |
| SmartNIALMeter | Household appliance disaggregation | Published Zenodo dataset | Appliance-level electrical measurements | Appliance transient controls | Not a mining or industrial benchmark |

Source references:
- SPARK (KIT): https://doi.org/10.35097/bjdg3m3rg5jv3skk
- Córdoba data center dataset: https://github.com/joaquinjgz/Dataset_university_data_center
- REFIT: https://pureportal.strath.ac.uk/en/datasets/refit-electrical-load-measurements-cleaned
- IMDELD context and dataset use: https://ietresearch.onlinelibrary.wiley.com/doi/10.1049/enc2.12055
- SmartNIALMeter: https://doi.org/10.5281/zenodo.10875988

## Critical positive-data gap
No verified, openly downloadable, labeled raw time-series dataset of ASIC mining electrical measurements has yet been confirmed for this benchmark. Peer-reviewed papers report mining-load harmonic measurements and simulated localization studies, but that is not equivalent to a reusable labeled raw dataset. Until an openly licensed positive set or owner-consented measurement is obtained, the benchmark can quantify rejection of known non-mining loads and software robustness, but cannot establish mining sensitivity, recall, or a validated ASIC classifier.

## Required benchmark classes
1. Industrial motors, pumps, compressors, presses, mills, lathes.
2. Data-center server racks, UPS, rectifiers, and cooling plant.
3. HVAC and refrigeration cycles, including variable-speed drives.
4. EV charging, including constant-current / constant-voltage phases and tapering.
5. Ordinary mixed residential/commercial background loads.
6. Owner-consented ASIC positive controls, only when actual measured device labels and meter metadata are available.

Do not synthesize positive ASIC waveforms by inventing harmonic amplitudes or duty cycles. Synthetic signals may test code paths and stress thresholds, but must be labeled synthetic_not_empirical and excluded from scientific performance claims.

## Data harmonization and leakage controls
- Preserve each source's original timestamp, timezone, sampling interval, unit, phase mapping, sensor metadata, and known polarity/instrumentation issues.
- Never silently interpolate missing periods or equate 5-second, 10-minute, and sub-second measurements. Build separate sampling-resolution tracks; aggregate only to a common interval justified by the target feature.
- Keep high-frequency transient/harmonic features separate from slow operational/load-shape features. A 10-minute dataset cannot validate millisecond or cycle-level harmonic features.
- Split train/validation/test by whole asset and contiguous time blocks, not random rows. Prevent windows from the same machine or adjacent time intervals leaking across partitions.
- Fit normalization, thresholds, and feature selection only on training data.
- Record dataset license, source URL, retrieval date, checksum, transformations, and excluded columns for each import.

## Evaluation protocol
First stage — negative-control rejection:
- Measure false-positive rate per asset-day and per 24-hour window for every negative class.
- Report class-specific false-positive rate, precision-recall where labels permit, and confidence intervals using asset-level bootstrap.
- Test seasonal/shift changes, missing data, sensor drift, phase swaps, inverted polarity, irregular cadence, and shared upstream meters.
- Compare a simple persistence/load-factor baseline, harmonic-only baseline, and cross-domain model. A more complex model is useful only if it reduces false positives without hiding its errors.

Second stage — positive-control sensitivity:
- Begin only after real, owner-consented ASIC traces are available.
- Report recall by device model, firmware/operating mode, meter placement, and sampling resolution.
- Use held-out device models or sites to test generalization.
- Keep positive-control and negative-control provenance auditable.

Third stage — CDRC integration:
- Electrical anomaly is one local domain, not a verdict.
- A network domain must come from an independently authorized source with audited ownership and collection path.
- Thermal evidence is optional and coarse, never used to identify a private residence or person.
- Pool statistics remain global context and cannot raise local confidence.
- A cross-domain score can create only a candidate for human review; device/location verification needs owner-authorized asset mapping and location evidence.

## Acceptance gates
- No field-performance claim until both positive and negative labeled measurements exist.
- No deployment of candidate scoring into production until data leakage, per-class false-positive rate, calibration, and missing-data behavior have been reviewed.
- Publish the confusion matrix and class-specific error rates; do not publish only overall accuracy.
- If any non-mining class has unacceptable false-positive rate, keep the classifier in research mode and revise features or abstain.
- An empty/insufficient evidence result is preferable to a confident unsupported label.

## Current NEXRA status
The CDRC-0.2 engine enforces declared source provenance and independent-group separation, but those declarations still require external audit. The current operational database has no verified owner-authorized local electrical/network/thermal or endpoint measurements for the target counties. The benchmark plan is not evidence that mining exists at any target location.
