# NEXRA historical mining-device lead validation — 2026-12-17

## Purpose and handling
This ledger validates public reports, not a live-device registry. It records only the geographic precision published by each source. It does not infer a facility address, identify an owner, or treat a past seizure as current operation. No outreach or contact with Iranian organizations was performed.

## Validated lead V-IR-THR-VARAMIN-2026-10-18
- Area: Varamin county, Tehran province, Iran.
- Report date: 2026-10-18 (26 Mehr 1405).
- Publisher: Mehr News Agency.
- Article: https://www.mehrnews.com/news/6981484
- Headline: 7 smuggled miners discovered at a Varamin livestock farm.
- Reported facts: Police reported seven smuggled mining devices at a livestock facility; the article says they were powered on and ready for operation when discovered. Police searched the facility with electricity specialists after judicial coordination and detained one person.
- Location precision: County only. The article explicitly does not disclose the farm's name or exact location.
- Evidence class: Historical public enforcement report; device presence and powered-on state at discovery.
- Confidence: High for the reported historical event; none for present-day operation or exact site location.
- NEXRA classification: historical_public_report; current_activity=unknown; exact_location=withheld_by_source; miner_attribution=not_a_network_attribution.
- Do not infer: The devices remain installed, the farm remains operational, or any specific parcel/building is the site.

## Corroborating geographic lead V-IR-THR-PAKDASHT-DAMAVAND-2026-10-21
- Area: Pakdasht and Damavand counties, Tehran province, Iran.
- Report date: 2026-10-21 (29 Mehr 1405).
- Accessible reproduction: https://wona.ir/news/29l4h63v6o/
- Attribution in reproduction: Mehr News Agency.
- Reported facts: 10 devices reportedly collected from an abandoned workshop in Pakdasht; two devices reportedly seized from a residential unit in Damavand. Combined reported load 41 kW and estimated monthly energy 29,376 kWh.
- Location precision: Pakdasht county / Damavand county only; no street address or coordinates supplied.
- Evidence class: Historical public enforcement report; not evidence of present-day activity.
- Confidence: Medium-high pending direct retrieval of the original Mehr article; the accessible reproduction attributes the story to Mehr.
- NEXRA classification: Two county-level historical leads, not 12 verified current miners. Keep the two county observations separate.

## Research outcome on 2026-12-17
- The direct Mehr article for Varamin was fetched and its headline, date, reported count, powered-on state, and location limitation were read.
- The Pakdasht/Damavand report was read from an accessible reproduction attributed to Mehr; its original source URL was not confirmed in this validation pass.
- A targeted search did not surface a newer, independently verified current-operation report for these exact target counties.
- Do not aggregate device counts across articles without duplicate-event checks.

## Operational consequence
These reports strengthen the case for prioritizing Varamin, Pakdasht, and Damavand in NEXRA's public historical evidence layer. They do not solve the current-location objective.

A current local-miner classification still requires owner-authorized telemetry, repeated time-aligned mining-protocol evidence, subscriber/NAT mapping where applicable, device mapping, and independent corroboration. Pool endpoints, VPN exits, ASN/GeoIP, open ports, and historical seizure reports must never be treated as the physical location of an active miner.

## Live platform note (read-only audit, 2026-12-17)
- PostgreSQL database size: 18,716,351 bytes; user tables: 8,994,816 bytes.
- Public infrastructure observations: 1,938 rows; public infrastructure events: 684 rows.
- Public hardware listing leads: 12 rows; hardware service signals: 4 rows.
- Authorized telemetry sources, authorized flow evidence, device telemetry, and authorized locations: 0 rows each.
- The local detection pipeline is therefore still waiting for an owner/operator-authorized telemetry source. Do not describe the current system as having detected or geolocated a live local miner.
- Database audit found no deadlocks, blocked queries, long-running queries, or vacuum pressure. pg_stat_statements is not installed, so per-statement timing diagnostics are unavailable.

## Newly validated lead V-IR-THR-FIRUZKUH-2026-12-17
- Area: Firuzkuh county, Tehran province, Iran.
- Report date: 2026-12-17 (26 Azar 1405), Mehr News Agency, 17:40 Iran time.
- Original article: https://www.mehrnews.com/news/7045864/
- Headline: Three illegal crypto-mining farms with 36 miners discovered in Firuzkuh and Shahriar.
- Reported facts: The Tehran Province electricity distribution CEO said three farms with 36 devices were discovered and collected in Firuzkuh and Shahriar. The article attributes 13 devices to a residential unit in Firuzkuh; the other two groups (9 and 14 devices) were in Shahriar, outside NEXRA's target counties.
- NEXRA-relevant count: 13 devices in Firuzkuh only. Do not assign all 36 to Firuzkuh.
- Location precision: County plus residential-unit setting; no street address or coordinates supplied.
- Evidence class: Recent public enforcement report; devices were discovered and collected, not evidence of continuing operation.
- Confidence: High for the reported event and county-level count.
- NEXRA classification: historical_public_report; current_activity=unknown; exact_location=withheld_by_source.

## Newly validated lead V-IR-THR-DAMAVAND-RODEHEN-2026-12-13
- Area: Rudehen, Damavand county, Tehran province, Iran.
- Report date: 2026-12-13 (22 Azar 1405).
- Original broadcaster report: https://www.irib-news.ir/fa/news/5992811/
- Headline: Three farms with 24 unauthorized cryptocurrency mining devices discovered in Tehran Province counties.
- Reported facts: The Tehran Province electricity distribution CEO reported nine devices in a residential-tariff site in Rudehen, three in Qods, and 12 in Robat Karim. Only the Rudehen nine-device group is within NEXRA's target geography; Qods and Robat Karim are outside it.
- Location precision: Rudehen locality only; no street address or coordinates supplied.
- Evidence class: Recent public enforcement report; discovered devices, not evidence of continuing operation.
- Confidence: High for the report's stated Rudehen count and attribution.
- NEXRA classification: historical_public_report; current_activity=unknown; exact_location=withheld_by_source.

## Updated research conclusion
- The strongest recent public evidence in the target geography is now the 13 devices reported collected in Firuzkuh on 2026-12-17 and the nine devices reported in Rudehen (Damavand county) on 2026-12-13.
- Together with the earlier Varamin seven-device report and the Pakdasht/Damavand 12-device report, these establish repeated historical enforcement events in multiple target counties.
- These are separate events with separate source records; do not sum them into a current-device inventory or infer ongoing operation.
- The current-location objective remains unresolved. No live local miner is verified in NEXRA's telemetry database.

## Collector verification at 2026-12-17 20:06:01 UTC
- Railway collector run ID: 76; completed successfully with 11 successful sources and 0 failed sources.
- Public infrastructure inventory: 12 configured public pool hostnames observed, 34 address rows enriched, 12 infrastructure change events, 0 collection failures.
- Public hardware catalog sync: 12 listing observations/upserts and 4 service signals/upserts; attribution remains not established and local scoring is excluded.
- Settlement dataset: unchanged at 324 target settlement points.
- MotherDuck mirror: successful, 4,786 rows copied; PostgreSQL remains the source of truth.
- This successful scheduled collector run refreshes public pool infrastructure and hardware leads only; it is not evidence of local miner clients or physical miner locations.
