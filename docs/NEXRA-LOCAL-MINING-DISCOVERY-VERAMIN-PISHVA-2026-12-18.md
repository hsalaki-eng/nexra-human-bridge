# NEXRA Mining Radar — Local Mining Discovery Evidence
Date: 2026-12-18
Branch: research/public-infrastructure-intel

## Executive finding

Public reporting establishes historical discoveries of unauthorized cryptocurrency-mining equipment in Varamin and Pishva, within the NEXRA target area. It does **not** establish that any of those devices remain operational or identify their exact premises. No independent technical evidence (authorized ASIC telemetry, pool-worker telemetry tied to a physical site, or on-site electrical measurement) has been obtained by NEXRA in this research cycle.

## Evidence register

### E1 — Four reported farms, 80 devices, Varamin and Pishva
- Publication date: 1405-06-19 (2026-09-10).
- Reporting outlet: Tasnim, quoting the CEO of Tehran Province Electricity Distribution.
- Reported result: four unauthorized mining farms, 80 devices collected.
- Reported breakdown:
  - Varamin manufacturing workshop: 19 devices.
  - Varamin livestock facility: 12 devices.
  - Pishva abandoned greenhouse: 32 devices.
  - Varamin abandoned workshop: 17 devices.
- The report states that 41 farms and 808 devices had been identified across Tehran Province since the beginning of that year; that province-wide total is not a local count for the NEXRA target area.
- Source: https://newsmedia.tasnimnews.ir/fa/news/1405/06/19/3693084/شناسایی-4-مزرعه-رمزارز-غیرمجاز-در-ورامین-و-پیشوا
- Corroborating report: https://www.mehrnews.com/news/659? (Use the Tasnim and Mehr syndication results in the research record; exact original Mehr URL was not confirmed.)

### E2 — 49 smuggled devices, Varamin and Pishva
- Publication date: 1405-07-03 (2026-09-25).
- Reporting outlet: Tasnim, quoting the head of Varamin's government sanctions office.
- Reported result: two consignments containing 49 smuggled mining devices were found in the Varamin/Pishva area; confiscation and a 32-billion-rial fine were reported.
- This is a separate reported case in the news record, but no serial numbers, exact premises, or case identifiers are available here to establish whether any equipment overlaps with E1. Do not add E1 and E2 as a deduplicated device total.
- Source: https://www.tasnimnews.ir/fa/news/1405/07/03/3705604/49-ماینر-قاچاق-در-ورامین-و-پیشوا-کشف-شد-جریمه-32-میلیارد-ریالی-متهمان

### E3 — 48 devices, Varamin
- Publication date: 1405-08-19 (2026-11-10).
- Reporting outlet: Tasnim, quoting the head of Varamin's government sanctions office.
- Reported result: a case involving 48 unauthorized mining devices in Varamin was adjudicated; confiscation and a fine of approximately 45 billion rials were reported.
- The article does not provide exact location, device identifiers, or operational status at the time of this research.
- Source: https://tasnimnews.ir/fa/news/1405/08/19/3745238/کشف-48-دستگاه-ماینر-غیرمجاز-در-ورامین-با-جریمه-45-میلیارد-ریالی

## Assessment

- Confirmed at the level of public reporting: unauthorized mining equipment was found and removed in Varamin and Pishva in 2026.
- Not confirmed: currently active mining at any of the reported premises; exact coordinates; ASIC model/serials; pool, worker, wallet, or Stratum identities; or any currently operating farm in the broader target area.
- The 49-device and 48-device reports must remain separate evidence records. No deduplication key is published.
- Pool public statistics and pool-server IP addresses are aggregate/infrastructure evidence, not physical miner geolocation.
- Cambridge CBECI's methodology uses participating pools' aggregated hasher IP geolocation to estimate regional hashrate distributions; that is a pool-side dataset, not something inferable from a pool endpoint IP or public block transactions. Methodology: https://ccaf.io/cbnsi/cbeci/mining_map/methodology

## NEXRA status and next evidence gate

Current status: **historical local discovery confirmed; live site discovery not confirmed**.

To upgrade a lead to a current technical finding, require at least one authorized, independently checkable evidence package:
1. Read-only ASIC telemetry from a device/site owner, with timestamp and pool configuration; and
2. Corresponding pool worker telemetry for the same time window, matched by pseudonymous account/worker references and compatible hashrate; and
3. A documented, authorized site association (not inferred from an IP address, pool endpoint, wallet, or nearby building).

No unauthorized scanning, account access, utility-account access, or person/property attribution by inference is part of this workflow.
