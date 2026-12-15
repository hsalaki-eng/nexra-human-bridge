# NEXRA — Iran facility registry discovery and public detection seeds

**Research snapshot:** 2026-12-15  
**Scope:** Public-source research only. No contact with Iranian companies, agencies, utilities, or operators; no login bypass; no private subscriber/device data; no active probing.

## New finding — permit pipeline distinction and national illegal-site estimate (2026-12-15)

A 1405/09/19 report from Shahrara News, sourced to IRNA and quoting the North Khorasan Director General of Industry, Mine and Trade, states that **285 establishment/activity permits** issued to mining-center applicants in that province since 1404/03 were suspended. The reason given: applicants had obtained initial permits but had not obtained the required operating permits, yet had begun mining. This is a crucial distinction:
- These 285 were **not 285 operating permits**.
- They were initial permits / authorizations to prepare infrastructure and equipment.
- The report says the activity permits were suspended; it does not say 285 licensed operating facilities were closed.
- This one-province count must not be added to or compared directly with the earlier ~280 nationwide operating-permit estimate.

Source: https://shahraranews.ir/fa/news/465863/تعلیق-مجوز-مراکز-صنعتی-استخراج-رمزارز-آغاز-شد

A 1405/09/20 KhabarOnline report quoting the head of the Electricity Committee of Parliament's Energy Commission estimates **more than 13,000 illegal mining farms nationally**. This is a public official's estimate, not a verified census or geocoded dataset. The same report says a bill to increase penalties had passed the parliament stage but still required Guardian Council approval before becoming law at publication time; do not treat it as enacted law without fresh confirmation.
Source: https://www.khabaronline.ir/news/2313465/مجلس-استخراج-غیرمجاز-رمزارز-را-پرهزینه-کرد-بیش-از-۱۳-هزار-مزرعه

These reports reinforce the need to model the permit lifecycle explicitly:
`establishment_permit` → `site_buildout` → `operating_permit` → `current_validity` → `observed_activity`.
An establishment permit is not authorization to begin mining; a permit record alone is not proof of current operation.

## New finding — public license lookup and restricted industrial data exchange (2026-12-15)

Iran's Ministry of Economic Affairs and Finance publicly states that the Iran Business Information Bank at https://qr.mojavez.ir/ allows public online verification of a unique license ID by scanning its QR code; if the QR/ID is unavailable, an official may search by business name and city. The same announcement says public verification by unique license identifier is required for license authenticity checks.

- Official announcement: https://www.mefa.ir/news/259547/استعلام-مجوزها-فقط-با-اسكن-شناسه-يكتا-انجام-شود
- Public registry: https://qr.mojavez.ir/
- Secondary portal guide describes the business bank as listing license-holder identity, license title/unique ID, business name/address, production capacity and employment by geography: https://khabarpu.com/help/mojavez.ir-help.htm
- Search-engine indexing found generic public license records at https://qr.mojavez.ir/track/4436977 and https://qr.mojavez.ir/trace/5529502, but no indexed mining-facility permit-holder record for queries using "استخراج رمزدارایی", "ماینر" or "ماینینگ".
- Direct public fetch of qr.mojavez.ir from this research environment returned proxy_error. This is a tooling/network limitation, not evidence that the official portal is down. No login, API guessing, or access-control bypass was attempted.
- Operational implication: this is now the primary public discovery path. Search the public registry by exact license title and geography, and verify any found permit by its unique QR/ID. Do not treat generic permit records as mining-facility records.

A separate government interoperability resolution (96th session, dated 1405/06/21) confirms that the Ministry of Industry, Mine and Trade has an industrial-permit data service with fields including unit name, province/county codes, permit number/date/status/type, business ID, postal code, central address, latitude/longitude, electricity and energy fields, rated electrical capacity, and production capacity. However, the resolution explicitly directs this service and a one-time bulk transfer to the Headquarters for Combating قاچاق کالا و ارز. It is an inter-agency service, **not a public NEXRA API**. It proves that structured data exists in government systems; it does not authorize NEXRA to access the restricted service.
- Resolution text: https://hoghogh.ai/circulars/c-c3275605
- The relevant service is query-based by business ID, national ID, or date range; bulk transfer is to the named government recipient.
- NEXRA must not attempt to obtain the restricted service, credentials, or non-public data.

## Executive finding

Iran's 1404/02/14 industrial-investment instruction (5002/11) establishes a registry chain for mining facilities and installed devices. At operating-permit application, the installed inventory is recorded (count, type, energy use, manufacturer, processing capacity, etc.). Each device must be legal/standard-compliant, registered in Iran's Comprehensive Trade System with the facility owner's details, operating-site postal code and device type, and assigned a unique tracking code whose label is affixed to the device. Changes in ownership, type, count or location are to be updated in the relevant systems.

This confirms the existence of a facility/device registry obligation; it does **not** establish that serial numbers, tracking codes, postal codes or the facility inventory are publicly queryable. No public, machine-readable list of the ~280 operating-permit facilities was located in this research pass.

## Public registry lead

- National portal: https://mojavez.ir/
- Public verification/search bank: https://qr.mojavez.ir/
- Public permit specification mirror: https://irangaah.ir/licenses/permit/74614
- The permit specification mirror states 40 working days processing, 100 kW minimum consumption, serial-number and purchase/import documentation in the application, and site/address verification. It attributes the information to the National Licensing Portal; treat it as a secondary mirror and revalidate live values at the official portal.
- Direct fetch attempts to mojavez.ir and qr.mojavez.ir from this research proxy failed with proxy_error. No guessed endpoints or authenticated paths were used.
- Search exact public license title "پروانه بهره‌برداری استخراج رمزدارایی" and related wording. If a public record is found, record only its published business/permit fields and cite the official QR page. If login or private account access is required, stop.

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
4. 1405/06/21 government interoperability resolution:
   - https://hoghogh.ai/circulars/c-c3275605
   - Confirms structured industrial permit data fields and restricted inter-agency delivery to the anti-smuggling headquarters. Not a public API.

## Public geographic event seeds — Tehran Province / East Tehran

These are public reports of **illegal-device detections and seizures**, not licensed-facility records. They are historical events and must not be presented as currently operating sites. Public reports do not disclose exact addresses or device serials.

| Event date | County / area | Publicly reported detail | Classification | Source |
|---|---|---|---|---|
| 1405/06/18–19 | Varamin | 19 devices in a production workshop; 12 in a livestock facility | Seized / illegal detection | https://www.tasnimnews.ir/fa/news/1405/06/19/3693084/ |
| 1405/06/18–19 | Pishva | 32 devices in an abandoned greenhouse; 17 in another abandoned workshop | Seized / illegal detection | https://www.tasnimnews.ir/fa/news/1405/06/19/3693084/ |
| 1405/08/19 | Varamin | Case involving 48 illegal devices; fine reported as 45 billion rials; devices subject to confiscation | Enforcement / adjudication report; distinct event pending deduplication | https://newsmedia.tasnimnews.ir/fa/news/1405/08/19/3745238/ |
| 1405/07/29 | Pakdasht | 10 devices in an abandoned workshop; report says 12 devices total across Pakdasht and Damavand | Seized / illegal detection | https://wona.ir/news/29l4h63v6o/ |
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

- `establishment_permit`: permission to prepare/build and acquire equipment; not permission to mine.
- `operating_permit`: issued after site completion, inspection and capacity assessment.
- `licensed_registry_record`: public permit record, if actually found.
- `illegal_detection_historical`: public seizure/detection report.
- `pool_activity_aggregate`: pool API stats only.
- `pool_endpoint_infrastructure`: public Stratum endpoint/DNS/BGP evidence only.
- `active_facility_confirmed`: only with current, time-aligned, independent public/authorized evidence; never infer from a historical seizure, permit alone, pool endpoint, VPN exit IP, or county-level report.
- Device location, VPN/proxy egress location and pool infrastructure location remain separate fields.
