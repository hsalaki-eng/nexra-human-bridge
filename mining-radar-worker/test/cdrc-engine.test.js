import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCdrc } from "../src/cdrc-engine.js";

const timestamps = Array.from({length:200},(_,i)=>new Date(Date.UTC(2026,0,1,0,i)).toISOString());
const baselineValues = Array.from({length:200},(_,i)=>10+Math.sin(i*1.7)*0.2);
const eventValues = baselineValues.map((v,i)=>v+(i>=100&&i<=103?8:0));
const series = (values, domain, sourceId, independenceGroup=sourceId) => ({
  timestamps, values,
  provenance:{domain,sourceId,independenceGroup,authorization:"owner-consented",aggregation:"coarse"}
});
const electricalEvent = series(eventValues,"electrical","meter-01","electrical-owner-meter");
const networkEvent = series(eventValues,"network","flow-01","network-owner-flow");
const electricalBaseline = series(baselineValues,"electrical","meter-01","electrical-owner-meter");
const networkBaseline = series(baselineValues,"network","flow-01","network-owner-flow");

test("pool context alone cannot create a local candidate",()=>{
  const result=evaluateCdrc({poolContext:{hashrate:999999}});
  assert.equal(result.verdict,"insufficient_data");
});

test("missing local domains fail closed",()=>{
  const result=evaluateCdrc({electrical:electricalEvent,poolContext:{region:"IR"}});
  assert.equal(result.verdict,"insufficient_data");
  assert.ok(result.missing.includes("network"));
});

test("provenance is mandatory for each local domain",()=>{
  const result=evaluateCdrc({electrical:{timestamps,values:eventValues},network:networkBaseline});
  assert.equal(result.verdict,"insufficient_data");
  assert.ok(result.missing.includes("electrical"));
});

test("same source identifier cannot masquerade as independent domains",()=>{
  const sameSourceNetwork=series(eventValues,"network","meter-01","network-owner-flow");
  const result=evaluateCdrc({electrical:electricalEvent,network:sameSourceNetwork});
  assert.equal(result.verdict,"insufficient_independent_sources");
});

test("same independence group cannot masquerade as independent domains",()=>{
  const sameGroupNetwork=series(eventValues,"network","flow-01","electrical-owner-meter");
  const result=evaluateCdrc({electrical:electricalEvent,network:sameGroupNetwork});
  assert.equal(result.verdict,"insufficient_independent_sources");
});

test("independent local baselines do not produce a candidate",()=>{
  const result=evaluateCdrc({electrical:electricalEvent,network:networkBaseline});
  assert.equal(result.verdict,"no_local_candidate");
});

test("independent, aligned, persistent anomalies are only candidates for review",()=>{
  const thermalEvent=series(eventValues,"thermal","thermal-01","thermal-owner-sensor");
  const result=evaluateCdrc({electrical:electricalEvent,network:networkEvent,thermal:thermalEvent});
  assert.equal(result.verdict,"cross_domain_candidate_requires_independent_review");
  assert.equal(result.confidenceBand,"stronger_cross_domain_support");
  assert.equal(result.evidence.declaredIndependentSources,true);
  assert.ok(result.evidence.permutationPValue<=0.05);
});

test("non-finite values are rejected",()=>{
  const invalid=series([...baselineValues.slice(0,199),NaN],"electrical","meter-01");
  assert.throws(()=>evaluateCdrc({electrical:invalid,network:networkBaseline}),/finite/);
});

test("rejects mismatched time axes instead of correlating unrelated windows",()=>{
  const shifted={...networkEvent,timestamps:timestamps.map(t=>new Date(Date.parse(t)+60000).toISOString())};
  assert.throws(()=>evaluateCdrc({electrical:electricalEvent,network:shifted}),/timestamps must match/);
});

test("irregular sampling cadence is rejected",()=>{
  const irregular={...electricalEvent,timestamps:timestamps.map((t,i)=>i===80?new Date(Date.parse(t)+30000).toISOString():t)};
  assert.throws(()=>evaluateCdrc({electrical:irregular,network:networkBaseline}),/cadence must be regular/);
});
