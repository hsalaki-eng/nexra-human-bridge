# NEXRA Mining Radar — Tehran county energy-data source audit
Date: 2026-12-18
Branch: research/public-infrastructure-intel
Status: source located; historical table extracted; numeric validation failed; not admitted to anomaly scoring.

## 1. Newly located public source
Iran Open Data hosts the Tehran Province quarterly indicators report, Spring 1400 (2021), authored by the Tehran Province Management and Planning Organization. The report includes:
- Table 9: county electricity consumption by sector (page 18 of report).
- Table 10: number of electricity subscribers by sector (page 19).
- Table 11: county gas consumption and connections (pages 20–21).

Source PDF:
https://iranopendata.org/res/get/datasets/IODS2/2024/iod583.pdf

The report itself states that it covers indicators through Spring 1400. It is historical, not a current operational feed.

## 2. Why it is potentially useful
County-level energy data can provide a baseline for broad industrial/agricultural/residential context and may later help normalize night-light trends or identify data-coverage gaps. It cannot identify mining devices, mining sites, or individual facilities.

## 3. Extraction quality gate — FAILED
The text-extracted electricity table contains apparent arithmetic and/or column-alignment inconsistencies. Example: the Pakdasht row's sector values do not reconcile with the displayed total. Several county totals also appear inconsistent with the sum of sector categories. The PDF extraction is right-to-left and may have lost column order or OCR fidelity.

Therefore:
- do not ingest the extracted numbers as validated observations;
- do not calculate county rankings or anomalies from this extraction;
- do not interpret a high industrial/agricultural figure as mining;
- do not merge these values with VIIRS as if they were contemporaneous.

The original PDF page image must be visually inspected and the table manually transcribed with its exact unit, reporting period, column order, and source notes before any numerical use.

## 4. Target counties covered
The table includes Pakdasht, Pardis, Pishva, Damavand, Firuzkuh, Qarchak and Varamin, matching the NEXRA study area. The report also includes electricity subscriber counts and gas connections by county; these can be used as contextual denominators only after visual validation.

## 5. Admission criteria for a future energy baseline
A record may enter the validated baseline only if:
1. the original page image confirms the row/column values;
2. units and reporting period are captured;
3. sector totals reconcile within documented rounding/coverage rules;
4. county names and boundaries map to the current ADM2 crosswalk;
5. the source's data vintage is retained;
6. missing, suppressed, or inconsistent values remain null with explicit quality flags.

## 6. Next acquisition sequence
1. Inspect original PDF page 18 and page 19 images, not only extracted text.
2. Transcribe the seven target counties and retain raw Persian numerals alongside normalized numeric values.
3. Check arithmetic and table notes.
4. Search for newer public county-level editions before treating the 2021 table as a baseline.
5. Keep the energy baseline strictly contextual; mining attribution requires independent, authorized workload/device evidence.

## 7. Current decision
Source discovery: PASS.
Geographic coverage: PASS (target counties listed).
Temporal freshness: FAIL for current detection.
Extraction integrity: FAIL pending page-image audit.
Mining specificity: NONE.
No site, device, operator, or person is inferred from this dataset.


## 8. Original-page visual audit (completed)
The original PDF page image was inspected (PDF page index 18; printed page 18). The table's right-to-left column order is visually clear, so the extraction issue is not merely an OCR column-order swap. The Pakdasht row visibly reports a total of 39,136 MWh while its displayed sector entries include 59,647 (household), 11,646 (public), 52,498 (agriculture), 117,402 (industrial), 25,577 (street lighting), and 3,366 (other); these sector entries alone exceed the displayed total. The printed table therefore contains an internal arithmetic inconsistency or a source-layout/data error.

Decision strengthened: the electricity consumption table is rejected for numerical baseline use until reconciled against an independent original dataset or a corrected edition. Do not repair the total by summing categories or silently substitute a computed value. The subscriber table is a separate table and still requires its own independent validation.
