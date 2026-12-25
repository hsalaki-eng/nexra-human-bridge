// Cross-Domain Residual Coincidence (CDRC), research-only and fail-closed.
// Inputs must be coarse, lawful, owner-authorized aggregate time series.
// Provenance declarations are assertions to be audited, not cryptographic proof.
// Pool telemetry is context only and is never a local evidence domain.

const median = (values) => {
  const a = [...values].sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

function robustResiduals(values) {
  const clean = values.map(Number);
  if (clean.some((v) => !Number.isFinite(v))) throw new Error("Series must contain only finite numbers");
  const center = median(clean);
  const mad = median(clean.map((v) => Math.abs(v - center)));
  const rms = Math.sqrt(clean.reduce((s, v) => s + (v - center) ** 2, 0) / Math.max(1, clean.length));
  const scale = mad === 0 ? 1.4826 * rms : 1.4826 * mad;
  return { center, scale, z: clean.map((v) => scale > 0 ? (v - center) / scale : 0) };
}

function pearson(a, b) {
  if (a.length !== b.length || a.length < 3) return null;
  const ma = a.reduce((s, v) => s + v, 0) / a.length;
  const mb = b.reduce((s, v) => s + v, 0) / b.length;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] - ma, y = b[i] - mb;
    num += x * y; da += x * x; db += y * y;
  }
  const den = Math.sqrt(da * db);
  return den === 0 ? 0 : num / den;
}

function bestLagCorrelation(a, b, maxLag) {
  let best = { correlation: 0, lag: 0 };
  for (let lag = -maxLag; lag <= maxLag; lag++) {
    const x = [], y = [];
    for (let i = 0; i < a.length; i++) {
      const j = i + lag;
      if (j >= 0 && j < b.length) { x.push(a[i]); y.push(b[j]); }
    }
    const r = pearson(x, y);
    if (r != null && Math.abs(r) > Math.abs(best.correlation)) best = { correlation: r, lag };
  }
  return best;
}

// Circular-shift null preserves within-series ordering/autocorrelation while
// breaking alignment. Small samples remain inconclusive, never "significant".
function circularShiftPValue(a, b, observed, maxLag) {
  if (a.length < 12) return null;
  let exceed = 0, trials = 0;
  for (let shift = maxLag + 1; shift < a.length - maxLag; shift++) {
    const shifted = b.map((_, i) => b[(i + shift) % b.length]);
    const r = Math.abs(bestLagCorrelation(a, shifted, maxLag).correlation);
    if (r >= Math.abs(observed) - 1e-12) exceed++;
    trials++;
  }
  return trials ? (exceed + 1) / (trials + 1) : null;
}

function validProvenance(name, series) {
  const p = series?.provenance;
  if (!p || typeof p.sourceId !== "string" || !p.sourceId.trim() ||
      typeof p.independenceGroup !== "string" || !p.independenceGroup.trim() ||
      p.domain !== name || p.authorization !== "owner-consented" ||
      p.aggregation !== "coarse") {
    return { ok: false, reason: "missing_or_invalid_provenance" };
  }
  return { ok: true, sourceId: p.sourceId.trim(), independenceGroup: p.independenceGroup.trim() };
}

function summarizeDomain(name, series, threshold, persistence) {
  if (!series || !Array.isArray(series.values) || !Array.isArray(series.timestamps) ||
      series.values.length < 12 || series.timestamps.length !== series.values.length) {
    return { name, status: "insufficient", count: series?.values?.length || 0 };
  }
  const provenance = validProvenance(name, series);
  if (!provenance.ok) return { name, status: "insufficient", reason: provenance.reason, count: series.values.length };
  const timestamps = series.timestamps.map((value) => Date.parse(value));
  if (timestamps.some((value) => !Number.isFinite(value))) throw new Error(`${name} timestamps must be valid`);
  if (timestamps.some((value, index) => index > 0 && value <= timestamps[index - 1])) throw new Error(`${name} timestamps must be strictly increasing`);
  const intervals = timestamps.slice(1).map((value, index) => value - timestamps[index]);
  const cadence = median(intervals);
  if (intervals.some((value) => Math.abs(value - cadence) > Math.max(1000, cadence * 0.05))) throw new Error(`${name} sampling cadence must be regular`);
  const { center, scale, z } = robustResiduals(series.values);
  const anomalous = z.map((v) => Math.abs(v) >= threshold);
  const count = anomalous.filter(Boolean).length;
  const longestRun = anomalous.reduce((state, hit) => ({
    run: hit ? state.run + 1 : 0,
    max: Math.max(state.max, hit ? state.run + 1 : 0)
  }), { run: 0, max: 0 }).max;
  return {
    name, status: count >= persistence && longestRun >= 2 ? "persistent_anomaly" : "baseline_or_transient",
    count, windows: z.length, longestRun, center, robustScale: scale, cadenceMs: cadence,
    timestamps, z, sourceId: provenance.sourceId, independenceGroup: provenance.independenceGroup
  };
}

export function evaluateCdrc(input, options = {}) {
  const threshold = options.zThreshold ?? 3.5;
  const persistence = options.minAnomalousWindows ?? 3;
  const maxLag = options.maxLag ?? 1;
  if (!input || typeof input !== "object") throw new Error("CDRC input object required");
  if (!Number.isFinite(threshold) || threshold <= 0 || !Number.isInteger(persistence) || persistence < 2 ||
      !Number.isInteger(maxLag) || maxLag < 0) throw new Error("Invalid CDRC options");

  const domains = {};
  for (const name of ["electrical", "network", "thermal"]) {
    if (input[name] != null) domains[name] = summarizeDomain(name, input[name], threshold, persistence);
  }
  const required = ["electrical", "network"];
  const missing = required.filter((key) => domains[key]?.status === "insufficient" || !domains[key]);
  if (missing.length) {
    return {
      method: "CDRC-0.2", verdict: "insufficient_data", missing,
      domains: Object.fromEntries(Object.entries(domains).map(([k, v]) => [k, { ...v, z: undefined, timestamps: undefined }])),
      poolContextOnly: input.poolContext ?? null
    };
  }

  const e = domains.electrical, n = domains.network;
  if (e.sourceId === n.sourceId || e.independenceGroup === n.independenceGroup) {
    return {
      method: "CDRC-0.2", verdict: "insufficient_independent_sources",
      reason: "electrical_and_network_provenance_not_independent",
      evidence: { electricalSource: e.sourceId, networkSource: n.sourceId },
      caveats: ["Distinct source identifiers and independence groups are required; declarations still need external audit."],
      poolContextOnly: input.poolContext ?? null
    };
  }
  if (e.timestamps.length !== n.timestamps.length || e.timestamps.some((t, i) => t !== n.timestamps[i])) {
    throw new Error("electrical and network timestamps must match exactly");
  }
  if (domains.thermal?.status !== "insufficient" && domains.thermal &&
      (domains.thermal.timestamps.length !== e.timestamps.length || domains.thermal.timestamps.some((t, i) => t !== e.timestamps[i]))) {
    throw new Error("thermal timestamps must match the local evidence time axis");
  }

  const aligned = bestLagCorrelation(e.z, n.z, maxLag);
  const pValue = circularShiftPValue(e.z, n.z, aligned.correlation, maxLag);
  const bothPersistent = e.status === "persistent_anomaly" && n.status === "persistent_anomaly";
  const statisticallySupported = pValue != null && pValue <= 0.05 && Math.abs(aligned.correlation) >= 0.55;
  const thermalSupport = domains.thermal?.status === "persistent_anomaly";
  const verdict = bothPersistent && statisticallySupported
    ? "cross_domain_candidate_requires_independent_review" : "no_local_candidate";

  return {
    method: "CDRC-0.2", verdict,
    confidenceBand: verdict === "no_local_candidate" ? "not_established" :
      thermalSupport ? "stronger_cross_domain_support" : "provisional_cross_domain_support",
    evidence: {
      electrical: e.status, network: n.status, thermal: domains.thermal?.status ?? "not_provided",
      declaredIndependentSources: true, bestLag: aligned.lag,
      correlation: Number(aligned.correlation.toFixed(4)),
      permutationPValue: pValue == null ? null : Number(pValue.toFixed(4)), thermalSupport
    },
    caveats: [
      "Provenance and independence-group declarations are not cryptographically verified.",
      "An anomaly is not proof of cryptocurrency mining.",
      "Correlation does not establish causation or device location.",
      "Pool telemetry is excluded from local scoring.",
      "Requires lawful, owner-consented, independent, coarse measurements and human review."
    ],
    domains: Object.fromEntries(Object.entries(domains).map(([k, v]) => [k, { ...v, z: undefined }])),
    poolContextOnly: input.poolContext ?? null
  };
}
