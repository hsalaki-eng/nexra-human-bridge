import test from "node:test";
import assert from "node:assert/strict";
import { scoreMinerCandidate } from "../src/miner-candidate-scoring.js";

test("open ports or unapproved data cannot create a miner candidate", () => {
  const result = scoreMinerCandidate({ openPort: 3333, knownPoolDestination: true });
  assert.equal(result.classification, "not_established");
  assert.equal(result.score, 0);
});

test("pool/proxy infrastructure is excluded from miner classification", () => {
  const result = scoreMinerCandidate({
    authorizedTelemetry: true,
    isPoolOrProxyEndpoint: true,
    miningProtocolSequence: true,
    repeatedSessions: true,
  });
  assert.equal(result.classification, "excluded_infrastructure");
});

test("strong authorized protocol evidence yields a candidate, not an automatic location claim", () => {
  const result = scoreMinerCandidate({
    authorizedTelemetry: true,
    miningProtocolSequence: true,
    repeatedSessions: true,
    knownPoolDestination: true,
    acceptedShareEvidence: true,
  });
  assert.equal(result.score, 85);
  assert.equal(result.classification, "miner_candidate");
});

test("verified local classification requires time-aligned subscriber and device mapping", () => {
  const result = scoreMinerCandidate({
    authorizedTelemetry: true,
    miningProtocolSequence: true,
    repeatedSessions: true,
    knownPoolDestination: true,
    acceptedShareEvidence: true,
    authorizedSubscriberMapping: true,
    deviceMapping: true,
    independentEndpointEvidence: true,
  });
  assert.equal(result.classification, "verified_local_miner");
});

test("high-confidence flow classifier can support a candidate only with repeated sessions and corroboration", () => {
  const result = scoreMinerCandidate({
    authorizedTelemetry: true,
    flowClassifierConfidence: 0.96,
    repeatedSessions: true,
    knownPoolDestination: true,
    endpointTelemetry: true,
  });
  assert.equal(result.score, 70);
  assert.equal(result.classification, "miner_candidate");
});
