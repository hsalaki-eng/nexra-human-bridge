# NEXRA Mining Radar — ASIC model catalogue and specification reconciliation
Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: manufacturer-source research; no field devices identified.

## Purpose
Maintain manufacturer-sourced reference envelopes for model-family analysis. These values are not unique device fingerprints and must not be used as standalone detection thresholds.

## MicroBT WhatsMiner M50 family

| Model/family | Hashrate | Wall power | Efficiency | Evidence and qualification |
|---|---:|---:|---:|---|
| M50 air-cooled family | 110–120 TH/s ±5% | 3,190–3,480 W ±10% | 29 J/TH ±5% at 25°C | MicroBT operation guide, model section; family envelope shown in manual. |
| M50 official shop SKU | SKU fields not fully exposed in crawl; wall power 3,472 W | 3,472 W | Not exposed in crawl | Official WhatsMiner shop page. Treat as a separate SKU observation, not as a replacement for the manual family range. |

Official sources:
- MicroBT air-cooling operation guide (M50S example and supported model list): https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/1704696306790WhatsMiner%20Air-Cooling%20Miner%20Operation%20Guide%20V1.1.pdf
- Official M50 shop page: https://shop.whatsminer.com/products/details/53

Important: the official manual excerpt identifies M50S as an example and gives 110–120T ±5%, 29J/T ±5%, and 3,190–3,480W ±10%. Do not silently generalize the exact M50S range to every M50 sub-SKU. Keep the M50 shop page's 3,472W as a separate dated SKU observation until the complete attachment is reviewed.

## Canaan Avalon A13 / A14

| Model | Hashrate | Wall power | Efficiency | Source |
|---|---:|---:|---:|---|
| A1346-104T | 104 TH/s ±5% | 3,310 W ±10% | 31.8 J/TH ±5% | https://shop.canaan.io/products/avalon-miner-a1346-104t-3300w?VariantsId=0 |
| A1346-107T | 107 TH/s ±5% | 3,310 W ±10% | 30.9 J/TH ±5% | https://shop.canaan.io/products/avalon-miner-a1346-107t-3310w?VariantsId=10110 |
| A1346-126T | 126 TH/s ±5% | 3,570 W ±10% at wall plug | 28 J/TH ±5% | https://shop.canaan.io/products/avalon-miner-a1346-126t-3350w |
| A1466-150T | 150 TH/s | 3,230 W | 21.5 J/TH | Canaan A14 announcement: https://www.canaan.io/news/canaan-inc-introduces-the-a14-series-unleashing-the-future-of-cryptocurrency-mining-1626 |
| A1446-135T | 135 TH/s | 3,310 W | 24.5 J/TH | Same official Canaan A14 announcement |
| A1466-153T | 153 TH/s ±5% | 3,500 W ±5% | 23.3 J/TH ±5% | https://shop.canaan.io/products/avalon-miner-a1466-153t-2?VariantsId=10454 |
| A1466I-170T (immersion) | up to 170 TH/s | 3,320 W max (shop specification) | 19.5 J/TH in A14 announcement | https://shop.canaan.io/products/avalon-miner-a1466i-170t-immersion-cooling-future and A14 announcement |

### Reconciliation notes
- Earlier generic A1346 values must not be treated as one fixed model point. The manufacturer shop lists multiple bins (104T, 107T, 116T, 123T, 126T and 130T pages) with differing power/efficiency values.
- A1466 values also differ by SKU/revision (150T/3230W/21.5J and 153T/3500W/23.3J). Keep each exact model/SKU as a separate catalogue row.
- A1466I is immersion-cooled; do not combine it with air-cooled A1466 profiles.
- Manufacturer pages may expose current sales SKU data while announcements describe launch configurations. Preserve source date and exact model suffix.

## Fingerprint implications
A useful family classifier should compare a time series and multiple independently measured features:
- algorithm and hashrate distribution/window;
- wall power and J/TH under documented operating conditions;
- board count and board temperature vector, if supplied by an authorized owner/fleet API;
- fan RPM and cooling type (air vs immersion);
- firmware family and uptime;
- source provenance, timestamp, and measurement uncertainty.

No single value (including TH/s, watts, J/TH, fan count, dimensions, or model string) uniquely identifies a physical miner. Pool worker count is not device count unless the pool's accounting model is validated. Pool endpoint/IP location is not device location.

## NEXRA evidence policy
Keep these fields separate:
- `reported_model`: client/operator-declared string;
- `reference_model_candidates`: compatible manufacturer catalogue rows;
- `measured_operating_profile`: authorized telemetry only;
- `device_identity_attestation`: independently validated cryptographic or manufacturer evidence, if available;
- `reported_site`: owner-reported site;
- `independently_verified_area`: only supported by a separate lawful measurement/inspection.

No scanning, unsolicited probing, credential access, or third-party account access is part of this catalogue workflow. No local device or site has been identified by this research.
