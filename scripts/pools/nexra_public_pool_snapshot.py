#!/usr/bin/env python3
"""NEXRA public mining-pool telemetry snapshot.

Read-only: fetches documented public aggregate endpoints and resolves only
pool hostnames listed in the local registry. It does not scan ports, probe
miners, enumerate clients, or collect third-party source IPs.
"""
from __future__ import annotations
import argparse
import datetime as dt
import json
import socket
import urllib.request
from pathlib import Path

DEFAULT_REGISTRY = Path(__file__).with_name("nexra_pool_endpoint_registry.json")
FOUNDRY = {
    "pool": "Foundry USA Pool",
    "stats_url": "https://api.foundryusapool.com/pool_stats",
    "hashrate_url": "https://api.foundryusapool.com/pool_hashrate",
}

def get_json(url: str, timeout: int = 20):
    req = urllib.request.Request(url, headers={"User-Agent": "NEXRA-public-research/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        raw = response.read()
        return {
            "http_status": response.status,
            "content_type": response.headers.get("Content-Type"),
            "body": json.loads(raw.decode("utf-8"))
        }

def resolve_host(host: str):
    try:
        rows = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
        return sorted({row[4][0] for row in rows})
    except Exception as exc:
        return {"error": type(exc).__name__, "detail": str(exc)}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--registry", type=Path, default=DEFAULT_REGISTRY)
    parser.add_argument("--out", type=Path, default=Path("data/pool_telemetry/latest_snapshot.json"))
    args = parser.parse_args()
    registry = json.loads(args.registry.read_text(encoding="utf-8"))
    stamp = dt.datetime.now(dt.timezone.utc).isoformat()
    result = {
        "schema_version": "1.0",
        "observed_at_utc": stamp,
        "scope": "public aggregate pool data and DNS answers for documented pool endpoints",
        "interpretation_warning": "Neither pool server IPs nor pool-wide statistics identify miner source IPs, MAC addresses, wallets, or physical locations.",
        "foundry": {},
        "pool_endpoint_dns": []
    }
    for key in ("stats_url", "hashrate_url"):
        try:
            result["foundry"][key] = get_json(FOUNDRY[key])
        except Exception as exc:
            result["foundry"][key] = {"error": type(exc).__name__, "detail": str(exc)}
    seen = set()
    for pool in registry.get("pools", []):
        for endpoint in pool.get("endpoints", []):
            host = endpoint["host"]
            if host in seen:
                continue
            seen.add(host)
            result["pool_endpoint_dns"].append({
                "pool": pool["pool"], "host": host,
                "dns_answers": resolve_host(host),
                "source": endpoint.get("source")
            })
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(args.out), "observed_at_utc": stamp,
                      "hosts_resolved": len(result["pool_endpoint_dns"]),
                      "foundry_stats_ok": "body" in result["foundry"].get("stats_url", {})},
                     ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
