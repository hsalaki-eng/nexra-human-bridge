const MODEL_PATTERNS = [
  ["Whatsminer M50S++", /\bm50s\s*\+\s*\+/i],
  ["Whatsminer M50S+", /\bm50s\s*\+/i],
  ["Whatsminer M50S", /\bm50s\b/i],
  ["Whatsminer M50", /\bm50\b/i],
  ["Whatsminer M30S++", /\bm30s\s*\+\s*\+/i],
  ["Whatsminer M61", /\bm61\b/i],
  ["Whatsminer M32", /\bm32\b/i],
  ["Whatsminer M31+", /\bm31s?\s*\+/i],
  ["Antminer S21", /\bs21(?:\s*(?:pro|xp|hydro|j))?\b/i],
  ["Antminer S19 Pro+ Hydro", /\bs19\s*pro\s*\+\s*hydro\b/i],
  ["Antminer S19 Pro Hydro", /\bs19\s*pro\s+hydro\b/i],
  ["Antminer S19 Hydro", /\bs19\s+hydro\b/i],
  ["Antminer S19", /\bs19(?:\s*(?:jpro|kpro|hydro|pro))?\b/i],
  ["Antminer S9j", /\bs9j\b/i],
  ["Antminer L3+", /\bl3\s*\+/i],
  ["Antminer Z15", /\bz15\b/i]
];
const ALGORITHMS = {
  "Whatsminer M50S++":"SHA-256","Whatsminer M50S+":"SHA-256","Whatsminer M50S":"SHA-256","Whatsminer M50":"SHA-256",
  "Whatsminer M30S++":"SHA-256","Whatsminer M61":"SHA-256","Whatsminer M32":"SHA-256","Whatsminer M31+":"SHA-256",
  "Antminer S21":"SHA-256","Antminer S19 Pro+ Hydro":"SHA-256","Antminer S19 Pro Hydro":"SHA-256","Antminer S19 Hydro":"SHA-256","Antminer S19":"SHA-256","Antminer S9j":"SHA-256","Antminer L3+":"Scrypt","Antminer Z15":"Equihash"
};
function extractHashrate(text) {
  const multi=String(text||"").match(/(?:^|\s)(\d{2,3}(?:\s+\d{2,3}){1,3})\s*تراهش/i);
  if(multi) return multi[1].trim().split(/\s+/).map(x=>({value:Number(x),unit:"TH/s"}));
  const values=[];
  const re=/(\d+(?:[.,]\d+)?)\s*(TH\/s|THS|تراهش|GH\/s|GHS|گیگاهش|MH\/s|MHS|مگاهش|KSol\/s|KSOL\/s|KSol|KSOL)/gi;
  for(const m of String(text||"").matchAll(re)) {
    const n=Number(m[1].replace(",",".")), unit=m[2].toLowerCase();
    const scale=unit.startsWith("th")||unit==="تراهش"||unit.startsWith("ksol")?1:unit.startsWith("gh")||unit==="گیگاهش"?0.001:0.000001;
    values.push({value:n*scale,unit:unit.startsWith("th")||unit==="تراهش"?"TH/s":unit.startsWith("ksol")?"KSol/s":unit.startsWith("gh")||unit==="گیگاهش"?"GH/s":"MH/s"});
  }
  if(values.length) return values;
  return [];
}
function norm(s){return String(s||"").toLowerCase().replace(/[\s_-]/g,"");}
export function normalizeHardwareListing({title="",description="",catalog={model_reference:[]},source="unknown",url=null,area=null,observedAt=null}={}) {
  const text=[title,description].join(" ");
  let model=null;
  for(const [name,re] of MODEL_PATTERNS){if(re.test(text)){model=name;break;}}
  const rateClaims=extractHashrate(text);
  const reference=(catalog.model_reference||[]).find(x=>norm(x.model)===norm(model));
  let matchStatus="unknown";
  if(reference&&rateClaims.length&&Array.isArray(reference.hashrate_th_s)&&reference.hashrate_th_s.length){
    const ref=reference.hashrate_th_s.filter(Number.isFinite), lo=Math.min(...ref), hi=Math.max(...ref);
    if(rateClaims.some(x=>x.unit==="TH/s"&&ref.includes(x.value))) matchStatus="exact";
    else if(rateClaims.some(x=>x.unit==="TH/s"&&x.value>=lo&&x.value<=hi)) matchStatus="within_variant_range";
    else if(rateClaims.some(x=>x.unit==="TH/s")) matchStatus="mismatch";
  }
  return {
    source,listingUrl:url,adArea:area,observedAt,rawTitle:title,rawDescription:description,
    claimedModel:model,algorithm:model?ALGORITHMS[model]||"unknown":"unknown",
    sellerClaimHashrate:rateClaims,referenceModel:reference?.model||null,
    referenceHashrateThS:reference?.hashrate_th_s||null,referenceMatchStatus:matchStatus,
    evidenceClass:"public_listing_lead",locationMeaning:"ad_display_area_only",
    eligibleForLocalMinerScoring:false
  };
}
