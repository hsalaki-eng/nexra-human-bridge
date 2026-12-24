/**
 * Privacy-preserving behavioral screening for authorized NetFlow/IPFIX summaries.
 *
 * IMPORTANT:
 * - This is a coarse flow-behavior screen, NOT a Stratum protocol decoder.
 * - NetFlow/IPFIX counters do not expose application messages; never label this
 *   output as protocol-verified mining evidence.
 * - Callers must supply opaque, rotating client/destination references rather
 *   than raw IPs, MACs, pool URLs, or subscriber identifiers.
 */
const MIN_SESSION_MS = 5 * 60 * 1000;
const WINDOW_MS = 6 * 60 * 60 * 1000;
const MIN_REPEATED_SESSIONS = 4;

function finiteNonNegative(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new TypeError(`${field} must be a finite non-negative number`);
  return n;
}

function normalizeFlow(flow) {
  if (!flow || typeof flow !== "object") throw new TypeError("Each flow must be an object");
  for (const key of ["clientRefHash", "destinationRefHash"]) {
    if (typeof flow[key] !== "string" || !flow[key].trim()) {
      throw new TypeError(`${key} must be a non-empty opaque reference`);
    }
  }
  const protocol = String(flow.transport || "").toLowerCase();
  if (protocol !== "tcp") return null;
  const start = Date.parse(flow.startAt);
  const end = Date.parse(flow.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new TypeError("Flow timestamps must be valid and endAt must not precede startAt");
  }
  const port = Number(flow.destinationPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new TypeError("destinationPort must be 1..65535");
  return {
    clientRefHash: flow.clientRefHash,
    destinationRefHash: flow.destinationRefHash,
    destinationPort: port,
    start,
    end,
    durationMs: end - start,
    bytesIn: finiteNonNegative(flow.bytesIn ?? 0, "bytesIn"),
    bytesOut: finiteNonNegative(flow.bytesOut ?? 0, "bytesOut"),
    packetsIn: finiteNonNegative(flow.packetsIn ?? 0, "packetsIn"),
    packetsOut: finiteNonNegative(flow.packetsOut ?? 0, "packetsOut"),
  };
}

export function screenAuthorizedFlowBehavior({ authorizedTelemetry = false, flows = [] } = {}) {
  if (!authorizedTelemetry) {
    return {
      status: "not_screened",
      classification: "not_established",
      reason: "authorized_telemetry_required",
      protocolVerified: false,
      miningProtocolSequence: false,
      candidateGroups: [],
    };
  }
  if (!Array.isArray(flows)) throw new TypeError("flows must be an array");

  const normalized = flows.map(normalizeFlow).filter(Boolean);
  const groups = new Map();
  for (const flow of normalized) {
    const key = [flow.clientRefHash, flow.destinationRefHash, flow.destinationPort].join("|");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(flow);
  }

  const candidateGroups = [];
  for (const sessions of groups.values()) {
    sessions.sort((a, b) => a.start - b.start);
    let best = [];
    for (let i = 0; i < sessions.length; i++) {
      const window = sessions.filter((s) => s.start >= sessions[i].start && s.start <= sessions[i].start + WINDOW_MS);
      if (window.length > best.length) best = window;
    }
    const sustained = best.filter((s) => s.durationMs >= MIN_SESSION_MS);
    if (sustained.length < MIN_REPEATED_SESSIONS) continue;

    const bytesIn = sustained.reduce((n, s) => n + s.bytesIn, 0);
    const bytesOut = sustained.reduce((n, s) => n + s.bytesOut, 0);
    const packetsIn = sustained.reduce((n, s) => n + s.packetsIn, 0);
    const packetsOut = sustained.reduce((n, s) => n + s.packetsOut, 0);
    const totalBytes = bytesIn + bytesOut;
    const totalPackets = packetsIn + packetsOut;
    if (totalBytes === 0 || totalPackets === 0) continue;

    // This is a deliberately conservative behavioral heuristic, not a learned
    // mining classifier and not evidence of Stratum messages or accepted shares.
    const durationConsistency = sustained.filter((s) => s.durationMs >= MIN_SESSION_MS).length / sustained.length;
    const bidirectional = bytesIn > 0 && bytesOut > 0 && packetsIn > 0 && packetsOut > 0;
    const byteAsymmetry = Math.min(bytesIn, bytesOut) / Math.max(bytesIn, bytesOut);
    const score = Math.round(
      Math.min(35, sustained.length * 5) +
      (durationConsistency >= 0.9 ? 20 : 0) +
      (bidirectional ? 10 : 0) +
      (byteAsymmetry <= 0.5 ? 10 : 0)
    );

    candidateGroups.push({
      classification: "repeated_sustained_tcp_behavior",
      behavioralScreenScore: Math.min(score, 75),
      sessionCount: sustained.length,
      windowHours: 6,
      durationConsistency: Number(durationConsistency.toFixed(3)),
      bidirectional,
      byteAsymmetry: Number(byteAsymmetry.toFixed(3)),
      totalBytes,
      totalPackets,
      protocolVerified: false,
      miningProtocolSequence: false,
      requiresProtocolInspection: true,
      requiresTimeAlignedLocalDeviceMapping: true,
    });
  }

  return {
    status: "screened",
    classification: candidateGroups.length ? "behavioral_candidates_require_confirmation" : "no_behavioral_candidate",
    inputTcpFlows: normalized.length,
    candidateGroupCount: candidateGroups.length,
    protocolVerified: false,
    miningProtocolSequence: false,
    evidenceScope: "authorized_netflow_behavioral_screen_only",
    candidateGroups,
  };
}
