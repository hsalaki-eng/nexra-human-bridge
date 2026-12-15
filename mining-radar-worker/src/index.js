import pg from "pg";

const { Pool } = pg;
const DATABASE_URL = process.env.DATABASE_URL;
const API_BASE = process.env.MEMPOOL_API_BASE || "https://mempool.space/api";
const TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 20000);

if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL; collector will not run without durable storage.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false },
  max: 2,
  connectionTimeoutMillis: 10000,
});

async function fetchJson(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { accept: "application/json", "user-agent": "NEXRA-Mining-Radar/0.1" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${path}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function ensureSchema(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS radar_sources (
      source_key TEXT PRIMARY KEY,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      evidence_scope TEXT NOT NULL CHECK (evidence_scope IN ('Global','Pool-level','City-level','Verified local')),
      enabled BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS radar_collection_runs (
      id BIGSERIAL PRIMARY KEY,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      finished_at TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'running',
      successful_sources INTEGER NOT NULL DEFAULT 0,
      failed_sources INTEGER NOT NULL DEFAULT 0,
      notes JSONB NOT NULL DEFAULT '{}'::jsonb
    );
    CREATE TABLE IF NOT EXISTS radar_observations (
      id BIGSERIAL PRIMARY KEY,
      source_key TEXT NOT NULL REFERENCES radar_sources(source_key),
      observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      evidence_scope TEXT NOT NULL,
      metric_key TEXT NOT NULL,
      payload JSONB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS radar_observations_observed_at_idx ON radar_observations(observed_at DESC);
    CREATE INDEX IF NOT EXISTS radar_observations_source_metric_idx ON radar_observations(source_key, metric_key, observed_at DESC);
  `);
  await client.query(`
    INSERT INTO radar_sources (source_key, source_name, source_url, evidence_scope)
    VALUES
      ('mempool_hashrate_1w','mempool.space — Bitcoin hashrate','https://mempool.space/api/v1/mining/hashrate/1w','Global'),
      ('mempool_pools_24h','mempool.space — Bitcoin mining pools','https://mempool.space/api/v1/mining/pools/24h','Pool-level'),
      ('mempool_difficulty_adjustment','mempool.space — Bitcoin difficulty adjustment','https://mempool.space/api/v1/difficulty-adjustment','Global')
    ON CONFLICT (source_key) DO UPDATE SET
      source_name=EXCLUDED.source_name, source_url=EXCLUDED.source_url, evidence_scope=EXCLUDED.evidence_scope;
  `);
}

async function main() {
  const client = await pool.connect();
  let runId;
  let success = 0;
  let failure = 0;
  const details = [];
  try {
    await ensureSchema(client);
    const started = await client.query(
      "INSERT INTO radar_collection_runs(status) VALUES ('running') RETURNING id"
    );
    runId = started.rows[0].id;

    const sources = [
      { key: "mempool_hashrate_1w", metric: "bitcoin_hashrate_1w", path: "/v1/mining/hashrate/1w", scope: "Global" },
      { key: "mempool_pools_24h", metric: "bitcoin_mining_pools_24h", path: "/v1/mining/pools/24h", scope: "Pool-level" },
      { key: "mempool_difficulty_adjustment", metric: "bitcoin_difficulty_adjustment", path: "/v1/difficulty-adjustment", scope: "Global" },
    ];

    for (const source of sources) {
      try {
        const payload = await fetchJson(source.path);
        await client.query(
          "INSERT INTO radar_observations(source_key,evidence_scope,metric_key,payload) VALUES ($1,$2,$3,$4::jsonb)",
          [source.key, source.scope, source.metric, JSON.stringify(payload)]
        );
        success += 1;
        details.push({ source: source.key, status: "ok" });
      } catch (error) {
        failure += 1;
        details.push({ source: source.key, status: "error", error: String(error.message || error).slice(0, 300) });
      }
    }

    await client.query(
      "UPDATE radar_collection_runs SET finished_at=NOW(), status=$2, successful_sources=$3, failed_sources=$4, notes=$5::jsonb WHERE id=$1",
      [runId, failure === 0 ? "success" : success > 0 ? "partial" : "failed", success, failure, JSON.stringify({ details, geographic_scope: "Global and pool-level only; no verified Varamin miner detections." })]
    );
    console.log(JSON.stringify({ runId, successfulSources: success, failedSources: failure, details }));
    if (success === 0) process.exitCode = 1;
  } catch (error) {
    if (runId) {
      await client.query(
        "UPDATE radar_collection_runs SET finished_at=NOW(), status='failed', notes=$2::jsonb WHERE id=$1",
        [runId, JSON.stringify({ fatal: String(error.message || error) })]
      ).catch(() => {});
    }
    console.error(error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
