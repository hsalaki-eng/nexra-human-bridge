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
  const repeatedSessions = Number(flow.repeatedSessionCount || 0) >= 2;
  const acceptedShares = Number(flow.acceptedShareCount || 0);
  if (!Number.isInteger(acceptedShares) || acceptedShares < 0) {
    throw new Error("acceptedShareCount must be a non-negative integer");
  }

  const subscriberMapping = verifiedMapping(flow.subscriberMapping, startMs, endMs);
  const deviceMapping = verifiedMapping(flow.deviceMapping, startMs, endMs);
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
    repeatedSessionCount: Number(flow.repeatedSessionCount || 0),
    acceptedShareCount: acceptedShares,
    subscriberRefHash: subscriberMapping ? String(flow.subscriberMapping.referenceHash || "") || null : null,
    deviceRefHash: deviceMapping ? String(flow.deviceMapping.referenceHash || "") || null : null,
    locationRef: subscriberMapping && deviceMapping && endpointVerified
      ? String(flow.deviceMapping.locationRef || "") || null
      : null,
    mappingVerified: subscriberMapping && deviceMapping && endpointVerified,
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
