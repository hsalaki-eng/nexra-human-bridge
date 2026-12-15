# NEXRA RIPE Atlas target-region coverage snapshot

Observation date: 2026-12-15 (UTC; live API fetch around 20:15Z)
Branch: research/pecpool-stratum-handshake-probe
Scope: public RIPE Atlas measurement-probe metadata only. This is network-measurement coverage, not mining-device detection.

## Sources and method

- RIPE Atlas public probe API: `https://atlas.ripe.net/api/v2/probes/`
- Iran connected-probe query: `?country_code=IR&status=1&page_size=500`
- Target-area queries: `?radius=<lat>,<lon>:25|50&country_code=IR&status=1&page_size=100`
- Target centers are approximate municipal reference coordinates, not property or subscriber coordinates:
  - Varamin 35.325, 51.647
  - Pishva 35.308, 51.726
  - Qarchak 35.430, 51.570
  - Pakdasht 35.470, 51.680
  - Damavand 35.720, 52.070
  - Pardis 35.740, 51.820

The public API returned 101 currently connected probes in Iran for the country/status query. RIPEstat's separate Atlas Probes data call returned 585 total probe records for resource `ir`; that broader total is not the same population as the 101 connected probes and must not be added to it.

## Connected probes near target-area reference points

| Reference area | Within 25 km | Within 50 km |
|---|---:|---:|
| Varamin | 0 | 37 |
| Pishva | 0 | 1 |
| Qarchak | 0 | 52 |
| Pakdasht | 0 | 52 |
| Damavand | 0 | 1 |
| Pardis | 1 | 52 |

These are six separate radius queries, not six disjoint geographic cells. Their 50-km circles overlap heavily around Tehran, so the counts cannot be summed to estimate unique probes or any other population. The zero counts within 25 km mean only that this RIPE Atlas dataset returned no currently connected probes in those circles at query time; they do not mean there are no internet users, miners, or other devices there.

## Probe found within 25 km of Pardis

One connected probe was returned within the 25-km search radius for Pardis:
- RIPE Atlas probe ID: `61627`
- Status: Connected
- Public: yes
- Network ASN: `44244` (Irancell)
- Probe description: `MIAF-MTNIrancell-HOME`
- Probe coordinate as exposed by Atlas: 35.7305, 51.7585
- Last connected timestamp in API snapshot: `1797365811`

RIPE Atlas states that probe coordinates are intentionally obfuscated by a random offset of 80–400 metres. The displayed point is therefore approximate, not an exact installation address. Probe ID and metadata identify an Atlas measurement node, not a miner. Its presence does not indicate mining activity.

## Interpretation for NEXRA

1. RIPE Atlas has enough Iranian measurement coverage to provide a national and Tehran-region network vantage-point layer.
2. In this snapshot, Atlas coverage is sparse within 25 km of the six target-area reference centers: only Pardis had one connected probe returned.
3. The 50-km results mostly represent a broad overlapping Tehran-region measurement footprint. They are useful for network reachability experiments but poor for distinguishing individual municipalities.
4. This source cannot identify ASICs, mining workers, subscriber identities, or miner counts. Probe coordinates must be stored as `measurement_vantage_point`, never `mining_device_location`.
5. Do not infer the presence or absence of miners from the absence of RIPE Atlas probes.
6. Next useful measurement step: use authorized RIPE Atlas measurements from available regional probes to test reachability/latency to exact official Stratum endpoints, where existing public measurements or an authorized Atlas measurement account permit it. Store probe ID, measurement ID, timestamp, target, result, and probe-location precision. Do not interpret latency as device geolocation.

## Privacy and confidence

RIPE Atlas documents that probe locations are obfuscated by 80–400 metres. Public probes may expose IP details, but this report intentionally omits subscriber IP addresses. The result is a high-confidence count of RIPE Atlas probe records returned by the queried API at the observation time, but it has zero direct evidentiary value for miner-device presence or location.
