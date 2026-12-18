#!/usr/bin/env python3
"""Inventory/download NASA Black Marble VNP46A3 Collection 2 granules via LAADS API-V2.

Read-only inventory is the default. Downloads require NASA_EARTHDATA_TOKEN
(or a LAADS-only download token) in the environment and explicit --download.
The script does not infer mining activity; it stages night-light data for
quality-aware, county-level analysis only.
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
import urllib.parse
import urllib.request

API = "https://ladsweb.modaps.eosdis.nasa.gov/api/v2/content/archives"
FILE_RE = re.compile(r"VNP46A3\.A(\d{7})\.(h\d{2}v\d{2})\.002\.[0-9]+\.h5$")
DEFAULT_TILES = ["h23v05"]  # provisional until polygon intersection preflight passes


class Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)


def month_range(year: int, month: int) -> str:
    start = dt.date(year, month, 1)
    end = dt.date(year, month, calendar.monthrange(year, month)[1])
    return f"{start:%Y-%m-%d}..{end:%Y-%m-%d}"


def fetch_listing(tile: str, year: int, month: int) -> list[str]:
    params = {
        "products": "VNP46A3",
        "temporalRanges": month_range(year, month),
        "regions": f"[TILE]{tile.upper()}",
    }
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        "User-Agent": "NEXRA-Mining-Radar/0.2",
        "Accept": "text/html",
    })
    with urllib.request.urlopen(req, timeout=90) as response:
        body = response.read().decode("utf-8", "replace")
    parser = Links()
    parser.feed(body)
    return parser.hrefs


def download(url: str, target: Path, token: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {token}",
        "X-Requested-With": "XMLHttpRequest",
        "User-Agent": "NEXRA-Mining-Radar/0.2",
    })
    tmp = target.with_suffix(target.suffix + ".part")
    try:
        with urllib.request.urlopen(req, timeout=240) as response, tmp.open("wb") as out:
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
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--manifest", type=Path, default=Path("data/blackmarble/vnp46a3_manifest.json"))
    args = ap.parse_args()

    if args.start_year < 2012 or args.end_year < args.start_year:
        ap.error("VNP46A3 Collection 2 begins in 2012; end-year must be >= start-year")
    token = os.environ.get("NASA_EARTHDATA_TOKEN") or os.environ.get("LAADS_DOWNLOAD_TOKEN")
    if args.download and not token:
        ap.error("--download requires NASA_EARTHDATA_TOKEN or LAADS_DOWNLOAD_TOKEN in the environment")

    rows = []
    failures = []
    now = dt.datetime.now(dt.timezone.utc).date()
    for year in range(args.start_year, args.end_year + 1):
        for month in range(1, 13):
            if (year, month) > (now.year, now.month):
                continue
            for tile in args.tiles:
                try:
                    hrefs = fetch_listing(tile, year, month)
                except (urllib.error.URLError, TimeoutError, UnicodeError) as exc:
                    failures.append({"year": year, "month": month, "tile": tile, "error": str(exc)})
                    continue
                for href in hrefs:
                    name = urllib.parse.unquote(href.rsplit("/", 1)[-1])
                    match = FILE_RE.fullmatch(name)
                    if not match or match.group(2).lower() != tile.lower():
                        continue
                    file_url = urllib.parse.urljoin(API + "/", href)
                    row = {
                        "year": year, "month": month, "tile": tile.lower(),
                        "filename": name, "url": file_url, "status": "listed",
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
        "api": "LAADS API-V2 /api/v2/content/archives",
        "generated_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "years": [args.start_year, args.end_year],
        "tiles_requested": [t.lower() for t in args.tiles],
        "download_mode": args.download,
        "records": rows,
        "listing_failures": failures,
        "limitations": [
            "Nighttime radiance is contextual evidence, not a miner detector.",
            "Validate tile IDs by intersecting the actual county ROI with product tile footprints.",
            "Apply product QA layers; do not silently mix gap-filled or poor-quality pixels.",
            "Do not interpret missing granules or zero radiance as proof of no mining.",
        ],
    }
    args.manifest.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({
        "listed_or_processed": len(rows),
        "downloaded": sum(r["status"] == "downloaded" for r in rows),
        "already_present": sum(r["status"] == "already_present" for r in rows),
        "download_failures": sum(r["status"] == "download_failed" for r in rows),
        "listing_failures": len(failures),
        "manifest": str(args.manifest),
    }, indent=2))
    return 0 if rows else 2


if __name__ == "__main__":
    sys.exit(main())
