# NEXRA owner-consented CGMiner agent

This is a read-only telemetry adapter for a miner that its owner controls and has explicitly authorized for monitoring. It does not scan a LAN, discover hosts, change pool settings, restart a miner, submit shares, or collect packet payloads.

## Supported scope

- CGMiner-compatible read-only API (summary, stats, version) on TCP 4028.
- IPv4 target must be a private/local address. The default recommended target is the miner's LAN address reachable from the agent host.
- The API should be restricted to the agent host by the miner's own API allow-list/firewall. Never expose port 4028 to the public Internet.
- A separate read-only MicroBT WhatsMiner API v3 adapter is also available on TCP 4433. It uses only documented get.* commands and does not use write-command authentication or any set.* command.

## Prerequisites

1. The device owner has approved telemetry collection and issued a valid consent receipt with a validity window.
2. An authorized endpoint_agent source has already been registered in NEXRA with a verified authorization reference and an ingest token. There is intentionally no public self-registration endpoint.
3. CGMiner-compatible read-only API access is enabled locally and restricted to the agent host.
4. Node.js 20 or later is installed.

## Configuration

Set these variables in the local process environment. Keep the bearer token and asset token on the owner-controlled machine; never paste them into a chat or commit them to source control.

- NEXRA_MINER_HOST: private IPv4 address of the one owner-authorized miner; no hostname or CIDR is accepted.
- NEXRA_MINER_PORT: optional; defaults to 4028.
- NEXRA_GATEWAY_URL: HTTPS URL of the NEXRA telemetry gateway.
- NEXRA_SOURCE_ID: registered source ID.
- NEXRA_INGEST_TOKEN: bearer token for that registered source.
- NEXRA_ASSET_TOKEN: owner-generated pseudonymous 20–128 character token; do not use a serial number or MAC address.
- NEXRA_DEVICE_MANUFACTURER and NEXRA_DEVICE_MODEL: owner-confirmed make/model.
- NEXRA_DEVICE_FIRMWARE: optional firmware override.
- NEXRA_CONTROLLER_BOARD: optional owner-confirmed controller-board model.
- NEXRA_CONSENT_RECEIPT_ID, NEXRA_CONSENT_VALID_FROM, NEXRA_CONSENT_VALID_UNTIL: owner consent receipt and ISO-8601 validity window.
- NEXRA_SITE_TOKEN and NEXRA_LOCATION_EVIDENCE_METHOD: optional. Without both, location remains unknown. Supported methods are authorized_site_inventory (coarse verified) and authorized_physical_inspection (site verified). A site token alone never proves a location.

## Run

From mining-radar-worker:

```bash
npm run agent:cgminer -- --once
```

Omit --once to poll every five minutes (configurable from 30 seconds to 24 hours with NEXRA_POLL_INTERVAL_SECONDS).

The agent stores only accepted/rejected counter baselines in a local file under ~/.nexra/cgminer-state.json (mode 0600). It sends normalized model/firmware, hashboard counts, ASIC family as unknown unless separately verified, hashrate, share deltas, temperature, fan RPM and consent evidence. It does not send the miner's IP, MAC, serial number, wallet, pool username or raw API response.

First poll establishes the share-counter baseline; subsequent polls calculate deltas. A nonzero hashrate alone is classified as mining_likely; active mining confirmation requires a positive accepted-share delta as well.

## Important limits

- A CGMiner API response proves only what the owner-authorized device reports. It is not independent physical inspection.
- The adapter intentionally does not infer a chip family from a product name.
- No device or location is inferred from pool IPs, VPN exits, public listings or network geolocation.
- This is not a Whatsminer adapter. MicroBT M-series requires a separate protocol-specific implementation with the owner's device API credentials kept locally.
