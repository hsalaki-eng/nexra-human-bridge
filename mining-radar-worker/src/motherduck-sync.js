import pg from "pg";
import { MOTHERDUCK_TABLES } from "./motherduck-schema.js";

const { Client } = pg;
const token = process.env.MOTHERDUCK_TOKEN;
const host = process.env.MOTHERDUCK_HOST || "pg.ap-southeast-2-aws.motherduck.com";
const database = process.env.MOTHERDUCK_DATABASE || "Nexra _analytics";

function chunks(items, size = 200) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// [table, source SELECT list, destination INSERT columns, destination DDL].
// Subscriber/device identifiers, raw client IPs, precise authorized customer/device coordinates, ingest-token
// hashes and authorization references remain in operational PostgreSQL only.


async function copyTable(source, target, table, sourceSelect, targetColumns, ddl) {
  await target.query(`CREATE TABLE IF NOT EXISTS main.${table} (${ddl})`);
  const result = await source.query(`SELECT ${sourceSelect} FROM ${table}`);
  const names = targetColumns.split(",");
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
    await target.query(`INSERT INTO main.${table} (${targetColumns}) VALUES ${tuples.join(",")}`, params);
  }
  return result.rowCount;
}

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
    for (const [table, sourceSelect, targetColumns, ddl] of MOTHERDUCK_TABLES) {
      const count = await copyTable(source, target, table, sourceSelect, targetColumns, ddl);
      total += count;
      tableCounts[table] = count;
    }
    await target.query("COMMIT");
    console.log(JSON.stringify({ motherduckSync: "success", database, rowsCopied: total, tableCounts, privacyMode: "no raw subscriber or device identifiers" }));
    return { status: "success", rowsCopied: total, tableCounts };
  } catch (error) {
    if (connected) await target.query("ROLLBACK").catch(() => {});
    console.error("MotherDuck sync failed:", String(error.message || error).slice(0, 500));
    return { status: "error", error: String(error.message || error).slice(0, 300) };
  } finally {
    if (connected) await target.end().catch(() => {});
  }
}
