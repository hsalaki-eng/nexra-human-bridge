# NEXRA: PECPool Stratum protocol verification

Observed: 2026-12-15 19:49–19:50 UTC  
Scope: public, provider-advertised PECPool Stratum endpoints only. One unauthenticated Stratum V1 `mining.subscribe` request per endpoint/port. No `mining.authorize`, no `mining.submit`, no credentials, no share submission, and no broad port scan.

## Result

**Nine endpoint/port combinations returned a valid JSON-RPC response to `mining.subscribe`.** This is direct application-protocol evidence that the tested services speak Stratum V1; it is stronger than DNS, port-open, TLS-certificate, or Shodan-only evidence.

| Advertised endpoint | Resolved IP at observation | Port | Transport | Result |
|---|---:|---:|---|---|
| `btc-tls.pecpool.com` | `176.65.243.254` | 443 | TLS | Stratum V1 subscribe accepted |
| `btc-as.pecpool.com` | `176.65.243.251` | 443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc-ir.pecpool.com` | `176.65.243.252` | 443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc-as.pecpool.com` | `176.65.243.251` | 8443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc-ir.pecpool.com` | `176.65.243.252` | 8443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc.pecpool.cc` | `176.65.243.253` | 8443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc.pecpool.cc` | `176.65.243.253` | 443 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc.pecpool.com` | `84.16.240.212` | 3333 | plaintext TCP | Stratum V1 subscribe accepted |
| `btc.pecpool.com` | `84.16.240.212` | 443 | plaintext TCP | Stratum V1 subscribe accepted |

Every successful response contained JSON-RPC `id: 1`, a non-null `result`, and `error: null`. The subscription result exposed the standard `mining.set_difficulty` and `mining.notify` subscriptions plus an `extranonce2_size` of 7. The per-session extranonce and subscription identifiers are intentionally not treated as durable identifiers.

## TLS fingerprint

For `btc-tls.pecpool.com:443`:

- TCP connect: successful.
- TLS handshake: successful.
- Negotiated protocol: TLS 1.3.
- Cipher: `TLS_AES_256_GCM_SHA384`.
- Certificate SHA-256: `c38f3d19c121b537e815783a78be1849fe6ac4d8c81f7da32b5c2a7332780c47`.
- The same certificate hash was returned by the independent TLS assessment for IP `176.65.243.254`, whose server name was `srv7.pecservers.com`.

The other tested regional endpoints on port 443 rejected a TLS ClientHello at the record layer, but accepted a plaintext Stratum V1 request. This is a useful protocol distinction: **the `btc-tls` hostname is TLS-wrapped; the tested `btc-as`, `btc-ir`, and `btc.pecpool.cc` endpoints are plaintext Stratum on the tested ports.**

## Infrastructure correlation

DNS A records observed at 2026-12-15 19:48 UTC:

- `btc-as.pecpool.com` → `176.65.243.251`
- `btc-ir.pecpool.com` → `176.65.243.252`
- `btc-tls.pecpool.com` → `176.65.243.254`
- `btc.pecpool.cc` → `176.65.243.253`
- `btc.pecpool.com` → `84.16.240.212`

The four `176.65.243.x` service addresses sit in the previously observed `176.65.243.0/24`, originated by AS43754 (AsiaTech). The global endpoint `84.16.240.212` is in the separately observed Leaseweb/AS28753 footprint.

Public Shodan InternetDB data tagged `84.16.240.212` as VPN and listed ports 25, 500, 1701, and 4500. The direct Stratum tests additionally confirmed Stratum V1 on ports 3333 and 443 at that same IP. This is a **co-located service/hosting clue**, not evidence that miners use that IP as a VPN exit. It may reflect a multi-service host, shared hosting, or an infrastructure provider; attribution requires separate evidence.

A useful data-quality finding: passive InternetDB summaries for `176.65.243.251` and `.252` did not list the tested Stratum ports, while direct application-protocol handshakes succeeded. Therefore, a missing port in a passive index must not be interpreted as proof that Stratum is absent.

## Public pool telemetry snapshot (context only)

The public aggregate API returned BTC / SHA-256 pool telemetry and an endpoint catalogue including the regional ports tested above. Its generated timestamp was `2026-12-15T19:49:30Z`, while the provider's `updated_at` field was `2026-12-16T07:15:03Z` (future-dated relative to fetch). Preserve the snapshot as a provider response but flag its freshness/timestamp quality; do not use the reported worker/hashrate values as verified current measurements until the timestamp issue is resolved.

## Evidence classification and limitations

- `protocol_detection = confirmed_stratum_v1` for the nine tested endpoint/port pairs.
- `infrastructure_location = registered/routed hosting footprint`; this does not establish a miner's physical location.
- `local_miner_detection = not_observed`.
- No miner client identity, subscriber IP, VPN origin, or physical device location was obtained.
- A successful `mining.subscribe` proves that the public endpoint speaks Stratum V1; it does not prove that a miner is currently submitting shares through that specific endpoint, nor does it locate a worker.
- No authorization or share submission was attempted.

## Reproducible run evidence

- Corrected 443 protocol test: [GitHub Actions run 49631974085](https://github.com/hsalaki-eng/nexra-human-bridge/actions/runs/49631974085)
- Alternate/global endpoint test: [GitHub Actions run 49632164118](https://github.com/hsalaki-eng/nexra-human-bridge/actions/runs/49632164118)
- Workflow file: `.github/workflows/nexra-pecpool-stratum-probe.yml`

The Actions artifacts are retained for three days. Logs contain the exact JSON-RPC response fields; no credentials or user identifiers were collected.
