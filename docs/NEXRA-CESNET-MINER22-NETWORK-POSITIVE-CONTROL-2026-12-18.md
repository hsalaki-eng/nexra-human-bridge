# NEXRA Mining Radar — Network Positive-Control Dataset Discovery (2026-12-18)

## Executive finding

A high-value public, labeled cryptomining network-flow dataset has been identified. This is a genuine empirical network-domain positive-control candidate, distinct from electrical ASIC telemetry. It can support testing of flow-level and periodic-behavior features, but it does not identify physical device locations in Iran and is not an ASIC-only dataset.

## 1. CESNET-MINER22 — original labeled network flows

Zenodo record:
https://zenodo.org/records/7189293
DOI: 10.5281/zenodo.7189293

Authors: Richard Plný, Karel Hynek, Tomáš Čejka. Published 2022-10-12, version 1.0.

Dataset metadata states:
- Design file: 2,024,903 anonymized IP flows collected on CESNET2 from December 2021 through February 2022.
- Evaluation file: 1,075,576 anonymized IP flows collected during March 2022.
- CSV format, created using ipfixprobe.
- Labels: `Miner` and `Other`.
- Flow fields include directional byte/packet counts, source/destination ports, protocol, TCP flags, first/last timestamps, and first-30-packet direction, flags, lengths and timestamps.
- One downloadable archive: `DeCryptoDatasets.tar.gz`, 350.4 MB, MD5 `723a88b5b930b3af5ae1b6e120fb5ab2`.
- Dataset page identifies the source as anonymized flows from the national CESNET2 network.

Classification: `empirical_labeled_network_flows`.

Limitations:
- This is a network-flow mining label, not a physical ASIC hardware label. Mining traffic may include non-ASIC mining clients or other software-based miners.
- It is anonymized and does not provide usable geographic attribution for NEXRA's target counties.
- The collection is from 2021–2022, so protocol and behavioral drift must be considered.
- It is a research-network dataset; deployment traffic and ISP/mobile/VPN mixes may differ.

## 2. CESNET-MINER22-TS — periodic flow time series

Zenodo record:
https://zenodo.org/records/8033351
DOI: 10.5281/zenodo.8033351

Authors: Josef Koumar, Richard Plný, Tomáš Čejka. Published 2023-06-13.

The record explicitly describes:
- Design and evaluation flow archives derived from CESNET-MINER22.
- Periodicity feature archive with labels `Miner` / `Other`.
- Flow time-series archive with arrays for packet counts, byte counts, start/end timestamps and per-observation labels.
- Features include means, standard deviations, skewness, kurtosis, sinusoidal/clear periodic behavior, Lomb–Scargle periodogram features, spectral energy, entropy, spread, slope, rolloff and related statistics.
- Files and sizes:
  - design flows with FTS probability: 560.1 MB;
  - evaluation flows with FTS probability: 329.2 MB;
  - periodicity features: 394.6 MB;
  - time series: 351.0 MB.
- The record lists CC BY 4.0 in the dataset page metadata.

Classification: `empirical_labeled_network_time_series`.

This is particularly relevant to NEXRA's CDRC network domain because it provides Miner/Other labels and temporal features. It should be used to benchmark periodicity detection and false-positive behavior, not to infer the location of any specific device.

## 3. Reproducibility and method reference

Paper: “Enhancing DeCrypto: Finding Cryptocurrency Miners based on Periodic Behavior,” CNSM 2023.
DOI: 10.23919/CNSM59352.2023.10327904

Author repository:
https://github.com/plnyrich/CNSM2023

The repository links both datasets and describes the flow capture as performed using ipfixprobe. The periodicity work evaluates temporal behavior across multiple aggregation windows. This supports an independent baseline for NEXRA's flow-periodicity pipeline.

## 4. Recommended NEXRA use

1. Import the CESNET archives into a separate benchmark namespace, never into production local detections.
2. Preserve original train/design versus evaluation split; do not randomly split individual rows across train and test.
3. Group by dependency/flow-series identity when splitting to reduce leakage from repeated observations of the same communication relationship.
4. Evaluate:
   - flow-level baseline;
   - periodicity-only baseline;
   - byte/packet/duration statistics;
   - combined periodicity + flow statistics.
5. Report precision, recall, false-positive rate, PR-AUC and per-dependency/per-time-window error rates. Treat results as external network-dataset performance, not expected Iran deployment performance.
6. Keep `Miner` and `Other` as source labels and preserve dataset provenance, collection period, anonymization and license metadata.
7. Do not import IP addresses or attempt to reverse anonymization. Do not geolocate anonymized records.
8. Keep this dataset separate from electrical power-quality evidence. A network classifier output is not proof of an ASIC, nor proof of a physical location.

## 5. Production NEXRA state checked independently

Public API latest-run record observed during this research:
- collector run 79, status success, 11 successful sources, 0 failed sources;
- verified local miners: 0;
- authorized telemetry sources: 0;
- retained authorized flow records: 0;
- local miner candidates: 0.

The run's completion timestamp is 2026-12-17T21:14:01.689Z. At the 2026-12-18 check this was stale by roughly 17 hours. Railway status showed the cron's last execution succeeded, but did not prove that the expected hourly cadence continued. A manual cron trigger attempt was refused because the connected Railway identity did not have the required member role; no production configuration was changed.

## Current conclusion

CESNET-MINER22 / CESNET-MINER22-TS is a usable empirical positive-control source for the network-behavior branch of NEXRA. It does not solve the missing empirical electrical ASIC positive-control problem, and it cannot establish a miner's physical location in Varamin, Pishva, Qarchak, Pakdasht, Damavand or Firuzkuh.


## Machine-readable metadata verification

Both Zenodo record APIs were checked read-only on 2026-12-18:
- CESNET-MINER22 license: `cc-by-4.0`; archive size 350,444,029 bytes; MD5 `723a88b5b930b3af5ae1b6e120fb5ab2`.
- CESNET-MINER22-TS license: `cc-by-4.0`.
- TS design flow archive: 560,093,190 bytes; MD5 `9b0a33ffd7f5f41ff1075b228ceb69eb`.
- TS evaluation flow archive: 329,229,423 bytes; MD5 `19191e9f34fd9379b1ef7efaf5d02f07`.
- Periodicity features archive: 394,583,291 bytes; MD5 `8e634b1781b984c71cb21767aac827a0`.
- Flow time-series archive: 350,975,283 bytes; MD5 `8a85ca5198d1d0faca2c00e7222536fd`.

The raw archives have not been downloaded or imported into NEXRA yet. The dataset is currently registered as a reproducible external benchmark lead, not as data already present in the project database.
