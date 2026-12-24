import { createHash, randomBytes } from "node:crypto";

const SOURCE_TYPES = new Set([
  "netflow_v5",
  "netflow_v9",
  "ipfix",
  "endpoint_agent",
  "dhcp_radius_nat_mapping",
]);

export function hashIngestToken(token) {
  return createHash("sha256").update(String(token), "utf8").digest("hex");
}

function validateRegistration(input = {}) {
  const sourceId = String(input.sourceId || "").trim();
  const sourceType = String(input.sourceType || "").trim();
  const operatorLabel = String(input.operatorLabel || "").trim();
  const authorizationReference = String(input.authorizationReference || "").trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,63}$/.test(sourceId)) {
    throw new Error("sourceId must be 3-64 safe characters");
  }
  if (!SOURCE_TYPES.has(sourceType)) throw new Error("Unsupported telemetry source type");
  if (!operatorLabel || operatorLabel.length > 120) throw new Error("operatorLabel is required and must be at most 120 characters");
  if (!authorizationReference || authorizationReference.length > 180) {
    throw new Error("authorizationReference is required and must be at most 180 characters");
  }
  return { sourceId, sourceType, operatorLabel, authorizationReference };
}

/**
 * Register a source in a fail-closed state. The bearer token is returned once;
 * only its SHA-256 hash is persisted. Registration does not verify consent or
 * activate ingestion.
 */
export async function registerTelemetrySource(client, input, { tokenFactory = () => randomBytes(32).toString("base64url") } = {}) {
  const source = validateRegistration(input);
  const token = "nexra_ingest_" + tokenFactory();
  if (token.length < 40 || token.length > 160) throw new Error("Generated ingest token has an invalid length");
  const result = await client.query(
    `INSERT INTO radar_authorized_telemetry_sources
      (source_id, source_type, operator_label, authorization_reference, ingest_token_hash,
       authorization_verified, enabled, metadata)
     VALUES ($1,$2,$3,$4,$5,FALSE,FALSE,$6::jsonb)
     RETURNING source_id, source_type, operator_label, authorization_reference,
               authorization_verified, enabled, created_at`,
    [
      source.sourceId, source.sourceType, source.operatorLabel, source.authorizationReference,
      hashIngestToken(token), JSON.stringify({ registrationStatus: "pending_authorization_review" }),
    ],
  );
  if (!result.rows?.[0]) throw new Error("Telemetry source registration did not return a record");
  return { source: result.rows[0], ingestToken: token, tokenShownOnce: true };
}

/**
 * This records an explicit human review decision. It does not infer consent
 * from an uploaded device observation. The source remains disabled afterwards.
 */
export async function verifyTelemetrySourceAuthorization(client, input = {}) {
  const sourceId = String(input.sourceId || "").trim();
  const authorizationReference = String(input.authorizationReference || "").trim();
  const reviewNote = String(input.reviewNote || "").trim();
  const reviewer = String(input.reviewer || "").trim();
  if (!sourceId) throw new Error("sourceId is required");
  if (!authorizationReference || !reviewNote || reviewNote.length < 12 || reviewNote.length > 500) {
    throw new Error("Exact authorization reference and a 12-500 character review note are required");
  }
  if (!reviewer || reviewer.length > 120) throw new Error("Reviewer identity is required");
  const result = await client.query(
    `UPDATE radar_authorized_telemetry_sources
        SET authorization_verified = TRUE,
            enabled = FALSE,
            metadata = COALESCE(metadata, '{}'::jsonb) ||
              jsonb_build_object('authorizationReview', jsonb_build_object(
                'reviewedAt', NOW(), 'reviewer', $3, 'reviewNote', $4
              )),
            updated_at = NOW()
      WHERE source_id = $1 AND authorization_reference = $2
      RETURNING source_id, source_type, operator_label, authorization_reference,
                authorization_verified, enabled, updated_at`,
    [sourceId, authorizationReference, reviewer, reviewNote],
  );
  if (!result.rows?.[0]) throw new Error("Source not found or authorization reference mismatch");
  return result.rows[0];
}

/** Activation is a separate, explicit action after authorization review. */
export async function activateTelemetrySource(client, input = {}) {
  const sourceId = String(input.sourceId || "").trim();
  if (!sourceId) throw new Error("sourceId is required");
  const result = await client.query(
    `UPDATE radar_authorized_telemetry_sources
        SET enabled = TRUE, updated_at = NOW()
      WHERE source_id = $1
        AND authorization_verified = TRUE
        AND ingest_token_hash IS NOT NULL
      RETURNING source_id, source_type, operator_label, authorization_reference,
                authorization_verified, enabled, last_seen_at, updated_at`,
    [sourceId],
  );
  if (!result.rows?.[0]) throw new Error("Source must have verified authorization and an ingest token before activation");
  return result.rows[0];
}

export async function disableTelemetrySource(client, sourceId, { revokeToken = false } = {}) {
  const id = String(sourceId || "").trim();
  if (!id) throw new Error("sourceId is required");
  const result = await client.query(
    `UPDATE radar_authorized_telemetry_sources
        SET enabled = FALSE,
            ingest_token_hash = CASE WHEN $2 THEN NULL ELSE ingest_token_hash END,
            updated_at = NOW()
      WHERE source_id = $1
      RETURNING source_id, source_type, operator_label, authorization_reference,
                authorization_verified, enabled, last_seen_at, updated_at`,
    [id, revokeToken === true],
  );
  if (!result.rows?.[0]) throw new Error("Telemetry source not found");
  return result.rows[0];
}

export async function listTelemetrySources(client) {
  const result = await client.query(
    `SELECT source_id, source_type, operator_label, authorization_reference,
            authorization_verified, enabled, last_seen_at, created_at, updated_at
       FROM radar_authorized_telemetry_sources
      ORDER BY created_at DESC LIMIT 200`,
  );
  return result.rows || [];
}
