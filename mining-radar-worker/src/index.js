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
    CREATE TABLE IF NOT EXISTS radar_geographic_scope (
      scope_id TEXT NOT NULL, province TEXT NOT NULL, county TEXT NOT NULL, locality TEXT NOT NULL,
      locality_type TEXT NOT NULL CHECK (locality_type IN ('county','city','all_villages')),
      boundary_status TEXT NOT NULL, metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (scope_id, county, locality)
    );
    CREATE TABLE IF NOT EXISTS radar_admin_divisions (
      source_year INTEGER NOT NULL, source_id BIGINT NOT NULL, parent_source_id BIGINT,
      province TEXT NOT NULL, county TEXT NOT NULL, locality TEXT NOT NULL, code TEXT NOT NULL,
      division_type INTEGER NOT NULL CHECK (division_type BETWEEN 2 AND 7),
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (source_year, source_id)
    );
    CREATE INDEX IF NOT EXISTS radar_admin_divisions_county_type_idx
      ON radar_admin_divisions(county, division_type);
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

  // Keep county and same-named county-seat city rows distinct.
  await client.query(
    `DELETE FROM radar_geographic_scope
      WHERE scope_id = $1 AND locality_type = 'county'
        AND locality = county`,
    [GEOGRAPHIC_SCOPE.id]
  );

  // Persist the configured counties, towns, and village-coverage targets.
  for (const county of GEOGRAPHIC_SCOPE.counties) {
    await client.query(
      `INSERT INTO radar_geographic_scope
        (scope_id, province, county, locality, locality_type, boundary_status, metadata)
       VALUES ($1,$2,$3,$4,'county','configured_admin_scope',$5::jsonb)
       ON CONFLICT (scope_id, county, locality) DO UPDATE SET
         province=EXCLUDED.province, locality_type=EXCLUDED.locality_type,
         boundary_status=EXCLUDED.boundary_status,
         metadata=EXCLUDED.metadata, updated_at=NOW()`,
      [GEOGRAPHIC_SCOPE.id, GEOGRAPHIC_SCOPE.province, county.name, `شهرستان ${county.name}`,
       JSON.stringify({ scopeLabel: GEOGRAPHIC_SCOPE.label })]
    );
    for (const town of county.towns) {
      await client.query(
        `INSERT INTO radar_geographic_scope
          (scope_id, province, county, locality, locality_type, boundary_status, metadata)
         VALUES ($1,$2,$3,$4,'city','configured_city_list',$5::jsonb)
         ON CONFLICT (scope_id, county, locality) DO UPDATE SET
           province=EXCLUDED.province, boundary_status=EXCLUDED.boundary_status,
           metadata=EXCLUDED.metadata, updated_at=NOW()`,
        [GEOGRAPHIC_SCOPE.id, GEOGRAPHIC_SCOPE.province, county.name, town,
         JSON.stringify({ scopeLabel: GEOGRAPHIC_SCOPE.label })]
      );
    }
    await client.query(
      `INSERT INTO radar_geographic_scope
        (scope_id, province, county, locality, locality_type, boundary_status, metadata)
       VALUES ($1,$2,$3,$4,'all_villages',$5,$6::jsonb)
       ON CONFLICT (scope_id, county, locality) DO UPDATE SET
         province=EXCLUDED.province, boundary_status=EXCLUDED.boundary_status,
         metadata=EXCLUDED.metadata, updated_at=NOW()`,
      [GEOGRAPHIC_SCOPE.id, GEOGRAPHIC_SCOPE.province, county.name, 'تمام روستاها و آبادی‌های تابعه',
       GEOGRAPHIC_SCOPE.villageBoundaryStatus,
       JSON.stringify({ includeAllVillages: true, scopeLabel: GEOGRAPHIC_SCOPE.label })]
    );
  }
  const scopeCounts = await client.query(
    `SELECT locality_type, COUNT(*)::int AS count
       FROM radar_geographic_scope
      WHERE scope_id = $1
      GROUP BY locality_type
      ORDER BY locality_type`,
    [GEOGRAPHIC_SCOPE.id]
  );
  const adminResponse = await fetch("https://raw.githubusercontent.com/hsalaki-eng/nexra-human-bridge/mining-radar-worker/mining-radar-worker/data/admin-divisions-1404.json", {
    headers: { accept: "application/json", "user-agent": "NEXRA-Mining-Radar/0.3" },
  });
  if (!adminResponse.ok) throw new Error(`Administrative dataset HTTP ${adminResponse.status}`);
  const adminData = await adminResponse.json();
  if (adminData.recordCount !== 598 || !Array.isArray(adminData.records) || adminData.records.length !== 598) {
    throw new Error("Administrative dataset failed record-count validation");
  }
  await client.query(
    `INSERT INTO radar_admin_divisions
      (source_year, source_id, parent_source_id, province, county, locality, code, division_type, metadata)
     SELECT 1404, x.id, x."parentId", 'تهران', COALESCE(x.county, x.name), x.name, x.code, x.type,
            jsonb_build_object('dataset','IranCountryDivisions','sourceYear',1404,'license','MIT')
       FROM jsonb_to_recordset($1::jsonb)
         AS x(id BIGINT, "parentId" BIGINT, name TEXT, code TEXT, type INTEGER, county TEXT)
     ON CONFLICT (source_year, source_id) DO UPDATE SET
       parent_source_id=EXCLUDED.parent_source_id, province=EXCLUDED.province,
       county=EXCLUDED.county, locality=EXCLUDED.locality, code=EXCLUDED.code,
       division_type=EXCLUDED.division_type, metadata=EXCLUDED.metadata, updated_at=NOW()`,
    [JSON.stringify(adminData.records)]
  );
  const adminCounts = await client.query(
    `SELECT division_type, COUNT(*)::int AS count
       FROM radar_admin_divisions WHERE source_year=1404
       GROUP BY division_type ORDER BY division_type`
  );
  console.log(JSON.stringify({ geographicScopeRows: scopeCounts.rows, officialAdminDivisionRows: adminCounts.rows, sourceRecordCount: adminData.recordCount }));

}



const GEOGRAPHIC_SCOPE = {
  id: "tehran-east-southeast",
  label: "حوزه شرق و جنوب‌شرق استان تهران",
  province: "تهران",
  counties: [
    { name: "ورامین", towns: ["ورامین", "جوادآباد"] },
    { name: "پاکدشت", towns: ["پاکدشت", "شریف آباد", "فرون‌آباد"] },
    { name: "پیشوا", towns: ["پیشوا", "جلیل‌آباد"] },
    { name: "قرچک", towns: ["قرچک"] },
    { name: "دماوند", towns: ["دماوند", "کیلان", "آبسرد", "رودهن", "آبعلی"] },
    { name: "فیروزکوه", towns: ["فیروزکوه", "ارجمند"] },
  ],
  includeAllVillagesAndRuralSettlements: true,
  villageBoundaryStatus: "pending_official_boundary_dataset",
  note: "Geographic coverage target only. Global/pool observations are not local detections.",
};

const RABID_BASE = "https://pool.rabidmining.com/api/pool";
const MULTICOIN = [
  { slug: "etc", key: "rabid_etc", coin: "Ethereum Classic", ticker: "ETC", algorithm: "Etchash", unit: "H/s" },
  { slug: "bch", key: "rabid_bch", coin: "Bitcoin Cash", ticker: "BCH", algorithm: "SHA-256", unit: "H/s" },
  { slug: "ltc", key: "rabid_ltc", coin: "Litecoin", ticker: "LTC", algorithm: "Scrypt", unit: "H/s", mergedPool: true },
  { slug: "doge", key: "rabid_doge", coin: "Dogecoin", ticker: "DOGE", algorithm: "Scrypt", unit: "H/s", mergedPool: true },
  { slug: "zec", key: "rabid_zec", coin: "Zcash", ticker: "ZEC", algorithm: "Equihash", unit: "Sol/s" },
  { slug: "xmr", key: "rabid_xmr", coin: "Monero", ticker: "XMR", algorithm: "RandomX", unit: "H/s" },
  { slug: "kas", key: "rabid_kas", coin: "Kaspa + ZKas", ticker: "KAS+ZKAS", algorithm: "kHeavyHash", unit: "H/s" },
];

async function fetchRabidSummary(coin) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(RABID_BASE + "/" + coin.slug + "/summary", {
      headers: { accept: "application/json", "user-agent": "NEXRA-Mining-Radar/0.2" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("HTTP " + response.status + " for Rabid " + coin.slug);
    const data = await response.json();
    if (!data || !data.config || !data.pool) throw new Error("Invalid summary payload for " + coin.slug);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function collectMulticoin(client, details) {
  let success = 0;
  let failure = 0;
  for (const coin of MULTICOIN) {
    try {
      const data = await fetchRabidSummary(coin);
      const networkHashrate = Number(data.node && data.node.network_hashrate);
      const networkDifficulty = Number(data.node && data.node.difficulty);
      const poolHashrate = Number(data.pool && data.pool.hashrate);
      const activeMiners = Number(data.pool && data.pool.miners_active);
      const activeWorkers = Number(data.pool && data.pool.workers_active);
      const blocks24h = Number(data.pool && data.pool.blocks_24h);
      const meta = {
        coin: coin.coin,
        ticker: coin.ticker,
        algorithm: coin.algorithm,
        provider: "Rabid Mining public pool API",
        providerCoin: coin.slug,
        poolName: "Rabid Mining",
        mergedMining: Boolean(coin.mergedPool),
        timestamp: data.ts || data.generated_unix || null,
      };
      await client.query(
        "INSERT INTO radar_sources (source_key,source_name,source_url,evidence_scope) VALUES ($1,$2,$3,'Pool-level') ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_url=EXCLUDED.source_url,evidence_scope=EXCLUDED.evidence_scope",
        [coin.key, "Rabid Mining — " + coin.coin, RABID_BASE + "/" + coin.slug + "/summary"]
      );

      if (Number.isFinite(networkHashrate) && networkHashrate > 0) {
        const payload = { meta: { ...meta, scope: "Global", unit: coin.unit }, value: networkHashrate, difficulty: Number.isFinite(networkDifficulty) && networkDifficulty > 0 ? networkDifficulty : null, blockHeight: data.node && data.node.height || null };
        await client.query(
          "INSERT INTO radar_observations(source_key,evidence_scope,metric_key,payload) VALUES ($1,'Global',$2,$3::jsonb)",
          [coin.key, coin.ticker.toLowerCase().replace(/[^a-z0-9]+/g, "_") + "_network_hashrate", JSON.stringify(payload)]
        );
      }

      if (Number.isFinite(poolHashrate) && poolHashrate > 0) {
        const merged = Boolean(coin.mergedPool);
        const poolMeta = merged
          ? { ...meta, coin: "Litecoin + Dogecoin merged-mining pool", ticker: "LTC/DOGE", algorithm: "Scrypt", scope: "Pool-level", unit: "H/s" }
          : { ...meta, scope: "Pool-level", unit: coin.unit };
        // LTC and DOGE share one merged Scrypt pool feed; store its pool hashrate once.
        if (!coin.mergedPool || coin.slug === "ltc") {
          await client.query(
            "INSERT INTO radar_observations(source_key,evidence_scope,metric_key,payload) VALUES ($1,'Pool-level',$2,$3::jsonb)",
            [coin.key, merged ? "ltc_doge_merged_pool_hashrate" : coin.ticker.toLowerCase().replace(/[^a-z0-9]+/g, "_") + "_pool_hashrate", JSON.stringify({ meta: poolMeta, value: poolHashrate, activeMiners: Number.isFinite(activeMiners) ? activeMiners : null, activeWorkers: Number.isFinite(activeWorkers) ? activeWorkers : null, blocks24h: Number.isFinite(blocks24h) ? blocks24h : null, shareOfNetworkPct: Number.isFinite(Number(data.pool && data.pool.share_of_network_pct)) ? Number(data.pool.share_of_network_pct) : null })]
          );
        }
      }

      if ((!Number.isFinite(networkHashrate) || networkHashrate <= 0) && (!Number.isFinite(poolHashrate) || poolHashrate <= 0)) {
        throw new Error("No valid network or pool hashrate in provider response");
      }
      success += 1;
      details.push({ source: coin.key, status: "ok", scope: "Global and/or Pool-level" });
    } catch (error) {
      failure += 1;
      details.push({ source: coin.key, status: "error", error: String(error.message || error).slice(0, 300) });
    }
  }
  return { success, failure };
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

    const multi = await collectMulticoin(client, details);
    success += multi.success;
    failure += multi.failure;

    await client.query(
      "UPDATE radar_collection_runs SET finished_at=NOW(), status=$2, successful_sources=$3, failed_sources=$4, notes=$5::jsonb WHERE id=$1",
      [runId, failure === 0 ? "success" : success > 0 ? "partial" : "failed", success, failure, JSON.stringify({ details, geographic_scope: GEOGRAPHIC_SCOPE, local_detection_count: 0, local_detection_status: "not_established_by_global_or_pool_data" })]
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
