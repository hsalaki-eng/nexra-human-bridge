import test from "node:test";
import assert from "node:assert/strict";
import {
  assertCompleteDnsResolution,
  buildInfrastructureSnapshot,
  diffInfrastructureSnapshots,
} from "../src/public-infrastructure-intel.js";

test("complete A and AAAA DNS responses with at least one address are accepted", () => {
  const result = assertCompleteDnsResolution(
    "pool.example",
    { status: 0, records: [{ name: "pool.example.", type: 1, data: "203.0.113.10" }] },
    { status: 0, records: [] },
  );
  assert.equal(result.length, 1);
});

test("non-zero DNS status is rejected to preserve the last known snapshot", () => {
  assert.throws(
    () => assertCompleteDnsResolution("pool.example", { status: 3, records: [] }, { status: 0, records: [] }),
    /preserving last known snapshot/,
  );
});

test("empty or malformed DNS answers are rejected", () => {
  assert.throws(
    () => assertCompleteDnsResolution("pool.example", { status: 0, records: [] }, { status: 0, records: [] }),
    /No valid A\/AAAA address answers/,
  );
});

test("collector-shaped observations fingerprint DNS, address role, prefix and BGP origins", () => {
  const observation = {
    hostname: "pool.example",
    provider: "Example Pool",
    role: "public_stratum_pool",
    dns: {
      A: [{ name: "pool.example.", type: 1, data: "203.0.113.10", ttl: 300 }],
      AAAA: [],
    },
    publicAddresses: [{
      ip: "203.0.113.10",
      addressRole: "pool_endpoint_address_unverified",
      routing: { prefix: "203.0.113.0/24", asns: [64500], holder: "Example Network" },
      bgp: { status: { currentOrigins: [64500] } },
    }],
  };
  const snapshot = buildInfrastructureSnapshot(observation);
  assert.equal(snapshot.hostname, "pool.example");
  assert.equal(snapshot.dnsRecords.length, 1);
  assert.equal(snapshot.addresses[0].prefix, "203.0.113.0/24");
  assert.deepEqual(snapshot.addresses[0].bgpOrigins, ["64500"]);
  assert.equal(diffInfrastructureSnapshots(null, snapshot)[0].eventType, "baseline_created");
});
