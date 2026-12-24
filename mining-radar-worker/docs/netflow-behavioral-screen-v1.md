# NetFlow behavioral screen v1

This module screens **owner-authorized** NetFlow/IPFIX summaries for repeated,
sustained TCP session patterns. It is an initial triage layer only.

## Explicit limitations

- NetFlow/IPFIX counters do not contain application payload messages.
- This module does **not** decode Stratum, verify mining protocol sequences,
  observe accepted shares, or identify a miner by itself.
- A positive result is a behavioral lead requiring authorized protocol-level
  inspection and time-aligned local device mapping.
- Pool/CDN/proxy IPs, ASN, GeoIP, open ports, and public infrastructure data
  must not be used as local miner attribution.
- Inputs must use opaque rotating references, never raw IPs, MACs, URLs, or
  subscriber identities.

## Input

Each flow has `clientRefHash`, `destinationRefHash`, `destinationPort`,
`transport`, `startAt`, `endAt`, `bytesIn`, `bytesOut`,
`packetsIn`, and `packetsOut`. Set `authorizedTelemetry: true` only after
the source authorization gate has succeeded.

## Run tests

`node --test test/netflow-behavioral-screen.test.js`
