import pg from "pg";

const { Client } = pg;
const token = process.env.MOTHERDUCK_TOKEN;
const host = process.env.MOTHERDUCK_HOST || "pg.ap-southeast-2-aws.motherduck.com";
const database = process.env.MOTHERDUCK_DATABASE || "Nexra _analytics";

function chunks(items, size = 200) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const TABLES = [
  ["radar_sources", "source_key,source_name,source_url,evidence_scope,enabled,created_at", "source_key TEXT,source_name TEXT,source_url TEXT,evidence_scope TEXT,enabled BOOLEAN,created_at TIMESTAMPTZ"],
  ["radar_collection_runs", "id,started_at,finished_at,status,successful_sources,failed_sources,notes", "id BIGINT,started_at TIMESTAMPTZ,finished_at TIMESTAMPTZ,status TEXT,successful_sources INTEGER,failed_sources INTEGER,notes JSON"],
  ["radar_observations", "id,source_key,observed_at,evidence_scope,metric_key,payload", "id BIGINT,source_key TEXT,observed_at TIMESTAMPTZ,evidence_scope TEXT,metric_key TEXT,payload JSON"],
  ["radar_geographic_scope", "scope_id,province,county,locality,locality_type,boundary_status,metadata,updated_at", "scope_id TEXT,province TEXT,county TEXT,locality TEXT,locality_type TEXT,boundary_status TEXT,metadata JSON,updated_at TIMESTAMPTZ"],
  ["radar_admin_divisions", "source_year,source_id,parent_source_id,province,county,locality,code,division_type,metadata,updated_at", "source_year INTEGER,source_id BIGINT,parent_source_id BIGINT,province TEXT,county TEXT,locality TEXT,code TEXT,division_type INTEGER,metadata JSON,updated_at TIMESTAMPTZ"],
  ["radar_settlement_points", "osm_id,name,name_fa,name_en,place_class,longitude,latitude,province,county,adm1_pcode,adm2_pcode,source,source_snapshot,license,metadata,updated_at", "osm_id TEXT,name TEXT,name_fa TEXT,name_en TEXT,place_class TEXT,longitude DOUBLE,latitude DOUBLE,province TEXT,county TEXT,adm1_pcode TEXT,adm2_pcode TEXT,source TEXT,source_snapshot DATE,license TEXT,metadata JSON,updated_at TIMESTAMPTZ"],
  ["radar_dataset_sync", "source_key,source_version,imported_at,feature_count,metadata", "source_key TEXT,source_version TEXT,imported_at TIMESTAMPTZ,feature_count INTEGER,metadata JSON"]
];

async function copyTable(source, target, table, columns, ddl) {
  await target.query(`CREATE TABLE IF NOT EXISTS main.${table} (${ddl})`);
  const result = await source.query(`SELECT ${columns} FROM ${table}`);
  const names = columns.split(",");
  await target.query(`DELETE FROM main.${table}`);
  for (const batch of chunks(result.rows)) {
    const params = [];
    const tuples = batch.map((row) => {
      const marks = names.map((name) => {
        let value = row[name];
        if (value !== null && value !== undefined && typeof value === "object" && !(value instanceof Date)) value = JSON.stringify(value);
        params.push(value === undefined ? null : value);
        return "$" + params.length;
      });
      return "(" + marks.join(",") + ")";
    });
    await target.query(`INSERT INTO main.${table} (${columns}) VALUES ${tuples.join(",")}`, params);
  }
  return result.rowCount;
}

// The caller passes its already-checked-out PostgreSQL client. This avoids
// acquiring a second pool connection while the hourly collection run is active.
export async function syncMotherDuck(source) {
  if (!token) {
    console.log("MotherDuck sync skipped: MOTHERDUCK_TOKEN is not configured.");
    return { status: "skipped_missing_token" };
  }

  const target = new Client({
    host, port: 5432, user: "postgres", password: token, database,
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 20000,
    application_name: "NEXRA-Mining-Radar-ETL"
  });

  let connected = false;
  try {
    await target.connect();
    connected = true;
    await target.query("SELECT 1");
    await target.query("BEGIN");
    let total = 0;
    const tableCounts = {};
    for (const [table, columns, ddl] of TABLES) {
      const count = await copyTable(source, target, table, columns, ddl);
      total += count;
      tableCounts[table] = count;
    }
    await target.query("COMMIT");
    console.log(JSON.stringify({ motherduckSync: "success", database, rowsCopied: total, tableCounts }));
    return { status: "success", rowsCopied: total, tableCounts };
  } catch (error) {
    if (connected) await target.query("ROLLBACK").catch(() => {});
    console.error("MotherDuck sync failed:", String(error.message || error).slice(0, 500));
    return { status: "error", error: String(error.message || error).slice(0, 300) };
  } finally {
    if (connected) await target.end().catch(() => {});
  }
}
