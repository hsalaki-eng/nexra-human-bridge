import { tokenMatches } from "./telemetry-auth.js";
import { createServer } from "node:http";
import pg from "pg";
import { persistAuthorizedFlowBatch } from "./authorized-telemetry-ingest.js";
import { ensureAsicTelemetrySchema, persistAsicTelemetryBatch } from "./asic-telemetry-ingest.js";
import { syncPublicHardwareListingLeads } from "./hardware-listing-ingest.js";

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

function allowed(clientAddress) {
  const now = Date.now();
  if (requestCounts.size > 10000) {
    for (const [key, value] of requestCounts) {
      if (value.resetAt <= now) requestCounts.delete(key);
    }
    if (requestCounts.size > 10000) return false;
  }
  const current = requestCounts.get(clientAddress);
  if (!current || current.resetAt <= now) {
    requestCounts.set(clientAddress, { count: 1, resetAt: now + 60_000 });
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

  if (url.pathname === "/v1/hardware-leads/summary" && request.method === "GET") {
    try {
      const [totals, areas, algorithms, models, services] = await Promise.all([
        pool.query(`SELECT COUNT(*)::int AS listing_leads,
                           COUNT(*) FILTER (WHERE claim_payload->>'farmLiquidationClaim' = 'true')::int AS farm_liquidation_claims,
                           COUNT(*) FILTER (WHERE claim_payload->>'sellerClaimMultipleUnits' = 'true')::int AS multi_unit_claims,
                           COUNT(*) FILTER (WHERE claim_payload->>'sellerClaimControlPanel' IS NOT NULL) AS smart_control_panel_claims,
                           SUM(CASE WHEN jsonb_typeof(claim_payload->'sellerClaimUnitCount') = 'number' THEN (claim_payload->>'sellerClaimUnitCount')::int ELSE 0 END)::int AS seller_claimed_unit_total,
                           MAX(observed_at) AS latest_observed_at
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()`),
        pool.query(`SELECT ad_area, COUNT(*)::int AS count
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()
                     GROUP BY ad_area ORDER BY count DESC, ad_area`),
        pool.query(`SELECT algorithm, COUNT(*)::int AS count
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()
                     GROUP BY algorithm ORDER BY count DESC, algorithm`),
        pool.query(`SELECT COALESCE(NULLIF(seller_claim_model,''), claimed_model_from_title, 'unspecified') AS model,
                           COUNT(*)::int AS listing_count
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()
                     GROUP BY 1 ORDER BY listing_count DESC, model`),
        pool.query(`SELECT ad_area, signal_type, COUNT(*)::int AS count
                      FROM radar_public_hardware_service_signals
                     WHERE expires_at > NOW()
                     GROUP BY ad_area, signal_type ORDER BY ad_area, signal_type`)
      ]);
      return send(response, 200, {
        evidenceScope: "public_listing_lead",
        minerAttribution: "not_established",
        localScoring: "excluded",
        totals: totals.rows[0],
        areas: areas.rows,
        algorithms: algorithms.rows,
        models: models.rows,
        serviceSignals: services.rows,
        locationSemantics: "ad_area_only_not_verified_device_site"
      });
    } catch (error) {
      console.error("Hardware lead summary unavailable:", String(error?.message || error).slice(0, 200));
      return send(response, 503, { error: "Hardware lead summary unavailable" });
    }
  }

  if (!["/v1/telemetry/flows", "/v1/telemetry/devices"].includes(url.pathname)) return send(response, 404, { error: "Not found" });
  if (request.method !== "POST") return send(response, 405, { error: "Method not allowed" });
  if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    return send(response, 415, { error: "Content-Type must be application/json" });
  }
  const clientAddress = request.socket.remoteAddress || "unknown";
  if (!allowed(clientAddress)) return send(response, 429, { error: "Client rate limit exceeded" });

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
  if (url.pathname === "/v1/telemetry/flows" && (!Array.isArray(body.flows) || body.flows.length < 1 || body.flows.length > 1000)) {
    return send(response, 400, { error: "flows must contain between 1 and 1000 records" });
  }
  if (url.pathname === "/v1/telemetry/devices" && (!Array.isArray(body.observations) || body.observations.length < 1 || body.observations.length > 100)) {
    return send(response, 400, { error: "observations must contain between 1 and 100 records" });
  }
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
      const source = {
        sourceId: row.source_id,
        sourceType: row.source_type,
        enabled: row.enabled,
        authorizationVerified: row.authorization_verified,
        authorizationReference: row.authorization_reference,
      };
      const result = url.pathname === "/v1/telemetry/devices"
        ? await persistAsicTelemetryBatch(client, source, body.observations)
        : await persistAuthorizedFlowBatch(client, source, body.flows);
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

Promise.all([ensureAsicTelemetrySchema(pool), syncPublicHardwareListingLeads(pool)]).then(([, hardwareLeads]) => {
  console.log(JSON.stringify({ service:"nexra-authorized-telemetry-gateway", publicHardwareListingLeads:hardwareLeads }));
  server.listen(PORT, "0.0.0.0", () => {
    console.log(JSON.stringify({ service: "nexra-authorized-telemetry-gateway", port: PORT, deviceTelemetry: true }));
  });
}).catch((error) => {
  console.error("Device telemetry schema initialization failed:", String(error?.message || error).slice(0, 200));
  process.exit(1);
});

async function shutdown() {
  server.close();
  await pool.end();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
 THEN (claim_payload->>'sellerClaimUnitCount')::int ELSE 0 END)::int AS seller_claimed_unit_total,
                           MAX(observed_at) AS latest_observed_at
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()`),
        pool.query(`SELECT ad_area, COUNT(*)::int AS count
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()
                     GROUP BY ad_area ORDER BY count DESC, ad_area`),
        pool.query(`SELECT algorithm, COUNT(*)::int AS count
                      FROM radar_public_hardware_listing_leads
                     WHERE expires_at > NOW()
                     GROUP BY algorithm ORDER BY count DESC, algorithm`),
        pool.query(`SELECT ad_area, signal_type, COUNT(*)::int AS count
                      FROM radar_public_hardware_service_signals
                     WHERE expires_at > NOW()
                     GROUP BY ad_area, signal_type ORDER BY ad_area, signal_type`)
      ]);
      return send(response, 200, {
        evidenceScope: "public_listing_lead",
        minerAttribution: "not_established",
        localScoring: "excluded",
        totals: totals.rows[0],
        areas: areas.rows,
        algorithms: algorithms.rows,
        serviceSignals: services.rows,
        locationSemantics: "ad_area_only_not_verified_device_site"
      });
    } catch (error) {
      console.error("Hardware lead summary unavailable:", String(error?.message || error).slice(0, 200));
      return send(response, 503, { error: "Hardware lead summary unavailable" });
    }
  }

  if (!["/v1/telemetry/flows", "/v1/telemetry/devices"].includes(url.pathname)) return send(response, 404, { error: "Not found" });
  if (request.method !== "POST") return send(response, 405, { error: "Method not allowed" });
  if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    return send(response, 415, { error: "Content-Type must be application/json" });
  }
  const clientAddress = request.socket.remoteAddress || "unknown";
  if (!allowed(clientAddress)) return send(response, 429, { error: "Client rate limit exceeded" });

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
  if (url.pathname === "/v1/telemetry/flows" && (!Array.isArray(body.flows) || body.flows.length < 1 || body.flows.length > 1000)) {
    return send(response, 400, { error: "flows must contain between 1 and 1000 records" });
  }
  if (url.pathname === "/v1/telemetry/devices" && (!Array.isArray(body.observations) || body.observations.length < 1 || body.observations.length > 100)) {
    return send(response, 400, { error: "observations must contain between 1 and 100 records" });
  }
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
      const source = {
        sourceId: row.source_id,
        sourceType: row.source_type,
        enabled: row.enabled,
        authorizationVerified: row.authorization_verified,
        authorizationReference: row.authorization_reference,
      };
      const result = url.pathname === "/v1/telemetry/devices"
        ? await persistAsicTelemetryBatch(client, source, body.observations)
        : await persistAuthorizedFlowBatch(client, source, body.flows);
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

Promise.all([ensureAsicTelemetrySchema(pool), syncPublicHardwareListingLeads(pool)]).then(([, hardwareLeads]) => {
  console.log(JSON.stringify({ service:"nexra-authorized-telemetry-gateway", publicHardwareListingLeads:hardwareLeads }));
  server.listen(PORT, "0.0.0.0", () => {
    console.log(JSON.stringify({ service: "nexra-authorized-telemetry-gateway", port: PORT, deviceTelemetry: true }));
  });
}).catch((error) => {
  console.error("Device telemetry schema initialization failed:", String(error?.message || error).slice(0, 200));
  process.exit(1);
});

async function shutdown() {
  server.close();
  await pool.end();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
