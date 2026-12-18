#!/usr/bin/env python3
"""Offline normalizer for authorized, already-decoded Stratum V2 SetupConnection JSONL.

This does NOT capture traffic, decrypt TLS, scan hosts, or contact pools.
Input is one JSON object per line, e.g. {"type":"SetupConnection","protocol":"MiningProtocol",...}.
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

FIELDS = ("vendor", "hardware_version", "firmware", "device_id")
MODEL_HINTS = {
    "antminer s19": {"algorithm":"SHA-256","nominal_hashrate_ths":[82,95],"rated_power_w":[2829,3250]},
    "antminer s21": {"algorithm":"SHA-256","nominal_hashrate_ths":[151,200],"rated_power_w":[2642,3500]},
    "whatsminer m60": {"algorithm":"SHA-256","nominal_hashrate_ths":[150,172],"rated_power_w":[3104,3422]},
}

def normalize(record: dict) -> dict:
    if not isinstance(record, dict):
        raise ValueError("record must be a JSON object")
    if record.get("type") not in (None, "SetupConnection"):
        raise ValueError("only SetupConnection records are accepted")
    raw = record.get("device_info", record)
    if not isinstance(raw, dict):
        raise ValueError("device_info must be an object")
    out = {k: (raw.get(k) or None) for k in FIELDS}
    protocol = record.get("protocol")
    out["protocol"] = protocol
    out["source_message"] = "StratumV2.SetupConnection"
    out["identity_status"] = "client_declared_unverified"
    out["physical_location"] = None
    out["serial_number"] = None
    out["proxy_or_gateway_present"] = record.get("proxy_or_gateway_present")
    out["observed_peer_location"] = None
    out["warnings"] = []
    if not out["device_id"]:
        out["warnings"].append("device_id_missing_or_empty; do_not_invent_serial")
    if not out["hardware_version"]:
        out["warnings"].append("hardware_version_missing")
    if not out["vendor"]:
        out["warnings"].append("vendor_missing")
    if record.get("observed_ip"):
        out["warnings"].append("observed_ip_is_not_physical_device_location")
    if record.get("proxy_or_gateway_present") is True:
        out["warnings"].append("peer_may_be_proxy_or_gateway")
    vendor = (out["vendor"] or "").lower()
    model = (out["hardware_version"] or "").lower()
    if vendor and model:
        for hint, spec in MODEL_HINTS.items():
            if hint in (vendor + " " + model):
                out["model_family_hint"] = hint
                out["reference_spec"] = spec
                break
    out.setdefault("model_family_hint", None)
    out.setdefault("reference_spec", None)
    return out

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input", help="JSONL file of authorized, decoded SetupConnection records")
    ap.add_argument("-o", "--output", help="output JSONL (default stdout)")
    args = ap.parse_args()
    src = Path(args.input)
    dst = open(args.output, "w", encoding="utf-8") if args.output else sys.stdout
    try:
        for line_no, line in enumerate(src.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            try:
                result = normalize(json.loads(line))
                dst.write(json.dumps(result, ensure_ascii=False) + "\n")
            except Exception as exc:
                print(f"line {line_no}: {exc}", file=sys.stderr)
                return 2
    finally:
        if dst is not sys.stdout:
            dst.close()
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
