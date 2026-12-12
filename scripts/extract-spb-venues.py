"""Produce a publicly reusable ODbL venue layer from a city OSM extract."""
import sys,json,math,re
from urllib.parse import urlparse
import osmium
AMENITY={"bar":"bar","pub":"pub","biergarten":"biergarten","nightclub":"nightclub","restaurant":"restaurant","cafe":"cafe","fast_food":"restaurant","food_court":"restaurant","theatre":"theatre","cinema":"cinema","arts_centre":"other","community_centre":"other","music_venue":"concert_hall","karaoke_box":"karaoke","social_centre":"other","casino":"other"}
TOURISM={"museum":"museum","gallery":"gallery","theme_park":"other","zoo":"other","aquarium":"other","attraction":"other"}
LEISURE={"amusement_arcade":"other","bowling_alley":"bowling","escape_game":"other","water_park":"other","adult_gaming_centre":"other","miniature_golf":"other","ice_rink":"other","sports_centre":"other","dance":"other","park":"other"}
class Handler(osmium.SimpleHandler):
    def __init__(self):
        super().__init__();self.rows=[]
    def add(self,obj,typ,lat,lng):
        t=obj.tags
        name=(t.get("name") or t.get("brand") or "").strip()
        kind=AMENITY.get(t.get("amenity")) or TOURISM.get(t.get("tourism")) or LEISURE.get(t.get("leisure"))
        if not kind or not name or not (59.48<=lat<=60.30 and 29.30<=lng<=30.95): return
        if t.get("disused")=="yes" or t.get("abandoned")=="yes" or t.get("opening_hours")=="closed": return
        website=""
        for v in (t.get("website"),t.get("contact:website"),t.get("contact:vk"),t.get("contact:telegram")):
            if v and urlparse(v).scheme in ("http","https") and urlparse(v).netloc: website=v;break
        addr=", ".join(x for x in (t.get("addr:street"),t.get("addr:housenumber")) if x)
        self.rows.append(dict(id="osm-"+typ+"-"+str(obj.id),name=name,city="Санкт-Петербург",kind=kind,lat=round(lat,6),lng=round(lng,6),address=addr,website=website,source_url="https://www.openstreetmap.org/"+typ+"/"+str(obj.id)))
    def node(self,n):
        if n.location.valid(): self.add(n,"node",n.location.lat,n.location.lon)
    def way(self,w):
        t=w.tags
        if not (t.get("amenity") in AMENITY or t.get("tourism") in TOURISM or t.get("leisure") in LEISURE):return
        pts=[(n.lat,n.lon) for n in w.nodes if n.location.valid()]
        if pts:self.add(w,"way",sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts))
h=Handler();h.apply_file(sys.argv[1],locations=True,idx="flex_mem")
seen=set();rows=[]
for r in h.rows:
    key=(re.sub(r"[^\w]","",r["name"].lower()),round(r["lat"],4),round(r["lng"],4))
    if key not in seen:seen.add(key);rows.append(r)
if len(rows)<500:raise RuntimeError("Unexpectedly small OSM extract: "+str(len(rows)))
rows.sort(key=lambda r:r["id"])
with open(sys.argv[2],"w",encoding="utf-8") as f:json.dump({"source":"OpenStreetMap contributors","license":"ODbL-1.0","license_url":"https://www.openstreetmap.org/copyright","venues":rows},f,ensure_ascii=False,separators=(",",":"))
from collections import Counter
print("Exported",len(rows),dict(Counter(r["kind"] for r in rows)))
