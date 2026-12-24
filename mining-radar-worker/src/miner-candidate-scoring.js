/**
 * Evidence-gated classification for miner candidates.
 * This module scores only authorized network/endpoint telemetry.
 * Open ports, ASN, RDAP country, and pool-server IPs are deliberately not scoring inputs.
 */
export function scoreMinerCandidate(evidence = {}) {
  const reasons = [];
  const exclusions = [];

  if (!evidence.authorizedTelemetry) {
    return { score: 0, classification: "not_established", reasons, exclusions: ["authorized_telemetry_required"] };
  }
  if (evidence.isPoolOrProxyEndpoint) {
    return { score: 0, classification: "excluded_infrastructure", reasons, exclusions: ["pool_or_proxy_endpoint_is_not_a_miner"] };
  }

  let score = 0;
  if (evidence.miningProtocolSequence === true) {
    score += 40;
    reasons.push("observed_mining_protocol_sequence");
  } else if (Number(evidence.flowClassifierConfidence) >= 0.9) {
    score += 30;
    reasons.push("high_confidence_flow_classifier");
  }

  if (evidence.repeatedSessions === true) {
    score += 15;
    reasons.push("repeated_sessions");
  }
  if (evidence.knownPoolDestination === true) {
    score += 10;
    reasons.push("destination_matches_verified_pool_endpoint");
  }
  if (evidence.acceptedShareEvidence === true) {
    score += 20;
    reasons.push("accepted_share_evidence");
  }
  if (evidence.endpointTelemetry === true) {
    score += 15;
    reasons.push("corroborating_endpoint_telemetry");
  }

  score = Math.min(100, score);
  const protocolEvidence = evidence.miningProtocolSequence === true ||
    Number(evidence.flowClassifierConfidence) >= 0.9;
  const candidate = score >= 70 && protocolEvidence && evidence.repeatedSessions === true;

  if (!candidate) {
    return { score, classification: "not_established", reasons, exclusions };
  }

  const verifiedLocal = evidence.authorizedLocalNetworkMapping === true ||
    (evidence.authorizedSubscriberMapping === true &&
      evidence.deviceMapping === true &&
      evidence.independentEndpointEvidence === true);

  return {
    score,
    classification: verifiedLocal ? "verified_local_miner" : "miner_candidate",
    reasons,
    exclusions,
    attributionRequirementsMet: verifiedLocal,
  };
}
