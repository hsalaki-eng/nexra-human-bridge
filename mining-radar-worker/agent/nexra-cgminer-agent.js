import net from "node:net";
import { createHmac } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const MAX_RESPONSE_BYTES = 128 * 1024;
const DEFAULT_INTERVAL_SECONDS = 300;

export function isPrivateMinerAddress(host) {
  if (net.isIP(host) !== 4) return false;
  const octets = host.split(".").map(Number);
  const [a,b] = octets;
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254);
}

export function parseCgminerResponse(raw) {
  const text = String(raw || "").replace(/\0/g, "").trim();
  if (!text || text.length > MAX_RESPONSE_BYTES) throw new Error("Empty or oversized CGMiner response");
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error("CGMiner response is not valid JSON; no telemetry sent"); }
  if (!value || typeof value !== "object" || !Array.isArray(value.STATUS)) {
    throw new Error("Unrecognized CGMiner response shape");
  }
  const status = value.STATUS[0] || {};
  if (status.STATUS && !["S","I"].includes(String(status.STATUS).toUpperCase())) {
    throw new Error("CGMiner reported a non-success status");
  }
  return value;
}

function firstRecord(payload, key) {
  const value = payload?.[key];
  if (Array.isArray(value)) return value[0] || {};
  return value && typeof value === "object" ? value : {};
}

function numeric(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number.parseFloat(value.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function readHashrate(summary) {
  const fields = [
    ["THS av", 1], ["THS 5s", 1],
    ["GHS av", 1 / 1000], ["GHS 5s", 1 / 1000],
    ["MHS av", 1 / 1_000_000], ["MHS 5s", 1 / 1_000_000],
  ];
  for (const [key, scale] of fields) {
    const n = numeric(summary[key]);
    if (n != null && n >= 0) return n * scale;
  }
  return null;
}

function readShareCounter(summary, keys) {
  for (const key of keys) {
    const n = numeric(summary[key]);
    if (n != null && n >= 0) return Math.floor(n);
  }
  return 0;
}

function readTemperatures(summary, stats) {
  const values = [];
  for (const source of [summary, stats]) {
    for (const [key, value] of Object.entries(source || {})) {
      if (/^(temp|temperature)(\d+)?(_\d+)?$/i.test(key)) {
        const n = numeric(value);
        if (n != null && n >= -20 && n <= 150) values.push(n);
      }
    }
  }
  const single = numeric(summary.Temperature ?? summary.Temp);
  if (single != null && single >= -20 && single <= 150) values.push(single);
  return [...new Set(values)].slice(0, 64);
}

function readFans(summary, stats) {
  const values = [];
  for (const source of [summary, stats]) {
    for (const [key, value] of Object.entries(source || {})) {
      if (/^fan(\d+)?(rpm|speed)?$/i.test(key)) {
        const n = numeric(value);
        if (n != null && n >= 0 && n <= 30000) values.push(Math.floor(n));
      }
    }
  }
  const single = numeric(summary["Fan Speed"]);
  if (single != null && single >= 0 && single <= 30000) values.push(Math.floor(single));
  return [...new Set(values)].slice(0, 16);
}

function readHashboards(stats) {
  const boards = [];
  for (const [key, value] of Object.entries(stats || {})) {
    const match = key.match(/^chain_acn(\d*)$/i);
    if (!match) continue;
    const count = numeric(value);
    if (count == null || count < 0 || count > 1000) continue;
    const index = match[1] ? Number(match[1]) - 1 : boards.length;
    boards.push({ chainIndex: Math.max(0, index), pcbFamily: "unknown", revision: null, asicCount: Math.floor(count) });
  }
  return boards.sort((a,b) => a.chainIndex - b.chainIndex).slice(0, 32);
}

export function buildCgminerObservation({ summaryResponse, statsResponse, versionResponse, config, previousCounters = {}, now = Date.now() }) {
  const summary = firstRecord(summaryResponse, "SUMMARY");
  const stats = firstRecord(statsResponse, "STATS");
  const version = firstRecord(versionResponse, "VERSION");
  const acceptedTotal = readShareCounter(summary, ["Accepted"]);
  const rejectedTotal = readShareCounter(summary, ["Rejected"]);
  const delta = (current, previous) => Number.isInteger(previous) && previous >= 0
    ? (current >= previous ? current - previous : current)
    : 0;
  const boards = readHashboards(stats);
  const firmware = String(config.firmware || version.Miner || version.CGMiner || version.BMminer || "unknown").slice(0,100);
  const hashrateThS = readHashrate(summary);
  const elapsed = numeric(summary.Elapsed);
  return {
    observation: {
      observedAt: new Date(now).toISOString(),
      consent: {
        basis: "owner_explicit_consent",
        receiptId: config.consentReceiptId,
        validFrom: config.consentValidFrom,
        validUntil: config.consentValidUntil,
        revoked: false,
      },
      device: {
        manufacturer: config.manufacturer,
        model: config.model,
        firmware,
        assetToken: config.assetToken,
        controllerBoard: config.controllerBoard || "unknown",
        hashboardCount: boards.length,
      },
      asic: {
        chipFamily: "unknown",
        source: "unknown",
        countTotal: boards.length ? boards.reduce((sum, board) => sum + board.asicCount, 0) : undefined,
      },
      hashboards: boards,
      metrics: {
        hashrateThS,
        acceptedSharesDelta: delta(acceptedTotal, previousCounters.accepted),
        rejectedSharesDelta: delta(rejectedTotal, previousCounters.rejected),
        uptimeSeconds: elapsed == null ? null : Math.max(0, Math.floor(elapsed)),
        temperaturesC: readTemperatures(summary, stats),
        fanRpm: readFans(summary, stats),
      },
      location: config.location || { status: "unknown", method: "none" },
    },
    nextCounters: { accepted: acceptedTotal, rejected: rejectedTotal },
  };
}

function required(env, key) {
  const value = String(env[key] || "").trim();
  if (!value) throw new Error("Missing required setting " + key);
  return value;
}

export function loadAgentConfig(env = process.env) {
  const host = required(env, "NEXRA_MINER_HOST");
  if (!isPrivateMinerAddress(host)) throw new Error("NEXRA_MINER_HOST must be an IPv4 address on a private/local network");
  const port = Number(env.NEXRA_MINER_PORT || 4028);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid NEXRA_MINER_PORT");
  const intervalSeconds = Number(env.NEXRA_POLL_INTERVAL_SECONDS || DEFAULT_INTERVAL_SECONDS);
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 30 || intervalSeconds > 86400) throw new Error("Poll interval must be 30–86400 seconds");
  const siteToken = String(env.NEXRA_SITE_TOKEN || "").trim() || null;
  const locationMethod = String(env.NEXRA_LOCATION_EVIDENCE_METHOD || "").trim();
  let location = { status: "unknown", method: "none", siteToken: null };
  if (siteToken && locationMethod === "authorized_site_inventory") {
    location = { status: "coarse_verified", method: locationMethod, siteToken };
  } else if (siteToken && locationMethod === "authorized_physical_inspection") {
    location = { status: "site_verified", method: locationMethod, siteToken };
  } else if (siteToken || locationMethod) {
    throw new Error("Location claims require an explicit supported evidence method and site token");
  }
  const gatewayUrl = required(env, "NEXRA_GATEWAY_URL").replace(/\/$/, "");
  if (!gatewayUrl.startsWith("https://")) throw new Error("NEXRA_GATEWAY_URL must use HTTPS");
  const assetToken = required(env, "NEXRA_ASSET_TOKEN");
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(assetToken)) throw new Error("NEXRA_ASSET_TOKEN must be a 20–128 character pseudonymous token");
  const consentValidFrom = required(env, "NEXRA_CONSENT_VALID_FROM");
  const consentValidUntil = required(env, "NEXRA_CONSENT_VALID_UNTIL");
  const from = Date.parse(consentValidFrom), until = Date.parse(consentValidUntil);
  if (!Number.isFinite(from) || !Number.isFinite(until) || until <= from || Date.now() < from || Date.now() > until) {
    throw new Error("Owner consent validity window is invalid or expired");
  }
  return {
    host, port, intervalSeconds,
    gatewayUrl,
    sourceId: required(env, "NEXRA_SOURCE_ID"),
    ingestToken: required(env, "NEXRA_INGEST_TOKEN"),
    assetToken,
    manufacturer: required(env, "NEXRA_DEVICE_MANUFACTURER"),
    model: required(env, "NEXRA_DEVICE_MODEL"),
    firmware: String(env.NEXRA_DEVICE_FIRMWARE || "").trim() || null,
    controllerBoard: String(env.NEXRA_CONTROLLER_BOARD || "").trim() || null,
    consentReceiptId: required(env, "NEXRA_CONSENT_RECEIPT_ID"),
    consentValidFrom,
    consentValidUntil,
    location,
    intervalSeconds,
    statePath: env.NEXRA_STATE_PATH || join(homedir(), ".nexra", "cgminer-state.json"),
  };
}

export function requestCgminer(host, port, command, timeoutMs = 5000) {
  if (!isPrivateMinerAddress(host)) return Promise.reject(new Error("Miner host must be private/local"));
  if (!["summary","stats","version"].includes(command)) return Promise.reject(new Error("Only read-only CGMiner commands are allowed"));
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    const chunks = [];
    let size = 0;
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      error ? reject(error) : resolve(value);
    };
    socket.setTimeout(timeoutMs, () => finish(new Error("Miner API timeout")));
    socket.on("error", () => finish(new Error("Miner API connection failed")));
    socket.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_RESPONSE_BYTES) return finish(new Error("Miner API response too large"));
      chunks.push(chunk);
    });
    socket.on("end", () => {
      try { finish(null, parseCgminerResponse(Buffer.concat(chunks).toString("utf8"))); }
      catch (error) { finish(error); }
    });
    socket.on("connect", () => socket.end(JSON.stringify({ command })));
  });
}

async function readState(path) {
  try {
    const state = JSON.parse(await readFile(path, "utf8"));
    return state && typeof state === "object" ? state : {};
  } catch { return {}; }
}

async function writeState(path, state) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify(state), { mode: 0o600 });
}

export async function collectAndSend(config, { fetchImpl = fetch, now = Date.now() } = {}) {
  const [summaryResponse, statsResponse, versionResponse] = await Promise.all([
    requestCgminer(config.host, config.port, "summary"),
    requestCgminer(config.host, config.port, "stats"),
    requestCgminer(config.host, config.port, "version"),
  ]);
  const state = await readState(config.statePath);
  const previous = state[config.sourceId] || {};
  const built = buildCgminerObservation({ summaryResponse, statsResponse, versionResponse, config, previousCounters: previous, now });
  const response = await fetchImpl(config.gatewayUrl + "/v1/telemetry/devices", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + config.ingestToken },
    body: JSON.stringify({ sourceId: config.sourceId, observations: [built.observation] }),
  });
  if (!response.ok) throw new Error("NEXRA gateway rejected telemetry with HTTP " + response.status);
  const result = await response.json();
  state[config.sourceId] = built.nextCounters;
  await writeState(config.statePath, state);
  return { ...result, model: config.model, location: built.observation.location.status, nextPollSeconds: config.intervalSeconds };
}

async function main() {
  const config = loadAgentConfig();
  const once = process.argv.includes("--once");
  do {
    try {
      const result = await collectAndSend(config);
      process.stdout.write(JSON.stringify({ ok: true, ...result }) + "\n");
    } catch (error) {
      process.stderr.write(JSON.stringify({ ok: false, error: String(error?.message || error).slice(0,200) }) + "\n");
    }
    if (once) break;
    await new Promise(resolve => setTimeout(resolve, config.intervalSeconds * 1000));
  } while (true);
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  main().catch(error => {
    process.stderr.write(JSON.stringify({ ok: false, error: String(error?.message || error).slice(0,200) }) + "\n");
    process.exitCode = 1;
  });
}
