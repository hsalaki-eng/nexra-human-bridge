import { createHash, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import pg from "pg";
import { persistAuthorizedFlowBatch } from "./authorized-telemetry-ingest.js";

const { Pool } = pg;
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("Missing DATABASE_URL");

const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_BYTES || 1_000_000);
const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE || 60);
const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.PGSSLMODE === "disable" ? false : { rejectUnauthorized: false },
  max: 5,
  connectionTimeoutMillis: 10000,
});

const requestCounts = new Map();
const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function send(response, status, payload) {
  response.writeHead(status, headers);
  response.end(JSON.stringify(payload));
}

export function hashIngestToken(token) {
  return createHash("sha256").update(String(token), "utf8").digest("hex");
}

export function tokenMatches(providedToken, storedHash) {
  if (typeof providedToken !== "string" || !providedToken || typeof storedHash !== "string") return false;
  const actual = Buffer.from(hashIngestToken(providedToken), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function allowed(sourceId) {
  const now = Date.now();
  const current = requestCounts.get(sourceId);
  if (!current || current.resetAt <= now) {
    requestCounts.set(sourceId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (current.count >= RATE_LIMIT_PER_MINUTE) return false;
  current.count += 1;
  return true;
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("Request body too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Invalid JSON body"), { statusCode: 400 });
  }
}

async function handle(request, response) {
  const url = new URL(request.url || "/", "http://localhost");
  if (url.pathname === "/health" && request.method === "GET") {
    try {
      await pool.query("SELECT 1");
      return send(response, 200, { ok: true, service: "nexra-authorized-telemetry-gateway" });
    } catch {
      return send(response, 503, { ok: false });
    }
  }

  if (url.pathname !== "/v1/telemetry/flows") return send(response, 404, { error: "Not found" });
  if (request.method !== "POST") return send(response, 405, { error: "Method not allowed" });

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    return send(response, error.statusCode || 400, { error: error.message });
  }

  const sourceId = typeof body?.sourceId === "string" ? body.sourceId.trim() : "";
  const authorization = request.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!sourceId || !match) return send(response, 401, { error: "Source ID and bearer token are required" });
  if (!Array.isArray(body.flows) || body.flows.length < 1 || body.flows.length > 1000) {
    return send(response, 400, { error: "flows must contain between 1 and 1000 records" });
  }
  if (!allowed(sourceId)) return send(response, 429, { error: "Rate limit exceeded" });

  const client = await pool.connect();
  try {
    const registered = await client.query(
      `SELECT source_id, source_type, authorization_reference,
              authorization_verified, enabled, ingest_token_hash
         FROM radar_authorized_telemetry_sources WHERE source_id = $1`,
      [sourceId],
    );
    const row = registered.rows[0];
    if (!row || row.enabled !== true || row.authorization_verified !== true ||
        !tokenMatches(match[1], row.ingest_token_hash)) {
      return send(response, 403, { error: "Telemetry source is not enabled or authorized" });
    }

    await client.query("BEGIN");
    try {
      const result = await persistAuthorizedFlowBatch(client, {
        sourceId: row.source_id,
        sourceType: row.source_type,
        enabled: row.enabled,
        authorizationVerified: row.authorization_verified,
        authorizationReference: row.authorization_reference,
      }, body.flows);
      await client.query(
        "UPDATE radar_authorized_telemetry_sources SET last_seen_at = NOW(), updated_at = NOW() WHERE source_id = $1",
        [sourceId],
      );
      await client.query("COMMIT");
      return send(response, 202, result);
    } catch (error) {
      await client.query("ROLLBACK");
      return send(response, 400, { error: "Flow batch failed validation or persistence" });
    }
  } catch (error) {
    console.error("Authorized telemetry ingest failed:", String(error?.message || error).slice(0, 200));
    return send(response, 503, { error: "Telemetry ingest temporarily unavailable" });
  } finally {
    client.release();
  }
}

const server = createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error("Telemetry gateway request failed:", String(error?.message || error).slice(0, 200));
    if (!response.headersSent) send(response, 500, { error: "Internal server error" });
    else response.destroy();
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(JSON.stringify({ service: "nexra-authorized-telemetry-gateway", port: PORT }));
});

async function shutdown() {
  server.close();
  await pool.end();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
