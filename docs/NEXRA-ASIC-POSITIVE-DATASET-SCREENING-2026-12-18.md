# NEXRA Mining Radar — ASIC Positive-Control Dataset Screening
Date: 2026-12-18
Status: candidate screened; no empirical positive-control dataset verified

## Executive finding

A seemingly promising Hugging Face result, `johnahn/mdk-mining-controller-data`, is **synthetic telemetry**, not measured field data. It must not be used to claim ASIC detection accuracy, recall, or real-world electrical signature validation.

Dataset page:
https://huggingface.co/datasets/johnahn/mdk-mining-controller-data

Dataset API metadata:
https://huggingface.co/api/datasets/johnahn/mdk-mining-controller-data

Observed metadata:
- Dataset ID: `johnahn/mdk-mining-controller-data`
- Dataset revision SHA: `fa15eef730b80e9a71f6b41f3237f9248bcb6d18`
- Last modified / initial upload: 2026-04-21
- License metadata: MIT
- Dataset card title: `MDK Mining Controller — Synthetic Telemetry & Features`
- Tags explicitly include `synthetic-data`
- Dataset description calls it a companion dataset for an `mdk-mining-controller prototype` and a `3-week Tether MDK assignment`
- The viewer exposes a 10.1M-row table with 30 miner IDs and minute-level timestamps from 2026-01-01 through 2026-04-30.
- Listed fields include miner/model IDs, timestamp, hashrate, power, voltage, frequency, temperature, operating mode, failure/scenario metadata and many engineered rolling/correlation features.
- Repository files listed by the API: `raw/mining_telemetry.parquet`, `raw/mdk.duckdb`, `processed/features.v3.parquet`, README and .gitattributes.
- Commit history shows the dataset files and card uploaded in a short sequence on 2026-04-21.

### Decision

Classification: `synthetic_positive_control_candidate`, not empirical positive control.

Permitted research use:
- exercise ingestion, schema validation, feature pipelines, dashboards and failure-mode code paths;
- test whether the pipeline can detect internal inconsistencies or synthetic scenario changes;
- stress-test time-series processing and storage.

Prohibited scientific use:
- do not report empirical ASIC recall, precision, sensitivity, false-negative rate, field generalization or calibrated detection probabilities from this dataset;
- do not combine it with empirical negative controls and describe the result as a real-world benchmark;
- do not infer any miner activity or geography from this dataset.

The MIT license metadata does not change the synthetic-data limitation. Preserve the synthetic label through every import and derived table.

## Literature leads screened

1. R. Shi, A. Menati, L. Xie, “Non-intrusive Monitoring of Edge-level Cryptocurrency Mining in Power Distribution Grids,” IEEE PES Grid Edge Technologies Conference, 2023, DOI 10.1109/GridEdge54130.2023.10102735.
   - Abstract/search evidence describes a smart-meter-based, edge-level detection scheme and a single Bitmain Antminer S9 measurement context.
   - No public raw labeled trace or supplementary data repository was confirmed in this screening.
   - Paper landing page: https://ieeexplore.ieee.org/document/10102735

2. K. A. Wheeler et al., “A Power Quality and Load Analysis of a Cryptocurrency Mine,” IEEE EPEC, 2018, DOI 10.1109/EPEC.2018.8598358.
   - Search results and paper material indicate real mine power-quality/load analysis and current harmonics.
   - No downloadable raw time-series dataset was confirmed.
   - Paper landing page: https://ieeexplore.ieee.org/document/8598358
   - Public paper PDF lead: https://keatonawheeler.wordpress.com/wp-content/uploads/2019/02/epec-bitcoin-paper-2018.pdf

3. A. S. Eshaghi et al., “Application of harmonic state estimation for identification of illegal cryptocurrency mining farms,” Electrical Engineering, 2025, DOI 10.1007/s00202-025-03170-z.
   - Relevant harmonic-state-estimation method lead.
   - A public raw ASIC time-series package was not confirmed.

4. “Energy Quality-Based Detection of Cryptocurrency Mining Loads: A Solution for Unauthorized Energy Consumption Monitoring,” Journal of Energy Management and Technology, 2026.
   - Relevant HSE/power-quality method lead.
   - Public raw data and reproducible code were not confirmed in this screening.
   - Article: https://jemat.org/article_229293.html

## NEXRA collector runtime observation

Railway production service `nexra-radar-collector` was checked before and after a manual cron trigger.
- Before trigger, Railway reported the last successful execution at 2026-12-17T21:08:33Z.
- The manual cron trigger returned `started: true`.
- The subsequent status check reported `cronRunning`, with last execution at 2026-12-17T21:13:32Z.
- Therefore, the run was observed starting, but completion and fresh database ingestion were not yet verified.
- Runtime log rows available in the inspected range were mostly startup / syntax-check output and did not expose a concise source-result summary in the returned log message field.

The current collector source `mining-radar-worker/src/index.js` collects public pool/global statistics, public pool infrastructure intelligence, public hardware listing leads, and populated-place context. It explicitly records public infrastructure evidence as `public_pool_infrastructure` and miner attribution as `not_established`. This is useful infrastructure context, not local miner discovery.

## Acceptance rule for future positive datasets

A candidate may be promoted to `empirical_positive_control` only after confirming:
1. identifiable measurement origin and collection method;
2. actual measured ASIC hardware, model, and operating mode labels;
3. raw time-series or adequately resolved original measurements, not only engineered features or plots;
4. timestamps, sampling rate, units, sensor/meter placement, phase mapping and calibration details;
5. publication/download terms and stable revision/checksum;
6. separation of training/test by physical device or site.

Until then, NEXRA has no verified public empirical ASIC positive-control dataset. Negative-control rejection and software correctness can be evaluated, but ASIC field sensitivity remains unvalidated.
