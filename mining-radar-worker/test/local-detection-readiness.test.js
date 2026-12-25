import test from "node:test";
import assert from "node:assert/strict";
import { buildLocalDetectionReadiness } from "../src/local-detection-readiness.js";

function fakeDb({ sources = {}, flows = {}, devices = {}, locations = {} } = {}) {
  return {
    async query(sql) {
      if (sql.includes("registered_sources")) return { rows: [sources] };
      if (sql.includes("flow_records")) return { rows: [flows] };
      if (sql.includes("device_observations")) return { rows: [devices] };
      if (sql.includes("verified_locations")) return { rows: [locations] };
      throw new Error("Unexpected readiness query");
    },
  };
}

test("readiness offers an owner-router path without ISP or CGNAT when no source is registered", async () => {
  const result = await buildLocalDetectionReadiness(fakeDb());
  assert.equal(result.status, "awaiting_owner_authorized_source");
  assert.equal(result.geographicScope.includes("پردیس"), true);
  assert.equal(result.requiredEvidence[0].status, "missing");
  assert.equal(result.optionalEvidence[0].requiredForOwnerRouter, false);
  assert.match(result.nextOperationalDependency, /ISP access is not required/);
  assert.equal(result.privacy.includes("client IPs"), true);
});

test("repeated protocol evidence and a local lease mapping remain a candidate until site attribution is verified", async () => {
  const result = await buildLocalDetectionReadiness(fakeDb({
    sources: { registered_sources: 1, active_sources: 1, flow_sources: 1, endpoint_sources: 0 },
    flows: { flow_records: 5, miner_candidates: 1, verified_local_miners: 0, protocol_verified_flows: 5, local_mapped_flows: 5 },
    locations: { verified_locations: 0 },
  }));
  assert.equal(result.status, "miner_candidate_detected");
  assert.equal(result.evidence.minerCandidates, 1);
  assert.equal(result.evidence.verifiedLocalMiners, 0);
  assert.equal(result.requiredEvidence[2].status, "available");
  assert.equal(result.requiredEvidence[3].status, "missing");
  assert.match(result.nextOperationalDependency, /verified in-scope site/);
});

test("verified router-local flow evidence is reported as a verified local miner", async () => {
  const result = await buildLocalDetectionReadiness(fakeDb({
    sources: { registered_sources: 1, active_sources: 1, flow_sources: 1 },
    flows: { flow_records: 5, miner_candidates: 0, verified_local_miners: 1, protocol_verified_flows: 5, local_mapped_flows: 5 },
    locations: { verified_locations: 1 },
  }));
  assert.equal(result.status, "verified_local_miner_detected");
  assert.equal(result.evidence.verifiedLocalMiners, 1);
  assert.match(result.nextOperationalDependency, /Review the verified local miner evidence/);
});

test("device mining activity without site verification is not mislabeled as a verified local miner", async () => {
  const result = await buildLocalDetectionReadiness(fakeDb({
    sources: { registered_sources: 1, active_sources: 1, endpoint_sources: 1 },
    devices: { device_observations: 1, active_mining_devices: 1, site_verified_active_mining_devices: 0, coarse_location_active_mining_devices: 1 },
  }));
  assert.equal(result.status, "device_mining_activity_observed_site_unverified");
  assert.equal(result.deviceTelemetry.activeMiningDevices, 1);
  assert.equal(result.deviceTelemetry.siteVerifiedActiveMiningDevices, 0);
  assert.match(result.nextOperationalDependency, /verified in-scope site/);
});
