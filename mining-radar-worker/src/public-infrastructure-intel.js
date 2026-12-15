import { isIP } from "node:net";

/**
 * Public infrastructure inventory only.
 * This module resolves explicitly configured public mining-pool hostnames and
 * enriches the resulting public IPs with routing/registration metadata.
 * It does not scan address ranges, probe ports, or identify pool clients/miners.
 */

const USER_AGENT = "NEXRA-Mining-Radar/0.1 (+public-infrastructure-inventory)";
const TIMEOUT_MS = Number(process.env.INTEL_REQUEST_TIMEOUT_MS || 12000);

export const PUBLIC_INFRASTRUCTURE_SEEDS = [
  {
    hostname: "pool.rabidmining.com",
    provider: "Rabid Mining",
    role: "public_pool_api",
    evidenceUrl: "https://pool.rabidmining.com/api/pool/etc/summary",
    evidenceNote: "Hostname is used by the existing NEXRA collector as a public pool API endpoint.",
  },
  {
    hostname: "stratum.zeropointpool.com",
    provider: "ZeroPoint Labs",
    role: "public_stratum_pool",
    evidenceUrl: "https://zeropointpool.com/network/",
    evidenceNote: "Operator publishes this hostname as its live Stratum entry server.",
  },
  {
    hostname: "eu.emcd.network",
    provider: "EMCD",
    role: "public_stratum_pool",
    evidenceUrl: "https://help.emcd.io/en/articles/16624296-how-to-connect-to-the-emcd-pool-and-start-mining-ethereum-classic-etc",
    evidenceNote: "Official ETC connection guide lists this Europe Stratum endpoint.",
  },
  {
    hostname: "us.emcd.network",
    provider: "EMCD",
    role: "public_stratum_pool",
    evidenceUrl: "https://help.emcd.io/en/articles/16624296-how-to-connect-to-the-emcd-pool-and-start-mining-ethereum-classic-etc",
    evidenceNote: "Official ETC connection guide lists this America Stratum endpoint.",
  },
  {
    hostname: "ir.emcd.io",
    provider: "EMCD",
    role: "iran_regional_stratum_pool",
    regionLabel: "Iran (provider-designated endpoint; physical hosting location unverified)",
    endpointHints: [
      { coin: "BTC", protocol: "Stratum", ports: [3333, 443, 3339] },
      { coin: "LTC/DOGE", protocol: "Stratum", ports: [3434, 21] },
    ],
    evidenceUrl: "https://t.me/s/EMCDnewspersian?before=263",
    evidenceNote: "EMCD Persian public channel lists ir.emcd.io for BTC and LTC/DOGE Stratum connections; provider-designated Iran endpoint, not evidence of miner location.",
  },
  {
    hostname: "gate.emcd.io",
    provider: "EMCD",
    role: "iran_regional_stratum_failover",
    regionLabel: "Iran-related failover endpoint (physical hosting location unverified)",
    endpointHints: [
      { coin: "BTC", protocol: "Stratum", ports: [3333, 443, 3339] },
    ],
    evidenceUrl: "https://t.me/s/EMCDnewspersian?before=263",
    evidenceNote: "EMCD Persian public channel lists gate.emcd.io as an alternate BTC connection endpoint; regional role is provider-documented, physical location is unverified.",
  },
  {
    hostname: "btc-ir.pecpool.com",
    provider: "PECPool",
    role: "iran_regional_stratum_pool",
    regionLabel: "Iran (provider-designated endpoint; physical hosting location unverified)",
    endpointHints: [
      { coin: "BTC", protocol: "Stratum", ports: [8443, 443, 25] },
    ],
    evidenceUrl: "https://pecpool.com/updates/17-new-bitcoin-pool-server-in-iran-powered-by-pecpool/",
    evidenceNote: "PECPool publicly announced a dedicated Bitcoin pool server for Iran; endpoint label does not prove physical hosting or miner location.",
  },
  {
    hostname: "btc.pecpool.cc",
    provider: "PECPool",
    role: "iran_regional_stratum_alternate",
    regionLabel: "Iran-related alternate endpoint (physical hosting location unverified)",
    endpointHints: [
      { coin: "BTC", protocol: "Stratum", ports: [8443, 443, 25] },
    ],
    evidenceUrl: "https://pecpool.com/fa/articles/96-%D8%AE%D8%B7%D8%A7%DB%8C-%D8%A7%D8%AA%D8%B5%D8%A7%D9%84-pool-%D8%AE%D8%B7%D8%A7%D9%87%D8%A7%DB%8C-%D8%B1%D8%A7%DB%8C%D8%AC-%D9%88-%D8%B1%D8%A7%D9%87-%D8%AD%D9%84-%D9%87%D8%A7/",
    evidenceNote: "PECPool support article lists this alternate Iran connection hostname and Stratum ports; physical hosting location remains unverified.",
  },
  {
    hostname: "eu.litecoinpool.org",
    provider: "Litecoinpool",
    role: "public_stratum_pool",
    evidenceUrl: "https://www.litecoinpool.org/help",
    evidenceNote: "Official help page lists this Europe Stratum endpoint.",
  },
  {
    hostname: "us.litecoinpool.org",
    provider: "Litecoinpool",
    role: "public_stratum_pool",
    evidenceUrl: "https://www.litecoinpool.org/help",
    evidenceNote: "Official help page lists this US East Coast Stratum endpoint.",
  },
  {
    hostname: "btc-tls.global.luxor.tech",
    provider: "Luxor",
    role: "public_stratum_pool",
    evidenceUrl: "https://docs.luxor.tech/platform/mining/getting-started",
    evidenceNote: "Official getting-started documentation lists this Bitcoin TLS Stratum endpoint.",
  },
  {
    hostname: "ltc.global.luxor.tech",
    provider: "Luxor",
    role: "public_stratum_pool",
    evidenceUrl: "https://docs.luxor.tech/platform/mining/getting-started",
    evidenceNote: "Official getting-started documentation lists this Litecoin/Dogecoin Stratum endpoint.",
  },
  {
    hostname: "xmr-eu1.nanopool.org",
    provider: "Nanopool",
    role: "public_stratum_pool",
    evidenceUrl: "https://xmr.nanopool.org/",
    evidenceNote: "Official Monero pool page lists this Europe connection hostname.",
  },
  {
    hostname: "xmr-us-east1.nanopool.org",
    provider: "Nanopool",
    role: "public_stratum_pool",
    evidenceUrl: "https://xmr.nanopool.org/",
    evidenceNote: "Official Monero pool page lists this US East connection hostname.",
  },
  {
    hostname: "btc.f2pool.com",
    provider: "f2pool",
    role: "public_stratum_pool",
    evidenceUrl: "https://f2pool.io/mining/support/",
    evidenceNote: "Official support page lists this Bitcoin Stratum endpoint.",
  },
  {
    hostname: "etc.f2pool.com",
    provider: "f2pool",
    role: "public_stratum_pool",
    evidenceUrl: "https://f2pool.io/mining/support/",
    evidenceNote: "Official support page lists this Ethereum Classic Stratum endpoint.",
  },
];

export function createPublicIntelCache() {
  return { ip: new Map(), prefixHistory: new Map() };
}

export function memoizePublicIntelRequest(cache, key, loader) {
  if (!cache.has(key)) cache.set(key, Promise.resolve().then(loader));
  return cache.get(key);
}

async function getJson(url, accept = "application/json") {
  const response = await fetch(url, {
    headers: { accept, "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
  return response.json();
}

export function isPublicIp(ip) {
  // Conservative global-unicast filter; exclude IANA special-use and documentation ranges.
  const family = isIP(ip);
  if (!family) return false;
  if (family === 4) {
    const [a, b, c] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
    if (a === 192 && b === 0 && c === 2) return false;
    if (a === 192 && b === 88 && c === 99) return false;
    if (a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  const normalized = ip.toLowerCase();
  const firstGroup = Number.parseInt(normalized.split(":")[0] || "0", 16);
  // Only global-unicast 2000::/3 is considered; reject documentation and transition space.
  if (firstGroup < 0x2000 || firstGroup > 0x3fff) return false;
  const groups = normalized.split(":");
  const secondGroup = Number.parseInt(groups[1] || "0", 16);
  if (normalized.startsWith("2002:")) return false;
  if (firstGroup === 0x2001 &&
      [0x0000, 0x0001, 0x0002, 0x0010, 0x0020, 0x0db8].includes(secondGroup)) return false;
  return true;
}

async function resolveDns(hostname, type) {
  const url = new URL("https://dns.google/resolve");
  url.searchParams.set("name", hostname);
  url.searchParams.set("type", type);
  const payload = await getJson(url.toString(), "application/dns-json");
  if (payload.Status !== 0) throw new Error(`DNS ${type} lookup failed for ${hostname}: status ${payload.Status}`);
  return {
    status: payload.Status,
    records: (payload.Answer || []).map((answer) => ({
      name: answer.name,
      type: answer.type,
      ttl: answer.TTL,
      data: answer.data,
    })),
  };
}

export function summarizeBgpStatus(payload) {
  const data = payload?.data || {};
  const first = data.first_seen || null;
  const last = data.last_seen || null;
  const visibility = data.visibility || {};
  return {
    resource: data.resource || null,
    queryTime: data.query_time || payload?.time || null,
    firstSeen: first ? { time: first.time || null, prefix: first.prefix || null, originAsn: first.origin || null } : null,
    lastSeen: last ? { time: last.time || null, prefix: last.prefix || null, originAsn: last.origin || null } : null,
    visibility: {
      ipv4PeersSeeing: visibility.v4?.ris_peers_seeing ?? null,
      ipv4TotalPeers: visibility.v4?.total_ris_peers ?? null,
      ipv6PeersSeeing: visibility.v6?.ris_peers_seeing ?? null,
      ipv6TotalPeers: visibility.v6?.total_ris_peers ?? null,
    },
    currentOrigins: (data.origins || []).map((item) => item.origin).filter((value) => value !== undefined),
  };
}

export function summarizeBgpHistory(payload) {
  const groups = payload?.data?.by_origin || [];
  const originSummaries = groups.slice(0, 20).map((group) => {
    const timelines = (group.prefixes || []).flatMap((item) => item.timelines || []);
    const latest = timelines.reduce((best, item) =>
      !best || String(item.endtime || "") > String(best.endtime || "") ? item : best, null);
    return {
      originAsn: group.origin || null,
      prefixCount: (group.prefixes || []).length,
      timelineCount: timelines.length,
      latestObservedEnd: latest?.endtime || null,
      latestObservedStart: latest?.starttime || null,
      latestPeerVisibility: latest?.full_peers_seeing ?? null,
    };
  });
  return {
    queryStart: payload?.data?.query_starttime || null,
    queryEnd: payload?.data?.query_endtime || null,
    origins: originSummaries,
    truncatedOrWarnings: (payload?.messages || []).filter((item) => item?.[0] === "warning").map((item) => item[1]).slice(0, 5),
  };
}

export function buildInfrastructureSnapshot(observation) {
  const dnsRecords = ["A", "AAAA"].flatMap((type) =>
    (observation?.dns?.[type] || []).map((record) => ({
      type,
      name: String(record.name || "").toLowerCase(),
      data: String(record.data || "").toLowerCase(),
    }))
  ).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  const addresses = (observation?.publicAddresses || []).map((address) => ({
    ip: address.ip,
    addressRole: address.addressRole || null,
    prefix: address.routing?.prefix || null,
    asns: (address.routing?.asns || []).map(String).sort(),
    bgpOrigins: (address.bgp?.status?.currentOrigins || []).map(String).sort(),
    holder: address.routing?.holder || null,
  })).sort((a, b) => String(a.ip).localeCompare(String(b.ip)));

  return {
    hostname: String(observation?.hostname || "").toLowerCase(),
    provider: observation?.provider || null,
    serviceRole: observation?.role || null,
    dnsRecords,
    addresses,
  };
}

export function diffInfrastructureSnapshots(previous, current) {
  if (!previous) return [{ eventType: "baseline_created", changedFields: ["initial_snapshot"] }];
  const fields = ["provider", "serviceRole", "dnsRecords", "addresses"];
  const changedFields = fields.filter((field) =>
    JSON.stringify(previous[field] ?? null) !== JSON.stringify(current[field] ?? null)
  );
  return changedFields.length
    ? [{ eventType: "infrastructure_snapshot_changed", changedFields }]
    : [];
}

async function enrichIp(ip, caches) {
  return memoizePublicIntelRequest(caches.ip, ip, async () => {
  const [routing, registration] = await Promise.allSettled([
    getJson(`https://stat.ripe.net/data/network-info/data.json?resource=${encodeURIComponent(ip)}&sourceapp=nexra_mining_radar`),
    getJson(`https://rdap.org/ip/${encodeURIComponent(ip)}`),
  ]);

  const routeData = routing.status === "fulfilled" ? routing.value?.data : null;
  const rdapData = registration.status === "fulfilled" ? registration.value : null;
  let bgpStatus = null;
  let bgpHistory = null;
  let bgpStatusError = null;
  let bgpHistoryError = null;

  if (routeData?.prefix) {
    const now = new Date();
    const start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    const params = new URLSearchParams({
      resource: routeData.prefix,
      starttime: start.toISOString(),
      endtime: now.toISOString(),
      max_rows: "10",
      min_peers: "20",
    });
    const results = await Promise.allSettled([
      getJson(`https://stat.ripe.net/data/routing-status/data.json?resource=${encodeURIComponent(ip)}&sourceapp=nexra_mining_radar`),
      memoizePublicIntelRequest(caches.prefixHistory, routeData.prefix, async () =>
        summarizeBgpHistory(await getJson(`https://stat.ripe.net/data/routing-history/data.json?${params.toString()}&sourceapp=nexra_mining_radar`))
      ),
    ]);
    if (results[0].status === "fulfilled") bgpStatus = summarizeBgpStatus(results[0].value);
    else bgpStatusError = String(results[0].reason?.message || results[0].reason).slice(0, 240);
    if (results[1].status === "fulfilled") bgpHistory = results[1].value;
    else bgpHistoryError = String(results[1].reason?.message || results[1].reason).slice(0, 240);
  }

  return {
    ip,
    addressFamily: isIP(ip) === 4 ? "IPv4" : "IPv6",
    routing: routeData ? {
      prefix: routeData.prefix || null,
      asns: Array.isArray(routeData.asns) ? routeData.asns : [],
      holder: routeData.holder || null,
    } : null,
    bgp: { status: bgpStatus, history365d: bgpHistory },
    registration: rdapData ? {
      handle: rdapData.handle || null,
      name: rdapData.name || null,
      country: rdapData.country || null,
      startAddress: rdapData.startAddress || null,
      endAddress: rdapData.endAddress || null,
      entities: (rdapData.entities || []).map((entity) => entity.handle).filter(Boolean).slice(0, 10),
    } : null,
    lookupErrors: {
      routing: routing.status === "rejected" ? String(routing.reason?.message || routing.reason) : null,
      registration: registration.status === "rejected" ? String(registration.reason?.message || registration.reason) : null,
      bgpStatus: bgpStatusError,
      bgpHistory: bgpHistoryError,
    },
    locationPolicy: "BGP origin/prefix and IP registration do not establish physical server or miner location.",
  };
  });
}

export function assertCompleteDnsResolution(hostname, a, aaaa) {
  for (const [type, result] of [["A", a], ["AAAA", aaaa]]) {
    if (!result || result.status !== 0 || !Array.isArray(result.records)) {
      throw new Error(`Incomplete DNS ${type} evidence for ${hostname}; preserving last known snapshot`);
    }
  }
  const addressRecords = [...a.records, ...aaaa.records].filter((record) =>
    record && (record.type === 1 || record.type === 28) && isPublicIp(String(record.data || ""))
  );
  if (!addressRecords.length) {
    throw new Error(`No valid A/AAAA address answers for ${hostname}; preserving last known snapshot`);
  }
  return addressRecords;
}

export async function collectPublicInfrastructureIntel(seeds = PUBLIC_INFRASTRUCTURE_SEEDS) {
  const caches = createPublicIntelCache();
  const observations = [];
  const failures = [];

  for (const seed of seeds) {
    const hostname = String(seed.hostname || "").trim().toLowerCase();
    if (!hostname || hostname.includes("/") || hostname.includes(":") || hostname.includes(" ")) {
      failures.push({ hostname: seed.hostname || null, error: "Invalid hostname seed" });
      continue;
    }

    try {
      const [a, aaaa] = await Promise.all([
        resolveDns(hostname, "A"),
        resolveDns(hostname, "AAAA"),
      ]);
      assertCompleteDnsResolution(hostname, a, aaaa);
      const allDnsRecords = [...a.records, ...aaaa.records];
      const cnameTargets = allDnsRecords
        .filter((record) => record.type === 5)
        .map((record) => String(record.data || "").toLowerCase());
      const knownProxyMarkers = ["cloudflare.com", "pacloudflare.com", "cloudfront.net", "akamai", "fastly.net"];
      const hasDocumentedProxyAlias = cnameTargets.some((target) =>
        knownProxyMarkers.some((marker) => target.includes(marker))
      );
      const addresses = allDnsRecords
        .filter((record) => record.type === 1 || record.type === 28)
        .map((record) => ({
          ip: record.data,
          ttl: record.ttl,
          recordType: record.type === 1 ? "A" : "AAAA",
          addressRole: hasDocumentedProxyAlias ? "cdn_or_proxy_edge" : "pool_endpoint_address_unverified",
        }))
        .filter((record) => isPublicIp(record.ip));

      const unique = [...new Map(addresses.map((item) => [item.ip, item])).values()];
      if (!unique.length) {
        throw new Error(`No globally routable A/AAAA answers for ${hostname}; preserving last known snapshot`);
      }
      // Preserve endpoint evidence, but never label a DNS answer as an origin or miner.
      const enriched = await Promise.all(unique.map(async (address) => ({
        ...address,
        ...(await enrichIp(address.ip, caches)),
      })));

      observations.push({
        observedAt: new Date().toISOString(),
        hostname,
        provider: seed.provider || "unknown",
        role: seed.role || "unclassified_public_service",
        evidenceUrl: seed.evidenceUrl || null,
        evidenceNote: seed.evidenceNote || null,
        regionLabel: seed.regionLabel || null,
        endpointHints: seed.endpointHints || [],
        dns: { A: a.records, AAAA: aaaa.records },
        publicAddresses: enriched,
        evidenceScope: "public_pool_infrastructure",
        minerAttribution: "not_established",
        confidence: "high_for_hostname_role_only",
      });
    } catch (error) {
      failures.push({ hostname, error: String(error?.message || error).slice(0, 300) });
    }
  }

  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    purpose: "Inventory explicitly documented public mining infrastructure; not a miner discovery feed.",
    observations,
    failures,
    requestCache: {
      uniqueIpEnrichments: caches.ip.size,
      uniquePrefixHistoryQueries: caches.prefixHistory.size,
    },
    limitations: [
      "A pool/API server IP is not the IP of a miner connecting to it.",
      "ASN, RDAP and DNS metadata do not establish the physical location of pool clients.",
      "No address-range scanning, port probing, authentication attempts or private-network access is performed.",
      "A local miner requires authorized network-flow or endpoint evidence with a reliable time-to-location mapping.",
    ],
  };
}

// BGP enrichment is sourced from RIPEstat RIS observations; never treat route origins as miner identities.
