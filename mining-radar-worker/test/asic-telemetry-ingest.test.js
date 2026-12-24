import test from "node:test";
import assert from "node:assert/strict";
import {prepareAsicTelemetryObservation,persistAsicTelemetryBatch} from "../src/asic-telemetry-ingest.js";
const source={sourceId:"owner-fleet-01",sourceType:"endpoint_agent",enabled:true,authorizationVerified:true,authorizationReference:"owner-consent-register-01"};
const now=Date.parse("2026-12-16T12:00:00Z");
const base={observationId:"obs-00000001",observedAt:"2026-12-16T11:55:00Z",consent:{basis:"owner_explicit_consent",receiptId:"receipt-2026-0001",validFrom:"2026-12-16T10:00:00Z",validUntil:"2026-12-17T10:00:00Z"},device:{manufacturer:"Bitmain",model:"Antminer S21",firmware:"test-fw",assetToken:"asset_token_0123456789"},asic:{chipFamily:"BM1370",source:"device_api",countTotal:300},hashboards:[{chainIndex:0,pcbFamily:"BHB",revision:"A1",asicCount:100}],metrics:{hashrateThS:200,acceptedSharesDelta:4,rejectedSharesDelta:0,uptimeSeconds:3600,temperaturesC:[65],fanRpm:[4800]},location:{status:"unknown",method:"none"}};
test("records ASIC family and confirms active mining only with hashrate plus accepted shares",()=>{const x=prepareAsicTelemetryObservation(source,base,now);assert.equal(x.asic.chipFamily,"BM1370");assert.equal(x.classification,"active_mining_confirmed");assert.equal(x.location.status,"unknown");});
test("preserves vendor chip-data code and power telemetry without changing strict share classification",()=>{
 const x=prepareAsicTelemetryObservation(source,{
  ...base,
  asic:{...base.asic,chipFamily:"other",vendorChipDataCode:"196803C",chipCountSemantics:"effective_chips_reported"},
  metrics:{...base.metrics,acceptedSharesDelta:0,powerWatts:3268,inputVoltageV:220.5,inputCurrentA:14.8,poolAcceptedWorkThsDelta:5,minerWorkingReported:true}
 },now);
 assert.equal(x.asic.vendorChipDataCode,"196803C");
 assert.equal(x.asic.chipCountSemantics,"effective_chips_reported");
 assert.equal(x.metrics.powerWatts,3268);
 assert.equal(x.metrics.inputVoltageV,220.5);
 assert.equal(x.metrics.inputCurrentA,14.8);
 assert.equal(x.metrics.poolAcceptedWorkThsDelta,5);
 assert.equal(x.metrics.minerWorkingReported,true);
 assert.equal(x.classification,"mining_likely");
});

test("hashrate without accepted shares is mining_likely",()=>assert.equal(prepareAsicTelemetryObservation(source,{...base,metrics:{...base.metrics,acceptedSharesDelta:0}},now).classification,"mining_likely"));
test("rejects expired, revoked or absent consent",()=>{assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,consent:{...base.consent,validUntil:"2026-12-15T10:00:00Z"}},now),/Consent/);assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,consent:{...base.consent,revoked:true}},now),/revoked/);assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,consent:null},now),/consent/);});
test("rejects sensitive identifiers and direct IP/GPS fields",()=>{for(const key of ["serialNumber","macAddress","walletAddress","workerName","ipAddress","latitude"])assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,device:{...base.device,[key]:"sensitive"}},now),/Forbidden sensitive field/);});
test("rejects invalid source and non-pseudonymous asset token",()=>{assert.throws(()=>prepareAsicTelemetryObservation({...source,sourceType:"ipfix"},base,now),/endpoint_agent/);assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,device:{...base.device,assetToken:"short"}},now),/assetToken/);});
test("location cannot be derived from GeoIP or IP address",()=>assert.throws(()=>prepareAsicTelemetryObservation(source,{...base,location:{status:"site_verified",method:"geoip",siteToken:"site_token_0123456789"}},now),/location/i));
test("persistence requires a registered source and stores normalized values",async()=>{const calls=[];const client={async query(sql){calls.push(sql);if(sql.includes("SELECT source_type"))return{rows:[{source_type:"endpoint_agent",authorization_reference:source.authorizationReference,authorization_verified:true,enabled:true}]};return{rowCount:1};}};const out=await persistAsicTelemetryBatch(client,source,[base],now);assert.equal(out.inserted,1);assert.equal(out.activeMiningConfirmed,1);assert.equal(calls.length,2);});
test("rejects unregistered sources",async()=>{await assert.rejects(()=>persistAsicTelemetryBatch({async query(){return{rows:[]};}},source,[base],now),/Unregistered/);});

test("baseline, reset and unavailable share counters cannot confirm active mining",()=>{
 for (const status of ["baseline","counter_reset","unavailable","untrackable_pool_identity"]) {
  const x=prepareAsicTelemetryObservation(source,{
   ...base,
   metrics:{...base.metrics,acceptedSharesDelta:0,acceptedSharesCounterStatus:status}
  },now);
  assert.equal(x.classification,"mining_likely",status);
  assert.equal(x.metrics.acceptedSharesCounterStatus,status);
 }
});
