import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCdrc } from "../src/cdrc-engine.js";

const baseline = Array.from({length:200},(_,i)=>10+Math.sin(i*1.7)*0.2);
const withEvent = baseline.map((v,i)=>v+(i>=100&&i<=103?8:0));

test("pool context alone cannot create a local candidate",()=>{
  const result=evaluateCdrc({poolContext:{hashrate:999999}});
  assert.equal(result.verdict,"insufficient_data");
});

test("missing local domains fail closed",()=>{
  const result=evaluateCdrc({electrical:withEvent,poolContext:{region:"IR"}});
  assert.equal(result.verdict,"insufficient_data");
  assert.ok(result.missing.includes("network"));
});

test("independent local time series are required",()=>{
  const result=evaluateCdrc({electrical:withEvent,network:baseline});
  assert.equal(result.verdict,"no_local_candidate");
});

test("correlated persistent local anomalies are only candidates for review",()=>{
  const result=evaluateCdrc({electrical:withEvent,network:withEvent,thermal:withEvent});
  assert.equal(result.verdict,"cross_domain_candidate_requires_independent_review");
  assert.equal(result.confidenceBand,"stronger_cross_domain_support");
  assert.ok(result.evidence.permutationPValue<=0.05);
});

test("non-finite values are rejected",()=>{
  assert.throws(()=>evaluateCdrc({electrical:[...baseline.slice(0,23),NaN],network:baseline}),/finite/);
});
