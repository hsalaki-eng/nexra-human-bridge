import { isIP } from "node:net";

/**
 * Privacy-preserving feature extraction for authorized NetFlow/IPFIX mining analysis.
 * This module does not classify on ports, ASN, GeoIP or pool IP alone. It emits
 * session/window features for a separately validated mining-traffic model.
 */
function finiteNonNegative(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${field} must be a non-negative number`);
  return n;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + ((sorted[upper] - sorted[lower]) * (position - lower));
}

function coefficientOfVariation(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (!mean) return 0;
  const variance = values.reduce((sum, n) => sum + ((n - mean) ** 2), 0) / values.length;
  return Math.sqrt(variance) / mean;
}

/**
 * Each input is one unidirectional flow record from an authorized exporter.
 * Required: clientIp, destinationIp, destinationPort, transport, direction,
 * observedStart, observedEnd, bytes, packets. No payload is accepted or stored.
 */
export function extractMiningFlowFeatures(records = []) {
  if (!Array.isArray(records)) throw new Error("records must be an array");
  if (records.length > 20000) throw new Error("feature window cannot exceed 20000 flow records");
  const sessions = new Map();

  for (const record of records) {
    if (!record || !["outbound", "inbound"].includes(record.direction)) {
      throw new Error("direction must be outbound or inbound");
    }
    const keyParts = [
      String(record.clientIp || ""), String(record.destinationIp || ""),
      String(record.destinationPort ?? ""), String(record.transport || ""),
    ];
    if (keyParts.some((part) => !part)) throw new Error("flow session key fields are required");
    if (!["tcp", "udp"].includes(keyParts[3])) throw new Error("transport must be tcp or udp");
    if (!Number.isInteger(Number(keyParts[2])) || Number(keyParts[2]) < 1 || Number(keyParts[2]) > 65535) throw new Error("destinationPort must be between 1 and 65535");
    if (isIP(keyParts[0]) === 0 || isIP(keyParts[1]) === 0) throw new Error("flow IP addresses must be valid");
    const start = Date.parse(record.observedStart);
    const end = Date.parse(record.observedEnd);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
      throw new Error("invalid flow timestamps");
    }
    const bytes = finiteNonNegative(record.bytes, "bytes");
    const packets = finiteNonNegative(record.packets, "packets");
    if (!Number.isInteger(packets)) throw new Error("packets must be an integer");
    const key = keyParts.join("|");
    if (!sessions.has(key)) sessions.set(key, {
      clientIp: keyParts[0], destinationIp: keyParts[1],
      destinationPort: Number(keyParts[2]), transport: keyParts[3],
      outbound: { bytes: 0, packets: 0, sizes: [] },
      inbound: { bytes: 0, packets: 0, sizes: [] },
      starts: [], ends: [], records: 0,
    });
    const session = sessions.get(key);
    const direction = session[record.direction];
    direction.bytes += bytes;
    direction.packets += packets;
    if (packets > 0) direction.sizes.push(bytes / packets);
    session.starts.push(start);
    session.ends.push(end);
    session.records += 1;
  }

  return [...sessions.values()].map((session) => {
    const out = session.outbound;
    const inbound = session.inbound;
    const allStarts = [...session.starts].sort((a, b) => a - b);
    const durationMs = Math.max(...session.ends) - Math.min(...allStarts);
    const intervalsMs = allStarts.slice(1).map((value, index) => value - allStarts[index]).filter((n) => n > 0);
    const totalBytes = out.bytes + inbound.bytes;
    const totalPackets = out.packets + inbound.packets;
    const ratio = (out.bytes + 1) / (inbound.bytes + 1);
    const outboundMean = out.packets ? out.bytes / out.packets : 0;
    const inboundMean = inbound.packets ? inbound.bytes / inbound.packets : 0;
    return {
      clientIp: session.clientIp,
      destinationIp: session.destinationIp,
      destinationPort: session.destinationPort,
      transport: session.transport,
      flowRecordCount: session.records,
      durationMs,
      totalBytes,
      totalPackets,
      outboundBytes: out.bytes,
      inboundBytes: inbound.bytes,
      outboundPackets: out.packets,
      inboundPackets: inbound.packets,
      outboundInboundByteRatio: ratio,
      outboundMeanPacketSize: outboundMean,
      inboundMeanPacketSize: inboundMean,
      packetSizeRatio: (outboundMean + 1) / (inboundMean + 1),
      outboundPacketRate: durationMs > 0 ? out.packets / (durationMs / 1000) : 0,
      inboundPacketRate: durationMs > 0 ? inbound.packets / (durationMs / 1000) : 0,
      interFlowIntervalMedianMs: percentile(intervalsMs, 0.5),
      interFlowIntervalCv: coefficientOfVariation(intervalsMs),
      bidirectionalObserved: out.packets > 0 && inbound.packets > 0,
      payloadInspected: false,
      evidenceUse: "feature_extraction_only_not_a_miner_verdict",
    };
  });
}
