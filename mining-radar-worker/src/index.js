import pg from "pg";
import { syncMotherDuck } from "./motherduck-sync.js";
import { unzipSync, strFromU8 } from "fflate";
import {
  collectPublicInfrastructureIntel,
  buildInfrastructureSnapshot,
  diffInfrastructureSnapshots,
} from "./public-infrastructure-intel.js";
import { syncPublicHardwareListingLeads } from "./hardware-listing-ingest.js";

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
    CREATE TABLE IF NOT EXISTS radar_public_infrastructure_observations (
      id BIGSERIAL PRIMARY KEY,
      observed_at TIMESTAMPTZ NOT NULL,
      hostname TEXT NOT NULL,
      ip INET,
      record_type TEXT,
      dns_ttl INTEGER,
      provider TEXT,
      service_role TEXT NOT NULL,
      routing_prefix TEXT,
      asns JSONB NOT NULL DEFAULT '[]'::jsonb,
      rdap_metadata JSONB,
      evidence_url TEXT,
      evidence_scope TEXT NOT NULL DEFAULT 'public_pool_infrastructure'
        CHECK (evidence_scope = 'public_pool_infrastructure'),
      miner_attribution TEXT NOT NULL DEFAULT 'not_established'
        CHECK (miner_attribution = 'not_established'),
      raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      address_role TEXT NOT NULL DEFAULT 'pool_endpoint_address_unverified',
      bgp_metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE radar_public_infrastructure_observations
      ADD COLUMN IF NOT EXISTS address_role TEXT NOT NULL DEFAULT 'pool_endpoint_address_unverified';
    ALTER TABLE radar_public_infrastructure_observations
      ADD COLUMN IF NOT EXISTS bgp_metadata JSONB;
    CREATE INDEX IF NOT EXISTS radar_public_infra_observed_idx
      ON radar_public_infrastructure_observations(observed_at DESC);
    CREATE INDEX IF NOT EXISTS radar_public_infra_hostname_idx
      ON radar_public_infrastructure_observations(hostname, observed_at DESC);
    CREATE TABLE IF NOT EXISTS radar_public_infrastructure_snapshots (
      hostname TEXT PRIMARY KEY,
      observed_at TIMESTAMPTZ NOT NULL,
      snapshot_payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS radar_public_infrastructure_events (
      id BIGSERIAL PRIMARY KEY,
      observed_at TIMESTAMPTZ NOT NULL,
      hostname TEXT NOT NULL,
      event_type TEXT NOT NULL,
      changed_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
      previous_snapshot JSONB,
      current_snapshot JSONB NOT NULL,
      evidence_scope TEXT NOT NULL DEFAULT 'public_pool_infrastructure'
        CHECK (evidence_scope = 'public_pool_infrastructure'),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS radar_public_infra_events_time_idx
      ON radar_public_infrastructure_events(observed_at DESC);
    CREATE INDEX IF NOT EXISTS radar_public_infra_events_host_idx
      ON radar_public_infrastructure_events(hostname, observed_at DESC);
    CREATE TABLE IF NOT EXISTS radar_authorized_telemetry_sources (
      source_id TEXT PRIMARY KEY,
      source_type TEXT NOT NULL CHECK (source_type IN
        ('netflow_v5','netflow_v9','ipfix','endpoint_agent','dhcp_radius_nat_mapping')),
      operator_label TEXT NOT NULL,
      authorization_reference TEXT NOT NULL,
      ingest_token_hash TEXT,
      authorization_verified BOOLEAN NOT NULL DEFAULT FALSE,
      enabled BOOLEAN NOT NULL DEFAULT FALSE,
      last_seen_at TIMESTAMPTZ,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (length(trim(authorization_reference)) > 0)
    );
    ALTER TABLE radar_authorized_telemetry_sources
      ADD COLUMN IF NOT EXISTS ingest_token_hash TEXT;
    CREATE TABLE IF NOT EXISTS radar_authorized_locations (
      location_ref TEXT PRIMARY KEY,
      county TEXT NOT NULL CHECK (county IN
        ('ورامین','پاکدشت','پیشوا','قرچک','دماوند','فیروزکوه','پردیس')),
      locality TEXT,
      latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
      longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
      precision TEXT NOT NULL CHECK (precision IN ('site','building','settlement','county')),
      authorization_reference TEXT NOT NULL,
      verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (length(trim(authorization_reference)) > 0)
    );
    DO $nexra_scope$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conrelid = 'radar_authorized_locations'::regclass
           AND conname = 'radar_authorized_locations_county_scope_v2_check'
      ) THEN
        ALTER TABLE radar_authorized_locations
          DROP CONSTRAINT IF EXISTS radar_authorized_locations_county_check;
        ALTER TABLE radar_authorized_locations
          ADD CONSTRAINT radar_authorized_locations_county_scope_v2_check
          CHECK (county IN ('ورامین','پاکدشت','پیشوا','قرچک','دماوند','فیروزکوه','پردیس'));
      END IF;
    END
    $nexra_scope$;
    CREATE INDEX IF NOT EXISTS radar_authorized_locations_county_idx
      ON radar_authorized_locations(county, verified);
    CREATE TABLE IF NOT EXISTS radar_authorized_flow_evidence (
      id BIGSERIAL PRIMARY KEY,
      source_id TEXT NOT NULL REFERENCES radar_authorized_telemetry_sources(source_id),
      flow_id TEXT NOT NULL,
      observed_start_at TIMESTAMPTZ NOT NULL,
      observed_end_at TIMESTAMPTZ NOT NULL,
      client_ip INET NOT NULL,
      destination_ip INET NOT NULL,
      destination_port INTEGER CHECK (destination_port BETWEEN 1 AND 65535),
      transport TEXT NOT NULL CHECK (transport IN ('tcp','udp')),
      protocol_signature TEXT,
      classifier_confidence NUMERIC(4,3) NOT NULL DEFAULT 0
        CHECK (classifier_confidence BETWEEN 0 AND 1),
      repeated_session_count INTEGER NOT NULL DEFAULT 0 CHECK (repeated_session_count >= 0),
      accepted_share_count INTEGER NOT NULL DEFAULT 0 CHECK (accepted_share_count >= 0),
      subscriber_ref_hash TEXT,
      device_ref_hash TEXT,
      location_ref TEXT,
      mapping_verified BOOLEAN NOT NULL DEFAULT FALSE,
      classification TEXT NOT NULL CHECK (classification IN
        ('not_established','excluded_infrastructure','miner_candidate','verified_local_miner')),
      score SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
      score_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
      evidence_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      authorization_reference TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (source_id, flow_id),
      CHECK (observed_end_at >= observed_start_at),
      CHECK (length(trim(authorization_reference)) > 0),
      CONSTRAINT radar_authorized_flow_evidence_local_attribution_check
        CHECK (classification <> 'verified_local_miner' OR
          (mapping_verified AND device_ref_hash IS NOT NULL AND location_ref IS NOT NULL AND
            COALESCE((subscriber_ref_hash IS NOT NULL OR
             evidence_metadata->>'localNetworkMappingMethod' IN ('dhcp_lease','router_arp','switch_port')), FALSE)))
    );
    -- Migrate existing databases: an owner-operated router can prove a local
    -- LAN lease without an ISP subscriber/CGNAT reference.
    DO $nexra$
    DECLARE constraint_row RECORD;
    BEGIN
      FOR constraint_row IN
        SELECT conname
          FROM pg_constraint
         WHERE conrelid = 'radar_authorized_flow_evidence'::regclass
           AND contype = 'c'
           AND conname <> 'radar_authorized_flow_evidence_local_attribution_check'
           AND pg_get_constraintdef(oid) LIKE '%subscriber_ref_hash IS NOT NULL%'
      LOOP
        EXECUTE format('ALTER TABLE radar_authorized_flow_evidence DROP CONSTRAINT %I', constraint_row.conname);
      END LOOP;

      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conrelid = 'radar_authorized_flow_evidence'::regclass
           AND conname = 'radar_authorized_flow_evidence_local_attribution_check'
      ) THEN
        ALTER TABLE radar_authorized_flow_evidence
          ADD CONSTRAINT radar_authorized_flow_evidence_local_attribution_check
          CHECK (classification <> 'verified_local_miner' OR
            (mapping_verified AND device_ref_hash IS NOT NULL AND location_ref IS NOT NULL AND
              COALESCE((subscriber_ref_hash IS NOT NULL OR
               evidence_metadata->>'localNetworkMappingMethod' IN ('dhcp_lease','router_arp','switch_port')), FALSE)));
      END IF;
    END;
    $nexra$;
    CREATE INDEX IF NOT EXISTS radar_authorized_flow_time_idx
      ON radar_authorized_flow_evidence(observed_start_at DESC);
    CREATE INDEX IF NOT EXISTS radar_authorized_flow_class_idx
      ON radar_authorized_flow_evidence(classification, observed_start_at DESC);
    CREATE INDEX IF NOT EXISTS radar_authorized_flow_expiry_idx
      ON radar_authorized_flow_evidence(expires_at);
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
    CREATE TABLE IF NOT EXISTS radar_settlement_points (
      osm_id TEXT PRIMARY KEY, name TEXT, name_fa TEXT, name_en TEXT,
      place_class TEXT NOT NULL, longitude DOUBLE PRECISION NOT NULL, latitude DOUBLE PRECISION NOT NULL,
      province TEXT NOT NULL, county TEXT NOT NULL, adm1_pcode TEXT, adm2_pcode TEXT,
      source TEXT NOT NULL, source_snapshot DATE, license TEXT NOT NULL,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS radar_settlement_points_county_idx ON radar_settlement_points(county, place_class);
    CREATE INDEX IF NOT EXISTS radar_settlement_points_coordinates_idx ON radar_settlement_points(latitude, longitude);
    CREATE TABLE IF NOT EXISTS radar_dataset_sync (
      source_key TEXT PRIMARY KEY, source_version TEXT NOT NULL,
      imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), feature_count INTEGER NOT NULL,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb
    );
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
  const validAdminRecords = adminData.records.filter(record =>
    record && typeof record.name === "string" && record.name.trim().length > 0
  );
  if (validAdminRecords.length === 0) {
    throw new Error("Administrative dataset contains no rows with a valid locality name");
  }
  await client.query(
    `INSERT INTO radar_admin_divisions
      (source_year, source_id, parent_source_id, province, county, locality, code, division_type, metadata)
     SELECT 1404, x.id, x."parentId", 'تهران', COALESCE(NULLIF(BTRIM(x.county), ''), BTRIM(x.name)), BTRIM(x.name), x.code, x.type,
            jsonb_build_object('dataset','IranCountryDivisions','sourceYear',1404,'license','MIT')
       FROM jsonb_to_recordset($1::jsonb)
         AS x(id BIGINT, "parentId" BIGINT, name TEXT, code TEXT, type INTEGER, county TEXT)
     ON CONFLICT (source_year, source_id) DO UPDATE SET
       parent_source_id=EXCLUDED.parent_source_id, province=EXCLUDED.province,
       county=EXCLUDED.county, locality=EXCLUDED.locality, code=EXCLUDED.code,
       division_type=EXCLUDED.division_type, metadata=EXCLUDED.metadata, updated_at=NOW()`,
    [JSON.stringify(validAdminRecords)]
  );
  const adminCounts = await client.query(
    `SELECT division_type, COUNT(*)::int AS count
       FROM radar_admin_divisions WHERE source_year=1404
       GROUP BY division_type ORDER BY division_type`
  );
  console.log(JSON.stringify({ geographicScopeRows: scopeCounts.rows, officialAdminDivisionRows: adminCounts.rows, sourceRecordCount: adminData.recordCount, skippedInvalidAdminRows: adminData.records.length - validAdminRecords.length }));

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
    { name: "پردیس", towns: ["پردیس", "بومهن"] },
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


function normalizePlaceName(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "");
}
const HOT_COUNTY_ALIASES = new Map([
  ["varamin","ورامین"],["varamincounty","ورامین"],
  ["pakdasht","پاکدشت"],["pakdashtcounty","پاکدشت"],
  ["pishva","پیشوا"],["pishvacounty","پیشوا"],
  ["qarchak","قرچک"],["garchak","قرچک"],["qarchakcounty","قرچک"],
  ["damavand","دماوند"],["damavandcounty","دماوند"],
  ["firuzkuh","فیروزکوه"],["firuzkuhcounty","فیروزکوه"],
  ["firuzkoh","فیروزکوه"],["firoozkooh","فیروزکوه"],["firoozkuh","فیروزکوه"],
  ["pardis","پردیس"],["pardiscounty","پردیس"],
  ["فیروزکوه","فیروزکوه"],["ورامین","ورامین"],["پاکدشت","پاکدشت"],
  ["پیشوا","پیشوا"],["قرچک","قرچک"],["دماوند","دماوند"],["پردیس","پردیس"]
]);

async function syncHotSettlementPoints(client) {
  const url = "https://production-raw-data-api.s3.amazonaws.com/ISO3/IRN/populated_places/hotosm_irn_populated_places_osm_geojson.zip";
  const sourceKey = "hotosm_irn_populated_places_osm";
  const head = await fetch(url, { method:"HEAD", headers:{"user-agent":"NEXRA-Mining-Radar/0.4"}, signal:AbortSignal.timeout(20000) });
  if (!head.ok) throw new Error("HOT dataset HEAD HTTP " + head.status);
  const version = head.headers.get("etag") || head.headers.get("last-modified") || head.headers.get("content-length") || "unknown";
  const previous = await client.query("SELECT source_version,feature_count FROM radar_dataset_sync WHERE source_key=$1",[sourceKey]);
  if (previous.rows[0] && previous.rows[0].source_version === version) {
    return { status:"unchanged", featureCount:previous.rows[0].feature_count, sourceVersion:version };
  }
  const response = await fetch(url, { headers:{accept:"application/zip","user-agent":"NEXRA-Mining-Radar/0.4"}, signal:AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error("HOT dataset download HTTP " + response.status);
  const archive = new Uint8Array(await response.arrayBuffer());
  const files = unzipSync(archive);
  const geojsonName = Object.keys(files).find((name) => name.toLowerCase().endsWith(".geojson") || name.toLowerCase().endsWith(".json"));
  if (!geojsonName) throw new Error("HOT archive contains no GeoJSON file");
  const geojson = JSON.parse(strFromU8(files[geojsonName]));
  if (!geojson || !Array.isArray(geojson.features)) throw new Error("HOT GeoJSON FeatureCollection validation failed");

  const rows = [];
  for (const feature of geojson.features) {
    if (!feature || !feature.geometry || feature.geometry.type !== "Point") continue;
    const p = feature.properties || {};
    const province = normalizePlaceName(p.adm1_name || p.adm1 || "");
    if (province && !province.includes("tehran")) continue;
    const county = HOT_COUNTY_ALIASES.get(normalizePlaceName(p.adm2_name || p.adm2_name_fa || p.county || ""));
    if (!county) continue;
    const placeClass = String(p.place || "").trim();
    if (!placeClass) continue;
    const c = feature.geometry.coordinates || [];
    const longitude = Number(c[0]), latitude = Number(c[1]);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || longitude < 44 || longitude > 64 || latitude < 24 || latitude > 41) continue;
    const osmId = String(feature.id || p.id || p.osm_id || "").trim();
    if (!osmId) continue;
    rows.push({
      osm_id:osmId,name:p.name || null,name_fa:p.name_fa || null,name_en:p.name_en || p.name_latin || null,
      place_class:placeClass,longitude,latitude,province:"تهران",county,
      adm1_pcode:p.adm1_pcode || null,adm2_pcode:p.adm2_pcode || null,
      source:"HOT/OSM",source_snapshot:"2026-12-02",license:"ODbL-1.0",
      metadata:{landuse:p.landuse || null,population:p.population || null,source:p.source || null,
        adminCountyName:p.adm2_name || null,adminProvinceName:p.adm1_name || null}
    });
  }
  if (!rows.length) throw new Error("HOT import matched zero target-county point settlements; existing data preserved");

  await client.query("BEGIN");
  try {
    await client.query("DELETE FROM radar_settlement_points WHERE source='HOT/OSM' AND county = ANY($1::text[])",[["ورامین","پاکدشت","پیشوا","قرچک","دماوند","فیروزکوه","پردیس"]]);
    const insertSql = "INSERT INTO radar_settlement_points " +
      "(osm_id,name,name_fa,name_en,place_class,longitude,latitude,province,county,adm1_pcode,adm2_pcode,source,source_snapshot,license,metadata) " +
      "SELECT x.osm_id,x.name,x.name_fa,x.name_en,x.place_class,x.longitude,x.latitude,x.province,x.county,x.adm1_pcode,x.adm2_pcode,x.source,NULLIF(x.source_snapshot,'')::date,x.license,x.metadata " +
      "FROM jsonb_to_recordset($1::jsonb) AS x(osm_id TEXT,name TEXT,name_fa TEXT,name_en TEXT,place_class TEXT,longitude DOUBLE PRECISION,latitude DOUBLE PRECISION,province TEXT,county TEXT,adm1_pcode TEXT,adm2_pcode TEXT,source TEXT,source_snapshot TEXT,license TEXT,metadata JSONB) " +
      "ON CONFLICT(osm_id) DO UPDATE SET name=EXCLUDED.name,name_fa=EXCLUDED.name_fa,name_en=EXCLUDED.name_en,place_class=EXCLUDED.place_class,longitude=EXCLUDED.longitude,latitude=EXCLUDED.latitude,province=EXCLUDED.province,county=EXCLUDED.county,adm1_pcode=EXCLUDED.adm1_pcode,adm2_pcode=EXCLUDED.adm2_pcode,source=EXCLUDED.source,source_snapshot=EXCLUDED.source_snapshot,license=EXCLUDED.license,metadata=EXCLUDED.metadata,updated_at=NOW()";
    await client.query(insertSql,[JSON.stringify(rows)]);
    await client.query(
      "INSERT INTO radar_dataset_sync(source_key,source_version,feature_count,metadata) VALUES($1,$2,$3,$4::jsonb) " +
      "ON CONFLICT(source_key) DO UPDATE SET source_version=EXCLUDED.source_version,imported_at=NOW(),feature_count=EXCLUDED.feature_count,metadata=EXCLUDED.metadata",
      [sourceKey,version,rows.length,JSON.stringify({publisher:"Humanitarian OpenStreetMap Team (HOT)",dataset:"Populated Places of Iran",snapshot:"2026-12-02",license:"ODbL-1.0",geometryImported:"Point features with place=* only",coverageNote:"Volunteer-mapped; may be incomplete in remote settlements"})]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  return {status:"imported",featureCount:rows.length,sourceVersion:version};
}


async function main() {
  const client = await pool.connect();
  let runId;
  let success = 0;
  let failure = 0;
  const details = [];
  try {
    await ensureSchema(client);
    await client.query("DELETE FROM radar_authorized_flow_evidence WHERE expires_at < NOW()");
    const started = await client.query(
      "INSERT INTO radar_collection_runs(status) VALUES ('running') RETURNING id"
    );
    runId = started.rows[0].id;

    try {
      const hardwareLeads = await syncPublicHardwareListingLeads(client);
      success += 1;
      details.push({ source:"public_hardware_listing_leads", status:"ok", ...hardwareLeads });
      console.log(JSON.stringify({ publicHardwareListingLeads:hardwareLeads }));
    } catch (error) {
      failure += 1;
      details.push({ source:"public_hardware_listing_leads", status:"error", error:String(error.message || error).slice(0,300) });
      console.error("Public hardware listing lead sync failed:",error);
    }

    try {
      const infra = await collectPublicInfrastructureIntel();
      let infraRows = 0;
      let infraEvents = 0;
      for (const observation of infra.observations || []) {
        await client.query("BEGIN");
        try {
        const snapshot = buildInfrastructureSnapshot(observation);
        const previousResult = await client.query(
          "SELECT snapshot_payload FROM radar_public_infrastructure_snapshots WHERE hostname=$1",
          [observation.hostname]
        );
        const previousSnapshot = previousResult.rows[0]?.snapshot_payload || null;
        const detectedEvents = diffInfrastructureSnapshots(previousSnapshot, snapshot);
        for (const event of detectedEvents) {
          await client.query(
            `INSERT INTO radar_public_infrastructure_events
              (observed_at,hostname,event_type,changed_fields,previous_snapshot,current_snapshot)
             VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb)`,
            [observation.observedAt, observation.hostname, event.eventType,
             JSON.stringify(event.changedFields), JSON.stringify(previousSnapshot),
             JSON.stringify(snapshot)]
          );
          infraEvents += 1;
        }
        await client.query(
          `INSERT INTO radar_public_infrastructure_snapshots(hostname,observed_at,snapshot_payload,updated_at)
           VALUES($1,$2,$3::jsonb,NOW())
           ON CONFLICT(hostname) DO UPDATE SET observed_at=EXCLUDED.observed_at,
             snapshot_payload=EXCLUDED.snapshot_payload,updated_at=NOW()`,
          [observation.hostname, observation.observedAt, JSON.stringify(snapshot)]
        );
        const addresses = observation.publicAddresses || [];
        const rows = addresses.length ? addresses : [null];
        for (const address of rows) {
          await client.query(
            `INSERT INTO radar_public_infrastructure_observations
              (observed_at,hostname,ip,record_type,dns_ttl,provider,service_role,
               routing_prefix,asns,rdap_metadata,evidence_url,raw_payload,address_role,bgp_metadata)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12::jsonb,$13,$14::jsonb)`,
            [
              observation.observedAt, observation.hostname, address?.ip || null,
              address?.recordType || null, address?.ttl ?? null, observation.provider,
              observation.role, address?.routing?.prefix || null,
              JSON.stringify(address?.routing?.asns || []),
              JSON.stringify(address?.registration || null), observation.evidenceUrl,
              JSON.stringify({ ...observation, publicAddresses: undefined, address }),
              address?.addressRole || "no_public_address_answer",
              JSON.stringify(address?.bgp || null),
            ]
          );
          infraRows += 1;
        }
        await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }
      }
      details.push({
        source: "public_infrastructure_intel",
        status: infra.failures?.length ? "partial" : "ok",
        observations: infra.observations?.length || 0,
        addressRows: infraRows,
        changeEvents: infraEvents,
        failures: infra.failures || [],
        requestCache: infra.requestCache || null,
        evidenceScope: "public_pool_infrastructure",
        minerAttribution: "not_established",
      });
      console.log(JSON.stringify({ publicInfrastructureIntel: { observations: infra.observations?.length || 0, addressRows: infraRows, changeEvents: infraEvents, failures: infra.failures || [], requestCache: infra.requestCache || null } }));
    } catch (error) {
      details.push({ source: "public_infrastructure_intel", status: "error", error: String(error.message || error).slice(0, 300) });
      console.error("Public infrastructure intelligence failed:", error);
    }

    try {
      const settlementSync = await syncHotSettlementPoints(client);
      details.push({ source:"hotosm_populated_places", status:settlementSync.status, featureCount:settlementSync.featureCount });
      console.log(JSON.stringify({ settlementDataset:settlementSync }));
    } catch (error) {
      details.push({ source:"hotosm_populated_places", status:"error", error:String(error.message || error).slice(0,300) });
      console.error("HOT settlement import failed:",error);
    }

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
    if (process.env.MOTHERDUCK_TOKEN) {
      const mirror = await syncMotherDuck(client);
      details.push({ source: "motherduck_analytics_mirror", status: mirror.status, rowsCopied: mirror.rowsCopied || 0 });
    } else {
      console.log("MotherDuck sync not configured; PostgreSQL remains the source of truth.");
    }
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
