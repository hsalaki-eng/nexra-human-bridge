#!/usr/bin/env python3
"""NEXRA evidence fusion for owner-authorized miner telemetry.

Input: JSON Lines. Each row is an event with:
  ts: ISO-8601 timestamp (timezone required)
  site_ref: pseudonymous site/network reference (never a person's name)
  type: flow | stratum | device | pool_worker | payout | geo
Optional fields:
  flow: pool_host, duration_s, bytes_up, bytes_down
  stratum: authorized (bool), confirmed (bool), pool_host
  device: authorized (bool), active (bool), hashrate_ths, pool_host, vendor, account_ref, worker_ref, coin
  pool_worker: authorized (bool), online (bool), hashrate_ths, pool_host, account_ref, worker_ref, coin
  payout: authorized (bool), txid, pool
  geo: independently_verified (bool), area_label

Only ingest data collected with the network/device/account owner's authorization.
This script does not scan networks, query miners, deanonymize users, or infer
physical location from IP/VPN/pool endpoints. site_ref must be pseudonymous.
"""
from __future__ import annotations
import argparse
import json
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

WINDOW = timedelta(hours=1)

def parse_ts(value: str) -> datetime:
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        raise ValueError("Every ts must include a timezone (UTC offset or Z)")
    return dt.astimezone(timezone.utc)

def truthy(v: Any) -> bool:
    return v is True or v == 1 or str(v).lower() in {"true", "yes", "1"}

def positive(v: Any) -> float:
    try:
        return max(0.0, float(v or 0))
    except (TypeError, ValueError):
        return 0.0

def load_events(path: Path):
    events = []
    with path.open(encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
                row["_dt"] = parse_ts(row["ts"])
                row["_line"] = n
                if not row.get("site_ref") or not row.get("type"):
                    raise ValueError("site_ref and type are required")
                events.append(row)
            except Exception as exc:
                raise ValueError(f"Invalid input line {n}: {exc}") from exc
    return events

def host(value: Any) -> str:
    return str(value or "").strip().lower().rstrip(".")

def fuse(events):
    by_site = defaultdict(list)
    for e in events:
        by_site[str(e["site_ref"])].append(e)

    output = []
    for site, rows in sorted(by_site.items()):
        rows.sort(key=lambda x: x["_dt"])
        score = 0
        evidence = []
        # Flow-only observations are weak triage signals.
        flows = [e for e in rows if e["type"] == "flow"]
        for f in flows:
            if positive(f.get("duration_s")) >= 1800:
                score = max(score, 10)
                evidence.append("long-lived flow observed (weak signal only)")
                break

        # Device telemetry: owner-authorized and reports active hashrate
        # plus a configured pool endpoint.
        devices = [e for e in rows if e["type"] == "device"
                   and truthy(e.get("authorized")) and truthy(e.get("active"))
                   and positive(e.get("hashrate_ths")) > 0 and host(e.get("pool_host"))]

        # Stratum confirmation is only accepted when explicitly confirmed
        # on an authorized sensor and correlated with device telemetry.
        stratum = [e for e in rows if e["type"] == "stratum"
                   and truthy(e.get("authorized")) and truthy(e.get("confirmed"))]
        stratum_correlated = bool(stratum) and bool(devices) and any(
            abs(s["_dt"] - d["_dt"]) <= WINDOW for s in stratum for d in devices
        )
        if stratum_correlated:
            score += 25
            evidence.append("Stratum protocol confirmed on an authorized sensor within 1 hour of device telemetry")
        if devices:
            score += 35
            evidence.append("owner-authorized ASIC telemetry reports active hashrate and pool")

        # Pool-side worker telemetry must be explicitly authorized.
        workers = [e for e in rows if e["type"] == "pool_worker"
                   and truthy(e.get("authorized")) and truthy(e.get("online"))
                   and positive(e.get("hashrate_ths")) > 0]
        matched = False
        for d in devices:
            for w in workers:
                # Host + timestamp alone are not a safe identity join.
                same_account = bool(d.get("account_ref")) and d.get("account_ref") == w.get("account_ref")
                same_worker = bool(d.get("worker_ref")) and d.get("worker_ref") == w.get("worker_ref")
                dh, wh = positive(d.get("hashrate_ths")), positive(w.get("hashrate_ths"))
                compatible_rate = dh > 0 and wh > 0 and 0.5 <= (wh / dh) <= 1.5
                same_pool = host(d.get("pool_host")) == host(w.get("pool_host"))
                same_coin = str(d.get("coin", "BTC")).upper() == str(w.get("coin", "BTC")).upper()
                if (same_account and same_worker and same_pool and same_coin
                        and compatible_rate and abs(d["_dt"] - w["_dt"]) <= WINDOW):
                    matched = True
                    break
            if matched:
                break
        if matched:
            score += 30
            evidence.append("ASIC telemetry matches authorized pool-worker hashrate within 1 hour")
        elif workers:
            score += 10
            evidence.append("authorized pool-worker activity observed, but not matched to device telemetry")

        payouts = [e for e in rows if e["type"] == "payout" and truthy(e.get("authorized")) and e.get("txid")]
        if payouts:
            score += 10
            evidence.append("authorized pool payout record includes transaction ID")

        geo = [e for e in rows if e["type"] == "geo" and truthy(e.get("independently_verified"))]
        area = sorted({str(e.get("area_label")) for e in geo if e.get("area_label")})
        output.append({
            "site_ref": site,
            "evidence_score": min(score, 100),
            "classification": (
                "confirmed_mining_activity_on_authorized_evidence" if matched and devices and stratum_correlated
                else "strong_authorized_mining_evidence" if matched and devices
                else "candidate_requires_independent_confirmation" if score
                else "insufficient_evidence"
            ),
            "independent_geography_verified": bool(geo),
            "area_labels": area,
            "evidence": sorted(set(evidence)),
            "limitations": [
                "score is a triage index, not a probability",
                "VPN exit IP, pool endpoint IP, or wallet flow does not establish physical location",
                "no person or household identity is inferred"
            ]
        })
    return output

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input", type=Path, help="authorized telemetry JSONL")
    ap.add_argument("-o", "--output", type=Path, help="output JSON path (default stdout)")
    args = ap.parse_args()
    result = {"schema": "nexra.evidence_fusion.v1", "results": fuse(load_events(args.input))}
    rendered = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(rendered + "\n", encoding="utf-8")
    else:
        print(rendered)

if __name__ == "__main__":
    main()
