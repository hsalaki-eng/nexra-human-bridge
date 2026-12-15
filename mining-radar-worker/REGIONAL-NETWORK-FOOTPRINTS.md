# Regional network footprints for NEXRA telemetry onboarding

Checked 2026-12-15. These are network-resource and routing leads for identifying potential telemetry owners in the target counties. They are **not miner detections**, and prefix descriptions/geolocation do not establish where an individual subscriber or device is located.

## Strongest local network leads

| Network | Publicly observed footprint | Interpretation and limitation |
|---|---|---|
| TCI / AS58224 | `78.39.178.0/23` is announced by AS58224 and carries the IRR descriptor `Varamin-Pishva`. | Best registry-level lead for Varamin–Pishva network ownership. It does not prove that every address is currently assigned to a subscriber in either town. |
| TCI / AS58224 | `217.218.112.0/21` is the announced covering prefix. `217.218.116.0/25` is described/geolocated to Pakdasht but is not currently announced as a separate route in the cited snapshot. | Pakdasht is an allocation/geolocation lead only; the active route is the broader covering prefix. Do not treat the /25 as a currently routed independent network. |
| Zirsakht Pishro Abr Damavand / AS47603 | Two announced prefixes: `78.41.61.0/24` and `185.84.226.0/24`. | A Damavand-registered network operator. The second prefix has a different registry description in some sources; ownership/lease and service-area details need confirmation with the operator. |
| Toosee Ertebatat Damavand / AS44436 | Four announced prefixes: `45.11.185.0/24`, `87.107.191.0/24`, `94.183.163.0/24`, `194.59.214.0/24`. | Regional ISP candidate by ASN registration and network-role data. One prefix (`94.183.163.0/24`) is shown as allocated in AE, so do not assume all four prefixes are physically in Damavand. |

## Coverage gaps

The reviewed public routing/registry evidence did not establish reliable, town-specific prefixes for Qarchak or Firuzkuh. Pakdasht has an allocation-level clue but not a separately announced route in the cited snapshot. More-specific IRR descriptions and GeoIP city labels remain leads, not subscriber location evidence.

## Operational use

1. Use these ASNs and prefixes only to identify likely network owners and to scope a request for authorized telemetry.
2. Ask the operator/network owner for a consented NetFlow/IPFIX export plus time-aligned NAT/CGNAT and DHCP/RADIUS mapping for the relevant service area.
3. Keep the public BGP/IRR footprint separate from miner candidates. Do not scan these prefixes or infer miners from ASN, ports, country, or city labels.
4. Only ingest a source after its authorization reference is checked and the source is explicitly enabled in `radar_authorized_telemetry_sources`.

## Sources

- [TCI AS58224 prefix list and Varamin-Pishva descriptor](https://whois.ipip.net/AS58224)
- [78.39.178.0/23 BGP origin and RPKI status](https://ipctl.io/prefix/78.39.178.0/23)
- [Pakdasht allocation 217.218.116.0/25 and covering route 217.218.112.0/21](https://ipctl.io/prefix/217.218.116.0/25)
- [AS47603 announced prefixes and RIPE registration](https://ipv4.bgp.he.net/AS47603)
- [AS47603 operator and abuse contact record](https://internetdata.io/AS47603)
- [AS44436 announced prefixes and registration](https://asnbase.com/AS44436)

All provider pages are secondary presentations of registry/BGP data. Where possible, confirm live route state directly with RIPEstat/RIS and authoritative RIPE NCC records before any operational attribution.
