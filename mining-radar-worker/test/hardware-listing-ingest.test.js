import test from "node:test";
import assert from "node:assert/strict";
import { preparePublicHardwareListingBatch, syncPublicHardwareListingLeads } from "../src/hardware-listing-ingest.js";

test("public Divar catalog becomes separate non-scoring hardware leads",()=>{
 const batch=preparePublicHardwareListingBatch();
 assert.equal(batch.listings.length,12);
 assert.equal(batch.serviceSignals.length,4);
 assert.ok(batch.listings.every(x=>x.evidenceScope==="public_listing_lead"&&x.locationSemantics==="ad_area_only"&&x.eligibleForLocalScoring===false));
 assert.ok(batch.serviceSignals.every(x=>x.claimStatus==="service_offer_only"));
});

test("Qarchak farm liquidation remains an unverified ad claim, not 30 confirmed miners",()=>{
 const batch=preparePublicHardwareListingBatch();
 const q=batch.listings.find(x=>x.adArea?.includes("قرچک"));
 assert.equal(q.claimPayload.farmLiquidationClaim,true);
 assert.equal(q.claimPayload.coolingBoxCount,3);
 assert.equal(q.claimPayload.coolingBoxCapacityEach,10);
 assert.equal(q.claimPayload.unitCountUnknown,true);
 assert.equal(q.eligibleForLocalScoring,false);
});

test("Z15 stays in Equihash and KSol/s is not converted into SHA-256 TH/s",()=>{
 const batch=preparePublicHardwareListingBatch();
 const z=batch.listings.find(x=>x.sellerClaimModel==="Antminer Z15");
 assert.equal(z.algorithm,"Equihash");
 assert.equal(z.claimPayload.sellerClaimVariantToken,"420");
 assert.equal(z.claimPayload.sellerClaimHashrateKsolS,undefined);
});

test("Varamin M50S lead preserves three-unit and smart-panel claims without confirming operation",()=>{
 const batch=preparePublicHardwareListingBatch();
 const v=batch.listings.find(x=>x.listingUrl.endsWith("/wahMajQV"));
 assert.ok(v);
 assert.equal(v.algorithm,"SHA-256");
 assert.equal(v.claimPayload.sellerClaimMultipleUnits,true);
 assert.equal(v.claimPayload.sellerClaimUnitCount,3);
 assert.match(v.claimPayload.sellerClaimControlPanel,/هوشمند/);
 assert.equal(v.claimPayload.askingPriceToman,500000);
 assert.equal(v.claimPayload.claimStatus,"three_unit_and_control_panel_claim_unverified_price_anomalous");
 assert.equal(v.locationSemantics,"ad_area_only");
 assert.equal(v.eligibleForLocalScoring,false);
});

test("miner panel service leads preserve capacity and control features without local attribution",()=>{
 const batch=preparePublicHardwareListingBatch();
 const hydro=batch.serviceSignals.find(x=>x.signalType==="miner_hydro_three_phase_control_panel");
 const farm=batch.serviceSignals.find(x=>x.signalType==="miner_farm_plc_remote_control_panel_service");
 assert.ok(hydro && farm);
 assert.equal(hydro.metadata.claimedMinerCapacity,2);
 assert.ok(hydro.metadata.controlFeatures.includes("کنترل پیامکی"));
 assert.deepEqual(farm.metadata.claimedMinerCapacity,[3,100]);
 assert.ok(farm.metadata.controlFeatures.includes("PLC"));
 assert.equal(hydro.claimStatus,"service_offer_only");
 assert.equal(farm.claimStatus,"service_offer_only");
});

test("sync creates schema and idempotently upserts listing and service leads",async()=>{
 const calls=[];
 const client={query:async(sql,args)=>{calls.push({sql:String(sql),args});return {rowCount:1,rows:[]};}};
 const result=await syncPublicHardwareListingLeads(client);
 assert.equal(result.status,"success");
 assert.equal(result.listingObservations,12);
 assert.equal(result.serviceSignals,4);
 assert.equal(result.localScoring,"excluded");
 assert.ok(calls.some(x=>x.sql.includes("CREATE TABLE IF NOT EXISTS radar_public_hardware_listing_leads")));
 assert.ok(calls.some(x=>x.sql.includes("eligible_for_local_scoring")));
});
