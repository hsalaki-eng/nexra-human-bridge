import test from "node:test";
import assert from "node:assert/strict";
import { isPublicIp } from "../src/public-infrastructure-intel.js";

test("global IPv4 and IPv6 addresses are accepted", () => {
  assert.equal(isPublicIp("1.1.1.1"), true);
  assert.equal(isPublicIp("192.0.1.1"), true);
  assert.equal(isPublicIp("2606:4700:4700::1111"), true);
});

test("documentation, private, loopback and special-use addresses are rejected", () => {
  for (const address of [
    "203.0.113.10", "192.0.2.10", "198.51.100.10", "2001:0db8::1", "2001:0000::1",
    "10.0.0.5", "100.64.0.1", "127.0.0.1",
    "192.168.1.1", "2001:db8::1", "::1",
  ]) assert.equal(isPublicIp(address), false, address);
});
