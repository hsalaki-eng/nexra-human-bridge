import test from "node:test";
import assert from "node:assert/strict";
import {
  prepareAuthorizedFlowBatch,
  prepareAuthorizedFlowEvidence,
  persistAuthorizedFlowBatch,
} from "../src/authorized-telemetry-ingest.js";

const source = {
  sourceId: "router-east-01",
  sourceType: "ipfix",
  enabled: true,
  authorizationVerified: true,
  authorizationReference: "network-owner-approval-2026-001",
};

const baseFlow = {
  flowId: "flow-001",
  observedStart: "2026-12-15T10:00:00Z",
  observedEnd: "2026-12-15T10:05:00Z",
  clientIp: "10.10.1.25",
  destinationIp: "198.51.100.10",
  destinationPort: 3333,
  transport: "tcp",
  protocolSignature: "stratum_v1_handshake",
  protocolSequenceVerified: true,
  classifierConfidence: 0.98,
  repeatedSessionCount: 4,
  knownPoolDestination: true,
  acceptedShareCount: 3,
  classifierName: "stratum-flow-classifier",
  classifierVersion: "1.0.0",
};

test("unapproved or disabled telemetry sources are rejected", () => {
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, authorizationVerified: false }, baseFlow), /authorization-verified/);
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, enabled: false }, baseFlow), /authorization-verified/);
  assert.throws(() => prepareAuthorizedFlowEvidence({ ...source, authorizationReference: "" }, baseFlow), /authorization reference/);
});

test("port-only or weak flow metadata cannot create a miner candidate", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    protocolSignature: null,
    protocolSequenceVerified: false,
    classifierConfidence: 0.4,
    acceptedShareCount: 0,
    repeatedSessionCount: 1,
  });
  assert.equal(result.classification, "not_established");
  assert.equal(result.score, 10);
});

test("repeated verified Stratum evidence creates a candidate, not an automatic location", () => {
  const result = prepareAuthorizedFlowEvidence(source, baseFlow);
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.mappingVerified, false);
  assert.equal(result.locationRef, null);
  assert.equal(result.clientIp, "10.10.1.25");
});

test("verified local classification requires time-aligned subscriber, device and endpoint evidence", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    subscriberMapping: {
      verified: true,
      referenceHash: "sub_hash_01",
      validFrom: "2026-12-15T09:00:00Z",
      validTo: "2026-12-15T11:00:00Z",
    },
    deviceMapping: {
      verified: true,
      referenceHash: "device_hash_01",
      locationRef: "site-varamin-01",
      authorizationReference: "SITE-APPROVAL-01",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
    endpointEvidence: { verified: true, reference: "endpoint-attestation-01" },
  });
  assert.equal(result.classification, "verified_local_miner");
  assert.equal(result.mappingVerified, true);
  assert.equal(result.locationRef, "site-varamin-01");
});

test("subscriber/device mappings without a verified location reference cannot become local", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    subscriberMapping: {
      verified: true, referenceHash: "sub_hash",
      validFrom: "2026-12-15T09:00:00Z", validTo: "2026-12-15T11:00:00Z",
    },
    deviceMapping: {
      verified: true, referenceHash: "device_hash",
      validFrom: "2026-12-15T09:00:00Z", validTo: "2026-12-15T11:00:00Z",
    },
    endpointEvidence: { verified: true, reference: "endpoint-attestation" },
  });
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.locationRef, null);
});

test("time-misaligned mappings do not verify a local miner", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    subscriberMapping: { verified: true, referenceHash: "sub_hash", validFrom: "2026-12-15T11:00:00Z" },
    deviceMapping: { verified: true, referenceHash: "device_hash", validFrom: "2026-12-15T11:00:00Z" },
    endpointEvidence: { verified: true, reference: "endpoint-attestation" },
  });
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.locationRef, null);
});

test("pool/proxy infrastructure is excluded and invalid addresses are rejected", () => {
  const excluded = prepareAuthorizedFlowEvidence(source, { ...baseFlow, clientRole: "pool_or_proxy_endpoint" });
  assert.equal(excluded.classification, "excluded_infrastructure");
  assert.throws(() => prepareAuthorizedFlowEvidence(source, { ...baseFlow, clientIp: "not-an-ip" }), /valid IP addresses/);
});

test("malformed repeated-session counts and out-of-range ports are rejected", () => {
  assert.throws(() => prepareAuthorizedFlowEvidence(source, { ...baseFlow, repeatedSessionCount: -1 }), /non-negative integer/);
  assert.throws(() => prepareAuthorizedFlowEvidence(source, { ...baseFlow, destinationPort: 70000 }), /between 1 and 65535/);
});

test("batch preparation enforces a bounded array", () => {
  assert.equal(prepareAuthorizedFlowBatch(source, [baseFlow]).length, 1);
  assert.throws(() => prepareAuthorizedFlowBatch(source, "not-an-array"), /array/);
});


test("persistence requires a matching registered authorization and stores normalized metadata only", async () => {
  const calls = [];
  const client = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.includes("SELECT source_type")) {
        return { rows: [{
          source_type: "ipfix",
          authorization_reference: source.authorizationReference,
          authorization_verified: true,
          enabled: true,
        }] };
      }
      return { rowCount: 1, rows: [{ id: 1 }] };
    },
  };
  const result = await persistAuthorizedFlowBatch(client, source, [baseFlow]);
  assert.equal(result.inserted, 1);
  assert.equal(result.minerCandidates, 1);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].sql.includes("packet_payload"), false);
  assert.equal(calls[1].params.length, 21);
});

test("verified-local persistence requires a registered authorized in-scope location", async () => {
  const localFlow = {
    ...baseFlow,
    subscriberMapping: {
      verified: true, referenceHash: "sub_hash",
      validFrom: "2026-12-15T09:00:00Z", validTo: "2026-12-15T11:00:00Z",
    },
    deviceMapping: {
      verified: true, referenceHash: "device_hash", locationRef: "site-varamin-01",
      authorizationReference: "SITE-APPROVAL-01",
      validFrom: "2026-12-15T09:00:00Z", validTo: "2026-12-15T11:00:00Z",
    },
    endpointEvidence: { verified: true, reference: "endpoint-attestation" },
  };
  const makeClient = (locationRows) => ({
    async query(sql) {
      if (sql.includes("SELECT source_type")) return { rows: [{
        source_type: "ipfix", authorization_reference: source.authorizationReference,
        authorization_verified: true, enabled: true,
      }] };
      if (sql.includes("SELECT location_ref")) return { rows: locationRows };
      return { rowCount: 1, rows: [{ id: 1 }] };
    },
  });
  const result = await persistAuthorizedFlowBatch(makeClient([{ location_ref: "site-varamin-01" }]), source, [localFlow]);
  assert.equal(result.verifiedLocalMiners, 1);
  await assert.rejects(
    () => persistAuthorizedFlowBatch(makeClient([]), source, [localFlow]),
    /registered, authorized in-scope location/,
  );
});

test("persistence refuses unregistered telemetry sources", async () => {
  const client = { async query() { return { rows: [] }; } };
  await assert.rejects(
    () => persistAuthorizedFlowBatch(client, source, [baseFlow]),
    /not registered with matching verified authorization/,
  );
});


test("owner-operated router DHCP lease can verify local attribution without ISP or CGNAT mapping", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    localNetworkMapping: {
      verified: true,
      method: "dhcp_lease",
      referenceHash: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      locationRef: "site-varamin-01",
      authorizationReference: "SITE-APPROVAL-01",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
  });
  assert.equal(result.classification, "verified_local_miner");
  assert.equal(result.mappingVerified, true);
  assert.equal(result.locationRef, "site-varamin-01");
  assert.equal(result.subscriberRefHash, null);
  assert.equal(result.deviceRefHash, "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
  assert.equal(result.evidenceMetadata.localNetworkMappingMethod, "dhcp_lease");
});

test("local router mapping alone cannot verify a miner without repeated protocol and accepted-share evidence", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    acceptedShareCount: 0,
    protocolSignature: null,
    protocolSequenceVerified: false,
    classifierConfidence: 0.4,
    repeatedSessionCount: 1,
    localNetworkMapping: {
      verified: true,
      method: "dhcp_lease",
      referenceHash: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      locationRef: "site-varamin-01",
      authorizationReference: "SITE-APPROVAL-01",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
  });
  assert.equal(result.classification, "not_established");
  assert.equal(result.locationRef, null);
});

test("owner-router verified local persistence checks the registered in-scope site", async () => {
  const localFlow = {
    ...baseFlow,
    localNetworkMapping: {
      verified: true,
      method: "router_arp",
      referenceHash: "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      locationRef: "site-varamin-02",
      authorizationReference: "SITE-APPROVAL-02",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
  };
  const makeClient = (locationRows) => ({
    async query(sql) {
      if (sql.includes("SELECT source_type")) return { rows: [{
        source_type: "ipfix",
        authorization_reference: source.authorizationReference,
        authorization_verified: true,
        enabled: true,
      }] };
      if (sql.includes("SELECT location_ref")) return { rows: locationRows };
      return { rowCount: 1, rows: [{ id: 1 }] };
    },
  });
  const result = await persistAuthorizedFlowBatch(
    makeClient([{ location_ref: "site-varamin-02" }]), source, [localFlow],
  );
  assert.equal(result.verifiedLocalMiners, 1);
  await assert.rejects(
    () => persistAuthorizedFlowBatch(makeClient([]), source, [localFlow]),
    /registered, authorized in-scope location/,
  );
});


test("raw LAN identifiers cannot be used as local mapping references", () => {
  const result = prepareAuthorizedFlowEvidence(source, {
    ...baseFlow,
    localNetworkMapping: {
      verified: true,
      method: "dhcp_lease",
      referenceHash: "raw-mac-address-not-a-hash",
      locationRef: "site-varamin-01",
      authorizationReference: "SITE-APPROVAL-01",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
  });
  assert.equal(result.classification, "miner_candidate");
  assert.equal(result.mappingVerified, false);
  assert.equal(result.locationRef, null);
  assert.equal(result.deviceRefHash, null);
});


test("Pardis is accepted as an authorized local attribution county", async () => {
  const localFlow = {
    ...baseFlow,
    localNetworkMapping: {
      verified: true,
      method: "dhcp_lease",
      referenceHash: "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
      locationRef: "site-pardis-01",
      authorizationReference: "SITE-APPROVAL-PARDIS",
      validFrom: "2026-12-15T09:30:00Z",
      validTo: "2026-12-15T10:30:00Z",
    },
  };
  let allowedCounties = [];
  const client = {
    async query(sql, params) {
      if (sql.includes("SELECT source_type")) return { rows: [{
        source_type: "ipfix",
        authorization_reference: source.authorizationReference,
        authorization_verified: true,
        enabled: true,
      }] };
      if (sql.includes("SELECT location_ref")) {
        allowedCounties = params[1];
        return { rows: [{ location_ref: "site-pardis-01" }] };
      }
      return { rowCount: 1, rows: [{ id: 1 }] };
    },
  };
  const result = await persistAuthorizedFlowBatch(client, source, [localFlow]);
  assert.equal(result.verifiedLocalMiners, 1);
  assert.equal(allowedCounties.includes("پردیس"), true);
});
