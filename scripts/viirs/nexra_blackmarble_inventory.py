#!/usr/bin/env python3
"""Inventory/download NASA Black Marble VNP46A3 granules for a small ROI.

Read-only inventory is the default. Downloads require an Earthdata bearer token
in NASA_EARTHDATA_TOKEN and the explicit --download flag.
This script does not infer mining activity; it only stages satellite night-light
data for later, quality-aware, county-level analysis.
"""
from __future__ import annotations

import argparse
import calendar
import datetime as dt
import html.parser
import json
import os
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request

BASE = "https://ladsweb.modaps.eosdis.nasa.gov/archive/allData/5200/VNP46A3"
# Approximate MODIS/VIIRS sinusoidal tile for Varamin/Tehran region.
# Keep configurable: validate against an authoritative ROI-to-tile intersection
# before treating this as final.
DEFAULT_TILES = ["h23v05"]
FILE_RE = re.compile(r"VNP46A3\.A(\d{7})\.(h\d{2}v\d{2})\.002\.[0-9]+\.h5$")


class Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)


def month_doy(year: int, month: int) -> str:
    return dt.date(year, month, 1).strftime("%j")


def fetch_listing(url: str, token: str | None) -> list[str]:
    headers = {"User-Agent": "NEXRA-Mining-Radar/0.1"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as response:
        html = response.read().decode("utf-8", "replace")
    parser = Links()
    parser.feed(html)
    return parser.hrefs


def download(url: str, target: Path, token: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {token}",
        "User-Agent": "NEXRA-Mining-Radar/0.1",
    })
    tmp = target.with_suffix(target.suffix + ".part")
    try:
        with urllib.request.urlopen(req, timeout=180) as response, tmp.open("wb") as out:
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                out.write(chunk)
        if tmp.stat().st_size < 1024:
            raise RuntimeError(f"Downloaded file is unexpectedly small: {tmp}")
        tmp.replace(target)
    except Exception:
        tmp.unlink(missing_ok=True)
        raise


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--start-year", type=int, default=2012)
    ap.add_argument("--end-year", type=int, default=2026)
    ap.add_argument("--tiles", nargs="+", default=DEFAULT_TILES)
    ap.add_argument("--out", type=Path, default=Path("data/blackmarble/VNP46A3"))
    ap.add_argument("--download", action="store_true", help="Actually download matching granules")
    ap.add_argument("--manifest", type=Path, default=Path("data/blackmarble/vnp46a3_manifest.json"))
    args = ap.parse_args()

    if args.start_year < 2012 or args.end_year < args.start_year:
        ap.error("VNP46A3 collection begins in 2012; end-year must be >= start-year")
    token = os.environ.get("NASA_EARTHDATA_TOKEN")
    if args.download and not token:
        ap.error("--download requires NASA_EARTHDATA_TOKEN; never put tokens in command-line args or files")

    rows = []
    failures = []
    for year in range(args.start_year, args.end_year + 1):
        for month in range(1, 13):
            if year == dt.date.today().year and month > dt.date.today().month:
                continue
            doy = month_doy(year, month)
            directory = f"{BASE}/{year}/{doy}/"
            try:
                hrefs = fetch_listing(directory, token)
            except (urllib.error.URLError, TimeoutError, UnicodeError) as exc:
                failures.append({"directory": directory, "error": str(exc)})
                continue
            for href in hrefs:
                name = href.rsplit("/", 1)[-1]
                match = FILE_RE.fullmatch(name)
                if not match or match.group(2) not in args.tiles:
                    continue
                file_url = href if href.startswith("http") else directory + href
                row = {
                    "year": year, "month": month, "date_doy": doy,
                    "tile": match.group(2), "filename": name,
                    "url": file_url, "status": "listed",
                }
                if args.download:
                    target = args.out / str(year) / f"{month:02d}" / name
                    try:
                        if target.exists() and target.stat().st_size > 1024:
                            row["status"] = "already_present"
                            row["local_path"] = str(target)
                        else:
                            download(file_url, target, token)
                            row["status"] = "downloaded"
                            row["bytes"] = target.stat().st_size
                            row["local_path"] = str(target)
                    except Exception as exc:
                        row["status"] = "download_failed"
                        row["error"] = str(exc)
                rows.append(row)

    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "dataset": "NASA/LAADS VNP46A3 Collection 2 (5200)",
        "generated_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "years": [args.start_year, args.end_year],
        "tiles_requested": args.tiles,
        "download_mode": args.download,
        "records": rows,
        "listing_failures": failures,
        "limitations": [
            "Nighttime radiance is contextual evidence, not a miner detector.",
            "Validate tile IDs by intersecting the actual county ROI with product tile footprints.",
            "Apply product QA layers and exclude gap-filled/poor-quality pixels as appropriate.",
            "Do not interpret a missing granule or zero radiance as proof of no mining.",
        ],
    }
    args.manifest.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({
        "listed_or_processed": len(rows),
        "downloaded": sum(r["status"] == "downloaded" for r in rows),
        "already_present": sum(r["status"] == "already_present" for r in rows),
        "failures": len(failures),
        "manifest": str(args.manifest),
    }, indent=2))
    return 0 if rows else 2


if __name__ == "__main__":
    sys.exit(main())
