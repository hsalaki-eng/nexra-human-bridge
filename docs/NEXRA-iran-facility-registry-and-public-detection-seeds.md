# NEXRA — Iran facility registry discovery and public detection seeds

**Research snapshot:** 2026-12-15  
**Scope:** Public-source research only. No contact with Iranian companies, agencies, utilities, or operators; no login bypass; no private subscriber/device data; no active probing.

## Executive finding

Iran's 1404/02/14 industrial-investment instruction (5002/11) establishes a registry chain for mining facilities and installed devices. At operating-permit application, the installed inventory is recorded (count, type, energy use, manufacturer, processing capacity, etc.). Each device must be legal/standard-compliant, registered in Iran's Comprehensive Trade System with the facility owner's details, operating-site postal code and device type, and assigned a unique tracking code whose label is affixed to the device. Changes in ownership, type, count or location are to be updated in the relevant systems.

This confirms the existence of a facility/device registry obligation; it does **not** establish that serial numbers, tracking codes, postal codes or the facility inventory are publicly queryable. No public, machine-readable list of the ~280 operating-permit facilities was located in this research pass.

## Public registry lead

A public help page describing the National Licensing Portal (mojavez.ir) says the Iran Business Information Bank exposes, by geographic administrative division, license-holder pages with identity, license title/unique ID, business title and address, production capacity and employment. This is a secondary description, not confirmation that the mining-facility license category is currently indexed or that the portal exposes all fields for that category.

- Portal: https://mojavez.ir/
- Secondary description: https://khabarpu.com/help/mojavez.ir-help.htm
- Direct fetch attempts to mojavez.ir and guessed public search paths failed at the research proxy (proxy_error). No alternate endpoint was guessed or probed.
- Next lawful step: query the portal's normal public search interface manually/through a standard public page if reachable; search the exact license title "پروانه بهره‌برداری استخراج رمزدارایی". If a login or private account is required, mark inaccessible and stop. Do not scrape authenticated records or bypass controls.

## Legal / registry evidence

1. 1404/02/14 instruction 5002/11:
   - Public text: https://hoghogh.ai/circulars/c-7ba1e090
   - Installed-device inventory is recorded at operating-permit stage.
   - Each device: owner/facility information, postal code of operating location, device type, unique tracking code from Comprehensive Trade System, label on device.
   - Changes to ownership, type, quantity and device location must be updated; failure can result in permit suspension.
2. 1401 mining regulation (as amended):
   - https://hoghogh.ai/circulars/c-d7e77033
   - Ministry is required to provide permit-recipient information to the Ministry of Economic Affairs and Finance. This is not itself proof of a public bulk endpoint.
3. 1405/08/21 interview:
   - https://www.tasnimnews.ir/fa/news/1405/08/21/3746790/
   - An official quoted approximately 280 facilities with operating permits. Treat as a reported approximate national count, not a downloadable roster and not a live-active count.

## Public geographic event seeds — Tehran Province / East Tehran

These are public reports of **illegal-device detections and seizures**, not licensed-facility records. They are historical events and must not be presented as currently operating sites. Public reports do not disclose exact addresses or device serials.

| Event date | County / area | Publicly reported detail | Classification | Source |
|---|---|---|---|---|
| 1405/06/18–19 | Varamin | 19 devices in a production workshop; 12 in a livestock facility | Seized / illegal detection | https://www.tasnimnews.ir/fa/news/1405/06/19/3693084/ |
| 1405/06/18–19 | Pishva | 32 devices in an abandoned greenhouse; 17 in another abandoned workshop | Seized / illegal detection | https://www.tasnimnews.ir/fa/news/1405/06/19/3693084/ |
| 1405/08/19 | Varamin | Case involving 48 illegal devices; fine reported as 45 billion rials; devices subject to confiscation | Enforcement / adjudication report; distinct event pending deduplication | https://newsmedia.tasnimnews.ir/fa/news/1405/08/19/3745238/ |
| 1405/07/29 | Pakdasht | 10 devices in an abandoned workshop; report says 12 devices total across Pakdasht and Damavand | Seized / illegal detection | https://www.mehrnews.com/news/7000 (search result headline/date; exact article URL should be revalidated before ingestion) |
| 1405/09/22 | Rudehen | 9 devices on residential tariff | Seized / illegal detection | https://www.irib-news.ir/fa/news/5992811/ |
| 1405/09/22 | Shahr-e Qods | 3 devices on residential tariff | Seized / illegal detection | https://www.irib-news.ir/fa/news/5992811/ |
| 1405/09/22 | Robat Karim | 12 devices on industrial tariff | Seized / illegal detection | https://www.irib-news.ir/fa/news/5992811/ |
| 1405/08/19 | Robat Karim | 61 devices in a sports complex; 195 kW reported | Seized / illegal detection | https://www.mehrnews.com/news/7006984/ |
| 1405/09/03 | Kahریزک | 18 devices in a livestock facility | Seized / illegal detection | https://www.mehrnews.com/news/7021619/ |
| 1405/09/03 | Malard | 5 devices in an unoccupied residence | Seized / illegal detection | https://www.mehrnews.com/news/7021619/ |
| 1405/09/03 | Shahriar | 15 devices in a production workshop | Seized / illegal detection | https://www.mehrnews.com/news/7021619/ |

**Data-quality warning:** A 1405/09/22 IRIB report states that 74 farms / 1,336 devices had been found in Tehran Province since the start of the year. A separate IRIB report dated 1405/09/24 states 71 farms / 1,312 devices. The later publication reports a lower cumulative total, so these aggregates conflict and must be retained as separate source observations, not silently reconciled:
- 1405/09/22: https://www.irib-news.ir/fa/news/5992811/
- 1405/09/24: https://www.irib-news.ir/fa/news/5994319/

A 1405/06/19 report states 41 farms / 808 devices year-to-date; this is an earlier cumulative snapshot and should not be added to later totals.

## Data model recommendation

Keep the following entities separate:
- `facility_permit`: permit identifier, permit type, issuer, issue/expiry dates, status, public source.
- `facility_site`: province/county, postal code only if publicly disclosed, location precision, source, observation date.
- `device_inventory`: model/type, manufacturer, count, rated power/hashrate, public serial/tracking identifier only if lawfully public.
- `detection_event`: event date, reported county, count, tariff class, site type, seizure/adjudication status, source.
- `pool_infrastructure`: public pool endpoints and aggregate telemetry, kept distinct from customer/facility location.
- `evidence_link`: source URL, exact claim, publication date, retrieval date, confidence, limitations, deduplication key.

Never expose raw serial/tracking codes in public output; if a lawful public dataset is later found, store a keyed hash or masked identifier where feasible. A device's factory serial, customs declaration or tracking label does not prove its current installation site. A permit's postal code is the registered operating site, not proof of live mining at the time of observation.

## NEXRA classification rules

- `licensed_registry_record`: public permit record, if actually found.
- `illegal_detection_historical`: public seizure/detection report.
- `pool_activity_aggregate`: pool API stats only.
- `pool_endpoint_infrastructure`: public Stratum endpoint/DNS/BGP evidence only.
- `active_facility_confirmed`: only with current, time-aligned, independent public/authorized evidence; never infer from a historical seizure, permit alone, pool endpoint, VPN exit IP, or county-level report.
- Device location, VPN/proxy egress location and pool infrastructure location remain separate fields.
