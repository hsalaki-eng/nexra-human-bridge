import test from "node:test";
import assert from "node:assert/strict";
import {
  isPrivateMinerAddress,
  parseCgminerResponse,
  buildCgminerObservation,
  loadAgentConfig,
  requestCgminer,
} from "../agent/nexra-cgminer-agent.js";

const sample = (key, value) => ({
  STATUS: [{ STATUS: "S", When: 1, Code: 0 }],
  [key]: [value],
  id: 1,
});

test("agent accepts only local/private IPv4 miner endpoints", () => {
  assert.equal(isPrivateMinerAddress("127.0.0.1"), true);
  assert.equal(isPrivateMinerAddress("192.168.1.50"), true);
  assert.equal(isPrivateMinerAddress("10.2.3.4"), true);
  assert.equal(isPrivateMinerAddress("172.16.0.1"), true);
  assert.equal(isPrivateMinerAddress("172.32.0.1"), false);
  assert.equal(isPrivateMinerAddress("8.8.8.8"), false);
  assert.equal(isPrivateMinerAddress("miner.example.com"), false);
});

test("agent parses successful read-only CGMiner JSON and rejects non-JSON", () => {
  const value = sample("SUMMARY", { "GHS av": "126000", Accepted: "12", Rejected: "2" });
  assert.deepEqual(parseCgminerResponse(JSON.stringify(value)), value);
  assert.throws(() => parseCgminerResponse("STATUS=S|SUMMARY=..."), /valid JSON/);
  assert.throws(() => parseCgminerResponse(JSON.stringify({ SUMMARY: [] })), /response shape/);
});

test("observation converts GHS to TH/s, computes share deltas and strips network identity", () => {
  const built = buildCgminerObservation({
    summaryResponse: sample("SUMMARY", {
      "GHS av": "126000", Accepted: "12", Rejected: "2",
      Elapsed: "3600", Temperature: "70", "Fan Speed": "6000",
    }),
    statsResponse: sample("STATS", {
      chain_acn1: "110", chain_acn2: "110",
      temp1: "70", temp2: "72", fan1: "6000", fan2: "5900",
    }),
    versionResponse: sample("VERSION", { Miner: "BMminer test-firmware" }),
    config: {
      manufacturer: "Bitmain", model: "Antminer S19", assetToken: "asset_token_abcdefghijklmnop",
      consentReceiptId: "consent-receipt-2026", consentValidFrom: "2026-01-01T00:00:00Z",
      consentValidUntil: "2027-01-01T00:00:00Z", location: { status: "unknown", method: "none" },
    },
    previousCounters: { accepted: 10, rejected: 1 },
    now: Date.parse("2026-12-16T04:00:00Z"),
  });
  const o = built.observation;
  assert.equal(o.metrics.hashrateThS, 126);
  assert.equal(o.metrics.acceptedSharesDelta, 2);
  assert.equal(o.metrics.rejectedSharesDelta, 1);
  assert.equal(o.hashboards.length, 2);
  assert.equal(o.asic.countTotal, 220);
  assert.equal(o.asic.chipFamily, "unknown");
  assert.equal(o.asic.source, "device_api");
  assert.equal(o.classification, undefined);
  assert.deepEqual(o.location, { status: "unknown", method: "none" });
  const serialized = JSON.stringify(o).toLowerCase();
  assert.equal(serialized.includes("192.168."), false);
  assert.equal(serialized.includes("macaddress"), false);
  assert.equal(serialized.includes("serialnumber"), false);
});

test("agent configuration requires HTTPS, private endpoint and explicit consent", () => {
  const base = {
    NEXRA_MINER_HOST: "192.168.1.50",
    NEXRA_GATEWAY_URL: "https://nexra-authorized-telemetry-gateway-production.up.railway.app",
    NEXRA_SOURCE_ID: "owner-device-source",
    NEXRA_INGEST_TOKEN: "local-secret-token",
    NEXRA_ASSET_TOKEN: "asset_token_abcdefghijklmnop",
    NEXRA_DEVICE_MANUFACTURER: "Bitmain",
    NEXRA_DEVICE_MODEL: "Antminer S19",
    NEXRA_CONSENT_RECEIPT_ID: "consent-receipt-2026",
    NEXRA_CONSENT_VALID_FROM: "2026-01-01T00:00:00Z",
    NEXRA_CONSENT_VALID_UNTIL: "2027-01-01T00:00:00Z",
  };
  assert.equal(loadAgentConfig(base).location.status, "unknown");
  assert.throws(() => loadAgentConfig({ ...base, NEXRA_MINER_HOST: "8.8.8.8" }), /private\/local/);
  assert.throws(() => loadAgentConfig({ ...base, NEXRA_GATEWAY_URL: "http://example.test" }), /HTTPS/);
  assert.throws(() => loadAgentConfig({ ...base, NEXRA_SITE_TOKEN: "site_token_abcdefghijkl", NEXRA_LOCATION_EVIDENCE_METHOD: "" }), /evidence method/);
  assert.equal(loadAgentConfig({ ...base, NEXRA_SITE_TOKEN: "site_token_abcdefghijkl", NEXRA_LOCATION_EVIDENCE_METHOD: "authorized_site_inventory" }).location.status, "coarse_verified");
});

test("agent refuses non-read-only commands before opening a socket", async () => {
  await assert.rejects(requestCgminer("127.0.0.1", 4028, "restart"), /read-only/);
});
