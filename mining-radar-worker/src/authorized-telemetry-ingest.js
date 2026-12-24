import { isIP } from "node:net";
import { scoreMinerCandidate } from "./miner-candidate-scoring.js";

const SOURCE_TYPES = new Set([
  "netflow_v5",
  "netflow_v9",
  "ipfix",
  "endpoint_agent",
  "dhcp_radius_nat_mapping",
]);

const MINING_SIGNATURES = new Set([
  "stratum_v1_handshake",
  "stratum_v2_negotiation",
  "nicehash_stratum",
]);

function timestamp(value, field) {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid ${field} timestamp`);
  return parsed;
}

function verifiedMapping(mapping, startMs, endMs) {
  if (!mapping || mapping.verified !== true) return false;
  const from = timestamp(mapping.validFrom, "mapping.validFrom");
  const to = mapping.validTo == null ? Number.POSITIVE_INFINITY : timestamp(mapping.validTo, "mapping.validTo");
  return from <= startMs && to >= endMs;
}

export function validateTelemetrySource(source = {}) {
  if (!SOURCE_TYPES.has(source.sourceType)) {
    throw new Error("Unsupported authorized telemetry source type");
  }
  if (source.enabled !== true || source.authorizationVerified !== true) {
    throw new Error("Telemetry source must be enabled and authorization-verified");
  }
  if (typeof source.authorizationReference !== "string" || !source.authorizationReference.trim()) {
    throw new Error("A non-empty authorization reference is required");
  }
  if (typeof source.sourceId !== "string" || !source.sourceId.trim()) {
    throw new Error("A stable telemetry sourceId is required");
  }
  return true;
}

/**
 * Validate and score flow metadata supplied by an authorized network owner.
 * No packet payloads, port-only guesses, ASN, RDAP or GeoIP are accepted as
 * mining-protocol proof. Subscriber/device mappings must be time-aligned.
 */
export function prepareAuthorizedFlowEvidence(source, flow = {}) {
  validateTelemetrySource(source);

  if (typeof flow.flowId !== "string" || !flow.flowId.trim()) {
    throw new Error("A stable flowId is required for deduplication");
  }
  if (isIP(String(flow.clientIp || "")) === 0 || isIP(String(flow.destinationIp || "")) === 0) {
    throw new Error("Both clientIp and destinationIp must be valid IP addresses");
  }
  const startMs = timestamp(flow.observedStart, "observedStart");
  const endMs = timestamp(flow.observedEnd, "observedEnd");
  if (endMs < startMs) throw new Error("observedEnd cannot precede observedStart");
  if (!["tcp", "udp"].includes(flow.transport)) throw new Error("transport must be tcp or udp");

  const confidence = Number(flow.classifierConfidence ?? 0);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error("classifierConfidence must be between 0 and 1");
  }
  const repeatedSessionCount = Number(flow.repeatedSessionCount || 0);
  if (!Number.isInteger(repeatedSessionCount) || repeatedSessionCount < 0) {
    throw new Error("repeatedSessionCount must be a non-negative integer");
  }
  const repeatedSessions = repeatedSessionCount >= 2;
  const acceptedShares = Number(flow.acceptedShareCount || 0);
  if (!Number.isInteger(acceptedShares) || acceptedShares < 0) {
    throw new Error("acceptedShareCount must be a non-negative integer");
  }

  const subscriberMapping = verifiedMapping(flow.subscriberMapping, startMs, endMs) &&
    typeof flow.subscriberMapping.referenceHash === "string" && flow.subscriberMapping.referenceHash.trim().length > 0;
  const deviceMapping = verifiedMapping(flow.deviceMapping, startMs, endMs) &&
    typeof flow.deviceMapping.referenceHash === "string" && flow.deviceMapping.referenceHash.trim().length > 0 &&
    typeof flow.deviceMapping.locationRef === "string" && flow.deviceMapping.locationRef.trim().length > 0 &&
    typeof flow.deviceMapping.authorizationReference === "string" &&
    flow.deviceMapping.authorizationReference.trim().length > 0;
  // A site-owned router can map a private LAN client IP to a DHCP/ARP/switch
  // lease without ISP subscriber records or CGNAT translation logs.
  const localNetworkMapping = verifiedMapping(flow.localNetworkMapping, startMs, endMs) &&
    ["dhcp_lease", "router_arp", "switch_port"].includes(flow.localNetworkMapping.method) &&
    typeof flow.localNetworkMapping.referenceHash === "string" &&
    flow.localNetworkMapping.referenceHash.trim().length > 0 &&
    typeof flow.localNetworkMapping.locationRef === "string" &&
    flow.localNetworkMapping.locationRef.trim().length > 0 &&
    typeof flow.localNetworkMapping.authorizationReference === "string" &&
    flow.localNetworkMapping.authorizationReference.trim().length > 0;
  if (flow.destinationPort != null && (!Number.isInteger(flow.destinationPort) || flow.destinationPort < 1 || flow.destinationPort > 65535)) {
    throw new Error("destinationPort must be an integer between 1 and 65535");
  }
  const endpointVerified = flow.endpointEvidence?.verified === true &&
    typeof flow.endpointEvidence?.reference === "string" &&
    flow.endpointEvidence.reference.trim().length > 0;
  const protocolSignature = MINING_SIGNATURES.has(flow.protocolSignature)
    ? flow.protocolSignature
    : null;
  const miningProtocolSequence = protocolSignature !== null && flow.protocolSequenceVerified === true;

  const score = scoreMinerCandidate({
    authorizedTelemetry: true,
    isPoolOrProxyEndpoint: flow.clientRole === "pool_or_proxy_endpoint" ||
      flow.clientRole === "cdn_or_proxy_edge",
    miningProtocolSequence,
    flowClassifierConfidence: confidence,
    repeatedSessions,
    knownPoolDestination: flow.knownPoolDestination === true,
    acceptedShareEvidence: acceptedShares > 0,
    endpointTelemetry: endpointVerified,
    authorizedSubscriberMapping: subscriberMapping,
    deviceMapping,
    authorizedLocalNetworkMapping: localNetworkMapping,
    independentEndpointEvidence: endpointVerified,
  });

  return {
    sourceId: source.sourceId,
    sourceType: source.sourceType,
    authorizationReference: source.authorizationReference.trim(),
    flowId: flow.flowId.trim(),
    observedStart: new Date(startMs).toISOString(),
    observedEnd: new Date(endMs).toISOString(),
    clientIp: String(flow.clientIp),
    destinationIp: String(flow.destinationIp),
    destinationPort: Number.isInteger(flow.destinationPort) ? flow.destinationPort : null,
    transport: flow.transport,
    protocolSignature,
    classifierConfidence: confidence,
    repeatedSessionCount,
    acceptedShareCount: acceptedShares,
    subscriberRefHash: subscriberMapping ? String(flow.subscriberMapping.referenceHash || "") || null : null,
    deviceRefHash: localNetworkMapping
      ? String(flow.localNetworkMapping.referenceHash || "") || null
      : deviceMapping ? String(flow.deviceMapping.referenceHash || "") || null : null,
    locationRef: localNetworkMapping
      ? String(flow.localNetworkMapping.locationRef || "") || null
      : subscriberMapping && deviceMapping && endpointVerified
        ? String(flow.deviceMapping.locationRef || "") || null
        : null,
    locationAuthorizationReference: localNetworkMapping
      ? flow.localNetworkMapping.authorizationReference.trim()
      : subscriberMapping && deviceMapping && endpointVerified
        ? flow.deviceMapping.authorizationReference.trim()
        : null,
    mappingVerified: localNetworkMapping || (subscriberMapping && deviceMapping && endpointVerified),
    classification: score.classification,
    score: score.score,
    scoreReasons: score.reasons,
    exclusions: score.exclusions,
    evidenceMetadata: {
      classifierName: flow.classifierName || null,
      classifierVersion: flow.classifierVersion || null,
      protocolSequenceVerified: miningProtocolSequence,
      knownPoolDestination: flow.knownPoolDestination === true,
      endpointEvidenceReference: endpointVerified ? flow.endpointEvidence.reference : null,
      localNetworkMappingMethod: localNetworkMapping ? flow.localNetworkMapping.method : null,
      noPacketPayloadStored: true,
    },
  };
}

export function prepareAuthorizedFlowBatch(source, flows = []) {
  validateTelemetrySource(source);
  if (!Array.isArray(flows)) throw new Error("flows must be an array");
  if (flows.length > 5000) throw new Error("A single batch cannot exceed 5000 flows");
  return flows.map((flow) => prepareAuthorizedFlowEvidence(source, flow));
}


/**
 * Persist only normalized metadata after checking the source's authorization
 * against the registered source record. No packet contents are stored.
 */
export async function persistAuthorizedFlowBatch(client, source, flows = []) {
  validateTelemetrySource(source);
  const registered = await client.query(
    `SELECT source_type, authorization_reference, authorization_verified, enabled
       FROM radar_authorized_telemetry_sources WHERE source_id = $1`,
    [source.sourceId],
  );
  const row = registered.rows?.[0];
  if (!row || row.enabled !== true || row.authorization_verified !== true ||
      row.source_type !== source.sourceType ||
      row.authorization_reference !== source.authorizationReference.trim()) {
    throw new Error("Telemetry source is not registered with matching verified authorization");
  }

  const prepared = prepareAuthorizedFlowBatch(source, flows);
  let inserted = 0;
  for (const item of prepared) {
    if (item.classification === "verified_local_miner") {
      const location = await client.query(
        `SELECT location_ref FROM radar_authorized_locations
          WHERE location_ref = $1 AND verified = TRUE
            AND county = ANY($2::text[]) AND authorization_reference = $3`,
        [item.locationRef, ["ورامین", "پاکدشت", "پیشوا", "قرچک", "دماوند", "فیروزکوه"],
         item.locationAuthorizationReference],
      );
      if (!location.rows?.length) {
        throw new Error("Verified local attribution requires a registered, authorized in-scope location");
      }
    }
    const result = await client.query(
      `INSERT INTO radar_authorized_flow_evidence
        (source_id, flow_id, observed_start_at, observed_end_at, client_ip, destination_ip,
         destination_port, transport, protocol_signature, classifier_confidence,
         repeated_session_count, accepted_share_count, subscriber_ref_hash, device_ref_hash,
         location_ref, mapping_verified, classification, score, score_reasons,
         evidence_metadata, authorization_reference)
       VALUES ($1,$2,$3,$4,$5::inet,$6::inet,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,
               $19::jsonb,$20::jsonb,$21)
       ON CONFLICT (source_id, flow_id) DO NOTHING
       RETURNING id`,
      [
        item.sourceId, item.flowId, item.observedStart, item.observedEnd, item.clientIp,
        item.destinationIp, item.destinationPort, item.transport, item.protocolSignature,
        item.classifierConfidence, item.repeatedSessionCount, item.acceptedShareCount,
        item.subscriberRefHash, item.deviceRefHash, item.locationRef, item.mappingVerified,
        item.classification, item.score, JSON.stringify(item.scoreReasons),
        JSON.stringify(item.evidenceMetadata), item.authorizationReference,
      ],
    );
    inserted += result.rowCount || 0;
  }
  return {
    received: prepared.length,
    inserted,
    duplicates: prepared.length - inserted,
    minerCandidates: prepared.filter((item) => item.classification === "miner_candidate").length,
    verifiedLocalMiners: prepared.filter((item) => item.classification === "verified_local_miner").length,
    evidenceScope: "authorized_network_telemetry",
  };
}
