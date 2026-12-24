const COUNTIES = ["ورامین", "پاکدشت", "پیشوا", "قرچک", "دماوند", "فیروزکوه", "پردیس"];
const LOCAL_MAPPING_METHODS = ["dhcp_lease", "router_arp", "switch_port"];

function count(value) {
  const parsed = Number(value ?? 0);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
}

function iso(value) {
  return value == null ? null : new Date(value).toISOString();
}

/**
 * Aggregate-only readiness for local miner discovery.
 * An owner-operated router can map a private LAN client through DHCP/ARP/switch
 * leases; ISP subscriber and CGNAT translation records are not mandatory for
 * that path. No IPs, MACs, pool URLs or device identifiers are returned.
 */
export async function buildLocalDetectionReadiness(db) {
  const [sourcesResult, flowsResult, devicesResult, locationsResult] = await Promise.all([
    db.query(`
      SELECT
        COUNT(*)::int AS registered_sources,
        COUNT(*) FILTER (WHERE enabled = TRUE AND authorization_verified = TRUE)::int AS active_sources,
        COUNT(*) FILTER (WHERE enabled = TRUE AND authorization_verified = TRUE
          AND source_type IN ('ipfix','netflow_v5','netflow_v9'))::int AS flow_sources,
        COUNT(*) FILTER (WHERE enabled = TRUE AND authorization_verified = TRUE
          AND source_type = 'endpoint_agent')::int AS endpoint_sources,
        MAX(last_seen_at) FILTER (WHERE enabled = TRUE AND authorization_verified = TRUE) AS last_seen_at
      FROM radar_authorized_telemetry_sources
    `),
    db.query(`
      SELECT
        COUNT(*)::int AS flow_records,
        COUNT(*) FILTER (WHERE classification = 'miner_candidate')::int AS miner_candidates,
        COUNT(*) FILTER (WHERE classification = 'verified_local_miner')::int AS verified_local_miners,
        COUNT(*) FILTER (WHERE evidence_metadata->>'protocolSequenceVerified' = 'true'
          AND repeated_session_count >= 2)::int AS protocol_verified_flows,
        COUNT(*) FILTER (WHERE evidence_metadata->>'localNetworkMappingMethod'
          IN ('dhcp_lease','router_arp','switch_port'))::int AS local_mapped_flows,
        MAX(observed_end_at) AS last_flow_observed_at
      FROM radar_authorized_flow_evidence
      WHERE expires_at > NOW()
    `),
    db.query(`
      SELECT
        COUNT(*)::int AS device_observations,
        COUNT(*) FILTER (WHERE classification = 'active_mining_confirmed')::int AS active_mining_devices,
        COUNT(*) FILTER (WHERE classification = 'active_mining_confirmed' AND location_status = 'site_verified')::int AS site_verified_active_mining_devices,
        COUNT(*) FILTER (WHERE classification = 'active_mining_confirmed' AND location_status = 'coarse_verified')::int AS coarse_location_active_mining_devices,
        MAX(observed_at) AS last_observed_at
      FROM radar_authorized_device_telemetry
      WHERE expires_at > NOW()
    `),
    db.query(`
      SELECT COUNT(*)::int AS verified_locations
      FROM radar_authorized_locations
      WHERE verified = TRUE AND county = ANY($1::text[])
    `, [COUNTIES]),
  ]);

  const sources = sourcesResult.rows?.[0] || {};
  const flows = flowsResult.rows?.[0] || {};
  const devices = devicesResult.rows?.[0] || {};
  const locations = locationsResult.rows?.[0] || {};

  const activeSources = count(sources.active_sources);
  const flowSources = count(sources.flow_sources);
  const endpointSources = count(sources.endpoint_sources);
  const flowRecords = count(flows.flow_records);
  const minerCandidates = count(flows.miner_candidates);
  const verifiedLocalMiners = count(flows.verified_local_miners);
  const protocolVerifiedFlows = count(flows.protocol_verified_flows);
  const localMappedFlows = count(flows.local_mapped_flows);
  const deviceObservations = count(devices.device_observations);
  const activeMiningDevices = count(devices.active_mining_devices);
  const siteVerifiedActiveMiningDevices = count(devices.site_verified_active_mining_devices);
  const coarseLocationActiveMiningDevices = count(devices.coarse_location_active_mining_devices);
  const verifiedLocations = count(locations.verified_locations);

  let status = "evidence_under_review";
  if (verifiedLocalMiners > 0 || siteVerifiedActiveMiningDevices > 0) status = "verified_local_miner_detected";
  else if (minerCandidates > 0) status = "miner_candidate_detected";
  else if (activeSources === 0) status = "awaiting_owner_authorized_source";
  else if (flowRecords === 0 && deviceObservations === 0) status = "awaiting_router_or_device_telemetry";
  else if (activeMiningDevices > 0) status = "device_mining_activity_observed_site_unverified";
  else if (protocolVerifiedFlows === 0) status = "awaiting_stratum_protocol_evidence";
  else if (localMappedFlows === 0 && verifiedLocations === 0) status = "awaiting_time_aligned_site_mapping";

  let nextOperationalDependency = "Review current evidence and preserve the distinction between candidates and verified local miners.";
  if (verifiedLocalMiners > 0 || siteVerifiedActiveMiningDevices > 0) {
    nextOperationalDependency = "Review the verified local miner evidence and its site authorization.";
  } else if (minerCandidates > 0) {
    nextOperationalDependency = "Resolve time-aligned local device mapping and a verified in-scope site before promoting this candidate to a verified local miner.";
  } else if (activeMiningDevices > 0) {
    nextOperationalDependency = "Map the owner-consented device observation to a verified in-scope site before treating it as a verified local miner.";
  } else if (activeSources === 0) {
    nextOperationalDependency = "Register an owner-operated router/IPFIX exporter or an owner-consented ASIC agent. ISP access is not required for the local-router path.";
  } else if (flowRecords === 0 && deviceObservations === 0) {
    nextOperationalDependency = "Start the registered router exporter or device agent and send the first telemetry batch to the gateway.";
  } else if (protocolVerifiedFlows === 0) {
    nextOperationalDependency = "Provide repeated Stratum protocol-sequence evidence; pool IPs, DNS, ports and GeoIP alone are not mining proof.";
  } else if (localMappedFlows === 0 && verifiedLocations === 0) {
    nextOperationalDependency = "Provide time-aligned DHCP/ARP/switch-port mapping and a verified in-scope site record.";
  }

  return {
    status,
    geographicScope: COUNTIES,
    sources: {
      registered: count(sources.registered_sources),
      activeAuthorized: activeSources,
      flowSources,
      endpointSources,
      lastSeenAt: iso(sources.last_seen_at),
    },
    evidence: {
      retainedFlowRecords: flowRecords,
      minerCandidates,
      verifiedLocalMiners,
      protocolVerifiedFlows,
      localMappedFlows,
      lastFlowObservedAt: iso(flows.last_flow_observed_at),
    },
    deviceTelemetry: {
      retainedObservations: deviceObservations,
      activeMiningDevices,
      siteVerifiedActiveMiningDevices,
      coarseLocationActiveMiningDevices,
      lastObservedAt: iso(devices.last_observed_at),
    },
    verifiedLocations,
    requiredEvidence: [
      { type: "owner_authorized_router_netflow_or_ipfix", status: flowSources > 0 ? "available" : "missing", purpose: "observe repeated client-to-pool flows at an owner-operated router; no ISP feed is required" },
      { type: "stratum_protocol_sequence", status: protocolVerifiedFlows > 0 ? "available" : "missing", purpose: "distinguish mining sessions from ordinary traffic" },
      { type: "time_aligned_local_device_mapping", status: localMappedFlows > 0 ? "available" : "missing", acceptedMethods: LOCAL_MAPPING_METHODS, purpose: "map a private LAN client to a device lease at the registered site; DHCP/ARP/switch mapping replaces ISP subscriber/CGNAT records" },
      { type: "verified_in_scope_site", status: verifiedLocations > 0 ? "available" : "missing", purpose: "anchor local attribution to a registered site" },
      { type: "source_authorization_record", status: activeSources > 0 ? "available" : "missing", purpose: "record owner authorization for each telemetry source" },
    ],
    optionalEvidence: [
      { type: "isp_subscriber_or_cgnat_translation", requiredFor: "ISP-boundary telemetry only", requiredForOwnerRouter: false },
      { type: "owner_consented_asic_endpoint_telemetry", requiredFor: "independent device corroboration", requiredForRouterFlowCandidate: false },
    ],
    nextOperationalDependency,
    prohibitedShortcuts: ["pool endpoint IP", "CDN/proxy edge IP", "ASN", "RDAP country", "GeoIP", "open port", "historical report"],
    privacy: "Aggregate counts only; no client IPs, MACs, pool URLs, device references or exact coordinates are returned.",
    evidenceScope: "authorized_network_and_owner_consented_device_telemetry",
  };
}
