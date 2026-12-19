# NEXRA Mining Radar — Empirical ASIC Evidence Screening (2026-12-18, follow-up)

## Executive result

A stronger empirical lead has been verified at the paper level, but no openly downloadable raw labeled ASIC time-series has yet been confirmed.

### 1. Wheeler et al. — measured AntMiner S9 power-quality study

Paper: “A Power Quality and Load Analysis of a Cryptocurrency Mine,” IEEE EPEC 2018. DOI: 10.1109/EPEC.2018.8598358.

Public full-text PDF:
https://keatonawheeler.wordpress.com/wp-content/uploads/2019/02/epec-bitcoin-paper-2018.pdf

Verified from the paper:
- Ten AntMiner S9 units connected in parallel were measured.
- Instrument: Schneider/ION 7650 power-quality meter.
- The meter's stated sampling capability was 1028 samples/cycle.
- The paper says 15-minute data and waveform captures were logged for three full days while the ten units operated.
- It reports real power-demand and power-quality measurements, startup and steady-state waveforms, power factor and harmonic content.
- The paper reports 99.3% of logged power-factor values between 0.994 and 0.995 leading, and 1.55–1.60 kVA demand in 66.2% of logged intervals.

Critical limitation:
- The public PDF contains summarized statistics, tables and waveform figures, not a linked raw CSV/COMTRADE/oscillography package.
- Appendix A contains conductor data only; no raw measurement files are listed.
- Therefore classify as `empirical_measured_paper_only`, not a downloadable empirical dataset. Do not digitize figures and represent them as raw measurements without clearly labeling them as approximate figure-derived values.

### 2. Texas A&M / ERCOT — validated crypto-miner EMT model

Zenodo record:
https://zenodo.org/records/21139096
DOI: 10.5281/zenodo.21139096

Verified:
- Public ZIP `Crypto-Miner-PSCAD-EMT-Dynamic-Model.zip` (216.8 kB) and report PDF are listed.
- Authors describe validation against a 3.5 kW crypto-miner device and comparison with laboratory measurements for transient current response, DC-link voltage, and ride-through behavior.
- It is a model/software artifact, not a published raw measured ASIC dataset.
- Zenodo lists CC BY-NC-ND 4.0. Preserve license terms; do not modify or redistribute derivatives of the artifact contrary to the license.

Classification: `validated_model_with_lab_reference`, useful for power-system transient model testing, not empirical classifier training or local miner attribution.

### 3. D-Central open mining data

Open-data hub:
https://d-central.tech/data/
Journalist data page:
https://d-central.tech/data-for-journalists/
API docs:
https://d-central.tech/data/api/

The page advertises 820 ASIC power/efficiency profiles across 28 AntMiner families, including operating modes. The journalist page describes profiles as compiled/cross-referenced from the Bitcoin Mining Hack Bible and manufacturer specifications. The hub separately describes first-hand bench measurements, but says there are currently zero published bench-measurement entries pending bench-session records.

Classification:
- nominal/specification profiles: `hardware_reference_only`;
- current bench-measurement series: `no_public_records_yet`.
Do not mistake advertised profile count for 820 measured load traces.

## NEXRA engineering implications

1. Use Wheeler paper as a high-value reference for expected measured features and instrument/sampling design, not as a raw training dataset.
2. Keep the 15-minute demand series separate from waveform/harmonic features. The meter's 1028 samples/cycle capability is not the same as a published continuous raw waveform file.
3. Use the ERCOT/TAMU PSCAD model only in a separate simulation/model-validation track.
4. Use D-Central profiles for hardware priors and plausible operating envelopes, not positive labels.
5. Keep all synthetic, simulated, nominal/specification, measured-paper-only, and raw-empirical categories distinct in storage and reporting.

## Current positive-control status

No verified public downloadable raw labeled ASIC positive-control time-series was found in this follow-up. NEXRA can improve its negative-control rejection, feature extraction, and software reliability, but cannot yet claim field sensitivity/recall or calibrated local detection probability.

## Sources
- Wheeler et al., IEEE EPEC 2018 PDF: https://keatonawheeler.wordpress.com/wp-content/uploads/2019/02/epec-bitcoin-paper-2018.pdf
- Zenodo/TAMU-ERCOT model: https://zenodo.org/records/21139096
- D-Central open data hub: https://d-central.tech/data/
- D-Central journalist data page: https://d-central.tech/data-for-journalists/
- D-Central API docs: https://d-central.tech/data/api/
