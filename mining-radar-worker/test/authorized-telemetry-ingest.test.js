import test from "node:test";
import assert from "node:assert/strict";
import {
  prepareAuthorizedFlowBatch,
  prepareAuthorizedFlowEvidence,
} from "../src/authorized-telemetry-ingest.js";

const source = {
  sourceId: "router-east-01",
  sourceType: "ipfix",
  enabled: true,
  authorizationVerified: true,
  authorizationReference: "network-owner-approval-2026-001",
};

const baseFlow = {
  flowId: "flow-001",
  observedStart: "2026-12-15T10:00:00Z",
  observedEnd: "2026-12-15T10:05:00Z",
  clientIp: "10.10.1.25",
  destinationIp: "198.51.100.10",
  destinationPort: 3333,
  transport: "tcp",
  protocolSignature: "stratum_v1_handshake",
  protocolSequenceVerified: true,
  classifierConfidence: 0.98,
  repeatedSessionCount: 4,
  knownPoolDestination: true,
  acceptedShareCount: 3,
  classifierName: "stratum-flow-classifier",
  classifierVersion: "1.0.0",
};

test("unapproved or disabled telemetry sources are rejected", () => {
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, authorizationVerified: false }, baseFlow), /authorization-verified/);
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, enabled: false }, baseFlow), /authorization-verified/);
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, authorizationReference: "" }, baseFlow), /authorization reference/);
});

test("port-only or weak flow metadata cannot create a miner candidate", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    protocolSignature: null,
    protocolSequenceVerified: false,
    classifierConfidence: 0.4,
    acceptedShareCount: 0,
    repeatedSessionCount: 1,
  });
  assert.equal(result.classification, "not_established");
  assert.equal(result.score, 10);
});

test("repeated verified Stratum evidence creates a candidate, not an automatic location", () => {
  const result = prepareAuthorizedFlowEvidence(source, baseFlow);
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.mappingVerified, false);
  assert.equal(result.locationRef, null);
  assert.equal(result.clientIp, "10.10.1.25");
});

test("verified local classification requires time-aligned subscriber, device and endpoint evidence", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    subscriberMapping: {
      verified: true,
      referenceHash: "sub_hash_01",
      validFrom: "2026-12-15T09:00:00Z",
      validTo: "2026-12-15T11:00:00Z",
    },
    deviceMapping: {
      verified: true,
      referenceHash: "device_hash_01",
      locationRef: "site-varamin-01",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
    endpointEvidence: { verified: true, reference: "endpoint-attestation-01" },
  });
  assert.equal(result.classification, "verified_local_miner");
  assert.equal(result.mappingVerified, true);
  assert.equal(result.locationRef, "site-varamin-01");
});

test("time-misaligned mappings do not verify a local miner", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    subscriberMapping: { verified: true, referenceHash: "sub_hash", validFrom: "2026-12-15T11:00:00Z" },
    deviceMapping: { verified: true, referenceHash: "device_hash", validFrom: "2026-12-15T11:00:00Z" },
    endpointEvidence: { verified: true, reference: "endpoint-attestation" },
  });
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.locationRef, null);
});

test("pool/proxy infrastructure is excluded and invalid addresses are rejected", () => {
  const excluded = prepareAuthorizedFlowEvidence(source, { ...baseFlow, clientRole: "pool_or_proxy_endpoint" });
  assert.equal(excluded.classification, "excluded_infrastructure");
  assert.throws(() => prepareAuthorizedFlowEvidence(source, { ...baseFlow, clientIp: "not-an-ip" }), /valid IP addresses/);
});

test("batch preparation enforces a bounded array", () => {
  assert.equal(prepareAuthorizedFlowBatch(source, [baseFlow]).length, 1);
  assert.throws(() => prepareAuthorizedFlowBatch(source, "not-an-array"), /array/);
});
