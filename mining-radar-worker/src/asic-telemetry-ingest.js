import { randomUUID } from "node:crypto";
const FAMILIES = new Set(["BM1362","BM1366","BM1368","BM1370","BM1398","BM1489","other","unknown"]);
const SOURCES = new Set(["device_api","local_bus_readout","physical_inspection","unknown"]);
const FORBIDDEN = new Set(["serialnumber","macaddress","walletaddress","workername","ipaddress","latitude","longitude","gps","privatekey","ingesttoken"]);
const time = (v,n) => { const t=Date.parse(v); if(!Number.isFinite(t)) throw new Error("Invalid "+n); return t; };
const int = (v,n,min,max) => { const x=Number(v); if(!Number.isInteger(x)||x<min||x>max) throw new Error(n+" out of range"); return x; };
const num = (v,n,min,max) => { const x=Number(v); if(!Number.isFinite(x)||x<min||x>max) throw new Error(n+" out of range"); return x; };
function rejectKeys(v,path="observation") {
  if(!v||typeof v!=="object") return;
  for(const [k,x] of Object.entries(v)) {
    const key=k.toLowerCase().replace(/[^a-z0-9]/g,"");
    if(FORBIDDEN.has(key)) throw new Error("Forbidden sensitive field: "+path+"."+k);
    rejectKeys(x,path+"."+k);
  }
}
export function prepareAsicTelemetryObservation(source,input,now=Date.now()) {
  if(source?.sourceType!=="endpoint_agent"||source.enabled!==true||source.authorizationVerified!==true||!String(source.authorizationReference||"").trim()) throw new Error("Enabled, authorization-verified endpoint_agent source required");
  if(!input||typeof input!=="object"||Array.isArray(input)) throw new Error("observation must be an object");
  rejectKeys(input);
  const observed=time(input.observedAt,"observedAt"), c=input.consent;
  if(c?.basis!=="owner_explicit_consent"||String(c.receiptId||"").trim().length<8) throw new Error("Owner consent receipt required");
  const from=time(c.validFrom,"consent.validFrom"), until=time(c.validUntil,"consent.validUntil");
  if(c.revoked===true) throw new Error("Consent revoked");
  if(until<=from||now<from||now>until||observed<from||observed>until) throw new Error("Consent expired or outside validity window");
  const d=input.device||{};
  for(const k of ["manufacturer","model","firmware"]) if(typeof d[k]!=="string"||!d[k].trim()) throw new Error("Device "+k+" required");
  if(typeof d.assetToken!=="string"||!/^[A-Za-z0-9_-]{20,128}$/.test(d.assetToken)) throw new Error("Invalid pseudonymous assetToken");
  const a=input.asic||{}, family=a.chipFamily||"unknown", asicSource=a.source||"unknown";
  if(!FAMILIES.has(family)||!SOURCES.has(asicSource)) throw new Error("Unsupported ASIC family/source");
  const boards=Array.isArray(input.hashboards)?input.hashboards:[];
  if(boards.length>32) throw new Error("Too many hashboards");
  const normalizedBoards=boards.map((b,i)=>({chainIndex:int(b.chainIndex,"chainIndex",0,31),pcbFamily:String(b.pcbFamily||"unknown").slice(0,80),revision:b.revision?String(b.revision).slice(0,40):null,asicCount:int(b.asicCount,"asicCount",0,1000)}));
  const m=input.metrics||{}, hashrate=m.hashrateThS==null?null:num(m.hashrateThS,"hashrateThS",0,1000000);
  const accepted=m.acceptedSharesDelta==null?0:int(m.acceptedSharesDelta,"acceptedSharesDelta",0,1e9);
  const rejected=m.rejectedSharesDelta==null?0:int(m.rejectedSharesDelta,"rejectedSharesDelta",0,1e9);
  const counterStatuses = new Set(["measured_delta","baseline","counter_reset","unavailable","untrackable_pool_identity"]);
  const acceptedSharesCounterStatus = counterStatuses.has(m.acceptedSharesCounterStatus)
    ? m.acceptedSharesCounterStatus : "measured_delta";
  const metrics={
    hashrateThS:hashrate,
    acceptedSharesDelta:accepted,
    acceptedSharesCounterStatus,
    rejectedSharesDelta:rejected,
    uptimeSeconds:m.uptimeSeconds==null?null:int(m.uptimeSeconds,"uptimeSeconds",0,315360000),
    temperaturesC:(m.temperaturesC||[]).map((v)=>num(v,"temperature",-20,150)),
    fanRpm:(m.fanRpm||[]).map(v=>int(v,"fanRpm",0,30000)),
    powerWatts:m.powerWatts==null?null:num(m.powerWatts,"powerWatts",0,1000000),
    inputVoltageV:m.inputVoltageV==null?null:num(m.inputVoltageV,"inputVoltageV",0,1000),
    inputCurrentA:m.inputCurrentA==null?null:num(m.inputCurrentA,"inputCurrentA",0,10000),
    poolAcceptedWorkThsDelta:m.poolAcceptedWorkThsDelta==null?null:num(m.poolAcceptedWorkThsDelta,"poolAcceptedWorkThsDelta",0,1e15),
    minerWorkingReported:typeof m.minerWorkingReported==="boolean"?m.minerWorkingReported:null
  };
  if(metrics.temperaturesC.length>64||metrics.fanRpm.length>16) throw new Error("Too many sensor readings");
  const loc=input.location||{status:"unknown",method:"none"};
  const validLoc=(loc.status==="unknown"&&loc.method==="none")||(loc.status==="coarse_verified"&&["owner_opt_in_gps","authorized_site_inventory"].includes(loc.method))||(loc.status==="site_verified"&&loc.method==="authorized_physical_inspection");
  if(!validLoc) throw new Error("Unsupported location evidence");
  const siteToken=loc.status==="unknown"?null:loc.siteToken;
  if(loc.status!=="unknown"&&(typeof siteToken!=="string"||!/^[A-Za-z0-9_-]{16,128}$/.test(siteToken))) throw new Error("Verified location requires pseudonymous siteToken");
  return {observationId:input.observationId||randomUUID(),observedAt:new Date(observed).toISOString(),consentReceiptId:c.receiptId.trim(),assetToken:d.assetToken,device:{manufacturer:d.manufacturer.trim().slice(0,80),model:d.model.trim().slice(0,100),firmware:d.firmware.trim().slice(0,100),controllerBoard:d.controllerBoard?String(d.controllerBoard).slice(0,100):null,hashboardCount:d.hashboardCount==null?normalizedBoards.length:int(d.hashboardCount,"hashboardCount",0,32)},asic:{chipFamily:family,source:asicSource,countTotal:a.countTotal==null?null:int(a.countTotal,"asicCountTotal",0,10000),vendorChipDataCode:a.vendorChipDataCode==null?null:String(a.vendorChipDataCode).replace(/[^A-Za-z0-9._,-]/g,"").slice(0,80)||null,chipCountSemantics:a.chipCountSemantics==="effective_chips_reported"?"effective_chips_reported":"device_reported"},hashboards:normalizedBoards,metrics,location:{status:loc.status,method:loc.method,siteToken},classification:hashrate>0&&accepted>0&&acceptedSharesCounterStatus==="measured_delta"?"active_mining_confirmed":hashrate>0?"mining_likely":"not_assessed"};
}
export async function ensureAsicTelemetrySchema(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS radar_authorized_device_telemetry (
      id BIGSERIAL PRIMARY KEY, source_id TEXT NOT NULL REFERENCES radar_authorized_telemetry_sources(source_id),
      observation_id TEXT NOT NULL, observed_at TIMESTAMPTZ NOT NULL, consent_receipt_id TEXT NOT NULL,
      asset_token TEXT NOT NULL, device_snapshot JSONB NOT NULL, asic_snapshot JSONB NOT NULL,
      hashboards JSONB NOT NULL DEFAULT '[]'::jsonb, metrics JSONB NOT NULL,
      location_status TEXT NOT NULL CHECK(location_status IN ('unknown','coarse_verified','site_verified')),
      location_method TEXT NOT NULL, site_token TEXT,
      classification TEXT NOT NULL CHECK(classification IN ('not_assessed','mining_likely','active_mining_confirmed')),
      authorization_reference TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL DEFAULT(NOW()+INTERVAL '90 days'),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(source_id,observation_id),
      CHECK(location_status='unknown' OR site_token IS NOT NULL),
      CHECK(classification<>'active_mining_confirmed' OR ((metrics->>'hashrateThS')::numeric>0 AND (metrics->>'acceptedSharesDelta')::integer>0))
    );
    CREATE INDEX IF NOT EXISTS radar_device_telemetry_time_idx ON radar_authorized_device_telemetry(observed_at DESC);
    CREATE INDEX IF NOT EXISTS radar_device_telemetry_class_idx ON radar_authorized_device_telemetry(classification,observed_at DESC);
  `);
}
export async function persistAsicTelemetryBatch(client,source,observations=[],now=Date.now()) {
  if(!Array.isArray(observations)||observations.length<1||observations.length>100) throw new Error("observations must contain 1 to 100 records");
  if(source?.sourceType!=="endpoint_agent") throw new Error("ASIC telemetry requires endpoint_agent");
  const q=await client.query("SELECT source_type,authorization_reference,authorization_verified,enabled FROM radar_authorized_telemetry_sources WHERE source_id=$1",[source.sourceId]);
  const r=q.rows?.[0];
  if(!r||r.source_type!=="endpoint_agent"||r.authorization_reference!==source.authorizationReference||r.authorization_verified!==true||r.enabled!==true) throw new Error("Unregistered or unauthorized device telemetry source");
  const items=observations.map(x=>prepareAsicTelemetryObservation(source,x,now)); let inserted=0;
  for(const x of items) {
    const res=await client.query(`INSERT INTO radar_authorized_device_telemetry
      (source_id,observation_id,observed_at,consent_receipt_id,asset_token,device_snapshot,asic_snapshot,hashboards,metrics,location_status,location_method,site_token,classification,authorization_reference)
      VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11,$12,$13,$14)
      ON CONFLICT(source_id,observation_id) DO NOTHING RETURNING id`,
      [source.sourceId,x.observationId,x.observedAt,x.consentReceiptId,x.assetToken,JSON.stringify(x.device),JSON.stringify(x.asic),JSON.stringify(x.hashboards),JSON.stringify(x.metrics),x.location.status,x.location.method,x.location.siteToken,x.classification,source.authorizationReference]);
    inserted+=res.rowCount||0;
  }
  return {received:items.length,inserted,duplicates:items.length-inserted,activeMiningConfirmed:items.filter(x=>x.classification==="active_mining_confirmed").length,asicFamilyObserved:items.filter(x=>x.asic.chipFamily!=="unknown").length,evidenceScope:"owner_consented_device_telemetry"};
}
