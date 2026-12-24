import net from "node:net";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const MAX_FRAME_BYTES = 256 * 1024;
const DEFAULT_INTERVAL_SECONDS = 300;
const READ_COMMANDS = new Map([
  ["get.device.info", new Set(["miner", "system", "power"])],
  ["get.miner.status", new Set(["summary", "pools", "edevs"])],
]);

export function isPrivateWhatsminerAddress(host) {
  if (net.isIP(host) !== 4) return false;
  const [a,b] = host.split(".").map(Number);
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254);
}

export function parseWhatsminerFrame(buffer, expectedCommand) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) throw new Error("Missing WhatsMiner frame header");
  const length = buffer.readUInt32LE(0);
  if (length < 2 || length > MAX_FRAME_BYTES || buffer.length !== length + 4) {
    throw new Error("Invalid WhatsMiner response frame length");
  }
  let response;
  try { response = JSON.parse(buffer.subarray(4).toString("utf8")); }
  catch { throw new Error("WhatsMiner response is not valid JSON"); }
  if (!response || response.code !== 0 || !response.msg || typeof response.msg !== "object") {
    throw new Error("WhatsMiner read command failed");
  }
  if (response.desc !== expectedCommand) throw new Error("WhatsMiner response command mismatch");
  return response;
}

export function encodeWhatsminerRequest(command, param) {
  const allowed = READ_COMMANDS.get(command);
  if (!allowed || (param != null && !allowed.has(param))) {
    throw new Error("Only documented read-only WhatsMiner get commands are allowed");
  }
  const payload = Buffer.from(JSON.stringify(param == null ? { cmd: command } : { cmd: command, param }), "utf8");
  if (payload.length > 4096) throw new Error("WhatsMiner request too large");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  return Buffer.concat([header, payload]);
}

function numeric(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();
    if (!/^(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$/.test(normalized)) return null;
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function safeCode(value) {
  return String(value || "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 40);
}

function getNumber(obj, keys) {
  for (const key of keys) {
    const n = numeric(obj?.[key]);
    if (n != null && n >= 0) return n;
  }
  return null;
}

function boardReadings(edevs, boardType) {
  if (!Array.isArray(edevs)) return [];
  return edevs.slice(0, 32).map((board, index) => ({
    chainIndex: Math.max(0, Math.min(31, Math.floor(numeric(board.slot ?? board.id) ?? index))),
    pcbFamily: safeCode(boardType) || "unknown",
    revision: null,
    asicCount: Math.max(0, Math.min(1000, Math.floor(numeric(board["effective-chips"]) ?? 0))),
  }));
}

function chipCodeFromMinerInfo(minerInfo) {
  const codes = new Set();
  for (const [key, value] of Object.entries(minerInfo || {})) {
    if (!/^chipdata\d+$/i.test(key)) continue;
    const match = String(value).match(/BINV\d+-([A-Za-z0-9]+)/i);
    if (match) codes.add(safeCode(match[1]));
  }
  return [...codes].filter(Boolean).sort().join(",").slice(0, 80) || null;
}

function readAcceptedShareCounters(pools, previousByPool = {}, available = true) {
  const nextByPool = { ...previousByPool };
  if (!available || !Array.isArray(pools) || pools.length === 0) {
    return { acceptedSharesDelta: 0, acceptedSharesByPool: nextByPool, status: "unavailable" };
  }

  let delta = 0;
  let measuredPools = 0;
  let baselinePools = 0;
  let resetPools = 0;
  let untrackablePools = 0;

  for (const pool of pools) {
    if (!pool || typeof pool !== "object") continue;
    const rawKey = pool.id ?? pool.POOL;
    if (rawKey == null || String(rawKey).trim() === "") {
      untrackablePools += 1;
      continue;
    }
    const current = getNumber(pool, ["Accepted", "accepted"]);
    if (current == null || !Number.isInteger(current)) continue;
    const key = String(rawKey);
    const previous = numeric(previousByPool[key]);

    if (!Number.isFinite(previous)) {
      nextByPool[key] = Math.floor(current);
      baselinePools += 1;
      continue;
    }
    if (current < previous) {
      nextByPool[key] = Math.floor(current);
      resetPools += 1;
      continue;
    }

    delta += current - previous;
    nextByPool[key] = Math.floor(current);
    measuredPools += 1;
  }

  const status = measuredPools > 0 ? "measured_delta"
    : resetPools > 0 ? "counter_reset"
    : baselinePools > 0 ? "baseline"
    : untrackablePools > 0 ? "untrackable_pool_identity"
    : "unavailable";

  return {
    acceptedSharesDelta: Math.min(1_000_000_000, Math.floor(delta)),
    acceptedSharesByPool: nextByPool,
    status,
  };
}

function locationFromConfig(config) {
  return config.location || { status: "unknown", method: "none" };
}

export function buildWhatsminerObservation({ minerInfo, systemInfo, powerInfo, summary, pools = [], poolsAvailable = true, edevs, config, previousCounters = {}, now = Date.now() }) {
  const boards = boardReadings(edevs, minerInfo["hash-board"]);
  const hashboardsCount = Math.max(0, Math.min(32, Math.floor(numeric(minerInfo["board-num"]) ?? boards.length)));
  const hashrateThS = getNumber(summary, ["hash-average", "hash-realtime", "hash-15min", "hash-1min"]);
  const poolAcceptedWork = numeric(summary["power-on-stats"]?.["total-pool-ths"]);
  const shareCounters = readAcceptedShareCounters(pools, previousCounters.acceptedSharesByPool || {}, poolsAvailable);
  const poolAcceptedWorkThsDelta = poolAcceptedWork == null ? null :
    (Number.isFinite(previousCounters.poolAcceptedWorkThs) && poolAcceptedWork >= previousCounters.poolAcceptedWorkThs
      ? poolAcceptedWork - previousCounters.poolAcceptedWorkThs
      : 0);
  const temps = [
    ...(Array.isArray(summary["board-temperature"]) ? summary["board-temperature"] : []),
    summary["chip-temp-min"], summary["chip-temp-avg"], summary["chip-temp-max"],
    summary["environment-temperature"], powerInfo.temp0,
  ].map(numeric).filter(v => v != null && v >= -20 && v <= 150).slice(0,64);
  const fans = [summary["fan-speed-in"], summary["fan-speed-out"], powerInfo.fanspeed]
    .map(numeric).filter(v => v != null && v >= 0 && v <= 30000).map(Math.floor).slice(0,16);
  const workingValue = String(minerInfo.working ?? "").toLowerCase();
  const workingReported = workingValue === "true" ? true : workingValue === "false" ? false : null;
  const model = String(config.modelOverride || minerInfo.type || "WhatsMiner model unspecified").slice(0,100);
  const firmware = String(config.firmwareOverride || systemInfo.fwversion || "unknown").slice(0,100);
  const controllerBoard = safeCode(config.controllerBoardOverride || systemInfo["control-board-version"]) || "unknown";
  const chipCount = boards.length ? boards.reduce((sum,b)=>sum+b.asicCount,0) : null;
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
        manufacturer: "MicroBT",
        model,
        firmware,
        assetToken: config.assetToken,
        controllerBoard,
        hashboardCount: hashboardsCount,
      },
      asic: {
        chipFamily: "other",
        source: "device_api",
        countTotal: chipCount,
        chipCountSemantics: "effective_chips_reported",
        vendorChipDataCode: chipCodeFromMinerInfo(minerInfo),
      },
      hashboards: boards,
      metrics: {
        hashrateThS,
        acceptedSharesDelta: shareCounters.acceptedSharesDelta,
        acceptedSharesCounterStatus: shareCounters.status,
        rejectedSharesDelta: 0,
        uptimeSeconds: getNumber(summary, ["elapsed"]),
        temperaturesC: temps,
        fanRpm: fans,
        powerWatts: getNumber(summary, ["power-realtime"]) ?? getNumber(powerInfo, ["pin"]),
        inputVoltageV: numeric(powerInfo.vin),
        inputCurrentA: numeric(powerInfo.iin),
        poolAcceptedWorkThsDelta,
        minerWorkingReported: workingReported,
      },
      location: locationFromConfig(config),
    },
    nextCounters: {
      poolAcceptedWorkThs: poolAcceptedWork == null ? (previousCounters.poolAcceptedWorkThs ?? null) : poolAcceptedWork,
      acceptedSharesByPool: shareCounters.acceptedSharesByPool,
    },
  };
}

function required(env, key) {
  const value = String(env[key] || "").trim();
  if (!value) throw new Error("Missing required setting " + key);
  return value;
}

export function loadWhatsminerConfig(env = process.env) {
  const host = required(env, "NEXRA_MINER_HOST");
  if (!isPrivateWhatsminerAddress(host)) throw new Error("NEXRA_MINER_HOST must be a private/local IPv4 address");
  const port = Number(env.NEXRA_MINER_PORT || 4433);
  if (!Number.isInteger(port) || port !== 4433) throw new Error("This adapter supports only WhatsMiner API v3 on TCP 4433");
  const intervalSeconds = Number(env.NEXRA_POLL_INTERVAL_SECONDS || DEFAULT_INTERVAL_SECONDS);
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 30 || intervalSeconds > 86400) throw new Error("Poll interval must be 30–86400 seconds");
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
  const siteToken = String(env.NEXRA_SITE_TOKEN || "").trim() || null;
  const locationMethod = String(env.NEXRA_LOCATION_EVIDENCE_METHOD || "").trim();
  let location = { status: "unknown", method: "none", siteToken: null };
  if (siteToken && locationMethod === "authorized_site_inventory") location = { status: "coarse_verified", method: locationMethod, siteToken };
  else if (siteToken && locationMethod === "authorized_physical_inspection") location = { status: "site_verified", method: locationMethod, siteToken };
  else if (siteToken || locationMethod) throw new Error("Location claims require explicit supported evidence method and site token");
  return {
    host, port, intervalSeconds, gatewayUrl,
    sourceId: required(env, "NEXRA_SOURCE_ID"),
    ingestToken: required(env, "NEXRA_INGEST_TOKEN"),
    assetToken,
    modelOverride: String(env.NEXRA_DEVICE_MODEL || "").trim() || null,
    firmwareOverride: String(env.NEXRA_DEVICE_FIRMWARE || "").trim() || null,
    controllerBoardOverride: String(env.NEXRA_CONTROLLER_BOARD || "").trim() || null,
    consentReceiptId: required(env, "NEXRA_CONSENT_RECEIPT_ID"),
    consentValidFrom, consentValidUntil, location,
    statePath: env.NEXRA_STATE_PATH || join(homedir(), ".nexra", "whatsminer-state.json"),
  };
}

export function requestWhatsminer(host, port, command, param, timeoutMs = 7000) {
  if (!isPrivateWhatsminerAddress(host)) return Promise.reject(new Error("WhatsMiner host must be private/local"));
  if (port !== 4433) return Promise.reject(new Error("WhatsMiner API v3 uses TCP 4433"));
  let request;
  try { request = encodeWhatsminerRequest(command, param); }
  catch (error) { return Promise.reject(error); }
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let buffer = Buffer.alloc(0);
    let expected = null;
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      error ? reject(error) : resolve(value);
    };
    socket.setTimeout(timeoutMs, () => finish(new Error("WhatsMiner API timeout")));
    socket.on("error", () => finish(new Error("WhatsMiner API connection failed")));
    socket.on("data", chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      if (buffer.length > MAX_FRAME_BYTES + 4) return finish(new Error("WhatsMiner API response too large"));
      if (expected == null && buffer.length >= 4) {
        expected = buffer.readUInt32LE(0);
        if (expected < 2 || expected > MAX_FRAME_BYTES) return finish(new Error("Invalid WhatsMiner response length"));
      }
      if (expected != null && buffer.length >= expected + 4) {
        try { finish(null, parseWhatsminerFrame(buffer.subarray(0, expected + 4), command)); }
        catch (error) { finish(error); }
      }
    });
    socket.on("connect", () => socket.write(request));
  });
}

async function readState(path) {
  try {
    const value = JSON.parse(await readFile(path, "utf8"));
    return value && typeof value === "object" ? value : {};
  } catch { return {}; }
}
async function writeState(path, state) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify(state), { mode: 0o600 });
}

export async function collectAndSendWhatsminer(config, { fetchImpl = fetch, requestImpl = requestWhatsminer, now = Date.now() } = {}) {
  const minerResponse = await requestImpl(config.host, config.port, "get.device.info", "miner");
  const systemResponse = await requestImpl(config.host, config.port, "get.device.info", "system");
  const powerResponse = await requestImpl(config.host, config.port, "get.device.info", "power");
  const summaryResponse = await requestImpl(config.host, config.port, "get.miner.status", "summary");
  let pools = [];
  let poolsAvailable = false;
  try {
    const poolsResponse = await requestImpl(config.host, config.port, "get.miner.status", "pools");
    if (Array.isArray(poolsResponse.msg?.pools) && poolsResponse.msg.pools.length > 0) {
      pools = poolsResponse.msg.pools;
      poolsAvailable = true;
    }
  } catch {
    // Pool counters are optional evidence; preserve the last baseline and continue
    // sending independent device telemetry when this firmware/API call is unavailable.
  }
  const edevsResponse = await requestImpl(config.host, config.port, "get.miner.status", "edevs");
  const state = await readState(config.statePath);
  const built = buildWhatsminerObservation({
    minerInfo: minerResponse.msg, systemInfo: systemResponse.msg, powerInfo: powerResponse.msg,
    summary: summaryResponse.msg.summary || {}, pools, poolsAvailable, edevs: edevsResponse.msg.edevs || [],
    config, previousCounters: state[config.sourceId] || {}, now,
  });
  const response = await fetchImpl(config.gatewayUrl + "/v1/telemetry/devices", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + config.ingestToken },
    body: JSON.stringify({ sourceId: config.sourceId, observations: [built.observation] }),
  });
  if (!response.ok) throw new Error("NEXRA gateway rejected telemetry with HTTP " + response.status);
  const result = await response.json();
  state[config.sourceId] = built.nextCounters;
  await writeState(config.statePath, state);
  return { ...result, model: built.observation.device.model, location: built.observation.location.status, nextPollSeconds: config.intervalSeconds };
}

async function main() {
  const config = loadWhatsminerConfig();
  const once = process.argv.includes("--once");
  do {
    try {
      const result = await collectAndSendWhatsminer(config);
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
