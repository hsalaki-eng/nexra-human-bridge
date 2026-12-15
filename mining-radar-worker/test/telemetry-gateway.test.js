import test from "node:test";
import assert from "node:assert/strict";
import { hashIngestToken, tokenMatches } from "../src/telemetry-gateway.js";

test("ingest tokens are stored as SHA-256 hashes and compared safely", () => {
  const token = "nexra-test-token-never-use-in-production";
  const hash = hashIngestToken(token);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.equal(tokenMatches(token, hash), true);
  assert.equal(tokenMatches("wrong-token", hash), false);
  assert.equal(tokenMatches("", hash), false);
  assert.equal(tokenMatches(token, null), false);
});
