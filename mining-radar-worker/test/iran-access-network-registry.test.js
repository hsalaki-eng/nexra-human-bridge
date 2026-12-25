import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const registryUrl = new URL("../data/iran-access-network-registry.json", import.meta.url);

test("Iran access-network registry is structurally valid and guarded", async () => {
  const registry = JSON.parse(await readFile(registryUrl, "utf8"));
  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.country, "IR");
  assert.ok(Array.isArray(registry.networks) && registry.networks.length >= 5);
  assert.equal(registry.guardrails.asnOrPrefixIsNotMinerEvidence, true);
  assert.equal(registry.guardrails.geoipIsNotSubscriberLocation, true);
  assert.equal(registry.guardrails.publicIpMayBeSharedByCgnat, true);
  assert.equal(registry.guardrails.noThirdPartyScanning, true);
  assert.equal(registry.guardrails.verifiedLocalMinerRequiresAuthorizedTimeAlignedSubscriberAndDeviceMapping, true);

  const asns = registry.networks.map((network) => network.asn);
  assert.ok(asns.every((asn) => Number.isInteger(asn) && asn > 0 && asn <= 4294967295));
  assert.equal(new Set(asns).size, asns.length, "ASN entries must be unique");

  const byAsn = new Map(registry.networks.map((network) => [network.asn, network]));
  assert.equal(byAsn.get(197207)?.networkRole, "mobile_access_operator");
  assert.equal(byAsn.get(44244)?.networkRole, "mobile_access_operator");
  assert.equal(byAsn.get(58224)?.networkRole, "fixed_access_operator");

  assert.ok(registry.requiredAuthorizedEvidence.includes("NAT/CGNAT translation logs with timestamp and source-port mapping"));
  assert.ok(registry.requiredAuthorizedEvidence.includes("DHCP/RADIUS session mapping or equivalent operator-controlled subscriber-session mapping"));
  assert.ok(registry.sources.length >= 3);
  assert.ok(registry.sources.every((source) => /^https:\/\//.test(source.url)));
});
