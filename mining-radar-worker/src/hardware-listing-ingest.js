import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { normalizeHardwareListing } from "./hardware-fingerprint-normalizer.js";

const CATALOG = JSON.parse(readFileSync(new URL("../data/hardware-fingerprint-catalog.v1.json", import.meta.url), "utf8"));
const ALLOWED_HOSTS = new Set(["divar.ir", "www.divar.ir"]);

function stableListingKey(item) {
  return createHash("sha256")
    .update([item.source, item.ad_title, item.ad_area || "", item.listing_url].join("|"))
    .digest("hex");
}

function safeDivarUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ALLOWED_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function normalizeObservation(item, catalog = CATALOG) {
  if (!item || item.source !== "Divar") throw new Error("Only public Divar observations are accepted");
  if (typeof item.ad_title !== "string" || !item.ad_title.trim()) throw new Error("A public ad title is required");
  if (!safeDivarUrl(item.listing_url)) throw new Error("A valid public Divar URL is required");
  if (item.location_confidence !== "ad_area_only") throw new Error("Listing location must remain ad_area_only");
  const observed = Date.parse(item.observed_at);
  if (!Number.isFinite(observed)) throw new Error("A valid source observation date is required");
  const normalized = normalizeHardwareListing({
    title: item.ad_title,
    catalog,
    source: "Divar",
    url: item.listing_url,
    area: item.ad_area || null,
    observedAt: new Date(observed).toISOString(),
  });
  const reference = catalog.model_reference.find(x =>
    String(x.model).toLowerCase().replace(/[\s_-]/g, "") ===
    String(item.seller_claim_model || normalized.claimedModel || "").toLowerCase().replace(/[\s_-]/g, "")
  );
  const algorithm = normalized.algorithm !== "unknown"
    ? normalized.algorithm
    : reference?.algorithm || "unknown";
  const claimPayload = {
    condition: item.ad_condition || null,
    askingPriceToman: item.asking_price_toman != null && Number.isFinite(Number(item.asking_price_toman)) ? Number(item.asking_price_toman) : null,
    priceBasis: item.price_basis || null,
    sellerClaimModel: item.seller_claim_model || null,
    sellerClaimUnitCount: Number.isInteger(item.seller_claim_unit_count) ? item.seller_claim_unit_count : null,
    sellerClaimControlPanel: item.seller_claim_control_panel || null,
    sellerClaimOperatingHistory: item.seller_claim_operating_history || null,
    sellerClaimHashrateThS: item.seller_claim_hashrate_th_s || null,
    sellerClaimHashrateMhS: item.seller_claim_hashrate_mh_s || null,
    sellerClaimOverclockThS: item.seller_claim_overclock_th_s || null,
    sellerClaimOverclockMhS: item.seller_claim_overclock_mh_s || null,
    sellerClaimVariantToken: item.seller_claim_variant_token || null,
    sellerClaimPsuRatingW: item.seller_claim_psu_rating_w || null,
    sellerClaimCurrentA: item.seller_claim_power_current_a || null,
    farmLiquidationClaim: item.farm_liquidation_claim === true,
    sellerClaimMultipleUnits: item.seller_claim_multiple_units === true,
    coolingBoxCount: item.cooling_box_count || null,
    coolingBoxCapacityEach: item.cooling_box_capacity_each || null,
    unitCountUnknown: item.unit_count_unknown === true,
    silentBoxIncluded: item.silent_box_included === true,
    breakerIncluded: item.breaker_included === true,
    claimStatus: item.claim_status || "unverified",
    notes: item.notes || null,
  };
  return {
    source: "Divar",
    listingKey: stableListingKey(item),
    listingUrl: item.listing_url,
    adTitle: item.ad_title.trim(),
    adArea: item.ad_area || null,
    observedAt: new Date(observed).toISOString(),
    claimedModelFromTitle: normalized.claimedModel,
    sellerClaimModel: item.seller_claim_model || null,
    algorithm,
    parsedSellerHashrate: normalized.sellerClaimHashrate,
    referenceHashrateThS: reference?.hashrate_th_s || normalized.referenceHashrateThS,
    referenceMatchStatus: normalized.referenceMatchStatus,
    claimPayload,
    evidenceScope: "public_listing_lead",
    locationSemantics: "ad_area_only",
    eligibleForLocalScoring: false,
  };
}

function normalizeServiceSignal(item) {
  if (!item || item.source !== "Divar" || !safeDivarUrl(item.listing_url)) {
    throw new Error("Only public Divar service signals are accepted");
  }
  if (item.claim_status !== "service_offer_only") throw new Error("Service signals must remain service_offer_only");
  const observed = Date.parse(item.observed_at);
  if (!Number.isFinite(observed)) throw new Error("A valid service-signal observation date is required");
  return {
    source: "Divar",
    signalKey: createHash("sha256").update([item.signal_type,item.ad_title,item.ad_area,item.listing_url].join("|")).digest("hex"),
    signalType: item.signal_type,
    adTitle: item.ad_title,
    adArea: item.ad_area || null,
    listingUrl: item.listing_url,
    observedAt: new Date(observed).toISOString(),
    claimStatus: "service_offer_only",
    metadata: { relativeAgeLabel: item.relative_age_label || null, askingPriceToman: item.asking_price_toman != null && Number.isFinite(Number(item.asking_price_toman)) ? Number(item.asking_price_toman) : null, claimedMinerCapacity: item.claimed_miner_capacity || null, controlFeatures: Array.isArray(item.control_features) ? item.control_features : [], notes: item.notes || null },
  };
}

export function preparePublicHardwareListingBatch(catalog = CATALOG) {
  if (!catalog || !Array.isArray(catalog.public_listing_observations) || !Array.isArray(catalog.service_market_signals)) {
    throw new Error("Hardware catalog schema is invalid");
  }
  return {
    listings: catalog.public_listing_observations.map(item => normalizeObservation(item, catalog)),
    serviceSignals: catalog.service_market_signals.map(normalizeServiceSignal),
    catalogGeneratedAt: catalog.generated_at || null,
  };
}

export async function ensurePublicHardwareListingSchema(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS radar_public_hardware_listing_leads (
      source TEXT NOT NULL CHECK (source = 'Divar'),
      listing_key TEXT NOT NULL,
      listing_url TEXT NOT NULL,
      ad_title TEXT NOT NULL,
      ad_area TEXT,
      observed_at TIMESTAMPTZ NOT NULL,
      claimed_model_from_title TEXT,
      seller_claim_model TEXT,
      algorithm TEXT NOT NULL DEFAULT 'unknown',
      parsed_seller_hashrate JSONB NOT NULL DEFAULT '[]'::jsonb,
      reference_hashrate_th_s JSONB,
      reference_match_status TEXT NOT NULL CHECK (reference_match_status IN
        ('exact','within_variant_range','mismatch','unknown')),
      claim_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      evidence_scope TEXT NOT NULL DEFAULT 'public_listing_lead'
        CHECK (evidence_scope = 'public_listing_lead'),
      location_semantics TEXT NOT NULL DEFAULT 'ad_area_only'
        CHECK (location_semantics = 'ad_area_only'),
      eligible_for_local_scoring BOOLEAN NOT NULL DEFAULT FALSE
        CHECK (eligible_for_local_scoring = FALSE),
      catalog_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
      PRIMARY KEY (source, listing_key)
    );
    CREATE INDEX IF NOT EXISTS radar_hardware_listing_area_idx
      ON radar_public_hardware_listing_leads(ad_area, observed_at DESC);
    CREATE INDEX IF NOT EXISTS radar_hardware_listing_model_idx
      ON radar_public_hardware_listing_leads(algorithm, claimed_model_from_title);
    CREATE INDEX IF NOT EXISTS radar_hardware_listing_expiry_idx
      ON radar_public_hardware_listing_leads(expires_at);

    CREATE TABLE IF NOT EXISTS radar_public_hardware_service_signals (
      source TEXT NOT NULL CHECK (source = 'Divar'),
      signal_key TEXT NOT NULL,
      signal_type TEXT NOT NULL,
      ad_title TEXT NOT NULL,
      ad_area TEXT,
      listing_url TEXT NOT NULL,
      observed_at TIMESTAMPTZ NOT NULL,
      claim_status TEXT NOT NULL DEFAULT 'service_offer_only'
        CHECK (claim_status = 'service_offer_only'),
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      catalog_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days'),
      PRIMARY KEY (source, signal_key)
    );
    CREATE INDEX IF NOT EXISTS radar_hardware_service_area_idx
      ON radar_public_hardware_service_signals(ad_area, observed_at DESC);
  `);
}

export async function syncPublicHardwareListingLeads(client, catalog = CATALOG) {
  await ensurePublicHardwareListingSchema(client);
  const batch = preparePublicHardwareListingBatch(catalog);
  let listingUpserts = 0;
  let serviceUpserts = 0;
  for (const item of batch.listings) {
    const result = await client.query(
      `INSERT INTO radar_public_hardware_listing_leads
        (source,listing_key,listing_url,ad_title,ad_area,observed_at,claimed_model_from_title,
         seller_claim_model,algorithm,parsed_seller_hashrate,reference_hashrate_th_s,
         reference_match_status,claim_payload,evidence_scope,location_semantics,
         eligible_for_local_scoring,catalog_synced_at,expires_at)
       VALUES ('Divar',$1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12::jsonb,
               'public_listing_lead','ad_area_only',FALSE,NOW(),$5::timestamptz + INTERVAL '90 days')
       ON CONFLICT (source,listing_key) DO UPDATE SET
         listing_url=EXCLUDED.listing_url,ad_title=EXCLUDED.ad_title,ad_area=EXCLUDED.ad_area,
         observed_at=EXCLUDED.observed_at,claimed_model_from_title=EXCLUDED.claimed_model_from_title,
         seller_claim_model=EXCLUDED.seller_claim_model,algorithm=EXCLUDED.algorithm,
         parsed_seller_hashrate=EXCLUDED.parsed_seller_hashrate,
         reference_hashrate_th_s=EXCLUDED.reference_hashrate_th_s,
         reference_match_status=EXCLUDED.reference_match_status,claim_payload=EXCLUDED.claim_payload,
         catalog_synced_at=NOW(),expires_at=EXCLUDED.expires_at
       RETURNING listing_key`,
      [item.listingKey,item.listingUrl,item.adTitle,item.adArea,item.observedAt,
       item.claimedModelFromTitle,item.sellerClaimModel,item.algorithm,
       JSON.stringify(item.parsedSellerHashrate),JSON.stringify(item.referenceHashrateThS),
       item.referenceMatchStatus,JSON.stringify(item.claimPayload)]
    );
    listingUpserts += result.rowCount || 0;
  }
  for (const item of batch.serviceSignals) {
    const result = await client.query(
      `INSERT INTO radar_public_hardware_service_signals
        (source,signal_key,signal_type,ad_title,ad_area,listing_url,observed_at,claim_status,metadata,catalog_synced_at,expires_at)
       VALUES ('Divar',$1,$2,$3,$4,$5,$6,'service_offer_only',$7::jsonb,NOW(),$6::timestamptz + INTERVAL '90 days')
       ON CONFLICT (source,signal_key) DO UPDATE SET
         signal_type=EXCLUDED.signal_type,ad_title=EXCLUDED.ad_title,ad_area=EXCLUDED.ad_area,
         listing_url=EXCLUDED.listing_url,observed_at=EXCLUDED.observed_at,
         metadata=EXCLUDED.metadata,catalog_synced_at=NOW(),expires_at=EXCLUDED.expires_at
       RETURNING signal_key`,
      [item.signalKey,item.signalType,item.adTitle,item.adArea,item.listingUrl,item.observedAt,JSON.stringify(item.metadata)]
    );
    serviceUpserts += result.rowCount || 0;
  }
  await client.query("DELETE FROM radar_public_hardware_listing_leads WHERE expires_at < NOW()");
  await client.query("DELETE FROM radar_public_hardware_service_signals WHERE expires_at < NOW()");
  return {
    status: "success",
    catalogGeneratedAt: batch.catalogGeneratedAt,
    listingObservations: batch.listings.length,
    listingUpserts,
    serviceSignals: batch.serviceSignals.length,
    serviceUpserts,
    evidenceScope: "public_listing_lead",
    minerAttribution: "not_established",
    localScoring: "excluded",
  };
}
