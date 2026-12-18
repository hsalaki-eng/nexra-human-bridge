// NEXRA Telemetry Normalizer v1
// Strict allowlist + coarse quantization. Accepts only owner-consented canonical observations.
// Never accepts or forwards raw packets, IP/MAC/serial/DNA, worker names, pool usernames or credentials.

const CHIP_FAMILIES = new Set(["BM1362","BM1366","BM1368","BM1370","BM1398","BM1489","other","unknown"]);
const ASIC_SOURCES = new Set(["device_api","local_bus_readout","physical_inspection","unknown"]);
const LOCATION_METHODS = new Set(["none","authorized_site_inventory","authorized_physical_inspection","owner_opt_in_gps"]);

function finite(value) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}
function bounded(value, name, min, max) {
  const n = finite(value);
  if (n == null || n < min || n > max) throw new Error(name + " out of range");
  return n;
}
function quantize(value, step) {
  const n = finite(value);
  return n == null ? null : Math.round(n / step) * step;
}
function text(value, name, max = 100) {
  if (typeof value !== "string" || !value.trim()) throw new Error(name + " required");
  return value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max);
}
function iso(value, name) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new Error("Invalid " + name);
  return new Date(ms).toISOString();
}
function optionalBand(value, step, min, max, name) {
  if (value == null) return null;
  return quantize(bounded(value, name, min, max), step);
}
function countBand(value, name, max = 1e9) {
  if (value == null) return 0;
  return Math.max(0, Math.round(bounded(value, name, 0, max) / 10) * 10);
}

export function normalizeTelemetryObservation(input, { now = Date.now() } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Canonical observation object required");
  const observedAt = iso(input.observedAt, "observedAt");
  const consent = input.consent || {};
  if (consent.basis !== "owner_explicit_consent" || consent.revoked === true) throw new Error("Active owner consent required");
  const receiptId = text(consent.receiptId, "consent receipt", 120);
  if (receiptId.length < 8) throw new Error("Consent receipt is too short");
  const validFrom = iso(consent.validFrom, "consent.validFrom");
  const validUntil = iso(consent.validUntil, "consent.validUntil");
  const from = Date.parse(validFrom), until = Date.parse(validUntil), observed = Date.parse(observedAt);
  if (until <= from || now < from || now > until || observed < from || observed > until) throw new Error("Consent is expired or observation is outside its validity window");

  const device = input.device || {};
  const assetToken = text(device.assetToken, "pseudonymous assetToken", 128);
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(assetToken)) throw new Error("assetToken must be a 20–128 character pseudonymous token");
  const manufacturer = text(device.manufacturer, "manufacturer", 80);
  const model = text(device.model, "model", 100);
  const firmware = text(device.firmware || "unknown", "firmware", 100);
  const controllerBoard = typeof device.controllerBoard === "string"
    ? device.controllerBoard.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 60) || null : null;

  const asic = input.asic || {};
  const chipFamily = CHIP_FAMILIES.has(asic.chipFamily) ? asic.chipFamily : "unknown";
  const asicSource = ASIC_SOURCES.has(asic.source) ? asic.source : "unknown";
  const countTotal = asic.countTotal == null ? null : countBand(asic.countTotal, "ASIC count", 10000);

  const rawMetrics = input.metrics || {};
  const metrics = {
    hashrateThS: optionalBand(rawMetrics.hashrateThS, 5, 0, 1000000, "hashrateThS"),
    acceptedSharesDelta: countBand(rawMetrics.acceptedSharesDelta, "acceptedSharesDelta"),
    rejectedSharesDelta: countBand(rawMetrics.rejectedSharesDelta, "rejectedSharesDelta"),
    uptimeSeconds: rawMetrics.uptimeSeconds == null ? null : quantize(bounded(rawMetrics.uptimeSeconds, "uptimeSeconds", 0, 315360000), 3600),
    temperaturesC: Array.isArray(rawMetrics.temperaturesC)
      ? rawMetrics.temperaturesC.slice(0, 8).map(v => quantize(bounded(v, "temperature", -20, 150), 5)) : [],
    fanRpm: Array.isArray(rawMetrics.fanRpm)
      ? rawMetrics.fanRpm.slice(0, 4).map(v => quantize(bounded(v, "fanRpm", 0, 30000), 250)) : [],
    powerWatts: optionalBand(rawMetrics.powerWatts, 100, 0, 1000000, "powerWatts"),
    inputVoltageV: optionalBand(rawMetrics.inputVoltageV, 5, 0, 1000, "inputVoltageV"),
    inputCurrentA: optionalBand(rawMetrics.inputCurrentA, 1, 0, 10000, "inputCurrentA"),
    poolAcceptedWorkThsDelta: null,
    minerWorkingReported: typeof rawMetrics.minerWorkingReported === "boolean" ? rawMetrics.minerWorkingReported : null
  };
  if (Array.isArray(rawMetrics.temperaturesC) && rawMetrics.temperaturesC.length > 64) throw new Error("Too many temperature readings");
  if (Array.isArray(rawMetrics.fanRpm) && rawMetrics.fanRpm.length > 16) throw new Error("Too many fan readings");

  const rawLocation = input.location || { status: "unknown", method: "none" };
  const status = rawLocation.status || "unknown";
  const method = rawLocation.method || "none";
  if (!["unknown","coarse_verified","site_verified"].includes(status) || !LOCATION_METHODS.has(method)) throw new Error("Unsupported location evidence");
  if (status === "unknown" && method !== "none") throw new Error("Unknown location must use method none");
  if (status === "coarse_verified" && !["authorized_site_inventory","owner_opt_in_gps"].includes(method)) throw new Error("Coarse location needs an approved evidence method");
  if (status === "site_verified" && method !== "authorized_physical_inspection") throw new Error("Site verification requires authorized physical inspection");
  const siteToken = status === "unknown" ? null : text(rawLocation.siteToken, "pseudonymous siteToken", 128);
  if (siteToken && !/^[A-Za-z0-9_-]{16,128}$/.test(siteToken)) throw new Error("Invalid pseudonymous siteToken");

  // Intentionally omit per-chain/hashboard detail and all raw API/vendor payloads.
  return {
    observedAt,
    consent: { basis: "owner_explicit_consent", receiptId, validFrom, validUntil, revoked: false },
    device: {
      manufacturer, model, firmware, assetToken, controllerBoard,
      hashboardCount: Math.max(0, Math.min(32, Math.round(bounded(device.hashboardCount ?? 0, "hashboardCount", 0, 32))))
    },
    asic: { chipFamily, source: asicSource, countTotal, chipCountSemantics: "coarse_band" },
    hashboards: [],
    metrics,
    location: { status, method, siteToken }
  };
}

export function normalizeTelemetryBatch(observations, options = {}) {
  if (!Array.isArray(observations) || observations.length < 1 || observations.length > 100) throw new Error("Batch must contain 1–100 observations");
  return observations.map(item => normalizeTelemetryObservation(item, options));
}
