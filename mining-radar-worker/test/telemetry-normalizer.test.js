import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTelemetryObservation, normalizeTelemetryBatch } from "../src/telemetry-normalizer.js";

const now = Date.parse("2026-12-18T12:00:00.000Z");
const base = () => ({
  observedAt: "2026-12-18T11:55:00.000Z",
  consent: { basis: "owner_explicit_consent", receiptId: "consent-receipt-2026-001", validFrom: "2026-12-01T00:00:00.000Z", validUntil: "2027-01-01T00:00:00.000Z", revoked: false },
  device: { manufacturer: "Bitmain", model: "Antminer S19 XP", firmware: "Braiins OS", assetToken: "asset_token_abcdefghijklmnop", controllerBoard: "ctrl-v1", hashboardCount: 3, serialNumber: "MUST_NOT_LEAK" },
  asic: { chipFamily: "BM1366", source: "device_api", countTotal: 126 },
  hashboards: [{ chainIndex: 0, pcbFamily: "secret-board-rev", asicCount: 42, uniqueBoardId: "secret" }],
  metrics: { hashrateThS: 141.2, acceptedSharesDelta: 127, rejectedSharesDelta: 9, uptimeSeconds: 10001, temperaturesC: [71, 72, 73], fanRpm: [6123, 6200], powerWatts: 3012, inputVoltageV: 230, inputCurrentA: 13.1, poolAcceptedWorkThsDelta: 12345 },
  location: { status: "unknown", method: "none" },
  rawPacket: { ipAddress: "192.0.2.1", workerName: "do-not-store", password: "secret" }
});

test("strict allowlist drops raw payload, identifiers, per-board detail and pool work", () => {
  const out = normalizeTelemetryObservation(base(), { now });
  assert.equal(out.device.serialNumber, undefined);
  assert.equal(out.rawPacket, undefined);
  assert.deepEqual(out.hashboards, []);
  assert.equal(out.metrics.poolAcceptedWorkThsDelta, null);
  assert.equal(out.metrics.hashrateThS, 140);
  assert.equal(out.metrics.powerWatts, 3000);
  assert.equal(out.metrics.temperaturesC[0], 70);
  assert.equal(out.metrics.fanRpm[0], 6250);
  assert.equal(out.metrics.acceptedSharesDelta, 130);
  assert.equal(out.asic.countTotal, 130);
});

test("expired or revoked consent fails closed", () => {
  const expired = base();
  expired.consent.validUntil = "2026-12-17T00:00:00.000Z";
  assert.throws(() => normalizeTelemetryObservation(expired, { now }), /expired/);
  const revoked = base();
  revoked.consent.revoked = true;
  assert.throws(() => normalizeTelemetryObservation(revoked, { now }), /consent/i);
});

test("location claims require supported evidence and pseudonymous site token", () => {
  const bad = base();
  bad.location = { status: "site_verified", method: "authorized_site_inventory", siteToken: "site_token_abcdefghijkl" };
  assert.throws(() => normalizeTelemetryObservation(bad, { now }), /physical inspection/);
  const good = base();
  good.location = { status: "coarse_verified", method: "authorized_site_inventory", siteToken: "site_token_abcdefghijkl" };
  assert.equal(normalizeTelemetryObservation(good, { now }).location.status, "coarse_verified");
});

test("invalid metrics and malformed batches are rejected", () => {
  const bad = base();
  bad.metrics.powerWatts = -10;
  assert.throws(() => normalizeTelemetryObservation(bad, { now }), /powerWatts/);
  assert.throws(() => normalizeTelemetryBatch([], { now }), /1–100/);
});

test("unknown chip mapping is retained as unknown, not guessed", () => {
  const value = base();
  value.asic.chipFamily = "BM9999";
  assert.equal(normalizeTelemetryObservation(value, { now }).asic.chipFamily, "unknown");
});
