import test from "node:test";
import assert from "node:assert/strict";
import { normalizeHardwareListing } from "../src/hardware-fingerprint-normalizer.js";

const catalog={model_reference:[
 {model:"Whatsminer M50S",hashrate_th_s:[126,128]},
 {model:"Whatsminer M50S++",hashrate_th_s:[156,158,160]},
 {model:"Whatsminer M30S++",hashrate_th_s:[100,104,108,110,112]},
 {model:"Antminer S19 Hydro",hashrate_th_s:[132,138.5,145,151.3,158]},{model:"Antminer S19 Pro+ Hydro",hashrate_th_s:[170,177,184,191,198]},{model:"Antminer S9j",hashrate_th_s:[14,14.5]},{model:"Antminer L3+",hashrate_th_s:null},
 {model:"Antminer Z15",hashrate_th_s:null}
]};

test("longest suffix model is selected before its shorter family",()=>{
 const r=normalizeHardwareListing({title:"Whatsminer M50s++ 160 TH/s",catalog});
 assert.equal(r.claimedModel,"Whatsminer M50S++");
 assert.equal(r.referenceMatchStatus,"exact");
});

test("seller claim mismatch is preserved rather than rewritten",()=>{
 const r=normalizeHardwareListing({title:"Whatsminer M50s 130 TH/s",catalog});
 assert.equal(r.claimedModel,"Whatsminer M50S");
 assert.equal(r.sellerClaimHashrate[0].value,130);
 assert.equal(r.referenceMatchStatus,"mismatch");
});

test("ambiguous multi-rate ad remains model-unknown",()=>{
 const r=normalizeHardwareListing({title:"ماینر 92 100 108 تراهش",catalog});
 assert.equal(r.claimedModel,null);
 assert.deepEqual(r.sellerClaimHashrate.map(x=>x.value),[92,100,108]);
 assert.equal(r.referenceMatchStatus,"unknown");
});

test("non-Bitcoin algorithm families are kept separate",()=>{
 const l3=normalizeHardwareListing({title:"Antminer L3+ 580 MH/s",catalog});
 const z15=normalizeHardwareListing({title:"Antminer Z15 420 KSol/s",catalog});
 assert.equal(l3.algorithm,"Scrypt");
 assert.equal(z15.algorithm,"Equihash");
});

test("listing-derived observations are never eligible for local miner scoring",()=>{
 const r=normalizeHardwareListing({title:"M30S++ 108 TH/s",catalog});
 assert.equal(r.eligibleForLocalMinerScoring,false);
 assert.equal(r.locationMeaning,"ad_display_area_only");
});

test("S19 Hydro is not conflated with S19 Pro+ Hydro",()=>{
 const base=normalizeHardwareListing({title:"Antminer S19 Hydro 184 TH/s",catalog});
 const pro=normalizeHardwareListing({title:"Antminer S19 Pro+ Hydro 184 TH/s",catalog});
 assert.equal(base.claimedModel,"Antminer S19 Hydro");
 assert.equal(base.referenceMatchStatus,"mismatch");
 assert.equal(pro.claimedModel,"Antminer S19 Pro+ Hydro");
 assert.equal(pro.referenceMatchStatus,"exact");
});
test("S9j overclock claim remains distinct from manufacturer nominal variants",()=>{
 const r=normalizeHardwareListing({title:"Antminer S9j overclock 16 TH/s",catalog});
 assert.equal(r.claimedModel,"Antminer S9j");
 assert.equal(r.referenceMatchStatus,"mismatch");
});

test("Equihash KSol/s units are retained without converting them into SHA-256 TH/s",()=>{
 const r=normalizeHardwareListing({title:"Antminer Z15 420 KSol/s",catalog});
 assert.equal(r.claimedModel,"Antminer Z15");
 assert.deepEqual(r.sellerClaimHashrate,[{value:420,unit:"KSol/s"}]);
 assert.equal(r.algorithm,"Equihash");
 assert.equal(r.referenceMatchStatus,"unknown");
});
