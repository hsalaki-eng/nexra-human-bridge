# NEXRA Hardware Fingerprint Catalog — 2026-12-16

## Purpose
This is a model-reference and public-listing seed catalog for the NEXRA Mining Radar. It does **not** identify operating miners or infer a miner's physical location from a classified ad.

## Data separation
- `model_reference`: manufacturer/reference catalog values, algorithm family, variant-specific hashrate/power/efficiency and source URL.
- `public_listing_observations`: seller-declared claims, ad display area, relative age, asking price and public search URL.
- Never overwrite a seller claim with a reference value. Compare them and preserve the mismatch.

## Current findings
- Qarchak: direct listing “ماینر 92 100 108 تراهش”, near-new, 55,000,000 toman, shown in Mahdieh. Full text says multiple miners are being sold because a farm is being dismantled, and advertises three 10-unit cooling boxes with full electrical panels. This is the strongest local public lead in this pass: it supports a **seller-claimed farm-liquidation/equipment footprint in Qarchak**, with advertised cooling capacity up to 30 slots. It does **not** prove 30 machines exist, are in Qarchak, or are currently operating. The listed price basis (per device vs lot) is unclear. Direct ad: https://divar.ir/v/ماینر-92-100-108-تراهش/wae0LROd.
- Pakdasht L3+: full listing says normal output 560 MH/s (title says 580 MH/s) and seller claims 600–700 MH/s overclocked; power supply and original fans included, with fan/box optionally separate. Manufacturer family is Scrypt, not Bitcoin SHA-256.
- Pakdasht S9j: full listing claims overclock up to 16 TH/s, 6 A, and mentions two 48-port switches. BITMAIN's S9j reference specifies 14/14.5 TH/s, 1,320/1,350 W, 3 hashboards and 189 ASIC chips. The seller's 16 TH/s is therefore an overclock claim, not a nominal factory rating. Amperage alone cannot establish power without voltage and other electrical details.
- Damavand: direct Z15 420 listing says “legal/documented”, near-new, and includes a silent box, immediate power cut-off and a 1,800 W Bitmain PSU. The ad title has “420” but does not state the unit; BITMAIN's official Z15 spec confirms 420 KSol/s Equihash and 1,510 W miner power. The 1,800 W figure is the advertised PSU rating, not measured miner consumption. Direct ad: https://divar.ir/v/ماینر-z15-420-سند-دار-قانونی/waOgKOQ6.
- Tehran S19 Hydro listing claims 184–198 TH/s, hydro cooling and three-phase power. BITMAIN's **base S19 Hydro** variants are 132–158 TH/s; 184–198 TH/s maps to **S19 Pro+ Hydro** variants. This is a material model-suffix mismatch worth preserving for review, not silently correcting.
- Tehran M30S++ listing says 100 TH/s and 106 TH/s variants. MicroBT's official shop page identifies an M30S++ 108 TH/s, 3,224 W SKU; the 100/106 variants need exact SKU verification.
- Varamin: two service-market ads describe miner installation/farm preparation, dedicated electrical wiring, silent boxes, hot-air exhaust/cooling, buying/selling and hashboard/PSU repair. These are service ecosystem signals only—not proof of operating devices.
- Other earlier observed local leads: Varamin “Miner m50s” (500,000 toman; anomalously low/placeholder-like), Pakdasht M50? / S9j / L3+, and Damavand Z15. Most current direct page fetches returned Divar's retry/error screen; do not treat those pages as a successful refresh. Historical observed results are explicitly retained as observations, not live verification.
- Tehran examples provide useful model claims: M50S++ 160 TH/s, M50S 130 TH/s, M30S++ 108 TH/s, M31+ 82 TH/s, M32 68/70 TH/s, and S19 variants. Exact ad pages were not individually verified in this pass; the search-page URL is retained.
- Model/algorithm separation matters: Whatsminer M-series and Antminer S-series are SHA-256 families; L3+ is Scrypt; Z15 is Equihash. Do not mix their hashrates or treat all as Bitcoin miners.

## Reference comparisons
- BITMAIN S19 official specifications include several variants from 82 to 95 TH/s, around 2.829–3.250 kW, and RJ45 Ethernet.
- BITMAIN S21 base official specification: SHA-256, 200 TH/s, 3.5 kW, 17.5 J/TH, RJ45 Ethernet.
- BITMAIN Z15 official specification: Equihash/Zcash, 420 KSol/s and 1,510 W.
- BITMAIN S9j official specification: 14/14.5 TH/s, 1,320/1,350 W, 3 hashboards and 189 chips. Secondary repair references identify the chip family as BM1387, 63 per hashboard. The manufacturer confirms total chip count, not the BM1387 marking in the cited spec page.
- MicroBT's official support KB identifies CB6_V10 V1.3 as the original controller in one M30S++ case and describes air-cooled CB6_V10, hydro CB6_V5 and immersion CB6_V7 families. This is a useful board-family fingerprint, but revision-specific.
- A specialist repair reference says M30S++ hashboards may use KF1950 or KF1968/KF1968E depending on board revision; it explicitly says to check the chip marking. Do not assign a single chip type to every M30S++ from the model label alone.
- A secondary M50S repair/spec reference describes a proprietary MicroBT ASIC and roughly 280 chips; confidence is lower because the manufacturer source does not publish this chip-count detail.
- BITMAIN base S19 Hydro official variants: 132, 138.5, 145, 151.3 and 158 TH/s; Pro+ Hydro variants: 170, 177, 184, 191 and 198 TH/s.
- Braiins supported-model catalog lists Whatsminer M50S variants at 126/128 TH/s and M50S++ variants up to 160 TH/s. Thus an ad claiming M50S 130 TH/s is a mismatch to the listed standard variants; do not automatically label it false.
- Braiins reference lists M30S++ variants including 108 TH/s and M61 variants 202–206 TH/s. A listing claiming M61 182 TH/s needs clarification rather than normalization.

## New direct-page verification — Varamin M50S (2026-12-16)
- Search page surfaced a current Divar item titled **Miner m50s**; the individual listing page was opened and read directly: https://divar.ir/v/miner-m50s/wahMajQV
- The full description says **three M50S machines** are being sold; the seller claims they were stored for about one year and operated for about one week in total, and that a dedicated smart command/control electrical panel was built for them.
- Displayed area: Varamin. The listing's displayed price is 500,000 toman, while the description says “price negotiable”; treat the displayed amount as anomalous/placeholder-like and do not use it as a market price.
- Catalog classification: 3-unit seller claim + dedicated smart panel claim, both unverified; model claim Whatsminer M50S; algorithm family SHA-256 by model family; no claimed hashrate, no device serial, no board/chip markings, no evidence of current operation.
- This is a more informative equipment-and-control-system lead than the earlier Varamin search-page-only observation. It is still an advertisement, not proof the three devices are physically present or active in Varamin.
- Added as a 12th public listing observation. The ingest normalizer now preserves seller-claimed unit count, control-panel description and operating history as claims, with eligible_for_local_scoring=false and location_semantics=ad_area_only.
- The new ad was fetched live at observation time; Divar page metadata did not expose a publication timestamp, so only the observation date and relative-age label are retained.

## M50S power-and-airflow fingerprint (manufacturer manuals)
- MicroBT's air-cooling operation guide describes M50S as 110–120 TH/s, 3,190–3,480 W, 29 J/TH, Ethernet, 350 CFM airflow, 220–240 V AC and PSU models P221B/P222B.
- A separate MicroBT M50 Series product manual describes M50S as 120–130 TH/s, 3,120–3,380 W, 26 J/TH, Ethernet, 350 CFM and P221B/P222B PSU. These are separate document/variant ranges; do not collapse them into one exact rating.
- For the Varamin ad's claimed three devices, the broad manufacturer-reference envelope is approximately 330–390 TH/s combined and 9.36–10.44 kW of miner load. At uninterrupted operation, this corresponds to approximately 224.6–250.6 kWh/day, excluding cooling, ventilation, conversion losses and other facility loads.
- These are engineering estimates, not measured load or proof that the three advertised machines ever ran together. The seller's own description says they were stored for about a year and used for about one week in total; current operation is not established.
- This creates a useful consent-based meter/telemetry fingerprint: model family + sustained load band + device-side hashrate/share telemetry + cooling status. A household or site power reading alone is not sufficient to label a miner or locate a private operator.

## New Tehran cooling-system references — 2026-12-16
- A live Tehran category fetch returned a new silent-box ad explicitly listing S19, T17 and M30 compatibility; its full description claims cellulose cooling, a 7 cm acoustic insulation layer, an industrial electrical-panel body, remote control, and modem. Displayed asking price: 28,000,000 toman. This is a seller claim and a cooling accessory listing, not a miner installation: https://divar.ir/v/سایلنت-باکس-ماینر-l3-s9-m3-m20-a1-فارم-هوشمند/QaIXeXH_
- Another Tehran silent-box listing describes a centrifugal blower, automatic air cut-off, remote control, and digital current/voltage meters; displayed asking price 9,000,000 toman. This is a separate equipment-market signal: https://divar.ir/v/دنیای-سایلنت-باکس-برای-ماینرهای-s19-t17-m30و/Aazf4z-S
- Tehran fan/cooling category also surfaced a 2,400–2,500 RPM centrifugal fan advertised for miners/silent boxes; one displayed price was 10,000 toman and appears placeholder-like. Do not treat this as reliable pricing.
- Fresh query pass returned no directly relevant miner listings in Pishva, Qarchak or Damavand, and no new miner listing in Pakdasht. This is search-result coverage only, not evidence that no equipment or miners exist.

## Current catalog totals after update
- 12 public listing observations.
- 4 service-market signals.
- No seller identities, phone numbers, exact coordinates, device IPs or wallet identifiers.
- All classified-ad evidence remains excluded from local miner scoring and physical-device geolocation.

## Additional miner-panel market signals — 2026-12-16
- Tehran / Jey: a direct Divar ad for a **three-phase hydro-miner electrical panel** claims SMS control, temperature control, a metal enclosure and capacity for two miners per panel. Displayed asking price: 50,000,000 toman. Direct ad: https://divar.ir/v/تابلو-برق-ماینر-هیدرو-۳-فاز/wacoSbjK
- Tehran: a separate panel-assembly service ad explicitly advertises farm distribution/protection panels and remote device control for claimed groups from 3 to 100 miners, plus PLC/HMI programming and inverter commissioning. Displayed asking price: 10,000,000 toman (service listing; scope/price basis not clarified). Direct ad: https://divar.ir/v/مونتاژ-تابلو-برق-صنعتی-و-ماینر-برنامه-plc-اینورتر/waIUQXlx
- These two ads provide a stronger technical fingerprint than generic three-phase electrical listings: SMS telemetry, temperature sensing, three-phase distribution, remote control, PLC/HMI and stated miner-count ranges. They remain service/equipment-market evidence only, not evidence that the seller installed a panel at any specific operating site.
- A generic Varamin industrial panel ad and a generic Damavand three-phase panel ad were deliberately excluded from mining-specific evidence because their full descriptions did not mention miners or mining farms.
- Service-market signals now total four (two Varamin, two Tehran). The collector schema preserves claimed capacity, control features and displayed asking price as unverified listing metadata.

## Live system verification after the 12-listing refresh
- Railway collector deployment `e3477f99-9607-4f63-bc5a-69d069a9b995` and gateway deployment `b118e463-a678-458f-add1-5ce8bbf40cef` both report SUCCESS on commit `6225b5473a3f4778b80c1a0e1acf16e7a6c6a503`.
- The live hardware-leads summary returned 12 listing leads, 1 farm-liquidation claim, 2 multi-unit claims, 1 smart-control-panel claim and 3 seller-claimed units. Model counts included two M50S claims and two M30S++ claims. It explicitly retained minerAttribution=not_established and localScoring=excluded.
- The read API's latest collector run #36 (04:01 UTC) was successful across 11 sources with zero failed sources, but its hardware sub-result still showed the previous 11-observation catalog because that run predated the new deployment. The gateway startup seed is the source of the verified 12-lead live summary. The next hourly collector run is needed to confirm 12 lead upserts through the scheduled collector path.
- Local detection remains awaiting_authorized_telemetry: zero registered authorized sources, zero retained flow records, zero miner candidates and zero verified local miners.
## Collector run #37 — post-refresh confirmation
- Triggered a single manual Run Now after the latest collector deployment; schedule unchanged.
- Run #37 completed successfully at 2026-12-16T04:56:03.683Z: 11 successful sources, 0 failed sources.
- The collector recorded 12 listing upserts and 4 service-signal upserts from the refreshed catalog. Public infrastructure intel also completed with 34 address rows, 12 change events and 12 observations.
- Live gateway summary exposes the four service signals with their seller-claimed capacities, control features and displayed prices. Health check and summary endpoint returned successfully.
- Local detection endpoint remains awaiting_authorized_telemetry with 0 registered authorized sources, 0 flow records, 0 miner candidates and 0 verified local miners.

## Owner-consented device agent prototype
- Added a read-only CGMiner-compatible agent at mining-radar-worker/agent/nexra-cgminer-agent.js with a local setup guide at mining-radar-worker/agent/README.md.
- The agent accepts only one explicitly configured private IPv4 miner address; it does not scan networks, does not send miner IP/MAC/serial/wallet/pool username, and uses only summary/stats/version read commands on port 4028.
- It posts normalized hashrate, share-counter deltas, board counts, temperatures and fan RPM to the existing owner-consented device telemetry endpoint. ASIC family remains unknown unless independently observed; location remains unknown unless an explicit site-evidence method and site token are supplied.
- Owner consent receipt and validity window, registered endpoint_agent source, source ID, local bearer token and pseudonymous asset token are required. Secrets remain on the owner-controlled machine and must never be pasted into chat or committed.
- This adapter currently targets CGMiner-compatible firmware only. It does not support MicroBT Whatsminer M-series API; a separate authenticated 4433 adapter is needed for those models.
- No owner device has been enrolled or polled. The public local-detection API still reports zero authorized sources, zero flow records, zero miner candidates and zero verified local miners.

## Agent syntax/deployment check — 2026-12-16
- Added a startup preflight that runs node --check on the CGMiner agent before both collector and telemetry-gateway processes start.
- Railway collector deployment e0293ab0-48d4-401c-be00-6d5b9ef33a4e and gateway deployment 3110dcc4-4262-4964-af39-3e1c6b172b14 both reached SUCCESS on commit 24cc59425ad79cf440ea47cb0a65f0198b924235. The gateway health endpoint and 12-listing/4-service summary both returned successfully afterward.
- Added node:test coverage for private-IP allowlisting, read-only command restriction, response parsing, TH/s normalization, share deltas, no-IP/no-serial output and explicit location evidence. These tests are wired into the GitHub workflow; a new Actions run for this latest agent change has not yet been observed, so do not mark the new unit tests as passed.
- No miner has been enrolled: the latest local-detection API still reports 0 registered authorized sources, 0 retained flow records, 0 miner candidates and 0 verified local miners.

## MicroBT WhatsMiner API v3: chip/board/power telemetry
- Official MicroBT API documentation (v3.0.5; release notes dated 2026-06-05) specifies TCP 4433, four-byte little-endian length-prefixed JSON frames, and read-only get.* commands enabled by default. Write commands are a separate permission class and are disabled by default. Sources: https://apidoc.whatsminer.com/ and https://support.whatsminer.com/en-US/article/489?title=WhatsMiner+API_User%27s+Manual
- Official get.device.info sections expose miner type, hash-board type, board count, chipdata fields, controller-board version and firmware; the power section exposes measured input voltage/current, output power, fan speed and temperature. The response can also include IP, MAC, PSU serial, PCB serial, miner serial and API salt, so the agent requests only miner/system/power sections and discards all serial/network/salt fields before persistence.
- Official get.miner.status reports hashrate in TH/s, board/chip temperatures, fan speeds and real-time power. Its edevs section exposes per-board slot, effective chip count and per-board hashrate. power-on-stats.total-pool-ths is cumulative pool-accepted work in TH*s; the adapter computes its delta separately and never mislabels it as accepted-share count.
- Official MicroBT support states working=false means the miner has stopped mining: https://support.whatsminer.com/en-US/article/521. The adapter retains this as device-reported status, not independent proof.
- Added mining-radar-worker/agent/nexra-whatsminer-agent.js. It connects only to a single owner-configured private IPv4 address on port 4433; sends only get.device.info(miner/system/power) and get.miner.status(summary/edevs); does not request network, salt, pools or logs; does not issue any set.* commands; and never stores raw API responses.
- It preserves control-board model, hashboard family, effective chip counts, vendor chip-data code, hashrate, power, voltage/current, temperatures, fan RPM, working flag and pool-accepted-work delta. The vendor chip-data code is not mapped to a commercial chip family without independent evidence.
- MicroBT API v3 documentation lists firmware support from May 2024 onward. The adapter intentionally does not fall back to legacy API v2 on port 4028. The Varamin M50S advertisement does not disclose firmware version, so compatibility remains unknown until an owner-authorized device reports it.
- Tests were added for frame parsing, read-only command allowlisting, private-IP restriction, sanitization of IP/MAC/serials, chip/board mapping, power telemetry and explicit location evidence. GitHub Actions run #271 completed successfully on 2026-12-16: 80 tests passed, 0 failed; syntax checks for both agent files passed.

## Final validation snapshot — 2026-12-16 05:03 UTC
- GitHub Actions run #271: SUCCESS; Node test suite 80 passed / 0 failed; both CGMiner and WhatsMiner agent syntax checks passed.
- Railway collector and gateway both deployed successfully on commit 31bb4490cce859a5482dcf6a259884ebe8c307ab; gateway health endpoint returned ok.
- Collector run #37: SUCCESS; 11 sources successful, 0 failed; hardware catalog 12 listing upserts and 4 service upserts.
- Live hardware summary: 12 listings, 1 farm-liquidation claim, 2 multi-unit claims, 1 smart-control-panel claim, 3 seller-claimed units; 4 miner-related service signals. Model counts are listing claims, not device census.
- Local detection remains awaiting_authorized_telemetry: 0 registered authorized sources, 0 flow records, 0 miner candidates and 0 verified local miners.

## Important limits
1. Divar ad location is where an ad is displayed, not a verified installation site.
2. An ad may be a reseller, repair shop, buyer request, or inactive/expired offer.
3. Asking prices can be placeholders, stale, or anomalous; do not calculate market prices from this sample.
4. A model family does not uniquely identify the ASIC chip revision, controller board, serial number, or current operational state.
5. Public pool endpoint IPs, VPN exits, ASN/RDAP, and ad location cannot be combined to deanonymize or geolocate a private miner.
6. Only owner-consented telemetry can add device-level model, hashboard, ASIC family, hashrate, accepted-share, temperature, fan and verified coarse/site evidence.

## Source URLs
- BITMAIN S19: https://support.bitmain.com/hc/en-us/articles/900000253583-S19-Specifications
- BITMAIN S21: https://support.bitmain.com/hc/en-us/articles/23794895251609-S21-Specification
- BITMAIN S9j: https://support.bitmain.com/hc/en-us/articles/360020079754-S9j-Specifications
- BITMAIN S19 Hydro: https://support.bitmain.com/hc/en-us/articles/8240690910233-S19-Hydro-Specifications
- BITMAIN S19 Pro+ Hydro: https://support.bitmain.com/hc/en-us/articles/8240119889305-S19-Pro-Hyd-Specifications
- BITMAIN Z15: https://support.bitmain.com/hc/en-us/articles/900001323646-Z15-Series-Specifications
- MicroBT M30S++ official shop SKU: https://shop.whatsminer.com/products/details/52?skuId=107
- MicroBT support KB on M30S++ control-board compatibility: https://support.whatsminer.com/en-US/article/676
- Secondary S9j BM1387 / hashboard reference: https://d-central.tech/antminer-s9j-specifications/
- Secondary M30S/M30S+/M30S++ chip-family repair reference: https://lys-sz.com/blogs/news/whatsminer-m30s-common-failures-repair-guide
- Secondary M50S ASIC family/count reference: https://d-central.tech/whatsminer-m50s-specs
- Braiins supported models (133 models / 337 variants; page says updated 2026-10-21): https://academy.braiins.com/braiins-manager/supported-models
- MicroBT M50 series announcement: https://whatsminer.com/src/views/news_detail.html?id=252&title=Staying%20Power%20in%202XJ/T%20Era%20%7C%20MicroBT%20released%20WhatsMiner%20M50%20Series
- MicroBT WhatsMiner Air-Cooling Miner Operation Guide V1.1: https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/1704696306790WhatsMiner%20Air-Cooling%20Miner%20Operation%20Guide%20V1.1.pdf
- MicroBT Product Manual, M50 Series: https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/product%20manual.pdf
- Divar Qarchak direct farm-liquidation listing: https://divar.ir/v/%D9%85%D8%A7%DB%8C%D9%86%D8%B1-92-100-108-%D8%AA%D8%B1%D8%A7%D9%87%D8%B4/wae0LROd
- Divar Damavand direct Z15 listing: https://divar.ir/v/%D9%85%D8%A7%DB%8C%D9%86%D8%B1-z15-420-%D8%B3%D9%86%D8%AF-%D8%AF%D8%A7%D8%B1-%D9%82%D8%A7%D9%86%D9%88%D9%86%DB%8C/waOgKOQ6
- Divar Qarchak search: https://divar.ir/s/qarchak?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1
- Divar Varamin search: https://divar.ir/s/varamin?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1
- Divar Pakdasht search: https://divar.ir/s/pakdasht?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1
- Divar Pishva search: https://divar.ir/s/pishva?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1
- Divar Damavand search: https://divar.ir/s/damavand?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1
- Divar Tehran search: https://divar.ir/s/tehran?q=%D9%85%D8%A7%DB%8C%D9%86%D8%B1

## Implemented engineering step
A deterministic normalizer is now committed:
- `mining-radar-worker/src/hardware-fingerprint-normalizer.js`
- `mining-radar-worker/test/hardware-fingerprint-normalizer.test.js`
- CI syntax check added to `.github/workflows/nexra-public-infra-check.yml`.

It extracts known model tokens (longest suffix first), algorithm family and seller-claimed hashrate; preserves the raw title/description; compares claims with reference variants using `exact`, `within_variant_range`, `mismatch` or `unknown`; and explicitly returns `eligibleForLocalMinerScoring: false` plus `locationMeaning: ad_display_area_only`.

Eight Node.js tests passed locally on Node 22: suffix disambiguation, mismatched M50S claim, ambiguous multi-rate listing, Scrypt/Equihash separation, ad-scoring exclusion, S19 Hydro vs Pro+ Hydro, S9j overclock mismatch, and KSol/s unit preservation. The GitHub Actions run could not be confirmed from the available run lookup, so this is not represented as a green remote CI result.

The structured catalog now contains 13 model references, 12 unique listing observations and 4 separate service-market signals, plus five component-level fingerprints (ASIC chip family / controller board) with explicit evidence confidence and limitations.

## Collector ingestion and live summary
- Added `mining-radar-worker/src/hardware-listing-ingest.js` and packaged the seed catalog under `mining-radar-worker/data/hardware-fingerprint-catalog.v1.json`.
- PostgreSQL tables: `radar_public_hardware_listing_leads` and `radar_public_hardware_service_signals`. Upserts are idempotent; records expire after 90 days from the original observation date. No seller identity, phone, IP, wallet, or exact coordinates are stored.
- Hard database guardrails: listing evidence is always `public_listing_lead`, location semantics are always `ad_area_only`, and `eligible_for_local_scoring` is constrained to FALSE.
- Collector deployed with the new ingestion module at Railway deployment `efe5974c-bdc6-483e-b7eb-c30af0f51298` (commit `9501de33cfc5513f44089724959a1e3ef7f995db`). A pre-existing admin-division import guard was added after the earlier run exposed a null-county row; the new deployment itself succeeded, but the next scheduled collector run is needed to verify the complete hourly run.
- Gateway deployed with aggregate-only read endpoint at deployment `84485771-40a6-4e25-95a8-7a01ddd71c81` (commit `72324a520ee8f7abc793c8ea04c7fccc1f2248cf`). On startup it seeds the catalog idempotently and ensures the schema.
- Live endpoint: https://nexra-authorized-telemetry-gateway-production.up.railway.app/v1/hardware-leads/summary
- Verified live response: 11 listing leads, 1 farm-liquidation claim, 2 service-market signals; algorithms: 8 SHA-256, 1 Equihash, 1 Scrypt, 1 unknown. Areas include Qarchak/Mahdieh, Pakdasht/Mamazand, Damavand/Gilavand and Varamin. The endpoint explicitly reports `minerAttribution=not_established`, `localScoring=excluded`, and `ad_area_only_not_verified_device_site`.
- CI run #198 passed all 67 tests with 0 failures.
- The separate local-detection API still reports 0 authorized telemetry sources, 0 retained flow records, 0 miner candidates and 0 verified local miners. The ad catalog is not counted as local mining evidence.

The latest fully green GitHub Actions run for the normalizer code was run #158: syntax checks and the then-current 57-test suite passed. A later PR run #166 found a catalog-test harness error (a test-local variable was undefined); that test was corrected in commit `94d0f84050175b761cac528f710650547c287041`. A follow-up CI result for the latest catalog and KSol/s changes was not available at the time of this report. The seven catalog integrity/privacy assertions were executed directly against the committed JSON and all passed; this direct check is not represented as a green CI run.

Next, wire the normalizer to a bounded public listing-ingest path with source freshness and deduplication, then keep the resulting observations in a separate lead table—not in local miner scoring.