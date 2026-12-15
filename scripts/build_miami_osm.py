#!/usr/bin/env python3
"""Build a spatially bounded, compact OSM snapshot for the Miami 3D preview."""
import gzip, io, json, sys
from pathlib import Path
import osmium

SOURCE = "BBBike Miami extract / OpenStreetMap contributors"
# Keep this in sync with app.html zones.miami bbox: south,west,north,east.
SOUTH, WEST, NORTH, EAST = 25.750, -80.235, 25.815, -80.115
TARGET_TAGS = {"building", "building:part", "highway", "natural", "waterway", "water", "leisure", "landuse"}

def in_bounds(lat, lon):
    return SOUTH <= lat <= NORTH and WEST <= lon <= EAST

def overlaps(coords):
    return bool(coords) and not (
        max(p["lat"] for p in coords) < SOUTH or min(p["lat"] for p in coords) > NORTH or
        max(p["lon"] for p in coords) < WEST or min(p["lon"] for p in coords) > EAST
    )

class Extract(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.elements = []
        self.way_geometry = {}
        self.kept_way_ids = set()

    def node(self, n):
        tags = dict(n.tags)
        if tags.get("natural") == "tree" and n.location.valid() and in_bounds(n.location.lat, n.location.lon):
            self.elements.append({"type":"node","id":n.id,"lat":n.location.lat,"lon":n.location.lon,"tags":tags})

    def way(self, w):
        tags = dict(w.tags)
        relevant = any(k in tags for k in TARGET_TAGS)
        if not relevant:
            return
        coords = []
        for node in w.nodes:
            if not node.location.valid():
                return
            coords.append({"lat":node.lat,"lon":node.lon})
        if len(coords) < 2 or not overlaps(coords):
            return
        self.way_geometry[w.id] = coords
        self.kept_way_ids.add(w.id)
        self.elements.append({"type":"way","id":w.id,"tags":tags,"geometry":coords})

    def relation(self, r):
        tags = dict(r.tags)
        relevant = (tags.get("building") or tags.get("building:part") or
                    tags.get("natural") in ("water","bay") or
                    tags.get("waterway") == "riverbank" or tags.get("water") == "bay")
        if not relevant:
            return
        members = []
        for member in r.members:
            if member.type != "w":
                continue
            geometry = self.way_geometry.get(member.ref)
            if geometry:
                members.append({"type":"way","ref":member.ref,"role":member.role,"geometry":geometry})
        if members:
            self.elements.append({"type":"relation","id":r.id,"tags":tags,"members":members})

def main():
    handler = Extract()
    handler.apply_file(sys.argv[1], locations=True)
    target = Path(sys.argv[2])
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = {"source":SOURCE,"bbox":[SOUTH,WEST,NORTH,EAST],"elements":handler.elements}
    with target.open("wb") as raw:
        with gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=6, mtime=0) as gz:
            with io.TextIOWrapper(gz, encoding="utf-8") as out:
                json.dump(payload, out, separators=(",",":"), ensure_ascii=False)
    counts = {}
    for element in handler.elements:
        key = element["type"] + (":building" if element.get("tags",{}).get("building") else "")
        counts[key] = counts.get(key,0)+1
    print(f"Generated {len(handler.elements)} bounded OSM elements; {target.stat().st_size} compressed bytes; {counts}")
    if not handler.elements:
        raise SystemExit("No relevant OSM elements found inside the Miami preview bounds")

if __name__ == "__main__":
    main()
