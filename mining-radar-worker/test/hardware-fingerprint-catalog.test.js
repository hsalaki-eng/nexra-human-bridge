import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const catalog=JSON.parse(readFileSync(new URL("../../data/hardware-fingerprint-catalog.v1.json",import.meta.url),"utf8"));

test("hardware reference catalog has unique model keys and source provenance",()=>{
 const keys=catalog.model_reference.map(x=>x.model.toLowerCase());
 assert.equal(new Set(keys).size,keys.length);
 assert.ok(catalog.model_reference.length>=10);
 assert.ok(catalog.model_reference.every(x=>x.manufacturer&&x.algorithm&&x.reference_type&&x.source_note));
});

test("public listing observations retain direct URLs, unique claims and ad-area-only semantics",()=>{
 assert.ok(catalog.public_listing_observations.length>=10);
 assert.ok(catalog.public_listing_observations.every(x=>x.source==="Divar"&&x.listing_url&&x.location_confidence==="ad_area_only"));
 const keys=catalog.public_listing_observations.map(x=>x.ad_title+"|"+x.listing_url);
 assert.equal(new Set(keys).size,keys.length);
});

test("service ads remain separate from device listing observations",()=>{
 assert.equal(catalog.service_market_signals.length,2);
 assert.ok(catalog.service_market_signals.every(x=>x.claim_status==="service_offer_only"));
});

test("catalog does not store seller identity, contact, precise coordinates or IP addresses",()=>{
 const serialized=JSON.stringify(catalog).toLowerCase();
 for(const forbidden of ["phone_number","seller_phone","seller_name","latitude","longitude","wallet_address","ip_address"]) assert.equal(serialized.includes(forbidden),false);
});

test("component fingerprints carry provenance and explicit limitations",()=>{
 assert.ok(catalog.component_fingerprints.length>=5);
 assert.ok(catalog.component_fingerprints.every(x=>x.component&&x.confidence&&x.evidence_type&&x.sources?.length&&x.limitations));
});
