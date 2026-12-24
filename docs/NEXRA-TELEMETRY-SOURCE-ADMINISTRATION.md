# NEXRA authorized telemetry source administration

## Source lifecycle

The source registry must be operated through an authenticated administrative interface. It is not a public self-registration endpoint.

1. **Register:** creates a source with `authorization_verified=false` and `enabled=false`. A random source-specific bearer token is generated; only its SHA-256 hash is stored. The plaintext token is returned once.
2. **Review authorization:** an accountable NEXRA operator records the exact authorization reference, reviewer, and a short review note. This action sets `authorization_verified=true` but deliberately leaves `enabled=false`.
3. **Activate:** a separate explicit administrative action enables ingestion only when authorization is verified and a token hash exists.
4. **Disable/revoke:** disabling stops ingestion. Token revocation also clears the stored token hash.

## ASIC pilot defaults

- Source type: `endpoint_agent`.
- Device observations require the device owner's explicit, time-bounded consent receipt in each observation.
- No serial number, MAC address, wallet, worker/account label, direct IP, GPS coordinates, or private key is accepted in the ASIC observation payload.
- Device telemetry can establish active mining at the device when hashrate and accepted-share deltas are both positive. It does not establish a county or site by itself.
- Location attribution requires separate owner-opt-in or authorized physical inspection evidence. GeoIP is never accepted as device location.

## Security and operations

- Administrative endpoints must require the existing `NEXRA_OPS_TOKEN` over HTTPS and be rate-limited.
- Never expose token hashes, database credentials, or source bearer tokens in list/read APIs.
- The one-time bearer token must be stored by the owner in a secret manager or local secure storage. Do not send it to chat or commit it to source control.
- No source should be activated using a placeholder authorization reference or a guessed consent record.
