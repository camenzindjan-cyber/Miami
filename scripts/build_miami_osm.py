#!/usr/bin/env python3
"""Build a compact Overpass-compatible JSON snapshot from BBBike's Miami PBF."""
import gzip, io, json, sys
from pathlib import Path
import osmium

SOURCE = "BBBike Miami extract / OpenStreetMap contributors"
TARGET_TAGS = {"building", "building:part", "highway", "natural", "waterway", "water", "leisure", "landuse"}

class Extract(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.elements = []
        self.way_geometry = {}

    def node(self, n):
        tags = dict(n.tags)
        if tags.get("natural") == "tree" and n.location.valid():
            self.elements.append({"type":"node","id":n.id,"lat":n.location.lat,"lon":n.location.lon,"tags":tags})

    def way(self, w):
        coords = []
        for node in w.nodes:
            if not node.location.valid():
                coords = []
                break
            coords.append({"lat":node.lat,"lon":node.lon})
        if len(coords) < 2:
            return
        self.way_geometry[w.id] = coords
        tags = dict(w.tags)
        if any(k in tags for k in TARGET_TAGS):
            self.elements.append({"type":"way","id":w.id,"tags":tags,"geometry":coords})

    def relation(self, r):
        tags = dict(r.tags)
        if not (tags.get("building") or tags.get("building:part") or
                tags.get("natural") in ("water","bay") or
                tags.get("waterway") == "riverbank" or tags.get("water") == "bay"):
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
    payload = {"source":SOURCE,"elements":handler.elements}
    with target.open("wb") as raw:
        with gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=6, mtime=0) as gz:
            with io.TextIOWrapper(gz, encoding="utf-8") as out:
                json.dump(payload, out, separators=(",",":"), ensure_ascii=False)
    print(f"Generated {len(handler.elements)} OSM elements; {target.stat().st_size} compressed bytes")
    if not handler.elements:
        raise SystemExit("No relevant Miami OSM elements found")

if __name__ == "__main__":
    main()
