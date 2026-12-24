/**
 * Privacy-preserving behavioral screening for owner-authorized NetFlow/IPFIX.
 *
 * This is a recurring TCP-session triage screen, NOT a mining classifier or
 * Stratum decoder. Inputs must be authorized and use opaque references.
 * sessionRefHash must identify one TCP connection across exporter-split records;
 * without it, flow records cannot safely be counted as distinct sessions.
 */
const MIN_SESSION_MS = 5 * 60 * 1000;
const WINDOW_MS = 6 * 60 * 60 * 1000;
const MAX_EXPORTER_GAP_MS = 2 * 60 * 1000;
const MIN_REPEATED_SESSIONS = 4;
const MIN_TOTAL_SUSTAINED_MS = 30 * 60 * 1000;

function finiteNonNegative(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new TypeError(`${field} must be a finite non-negative number`);
  }
  return n;
}

function normalizeFlow(flow) {
  if (!flow || typeof flow !== "object") throw new TypeError("Each flow must be an object");
  for (const key of ["clientRefHash", "destinationRefHash", "sessionRefHash"]) {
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
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new TypeError("destinationPort must be 1..65535");
  }
  return {
    clientRefHash: flow.clientRefHash,
    destinationRefHash: flow.destinationRefHash,
    sessionRefHash: flow.sessionRefHash,
    destinationPort: port,
    start,
    end,
  };
}

function mergeSessionRecords(records) {
  records.sort((a, b) => a.start - b.start || a.end - b.end);
  const intervals = [];
  for (const record of records) {
    const current = intervals[intervals.length - 1];
    if (current && record.start <= current.end + MAX_EXPORTER_GAP_MS) {
      current.end = Math.max(current.end, record.end);
    } else {
      intervals.push({ start: record.start, end: record.end });
    }
  }
  return {
    start: intervals[0].start,
    end: intervals[intervals.length - 1].end,
    durationMs: intervals.reduce((sum, interval) => sum + interval.end - interval.start, 0),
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
    if (!groups.has(key)) groups.set(key, new Map());
    const sessions = groups.get(key);
    if (!sessions.has(flow.sessionRefHash)) sessions.set(flow.sessionRefHash, []);
    sessions.get(flow.sessionRefHash).push(flow);
  }

  const candidateGroups = [];
  for (const sessionMap of groups.values()) {
    const sessions = [...sessionMap.values()]
      .map(mergeSessionRecords)
      .filter((session) => session.durationMs >= MIN_SESSION_MS)
      .sort((a, b) => a.start - b.start);

    let best = [];
    for (let i = 0; i < sessions.length; i++) {
      const window = sessions.filter(
        (session) => session.start >= sessions[i].start &&
          session.start <= sessions[i].start + WINDOW_MS
      );
      const totalDuration = window.reduce((sum, session) => sum + session.durationMs, 0);
      if (window.length > best.length ||
          (window.length === best.length && totalDuration >
            best.reduce((sum, session) => sum + session.durationMs, 0))) {
        best = window;
      }
    }

    const totalSustainedDurationMs = best.reduce((sum, session) => sum + session.durationMs, 0);
    if (best.length < MIN_REPEATED_SESSIONS ||
        totalSustainedDurationMs < MIN_TOTAL_SUSTAINED_MS) continue;

    const gaps = best.slice(1).map((session, index) =>
      Math.max(0, session.start - best[index].end)
    );
    const medianInterSessionGapMs = gaps.length
      ? [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)]
      : null;

    candidateGroups.push({
      classification: "repeated_sustained_tcp_behavior",
      sessionCount: best.length,
      windowHours: 6,
      totalSustainedDurationMs,
      medianInterSessionGapMs,
      protocolVerified: false,
      miningProtocolSequence: false,
      requiresProtocolInspection: true,
      requiresTimeAlignedLocalDeviceMapping: true,
      triageOnly: true,
    });
  }

  return {
    status: "screened",
    classification: candidateGroups.length
      ? "behavioral_candidates_require_confirmation"
      : "no_behavioral_candidate",
    inputTcpFlowRecords: normalized.length,
    candidateGroupCount: candidateGroups.length,
    protocolVerified: false,
    miningProtocolSequence: false,
    evidenceScope: "authorized_netflow_session_behavior_only",
    candidateGroups,
  };
}
