import test from "node:test";
import assert from "node:assert/strict";
import {
  PUBLIC_INFRASTRUCTURE_SEEDS,
  isPublicIp,
  assertCompleteDnsResolution,
  buildInfrastructureSnapshot,
  diffInfrastructureSnapshots,
  summarizeBgpStatus,
} from "../src/public-infrastructure-intel.js";

test("Iran-designated PECPool endpoints are catalogued with documented ports", () => {
  const btcIr = PUBLIC_INFRASTRUCTURE_SEEDS.find((x) => x.hostname === "btc-ir.pecpool.com");
  const alternate = PUBLIC_INFRASTRUCTURE_SEEDS.find((x) => x.hostname === "btc.pecpool.cc");
  assert.ok(btcIr);
  assert.ok(alternate);
  assert.deepEqual(btcIr.endpointHints[0].ports, [8443, 443, 25]);
  assert.equal(btcIr.role, "iran_regional_stratum_pool");
  assert.match(btcIr.regionLabel, /physical hosting location unverified/);
  assert.equal(alternate.role, "iran_regional_stratum_alternate");
});

test("unresolved EMCD Iran alias is not polled as a live DNS seed", () => {
  assert.equal(PUBLIC_INFRASTRUCTURE_SEEDS.some((x) => x.hostname === "ir.emcd.io"), false);
  assert.ok(PUBLIC_INFRASTRUCTURE_SEEDS.some((x) => x.hostname === "gate.emcd.io"));
});

test("public IP filter excludes private, CGNAT and documentation ranges", () => {
  assert.equal(isPublicIp("176.65.243.252"), true);
  assert.equal(isPublicIp("10.0.0.1"), false);
  assert.equal(isPublicIp("100.64.0.1"), false);
  assert.equal(isPublicIp("203.0.113.1"), false);
});

test("DNS validation accepts complete public A/AAAA observations", () => {
  const a = { status: 0, records: [{ type: 1, data: "176.65.243.252", ttl: 300 }] };
  const aaaa = { status: 0, records: [] };
  assert.equal(assertCompleteDnsResolution("btc-ir.pecpool.com", a, aaaa).length, 1);
});

test("infrastructure snapshots detect DNS and routing changes without miner attribution", () => {
  const first = buildInfrastructureSnapshot({
    hostname: "btc-ir.pecpool.com",
    provider: "PECPool",
    role: "iran_regional_stratum_pool",
    dns: { A: [{ name: "btc-ir.pecpool.com.", data: "176.65.243.252" }], AAAA: [] },
    publicAddresses: [{ ip: "176.65.243.252", routing: { prefix: "176.65.243.0/24", asns: ["43754"] } }],
  });
  const second = { ...first, addresses: [{ ...first.addresses[0], asns: ["64500"] }] };
  assert.deepEqual(diffInfrastructureSnapshots(null, first)[0].changedFields, ["initial_snapshot"]);
  assert.deepEqual(diffInfrastructureSnapshots(first, second)[0].changedFields, ["addresses"]);
  assert.equal("minerAttribution" in first, false);
});

test("RIPEstat BGP summary preserves observed origins without converting them to miner identity", () => {
  const summary = summarizeBgpStatus({ data: { resource: "176.65.243.252", origins: [{ origin: "43754" }] } });
  assert.equal(summary.resource, "176.65.243.252");
  assert.deepEqual(summary.currentOrigins, ["43754"]);
});
