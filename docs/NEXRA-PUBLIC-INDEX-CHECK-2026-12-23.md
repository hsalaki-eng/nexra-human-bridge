# NEXRA Miner Discovery — Public Index Check
Date: 2026-12-23
Target: Varamin, Pishva, Qarchak, Pakdasht, Pardis, Damavand, Firuzkuh and nearby villages.

## Search performed
Fresh public-web queries were issued for the Antminer HTTP fingerprint ("antMiner Configuration"), WhatsMiner/Avalon miner fingerprints, and the target towns in English and Persian. Direct attempts to open the corresponding Shodan, Censys, and Netlas query pages from this environment failed as inaccessible; no host records or result counts were returned.

## Evidence-source findings
- Netlas' public cookbook documents the Antminer fingerprint query `http.headers.www_authenticate:antMiner`, but the cookbook is a query example, not a result set: https://github.com/netlas-io/netlas-cookbook/blob/main/README.md
- Shodan documents that ordinary host search uses recent banners (30-day window) and that host search/filter queries require its API/search access: https://help.shodan.io/mastery/data_timeline and https://developer.shodan.io/api
- Censys describes its Universal Internet Dataset as a curated dataset of public hosts/services, with bulk access reserved for enterprise customers: https://search.censys.io/data
- Scans.io hosts Censys daily snapshots, approximately 2 TB each; repository existence does not provide an extracted target-area subset: https://scans.io/
- HackerTarget's banner lookup uses cached Internet scan data and accepts an IPv4/CIDR input, but it does not offer a global ASIC-fingerprint query that could independently discover target IPs: https://hackertarget.com/banner-grabbing/

## Result
No current host record, IP, device fingerprint observation, active Stratum/worker evidence, or target-area candidate was retrieved in this run. This is a retrieval limitation, not evidence that mining devices are absent.

## Confidence
No candidate; confidence is not applicable. No geographic attribution was made.

## Exclusions
No live probing, login attempts, private management-interface access, brute force, or residential-level inference was performed.
