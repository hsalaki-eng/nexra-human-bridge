import test from "node:test";
import assert from "node:assert/strict";
import { extractMiningFlowFeatures } from "../src/mining-flow-features.js";

const records = [
  { clientIp:"10.0.0.8", destinationIp:"203.0.113.8", destinationPort:3333, transport:"tcp", direction:"outbound", observedStart:"2026-12-15T10:00:00Z", observedEnd:"2026-12-15T10:00:10Z", bytes:1200, packets:10 },
  { clientIp:"10.0.0.8", destinationIp:"203.0.113.8", destinationPort:3333, transport:"tcp", direction:"inbound", observedStart:"2026-12-15T10:00:01Z", observedEnd:"2026-12-15T10:00:10Z", bytes:300, packets:10 },
  { clientIp:"10.0.0.8", destinationIp:"203.0.113.8", destinationPort:3333, transport:"tcp", direction:"outbound", observedStart:"2026-12-15T10:00:20Z", observedEnd:"2026-12-15T10:00:30Z", bytes:1600, packets:10 },
];

test("extracts bidirectional byte, packet, size and timing features", () => {
  const [feature] = extractMiningFlowFeatures(records);
  assert.equal(feature.flowRecordCount, 3);
  assert.equal(feature.outboundBytes, 2800);
  assert.equal(feature.inboundBytes, 300);
  assert.equal(feature.totalPackets, 30);
  assert.equal(feature.bidirectionalObserved, true);
  assert.equal(feature.interFlowIntervalMedianMs, 10000);
  assert.equal(feature.payloadInspected, false);
  assert.equal(feature.evidenceUse, "feature_extraction_only_not_a_miner_verdict");
});

test("rejects malformed, unbounded and payload-free contract violations", () => {
  assert.throws(() => extractMiningFlowFeatures({}), /array/);
  assert.throws(() => extractMiningFlowFeatures([{ ...records[0], direction:"sideways" }]), /direction/);
  assert.throws(() => extractMiningFlowFeatures([{ ...records[0], bytes:-1 }]), /non-negative/);
  assert.throws(() => extractMiningFlowFeatures([{ ...records[0], packets:1.5 }]), /integer/);
});
