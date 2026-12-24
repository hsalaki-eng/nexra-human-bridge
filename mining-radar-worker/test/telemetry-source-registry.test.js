import test from "node:test";
import assert from "node:assert/strict";
import {
  activateTelemetrySource,
  disableTelemetrySource,
  listTelemetrySources,
  registerTelemetrySource,
  verifyTelemetrySourceAuthorization,
} from "../src/telemetry-source-registry.js";

const input = {
  sourceId: "varamin-owner-01",
  sourceType: "endpoint_agent",
  operatorLabel: "Owner-consented ASIC pilot",
  authorizationReference: "owner-consent-receipt-2026-001",
};

test("registration creates a disabled and unverified source and returns a one-time token", async () => {
  let saved;
  const client = { async query(sql, params) {
    saved = { sql, params };
    return { rows: [{ source_id: params[0], source_type: params[1], authorization_verified: false, enabled: false }] };
  }};
  const result = await registerTelemetrySource(client, input, { tokenFactory: () => "A".repeat(48) });
  assert.equal(result.source.enabled, false);
  assert.equal(result.source.authorization_verified, false);
  assert.equal(result.tokenShownOnce, true);
  assert.equal(result.ingestToken, "nexra_ingest_" + "A".repeat(48));
  assert.match(saved.params[4], /^[a-f0-9]{64}$/);
  assert.notEqual(saved.params[4], result.ingestToken);
  assert.match(saved.sql, /FALSE,FALSE/);
});

test("registration rejects unsafe identifiers and unsupported source types", async () => {
  const client = { async query() { throw new Error("must not query"); } };
  await assert.rejects(() => registerTelemetrySource(client, { ...input, sourceId: "x;drop table" }), /sourceId/);
  await assert.rejects(() => registerTelemetrySource(client, { ...input, sourceType: "public_scan" }), /Unsupported/);
});

test("authorization review requires an exact reference and leaves the source disabled", async () => {
  let params;
  const client = { async query(_sql, values) {
    params = values;
    return { rows: values[1] === input.authorizationReference
      ? [{ source_id: values[0], authorization_verified: true, enabled: false }]
      : [] };
  }};
  const result = await verifyTelemetrySourceAuthorization(client, {
    sourceId: input.sourceId, authorizationReference: input.authorizationReference,
    reviewer: "NEXRA operator", reviewNote: "Written owner consent reviewed and scope recorded.",
  });
  assert.equal(result.authorization_verified, true);
  assert.equal(result.enabled, false);
  assert.equal(params[1], input.authorizationReference);
  await assert.rejects(() => verifyTelemetrySourceAuthorization(client, {
    sourceId: input.sourceId, authorizationReference: "wrong", reviewer: "NEXRA operator",
    reviewNote: "Written owner consent reviewed and scope recorded.",
  }), /reference mismatch/);
});

test("activation requires authorization verification and a stored token", async () => {
  const client = { async query(sql) {
    assert.match(sql, /authorization_verified = TRUE/);
    assert.match(sql, /ingest_token_hash IS NOT NULL/);
    return { rows: [{ source_id: input.sourceId, authorization_verified: true, enabled: true }] };
  }};
  assert.equal((await activateTelemetrySource(client, { sourceId: input.sourceId })).enabled, true);
});

test("disable can revoke the token hash immediately", async () => {
  let params;
  const client = { async query(_sql, values) {
    params = values;
    return { rows: [{ source_id: values[0], enabled: false }] };
  }};
  const result = await disableTelemetrySource(client, input.sourceId, { revokeToken: true });
  assert.equal(result.enabled, false);
  assert.equal(params[1], true);
});

test("source listing never selects the ingest token hash", async () => {
  let sql;
  const client = { async query(query) { sql = query; return { rows: [] }; } };
  await listTelemetrySources(client);
  assert.doesNotMatch(sql, /ingest_token_hash/);
});
