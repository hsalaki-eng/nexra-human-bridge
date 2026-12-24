# NetFlow behavioral screen v1

This module screens **owner-authorized** NetFlow/IPFIX records for repeated,
sustained TCP session behavior. It is a triage indicator only.

## Explicit limitations

- NetFlow/IPFIX counters and flow metadata do not contain application payload.
- This module does **not** decode Stratum, verify mining protocol sequences,
  observe accepted shares, or identify a miner by itself.
- A positive result is a behavioral lead requiring authorized protocol-level
  inspection and time-aligned local device mapping.
- Pool/CDN/proxy IPs, ASN, GeoIP, open ports, and public infrastructure data
  must not be used as local miner attribution.
- Inputs must use opaque rotating references, never raw IPs, MACs, URLs, or
  subscriber identities.
- Every record must include an opaque `sessionRefHash` that remains stable
  across exporter-split records for one TCP connection. Without a reliable
  connection/session identifier, multiple flow records must not be counted as
  separate TCP sessions.
- Records sharing a session reference are interval-merged (including exporter
  gaps up to two minutes) before duration is calculated. Candidate gating
  requires at least four distinct sustained sessions and at least 30 minutes
  aggregate sustained duration in a six-hour window. These are conservative
  screening gates, not calibrated mining-confidence thresholds.

## Input

Each flow has `clientRefHash`, `destinationRefHash`, `sessionRefHash`,
`destinationPort`, `transport`, `startAt`, and `endAt`. Set
`authorizedTelemetry: true` only after the source authorization gate has
succeeded.

## Test

`node --test test/netflow-behavioral-screen.test.js`
