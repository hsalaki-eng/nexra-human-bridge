import test from "node:test";
import assert from "node:assert/strict";
import { MOTHERDUCK_TABLES } from "../src/motherduck-schema.js";

const byName = new Map(MOTHERDUCK_TABLES.map(([name, select, columns, ddl]) => [name, { select, columns, ddl }]));

test("MotherDuck mirror includes the research and authorized-evidence tables", () => {
  for (const name of [
    "radar_public_infrastructure_observations",
    "radar_public_infrastructure_snapshots",
    "radar_public_infrastructure_events",
    "radar_authorized_telemetry_sources",
    "radar_authorized_locations",
    "radar_authorized_flow_evidence",
  ]) assert.ok(byName.has(name), `missing ${name}`);
  assert.equal(byName.size, MOTHERDUCK_TABLES.length, "table names must be unique");
});

test("authorized flow mirror excludes raw IPs and subscriber/device identifiers", () => {
  const columns = byName.get("radar_authorized_flow_evidence").columns.split(",");
  for (const sensitive of [
    "client_ip", "destination_ip", "flow_id", "subscriber_ref_hash",
    "device_ref_hash", "location_ref", "authorization_reference", "evidence_metadata",
  ]) assert.ok(!columns.includes(sensitive), `sensitive field mirrored: ${sensitive}`);
});

test("authorized location mirror excludes precise coordinates and reference keys", () => {
  const columns = byName.get("radar_authorized_locations").columns.split(",");
  for (const sensitive of ["location_ref", "latitude", "longitude", "authorization_reference"]) {
    assert.ok(!columns.includes(sensitive), `sensitive field mirrored: ${sensitive}`);
  }
});

test("telemetry source mirror excludes ingest token hashes and authorization references", () => {
  const columns = byName.get("radar_authorized_telemetry_sources").columns.split(",");
  for (const sensitive of ["ingest_token_hash", "authorization_reference", "metadata"]) {
    assert.ok(!columns.includes(sensitive), `sensitive field mirrored: ${sensitive}`);
  }
});

test("public infrastructure INET addresses are converted to portable text", () => {
  assert.match(byName.get("radar_public_infrastructure_observations").select, /ip::text AS ip/);
  assert.ok(byName.get("radar_public_infrastructure_observations").columns.split(",").includes("ip"));
});
