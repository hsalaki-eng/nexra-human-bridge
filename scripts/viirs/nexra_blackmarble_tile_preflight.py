#!/usr/bin/env python3
"""Find VIIRS sinusoidal tiles intersecting NEXRA's seven Tehran county polygons.

Downloads the public geoBoundaries IRN ADM2 GeoJSON (no Earthdata token).
Requires: geopandas, shapely, pyproj.
This is a geometry preflight only; it does not download satellite granules.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import urllib.request

API = "https://www.geoboundaries.org/api/current/gbOpen/IRN/ADM2/"
COUNTIES = {
    "Damavand": ["Damavand", "دماوند"],
    "Firuzkuh": ["Firuzkuh", "Firoozkooh", "Firuz Kuh", "فیروزکوه"],
    "Qarchak": ["Qarchak", "قرچک"],
    "Pakdasht": ["Pakdasht", "پاکدشت"],
    "Pardis": ["Pardis", "پردیس"],
    "Pishva": ["Pishva", "Pishva", "پیشوا"],
    "Varamin": ["Varamin", "ورامین"],
}
R = 6371007.181
TILE = 1111950.5196666666
X_ORIGIN = -20015109.354
Y_TOP = 10007554.677
PROJ = f"+proj=sinu +R={R} +nadgrids=@null +wktext +units=m +no_defs"


def get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "NEXRA-Mining-Radar/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--geojson", type=Path, help="Use a previously downloaded ADM2 GeoJSON")
    ap.add_argument("--out", type=Path, default=Path("data/blackmarble/tile_intersection_preflight.json"))
    args = ap.parse_args()

    try:
        import geopandas as gpd
        from shapely.geometry import box
    except ImportError as exc:
        raise SystemExit("Install dependencies: pip install geopandas shapely pyproj") from exc

    if args.geojson:
        source = str(args.geojson)
    else:
        meta = get_json(API)
        source = meta["gjDownloadURL"]

    gdf = gpd.read_file(source)
    if gdf.crs is None:
        raise SystemExit("Boundary GeoJSON has no declared CRS; refusing to guess.")
    gdf = gdf.to_crs(PROJ)

    name_fields = [
        c for c in gdf.columns
        if any(k in c.lower() for k in ("name", "shape", "admin", "county"))
    ]
    if not name_fields:
        raise SystemExit(f"No recognizable name fields. Available fields: {list(gdf.columns)}")

    rows = []
    missing = []
    for county, aliases in COUNTIES.items():
        matches = []
        for idx, row in gdf.iterrows():
            values = [str(row[c]).strip() for c in name_fields if row[c] is not None]
            normalized = {v.casefold() for v in values}
            if any(alias.casefold() in normalized for alias in aliases):
                matches.append((idx, row))
        if len(matches) != 1:
            missing.append({"county": county, "match_count": len(matches)})
            continue

        idx, row = matches[0]
        geom = row.geometry
        if geom is None or geom.is_empty or not geom.is_valid:
            missing.append({"county": county, "match_count": 1, "geometry_valid": False})
            continue

        minx, miny, maxx, maxy = geom.bounds
        h0 = max(0, int(math.floor((minx - X_ORIGIN) / TILE)))
        h1 = min(35, int(math.floor((maxx - X_ORIGIN) / TILE)))
        v0 = max(0, int(math.floor((Y_TOP - maxy) / TILE)))
        v1 = min(17, int(math.floor((Y_TOP - miny) / TILE)))
        tiles = []
        for h in range(h0, h1 + 1):
            for v in range(v0, v1 + 1):
                left = X_ORIGIN + h * TILE
                top = Y_TOP - v * TILE
                tile_geom = box(left, top - TILE, left + TILE, top)
                if geom.intersects(tile_geom):
                    tiles.append(f"h{h:02d}v{v:02d}")
        rows.append({
            "county": county,
            "matched_properties": {c: str(row[c]) for c in name_fields if row[c] is not None},
            "intersecting_tiles": sorted(set(tiles)),
            "geometry_area_sq_km": round(geom.area / 1_000_000, 3),
        })

    result = {
        "dataset": "geoBoundaries gbOpen IRN ADM2",
        "source": source,
        "projection": PROJ,
        "tile_width_m": TILE,
        "county_results": rows,
        "unmatched_or_invalid": missing,
        "union_tiles": sorted({t for r in rows for t in r["intersecting_tiles"]}),
        "complete": len(rows) == len(COUNTIES) and not missing,
        "limitations": [
            "Uses the source boundary vintage and its stated license/provenance; not a legal cadastral boundary.",
            "A tile intersection establishes data coverage only, not a miner location or mining activity.",
            "Review name matches and geometry validity before using the tile set for production extraction.",
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "complete": result["complete"],
        "matched_counties": len(rows),
        "unmatched_or_invalid": missing,
        "union_tiles": result["union_tiles"],
        "manifest": str(args.out),
    }, ensure_ascii=False, indent=2))
    return 0 if result["complete"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
