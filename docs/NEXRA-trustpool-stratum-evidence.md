# NEXRA — TrustPool public Stratum endpoint evidence

Observation date: 2026-12-15  
Scope: provider-published public connection instructions; no active probing or private account access.

## Provider-published endpoints

TrustPool's English PDF publishes these BTC connection targets:

- `btc.trustpool.cc:3333`
- `btc.trustpool.cc:443`
- `btc.trustpool.cc:25`

It also lists BCH, LTC, DASH and KAS service hostnames and ports. The same document states that the endpoint changes were intended to improve connection stability for clients in Russia. This is a provider statement about its service configuration and target audience; it is **not** evidence that miners or pool servers are physically located in Russia, Iran, or any particular locality.

Sources:
- English provider PDF: https://trustpool.cc/static/stratums_en.pdf
- Russian provider PDF: https://trustpool.cc/static/stratums_fa.pdf

## Evidence classification

| Field | Value |
|---|---|
| Provider | TrustPool |
| Protocol/service | BTC Stratum endpoint (provider-documented) |
| Hostname | `btc.trustpool.cc` |
| Ports | 3333, 443, 25 |
| Region claim | Document mentions connection tests for Russian clients; no definitive region assignment for this hostname |
| DNS A/AAAA/CNAME | Not yet independently resolved in this observation |
| Origin ASN / prefix | Pending DNS and routing enrichment |
| Physical server location | Unknown |
| Miner/customer location | Unknown |
| Confidence | High for published hostname/ports; low/unknown for geography and current operational status |
| Freshness caveat | PDF search index indicates publication roughly 9–10 months before this observation; revalidate before treating as current |

## NEXRA handling rules

1. Preserve provider-published hostname and port as documented configuration, not as proof of a live listener.
2. Resolve A, AAAA, CNAME, TTL and resolver observations separately, with observation timestamps.
3. Enrich resolved addresses using RDAP and BGP origin data; distinguish CDN/anycast/edge from origin infrastructure.
4. Never infer miner IPs, subscriber identities, or local mining sites from pool endpoint DNS, ASN, or provider marketing.
5. Do not perform credential attempts, broad port scans, or access private worker/account APIs. Use only public documentation and authorized data.

## Follow-up

Add DNS and routing snapshots only after independently observed results are available. Keep raw observations immutable and retain source URL, fetch time, resolver, TTL, and limitations.
