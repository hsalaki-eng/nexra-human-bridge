# NEXRA technical lead — PECPool Iran Stratum endpoints

**Checked:** 2026-12-19 08:49 Asia/Tehran  
**Classification:** Public pool-infrastructure lead; **not a miner-location candidate**  
**Confidence in endpoint publication:** High  
**Confidence in active miners in target districts:** None from this evidence

## Observation

PECPool's publicly indexed connection guides (crawled recently; pages state they were published approximately four months before this check) publish Iran-labelled Bitcoin Stratum endpoints:

- `btc-ir.pecpool.com:8443`
- `btc.pecpool.cc:8443` (described as Iran alternative)
- `btc-as.pecpool.com:443` (Asia endpoint; guide lists it as a secondary option)

The same material explains that configured Antminer workers submit shares to the pool. Sources:
- https://pecpool.com/fa/articles/83-%D9%86%D8%AD%D9%88%D9%87-%D8%A7%D8%AA%D8%B5%D8%A7%D9%84-antminer-%D8%A8%D9%87-pecpool/
- https://pecpool.com/fa/articles/82-%D8%B1%D8%A7%D9%87%D9%86%D9%85%D8%A7%DB%8C-%DA%A9%D8%A7%D9%85%D9%84-%D8%B4%D8%B1%D9%88%D8%B9-%D8%A7%D8%B3%D8%ت%D8خ%D8%B1%D8%A7%D8%AC-%D8%A8%DB%8C%D8%AA-%DA%A9%D9%88%DB%8C%D9%86-%D8%A8%D8%A7-pecpool/

## Evidentiary interpretation

1. **Device fingerprint:** none. No publicly indexed ASIC management banner or model-specific device record was obtained.
2. **Active mining evidence:** none. A pool's published Stratum endpoint and configuration guide do not show that any worker is currently connected, nor expose a public worker identity, accepted shares, or hashrate tied to a target area.
3. **Geographic confidence:** none for Varamin, Pishva, Qarchak, Pakdasht, Pardis, Damavand, Firuzkuh, or surrounding villages. The endpoint label “Iran” describes the pool service's intended region, not a client's physical location.
4. **Disposition:** retain as a lead for future independent correlation only; do not promote to candidate.

## Access and coverage limitation

Censys documents that its global host search API requires an authenticated account and that query access varies by plan. Its bulk internet dataset is enterprise-only. The public search interface did not return query records in this run. No authenticated scan-index credentials or public target-region result records were available in this run, so no IP-level candidate can be substantiated.

References:
- https://docs.censys.com/reference/get-started
- https://search.censys.io/data
- https://about.censys.io/

No private interface, credential bypass, or active target probing was performed.
