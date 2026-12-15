import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeBgpStatus,
  summarizeBgpHistory,
  createPublicIntelCache,
  memoizePublicIntelRequest,
} from "../src/public-infrastructure-intel.js";

test("BGP status summary keeps first/last origin and visibility", () => {
  const result = summarizeBgpStatus({
    time: "2026-12-15T08:00:00Z",
    data: {
      resource: "192.99.0.0/16",
      query_time: "2026-12-15T08:00:00Z",
      first_seen: { time: "2013-06-26T16:00:00Z", prefix: "192.99.0.0/16", origin: "16276" },
      last_seen: { time: "2026-12-15T08:00:00Z", prefix: "192.99.0.0/16", origin: "16276" },
      visibility: { v4: { ris_peers_seeing: 323, total_ris_peers: 323 } },
      origins: [{ origin: 16276 }],
    },
  });
  assert.equal(result.firstSeen.originAsn, "16276");
  assert.equal(result.lastSeen.time, "2026-12-15T08:00:00Z");
  assert.equal(result.visibility.ipv4PeersSeeing, 323);
  assert.deepEqual(result.currentOrigins, [16276]);
});

test("BGP history is reduced to bounded origin summaries", () => {
  const result = summarizeBgpHistory({
    data: {
      query_starttime: "2025-12-15T00:00:00Z",
      query_endtime: "2026-12-15T08:00:00Z",
      by_origin: [{
        origin: "16276",
        prefixes: [{
          prefix: "192.99.0.0/16",
          timelines: [
            { starttime: "2025-12-01T00:00:00Z", endtime: "2025-12-10T00:00:00Z", full_peers_seeing: 300 },
            { starttime: "2025-12-11T00:00:00Z", endtime: "2026-12-15T08:00:00Z", full_peers_seeing: 323 },
          ],
        }],
      }],
    },
  });
  assert.equal(result.origins[0].originAsn, "16276");
  assert.equal(result.origins[0].timelineCount, 2);
  assert.equal(result.origins[0].latestPeerVisibility, 323);
  assert.equal(result.queryEnd, "2026-12-15T08:00:00Z");
});

test("empty or unavailable BGP responses remain empty rather than fabricated", () => {
  assert.deepEqual(summarizeBgpStatus(null).currentOrigins, []);
  assert.deepEqual(summarizeBgpHistory({}).origins, []);
});

// Regression coverage for compact BGP metadata persisted by the public-infrastructure collector.


test("public intelligence cache shares in-flight requests for repeated IPs and prefixes", async () => {
  const cache = createPublicIntelCache();
  let calls = 0;
  const loader = async () => {
    calls += 1;
    await Promise.resolve();
    return { result: "cached" };
  };
  const first = memoizePublicIntelRequest(cache.ip, "203.0.113.10", loader);
  const second = memoizePublicIntelRequest(cache.ip, "203.0.113.10", loader);
  assert.strictEqual(first, second);
  assert.deepEqual(await first, { result: "cached" });
  assert.equal(calls, 1);

  const historyLoader = async () => {
    calls += 1;
    return { origin: "AS64500" };
  };
  const historyA = memoizePublicIntelRequest(cache.prefixHistory, "203.0.113.0/24", historyLoader);
  const historyB = memoizePublicIntelRequest(cache.prefixHistory, "203.0.113.0/24", historyLoader);
  assert.strictEqual(historyA, historyB);
  assert.deepEqual(await historyA, { origin: "AS64500" });
  assert.equal(calls, 2);
});
