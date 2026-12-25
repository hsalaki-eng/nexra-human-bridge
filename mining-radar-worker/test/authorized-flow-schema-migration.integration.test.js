import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
test("existing flow evidence schema migrates to allow owner-router lease attribution only", {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  const { default: pg } = await import("pg");
  const { Pool } = pg;
  const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
  const migration = source.match(/DO \$nexra\$[\s\S]*?\$nexra\$;/)?.[0];
  const scopeMigration = source.match(/DO \$nexra_scope\$[\s\S]*?\$nexra_scope\$;/)?.[0];
  assert.ok(scopeMigration, "idempotent geographic-scope migration block must exist");
  assert.ok(migration, "idempotent local-attribution migration block must exist");

  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TEMP TABLE radar_authorized_flow_evidence (
        classification TEXT NOT NULL,
        mapping_verified BOOLEAN NOT NULL DEFAULT FALSE,
        subscriber_ref_hash TEXT,
        device_ref_hash TEXT,
        location_ref TEXT,
        evidence_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        CHECK (classification <> 'verified_local_miner' OR
          (mapping_verified AND subscriber_ref_hash IS NOT NULL AND
           device_ref_hash IS NOT NULL AND location_ref IS NOT NULL))
      )
    `);

    await client.query(migration);
    await client.query(migration);

    await client.query(`
      CREATE TEMP TABLE radar_authorized_locations (
        county TEXT NOT NULL CONSTRAINT radar_authorized_locations_county_check
          CHECK (county IN ('ورامین','پاکدشت','پیشوا','قرچک','دماوند','فیروزکوه'))
      )
    `);
    await client.query(scopeMigration);
    await client.query(scopeMigration);
    await client.query(`
      INSERT INTO radar_authorized_locations(county) VALUES ('پردیس')
    `);
    await assert.rejects(
      () => client.query(`INSERT INTO radar_authorized_locations(county) VALUES ('تهران')`),
      /check constraint/i,
    );

    const constraints = await client.query(`
      SELECT conname, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
       WHERE conrelid = 'radar_authorized_flow_evidence'::regclass
         AND contype = 'c'
    `);
    assert.equal(
      constraints.rows.some((row) => row.conname === "radar_authorized_flow_evidence_local_attribution_check"),
      true,
    );
    assert.equal(
      constraints.rows.some((row) => row.definition.includes("subscriber_ref_hash IS NOT NULL") &&
        !row.definition.includes("localNetworkMappingMethod")),
      false,
      "legacy ISP-only local-attribution constraint must be removed",
    );

    await client.query(`
      INSERT INTO radar_authorized_flow_evidence
        (classification, mapping_verified, subscriber_ref_hash, device_ref_hash, location_ref, evidence_metadata)
      VALUES
        ('verified_local_miner', TRUE, NULL, 'lan-lease-hash', 'site-varamin-01',
         '{"localNetworkMappingMethod":"dhcp_lease"}'::jsonb)
    `);

    await assert.rejects(
      () => client.query(`
        INSERT INTO radar_authorized_flow_evidence
          (classification, mapping_verified, subscriber_ref_hash, device_ref_hash, location_ref, evidence_metadata)
        VALUES
          ('verified_local_miner', TRUE, NULL, 'lan-lease-hash', 'site-varamin-01',
           '{"localNetworkMappingMethod":"unknown"}'::jsonb)
      `),
      /check constraint/i,
    );

    await assert.rejects(
      () => client.query(`
        INSERT INTO radar_authorized_flow_evidence
          (classification, mapping_verified, subscriber_ref_hash, device_ref_hash, location_ref, evidence_metadata)
        VALUES
          ('verified_local_miner', TRUE, NULL, 'lan-lease-hash', 'site-varamin-01', '{}'::jsonb)
      `),
      /check constraint/i,
    );

    await client.query(`
      INSERT INTO radar_authorized_flow_evidence
        (classification, mapping_verified, subscriber_ref_hash, device_ref_hash, location_ref, evidence_metadata)
      VALUES
        ('verified_local_miner', TRUE, 'subscriber-hash', 'device-hash', 'site-varamin-01', '{}'::jsonb)
    `);
  } finally {
    client.release();
    await pool.end();
  }
});
