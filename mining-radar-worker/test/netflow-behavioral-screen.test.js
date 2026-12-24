import test from "node:test";
import assert from "node:assert/strict";
import { screenAuthorizedFlowBehavior } from "../src/netflow-behavioral-screen.js";

const base = Date.parse("2026-12-24T08:00:00Z");
function flow(i, overrides = {}) {
  const start = base + i * 60 * 60 * 1000;
  return {
    clientRefHash: "client-hash-a",
    destinationRefHash: "destination-hash-b",
    sessionRefHash: `session-hash-${i}`,
    destinationPort: 3333,
    transport: "tcp",
    startAt: new Date(start).toISOString(),
    endAt: new Date(start + 8 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

test("fails closed without explicit telemetry authorization", () => {
  const result = screenAuthorizedFlowBehavior({
    flows: Array.from({ length: 5 }, (_, i) => flow(i)),
  });
  assert.equal(result.classification, "not_established");
  assert.equal(result.candidateGroups.length, 0);
});

test("screens four distinct sustained sessions but never claims Stratum verification", () => {
  const result = screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: Array.from({ length: 4 }, (_, i) => flow(i)),
  });
  assert.equal(result.classification, "behavioral_candidates_require_confirmation");
  assert.equal(result.candidateGroupCount, 1);
  assert.equal(result.protocolVerified, false);
  assert.equal(result.miningProtocolSequence, false);
  assert.equal(result.candidateGroups[0].requiresProtocolInspection, true);
  assert.equal(result.candidateGroups[0].triageOnly, true);
});

test("does not count exporter-split records as separate TCP sessions", () => {
  const oneSession = [
    flow(0, { sessionRefHash: "same-session", endAt: new Date(base + 4 * 60 * 1000).toISOString() }),
    flow(0, {
      sessionRefHash: "same-session",
      startAt: new Date(base + 4 * 60 * 1000).toISOString(),
      endAt: new Date(base + 8 * 60 * 1000).toISOString(),
    }),
  ];
  const result = screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [...oneSession, flow(1), flow(2)],
  });
  assert.equal(result.candidateGroupCount, 0);
});

test("merges contiguous exporter records into one sustained session", () => {
  const split = [
    flow(0, { sessionRefHash: "merged", endAt: new Date(base + 4 * 60 * 1000).toISOString() }),
    flow(0, {
      sessionRefHash: "merged",
      startAt: new Date(base + 4 * 60 * 1000).toISOString(),
      endAt: new Date(base + 8 * 60 * 1000).toISOString(),
    }),
  ];
  const result = screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [...split, flow(1), flow(2), flow(3)],
  });
  assert.equal(result.candidateGroupCount, 1);
  assert.equal(result.candidateGroups[0].sessionCount, 4);
});

test("does not promote short or non-TCP flows", () => {
  const short = Array.from({ length: 6 }, (_, i) => flow(i, {
    endAt: new Date(base + i * 60 * 60 * 1000 + 30_000).toISOString(),
  }));
  const udp = Array.from({ length: 6 }, (_, i) => flow(i, { transport: "udp" }));
  const result = screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [...short, ...udp],
  });
  assert.equal(result.candidateGroupCount, 0);
});

test("separates distinct opaque client/destination pairs", () => {
  const flows = Array.from({ length: 3 }, (_, i) => flow(i));
  const other = Array.from({ length: 3 }, (_, i) =>
    flow(i, { clientRefHash: "another-client" })
  );
  const result = screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [...flows, ...other],
  });
  assert.equal(result.candidateGroupCount, 0);
});

test("rejects missing opaque session identity and invalid timestamps", () => {
  assert.throws(() => screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [flow(0, { sessionRefHash: "" })],
  }), /sessionRefHash/);
  assert.throws(() => screenAuthorizedFlowBehavior({
    authorizedTelemetry: true,
    flows: [flow(0, { startAt: "not-a-date" })],
  }), /timestamps/);
});
