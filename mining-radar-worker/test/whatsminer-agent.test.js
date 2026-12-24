import test from "node:test";
import assert from "node:assert/strict";
import {
  isPrivateWhatsminerAddress,
  parseWhatsminerFrame,
  encodeWhatsminerRequest,
  buildWhatsminerObservation,
  loadWhatsminerConfig,
  requestWhatsminer,
  collectAndSendWhatsminer,
} from "../agent/nexra-whatsminer-agent.js";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const frame = (value) => {
  const payload = Buffer.from(JSON.stringify(value));
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  return Buffer.concat([header, payload]);
};

test("WhatsMiner agent accepts only private IPv4 endpoints", () => {
  assert.equal(isPrivateWhatsminerAddress("192.168.1.25"), true);
  assert.equal(isPrivateWhatsminerAddress("10.0.0.4"), true);
  assert.equal(isPrivateWhatsminerAddress("172.31.0.1"), true);
  assert.equal(isPrivateWhatsminerAddress("172.32.0.1"), false);
  assert.equal(isPrivateWhatsminerAddress("1.1.1.1"), false);
  assert.equal(isPrivateWhatsminerAddress("miner.local"), false);
});

test("WhatsMiner framing uses four-byte little-endian lengths", () => {
  const request = encodeWhatsminerRequest("get.miner.status", "summary");
  assert.equal(request.readUInt32LE(0), request.length - 4);
  assert.deepEqual(JSON.parse(request.subarray(4).toString()), { cmd: "get.miner.status", param: "summary" });
  const poolsRequest = encodeWhatsminerRequest("get.miner.status", "pools");
  assert.deepEqual(JSON.parse(poolsRequest.subarray(4).toString()), { cmd: "get.miner.status", param: "pools" });
  const response = { code: 0, when: 1, msg: { summary: { "hash-average": 100 } }, desc: "get.miner.status" };
  assert.deepEqual(parseWhatsminerFrame(frame(response), "get.miner.status"), response);
  assert.throws(() => parseWhatsminerFrame(frame({ code: -1, msg: {}, desc: "get.miner.status" }), "get.miner.status"), /failed/);
  assert.throws(() => parseWhatsminerFrame(frame(response), "get.device.info"), /mismatch/);
  assert.throws(() => encodeWhatsminerRequest("set.miner.power", 3500), /read-only/);
});

test("WhatsMiner observation preserves ASIC board fingerprints and measured power without serial or network identity", () => {
  const built = buildWhatsminerObservation({
    minerInfo: {
      working: "true", type: "M50S", "hash-board": "H70", "board-num": "3",
      chipdata0: "H35A07-22020801 BINV01-196803C",
      chipdata1: "H35A07-22020801 BINV01-196803C",
      "miner-sn": "PRIVATE-MINER-SERIAL", pcbsn0: "PRIVATE-PCB-SERIAL",
      ip: "192.168.1.25", mac: "AA:BB:CC:DD:EE:FF",
    },
    systemInfo: { fwversion: "20240722.07.51.REL", "control-board-version": "CB6V10" },
    powerInfo: { pin: 3264, vin: 220.5, iin: 14.8, fanspeed: 6112, temp0: 41.3, sn: "PRIVATE-PSU-SERIAL" },
    pools: [{ id: 1, Accepted: 103, Rejected: 2, "Last Share Time": 1797393590, User: "private-worker-name", URL: "stratum+tcp://private.example:3333" }],
    summary: {
      elapsed: 1074, "hash-average": 101.847, "hash-realtime": 102.072,
      "power-realtime": 3268, "board-temperature": [69.6,70.1,72.3],
      "chip-temp-min": 83.2, "chip-temp-avg": 92.9, "chip-temp-max": 100.3,
      "environment-temperature": 34.8, "fan-speed-in": 4980, "fan-speed-out": 5070,
      "power-on-stats": { "total-pool-ths": 1832965 },
    },
    edevs: [
      { id: 0, slot: 0, "hash-average": 33.972, "effective-chips": 70, "chip-temp-avg": 92.2 },
      { id: 1, slot: 1, "hash-average": 33.743, "effective-chips": 70, "chip-temp-avg": 91.1 },
      { id: 2, slot: 2, "hash-average": 34.356, "effective-chips": 70, "chip-temp-avg": 95.7 },
    ],
    config: {
      assetToken: "asset_token_abcdefghijklmnop",
      consentReceiptId: "consent-receipt-2026",
      consentValidFrom: "2026-01-01T00:00:00Z",
      consentValidUntil: "2027-01-01T00:00:00Z",
      location: { status: "unknown", method: "none" },
    },
    previousCounters: { poolAcceptedWorkThs: 1832960, acceptedSharesByPool: { "1": 100 } },
    now: Date.parse("2026-12-16T04:00:00Z"),
  });
  const o = built.observation;
  assert.equal(o.device.manufacturer, "MicroBT");
  assert.equal(o.device.model, "M50S");
  assert.equal(o.device.controllerBoard, "CB6V10");
  assert.equal(o.device.hashboardCount, 3);
  assert.equal(o.asic.chipFamily, "other");
  assert.equal(o.asic.source, "device_api");
  assert.equal(o.asic.countTotal, 210);
  assert.equal(o.asic.vendorChipDataCode, "196803C");
  assert.equal(o.asic.chipCountSemantics, "effective_chips_reported");
  assert.equal(o.hashboards[0].pcbFamily, "H70");
  assert.equal(o.metrics.hashrateThS, 101.847);
  assert.equal(o.metrics.acceptedSharesDelta, 3);
  assert.equal(o.metrics.poolAcceptedWorkThsDelta, 5);
  assert.deepEqual(built.nextCounters.acceptedSharesByPool, { "1": 103 });
  assert.equal(o.metrics.powerWatts, 3268);
  assert.equal(o.metrics.inputVoltageV, 220.5);
  assert.equal(o.metrics.inputCurrentA, 14.8);
  assert.equal(o.metrics.minerWorkingReported, true);
  const serialized = JSON.stringify(o);
  for (const secret of ["PRIVATE-MINER-SERIAL","PRIVATE-PCB-SERIAL","PRIVATE-PSU-SERIAL","192.168.1.25","AA:BB:CC:DD:EE:FF"]) {
    assert.equal(serialized.includes(secret), false);
  }
  assert.equal(serialized.includes("miner-sn"), false);
  assert.equal(serialized.includes("private-worker-name"), false);
  assert.equal(serialized.includes("private.example"), false);
});

test("WhatsMiner config requires v3 port, HTTPS gateway, valid consent and explicit location evidence", () => {
  const base = {
    NEXRA_MINER_HOST: "192.168.1.25",
    NEXRA_MINER_PORT: "4433",
    NEXRA_GATEWAY_URL: "https://nexra-authorized-telemetry-gateway-production.up.railway.app",
    NEXRA_SOURCE_ID: "owner-whatsminer-source",
    NEXRA_INGEST_TOKEN: "local-secret",
    NEXRA_ASSET_TOKEN: "asset_token_abcdefghijklmnop",
    NEXRA_CONSENT_RECEIPT_ID: "consent-receipt-2026",
    NEXRA_CONSENT_VALID_FROM: "2026-01-01T00:00:00Z",
    NEXRA_CONSENT_VALID_UNTIL: "2027-01-01T00:00:00Z",
  };
  assert.equal(loadWhatsminerConfig(base).location.status, "unknown");
  assert.throws(() => loadWhatsminerConfig({ ...base, NEXRA_MINER_HOST: "8.8.8.8" }), /private\/local/);
  assert.throws(() => loadWhatsminerConfig({ ...base, NEXRA_MINER_PORT: "4028" }), /4433/);
  assert.throws(() => loadWhatsminerConfig({ ...base, NEXRA_GATEWAY_URL: "http://example.test" }), /HTTPS/);
  assert.throws(() => loadWhatsminerConfig({ ...base, NEXRA_SITE_TOKEN: "site_token_abcdefghijkl" }), /evidence method/);
  assert.equal(loadWhatsminerConfig({ ...base, NEXRA_SITE_TOKEN: "site_token_abcdefghijkl", NEXRA_LOCATION_EVIDENCE_METHOD: "authorized_site_inventory" }).location.status, "coarse_verified");
});

test("WhatsMiner agent refuses all write commands before connecting", async () => {
  await assert.rejects(requestWhatsminer("192.168.1.25", 4433, "set.miner.power", 3500), /read-only/);
  await assert.rejects(requestWhatsminer("192.168.1.25", 4028, "get.device.info", "miner"), /4433/);
});

test("WhatsMiner accepted-share counter reset is handled without negative deltas", () => {
  const built = buildWhatsminerObservation({
    minerInfo: { "hash-board": "H70", "board-num": "1" }, systemInfo: {}, powerInfo: {},
    summary: { "hash-average": 100 }, pools: [{ id: 1, Accepted: 2 }], edevs: [],
    config: { assetToken: "asset_token_abcdefghijklmnop", consentReceiptId: "consent-receipt-2026", consentValidFrom: "2026-01-01T00:00:00Z", consentValidUntil: "2027-01-01T00:00:00Z", location: { status: "unknown", method: "none" } },
    previousCounters: { acceptedSharesByPool: { "1": 900 } }, now: Date.parse("2026-12-16T04:00:00Z"),
  });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 0);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "counter_reset");
});


function buildCounterObservation({ pools, previousCounters = {}, poolsAvailable = true }) {
  return buildWhatsminerObservation({
    minerInfo: { "hash-board": "H70", "board-num": "1" },
    systemInfo: {}, powerInfo: {}, summary: { "hash-average": 100 },
    pools, poolsAvailable, edevs: [],
    config: {
      assetToken: "asset_token_abcdefghijklmnop",
      consentReceiptId: "consent-receipt-2026",
      consentValidFrom: "2026-01-01T00:00:00Z",
      consentValidUntil: "2027-01-01T00:00:00Z",
      location: { status: "unknown", method: "none" },
    },
    previousCounters,
    now: Date.parse("2026-12-16T04:00:00Z"),
  });
}

test("first accepted-share observation establishes a baseline and is not activity evidence", () => {
  const built = buildCounterObservation({ pools: [{ id: 1, Accepted: 100 }] });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 0);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "baseline");
  assert.deepEqual(built.nextCounters.acceptedSharesByPool, { "1": 100 });
});

test("accepted-share increments are measured only against a prior stable pool counter", () => {
  const built = buildCounterObservation({
    pools: [{ id: 1, Accepted: 103 }],
    previousCounters: { acceptedSharesByPool: { "1": 100 } },
  });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 3);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "measured_delta");
});

test("empty or unavailable pool data preserves prior counters and marks the metric unavailable", () => {
  const previous = { acceptedSharesByPool: { "1": 900 }, poolAcceptedWorkThs: 123 };
  const built = buildCounterObservation({ pools: [], poolsAvailable: false, previousCounters: previous });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 0);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "unavailable");
  assert.deepEqual(built.nextCounters.acceptedSharesByPool, { "1": 900 });
  assert.equal(built.nextCounters.poolAcceptedWorkThs, 123);
});

test("pool counters without stable IDs are not tracked by array position", () => {
  const built = buildCounterObservation({ pools: [{ Accepted: 50 }] });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 0);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "untrackable_pool_identity");
  assert.deepEqual(built.nextCounters.acceptedSharesByPool, {});
});

test("malformed accepted-share strings are rejected instead of partially parsed", () => {
  const built = buildCounterObservation({ pools: [{ id: 1, Accepted: "12shares" }] });
  assert.equal(built.observation.metrics.acceptedSharesDelta, 0);
  assert.equal(built.observation.metrics.acceptedSharesCounterStatus, "unavailable");
  assert.equal(built.observation.metrics.hashrateThS, 100);
});

test("unsupported pools API does not block independent device telemetry", async () => {
  const dir = await mkdtemp(join(tmpdir(), "nexra-whatsminer-"));
  const statePath = join(dir, "state.json");
  const prior = { source1: { acceptedSharesByPool: { "1": 900 }, poolAcceptedWorkThs: 456 } };
  await writeFile(statePath, JSON.stringify(prior));
  const calls = [];
  const requestImpl = async (_host, _port, command, param) => {
    calls.push([command, param]);
    if (command === "get.miner.status" && param === "pools") throw new Error("unsupported pools API");
    if (command === "get.device.info" && param === "miner") return { msg: { type: "M50S", "hash-board": "H70", "board-num": "1" } };
    if (command === "get.device.info" && param === "system") return { msg: { fwversion: "test" } };
    if (command === "get.device.info" && param === "power") return { msg: {} };
    if (command === "get.miner.status" && param === "summary") return { msg: { summary: { "hash-average": 100 } } };
    if (command === "get.miner.status" && param === "edevs") return { msg: { edevs: [] } };
    throw new Error("unexpected request");
  };
  let sentBody;
  try {
    await collectAndSendWhatsminer({
      host: "192.168.1.25", port: 4433, gatewayUrl: "https://gateway.example",
      ingestToken: "test-token", sourceId: "source1", statePath, intervalSeconds: 300,
    }, {
      requestImpl,
      fetchImpl: async (_url, options) => {
        sentBody = JSON.parse(options.body);
        return { ok: true, json: async () => ({ received: 1 }) };
      },
      now: Date.parse("2026-12-16T04:00:00Z"),
    });
    assert.equal(sentBody.observations[0].metrics.acceptedSharesDelta, 0);
    assert.equal(sentBody.observations[0].metrics.acceptedSharesCounterStatus, "unavailable");
    assert.equal(calls.some(([command, param]) => command === "get.miner.status" && param === "edevs"), true);
    const saved = JSON.parse(await readFile(statePath, "utf8"));
    assert.deepEqual(saved.source1.acceptedSharesByPool, { "1": 900 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
