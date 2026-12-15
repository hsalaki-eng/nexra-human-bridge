# NEXRA Public Infrastructure Intel (research branch)

This isolated module is the first technical building block for the network-intelligence track.

## What it does
- Resolves explicitly documented mining-pool hostnames through public DNS-over-HTTPS.
- Enriches public A/AAAA addresses with RIPEstat network information and RDAP registration data.
- Records observation time, DNS TTL, source URL, role and provenance.
- Labels these results as `public_pool_infrastructure`, never as miner IPs.

## What it deliberately does not do
- No internet-wide scanning, port probing or exploitation.
- No attempts to identify clients behind a pool endpoint.
- No inference that an ASN/RDAP country or hosting location is the location of a miner.
- No private-network access or collection of subscriber identifiers.

## Current seed
`pool.rabidmining.com` is included because the existing NEXRA worker already consumes its public pool summary API. It is a verified pool/API hostname in the project code, not a discovered local miner.

## Next integration steps
1. Add a dedicated database table for infrastructure observations, keeping it separate from miner candidates.
2. Run the module in a staging collector job and validate DNS/RDAP/RIPEstat responses.
3. Add a dashboard layer titled “Public Mining Infrastructure” with ASN, prefix, DNS, observation time and evidence links.
4. Only add a “Miner Candidate” when authorized network-flow or endpoint telemetry supports that classification.


## First public-DNS / routing validation (2026-12-15)
The seed hostname `pool.rabidmining.com` resolved to `158.220.102.184` (A record; TTL 374 seconds in the observed answer). No AAAA answer was returned in that lookup.

Independent enrichment:
- RIPEstat network-info: prefix `158.220.96.0/20`, announcing ASN `51167`.
- RIPEstat ASN overview: holder `CONTABO Contabo GmbH`.
- RDAP: registered range `158.220.96.0 - 158.220.111.255`, country code `DE`, organization `Contabo GmbH`.

Interpretation: this is a public pool/API host on a Contabo-announced network. The country code and hosting provider describe network registration/hosting context only. They do not prove the physical server location, and they provide no information about where miners connecting to the pool are located.


## Expanded seed inventory (research branch)

The DNS inventory now includes 12 operator-documented hostnames across seven providers:
- Rabid Mining: `pool.rabidmining.com` (public pool API).
- ZeroPoint Labs: `stratum.zeropointpool.com`.
- EMCD: `eu.emcd.network`, `us.emcd.network`.
- Litecoinpool: `eu.litecoinpool.org`, `us.litecoinpool.org`.
- Luxor: `btc-tls.global.luxor.tech`, `ltc.global.luxor.tech`.
- Nanopool: `xmr-eu1.nanopool.org`, `xmr-us-east1.nanopool.org`.
- f2pool: `btc.f2pool.com`, `etc.f2pool.com`.

Each hostname is included because the corresponding operator's own public documentation identifies it as a pool/API or Stratum connection endpoint. These are seed sources for DNS, ASN/prefix and RDAP enrichment—not observed client IPs, not evidence that a miner exists in the six-county target area, and not a geographic attribution.

Primary operator documentation:
- ZeroPoint Labs network: https://zeropointpool.com/network/
- EMCD ETC connection guide: https://help.emcd.io/en/articles/16624296-how-to-connect-to-the-emcd-pool-and-start-mining-ethereum-classic-etc
- Litecoinpool help: https://www.litecoinpool.org/help
- Luxor getting started: https://docs.luxor.tech/platform/mining/getting-started
- Nanopool Monero connection page: https://xmr.nanopool.org/
- f2pool mining support: https://f2pool.io/mining/support/

The inventory is intentionally representative rather than exhaustive. Regional aliases and backup endpoints can be added after independent source verification. DNS answers are time-dependent and must be treated as observations with TTL and timestamp, not permanent host-to-IP mappings.
