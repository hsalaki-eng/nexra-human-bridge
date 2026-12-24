# NEXRA Authorized Telemetry Onboarding

**Status:** integration contract for a controlled pilot. This document is not authorization to collect data.

## Purpose and evidence boundary

NEXRA correlates mining-protocol evidence from an operator-authorized telemetry source. It does not scan subscriber networks, identify customers from public IP/ASN/RDAP data, inspect packet payloads, or treat a pool endpoint as a miner.

A local attribution is possible only when the operator has explicitly authorized the data processing and supplies time-aligned local mapping evidence. NEXRA supports two distinct paths: (1) an owner-operated router can map a private LAN client through a verified DHCP lease, router ARP table, or switch-port record; ISP subscriber and CGNAT translation records are not required for this path; (2) an ISP-boundary source can use time-aligned subscriber/NAT and device mappings, with independent endpoint corroboration. Without the applicable verified mapping and site authorization, evidence remains an unverified candidate or `not_established`.

## Operator prerequisites

Before enabling a source, NEXRA and the network operator must document:

1. The operator's legal authority and written authorization reference, purpose, scope, retention period, and responsible contact.
2. Which telemetry exporter is used: `netflow_v5`, `netflow_v9`, `ipfix`, `endpoint_agent`, or `dhcp_radius_nat_mapping`.
3. The exact pilot network and one of the configured counties: ورامین، پاکدشت، پیشوا، قرچک، دماوند، فیروزکوه، پردیس.
4. Clock synchronization and timezone handling. Flow times and mapping validity intervals must use ISO-8601 timestamps with timezone.
5. A named operator owner for token rotation, source disablement, incident response, and deletion requests.

Do not enable a source until NEXRA has verified the authorization reference and securely registered the source. Registration is an operator-controlled administrative step; the public gateway has no source-registration endpoint.

## Ingestion endpoint

- Method: `POST`
- Path: `/v1/telemetry/flows`
- Content-Type: `application/json`
- Authentication: `Authorization: Bearer <source-specific-ingest-token>`
- Body limit: 1 MB by default
- Batch size: 1–1,000 flow records per request
- Default rate limit: 60 requests per minute per observed client address

The bearer token is source-specific. Store only its SHA-256 hash in the operational source registry. Never put tokens in URLs, logs, source control, or support tickets.

## Payload contract

The request body has this shape:

```json
{
  "sourceId": "operator-issued-source-id",
  "flows": [
    {
      "flowId": "operator-stable-flow-id",
      "clientIp": "203.0.113.10",
      "destinationIp": "198.51.100.20",
      "destinationPort": 443,
      "transport": "tcp",
      "observedStart": "2026-12-15T10:00:00Z",
      "observedEnd": "2026-12-15T10:05:00Z",
      "protocolSignature": "stratum_v2_negotiation",
      "protocolSequenceVerified": true,
      "classifierConfidence": 0.96,
      "repeatedSessionCount": 3,
      "acceptedShareCount": 2,
      "knownPoolDestination": true,
      "clientRole": "subscriber",
      "localNetworkMapping": {
        "verified": true,
        "method": "dhcp_lease",
        "validFrom": "2026-12-15T09:55:00Z",
        "validTo": "2026-12-15T10:10:00Z",
        "referenceHash": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "locationRef": "operator-approved-location-reference",
        "authorizationReference": "operator-approved-location-scope-reference"
      },
      "endpointEvidence": {
        "verified": true,
        "reference": "operator-endpoint-evidence-reference"
      },
      "classifierName": "operator-mining-flow-classifier",
      "classifierVersion": "1.0"
    }
  ]
}
```

The example IP ranges are documentation-only TEST-NET addresses and are not real subscriber or pool addresses. Replace every example identifier with operator-generated values only in an authorized test environment.

### Required and conditional fields

Each flow must include a stable `flowId`, valid client and destination IP addresses, start/end timestamps, `tcp` or `udp` transport, and a stable source record. A valid source must be enabled and authorization-verified in the operational database.

For a `verified_local_miner` outcome, the classifier additionally requires:
- verified mining-protocol sequence or classifier confidence of at least 0.90;
- repeated sessions;
- score of at least 70;
- a verified, time-aligned owner-router local mapping (`dhcp_lease`, `router_arp`, or `switch_port`) linked to a verified in-scope location and matching authorization reference; **or**, for the ISP-boundary path, verified time-aligned subscriber and device mappings plus independent endpoint evidence.

The owner-router mapping is the preferred ISP-independent route. Endpoint evidence can add corroboration, but it is not a mandatory substitute for the owner-router mapping.

A port number, known pool IP, ASN, RDAP record, GeoIP result, or public DNS record alone cannot establish mining activity or local attribution. Pool/proxy edge traffic is explicitly excluded from miner classification.

## Response behavior

- `202`: batch accepted and persisted; response includes received, inserted, duplicates, minerCandidates, and verifiedLocalMiners.
- `400`: invalid JSON, malformed flow, or failed validation/persistence.
- `401`: missing source ID or bearer token.
- `403`: source is not enabled/authorized or token does not match.
- `405`: unsupported method.
- `413`: request body exceeds configured limit.
- `415`: request is not JSON.
- `429`: rate limit exceeded.
- `503`: temporary database or ingest failure.

A `202` response means records were accepted, not that a miner was confirmed.

## MotherDuck ownership requirement

MotherDuck uses a single-writer ownership model: a read/write token does not let a service account write to a database owned by a different user. The NEXRA analytics target must be created while authenticated as or impersonating the `nexra_radar_sync` service account. Use the dedicated database name `nexra_analytics`. Do not point the ETL token at a human-owned database or assume that a read-only share grants write access.

## Data handling

- Raw flow IPs, stable flow IDs, pseudonymous subscriber/device references, location references, and authorization references remain in the operational PostgreSQL database for controlled correlation and audit.
- MotherDuck receives an analytics projection that excludes raw client/destination IPs, flow IDs, subscriber/device reference hashes, precise authorized customer/device coordinates, location references, authorization references, ingest-token hashes, and raw evidence metadata.
- No packet payload is requested or stored by this ingestion path.
- Flow evidence expires after 30 days by default. Operators must agree any shorter retention requirement before pilot activation.
- Disable a source promptly when authorization expires or is withdrawn. Token rotation and deletion requests must be handled through the operator/NEXRA administrative process.

## Pilot acceptance checklist

- [ ] Written authorization and scope approved by the network operator.
- [ ] Source type and operator owner recorded.
- [ ] Source registered, authorization verified, and disabled until ready.
- [ ] Source-specific bearer token generated and stored as a hash only.
- [ ] Approved in-scope location references registered with matching authorization.
- [ ] Clock synchronization and NAT/DHCP/RADIUS mapping validity verified.
- [ ] Synthetic TEST-NET payload validated in a non-production test.
- [ ] Production pilot enabled by the operator.
- [ ] First accepted batch reviewed; no attribution made from a 202 response alone.
- [ ] Token rotation, disablement, retention, and deletion process tested.

## Operational endpoints

- Gateway health: `GET /health`
- Ingest: `POST /v1/telemetry/flows`

The read API remains separate from the ingest gateway. Do not expose the operational PostgreSQL connection string or ingestion token to dashboard clients.
