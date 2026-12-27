#!/usr/bin/env python3
"""Build data/snapshot.json from the two raw downloads.

Raw source 1: ESMAP / World Bank 'Egypt - Electricity Transmission Network'
              (GeoJSON, July 2017 version), downloaded from the World Bank Data
              Catalog file URL that energydata.info publishes.
Raw source 2: Natural Earth 10m admin-1 (public domain) filtered to Egypt, used
              only as the governorate boundary context layer.
Nothing is derived here beyond simplification of the boundary polygons: line
lengths, allocations and every other figure are computed inside the app and,
independently, in verify.py.
"""
import json, math, os, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "raw")

ARTIFACT = "System.IO.MemoryStream"

def load_net():
    b = open(os.path.join(RAW, "egypt-net.geojson"), "rb").read()
    txt = b.decode("utf-8")
    trailing = ""
    if txt.rstrip().endswith(ARTIFACT):
        cut = txt.rindex(ARTIFACT)
        trailing = txt[cut:]
        txt = txt[:cut]
    d = json.loads(txt)
    return d, len(b), len(txt.encode("utf-8")), trailing

def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    def d(p, a, b):
        ax, ay = a; bx, by = b; px, py = p
        dx, dy = bx - ax, by - ay
        if dx == 0 and dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))
    dmax, idx = 0.0, 0
    for i in range(1, len(pts) - 1):
        dd = d(pts[i], pts[0], pts[-1])
        if dd > dmax:
            dmax, idx = dd, i
    if dmax > eps:
        return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]

AR = {
 "Shamal Sina'": "شمال سيناء", "Aswan": "أسوان", "Al Bahr al Ahmar": "البحر الأحمر",
 "Matruh": "مطروح", "Al Wadi at Jadid": "الوادي الجديد", "As Suways": "السويس",
 "Janub Sina'": "جنوب سيناء", "Bur Sa`id": "بورسعيد", "Ad Daqahliyah": "الدقهلية",
 "Ash Sharqiyah": "الشرقية", "Al Isma`iliyah": "الإسماعيلية", "Dumyat": "دمياط",
 "Kafr ash Shaykh": "كفر الشيخ", "Al Buhayrah": "البحيرة", "Al Iskandariyah": "الإسكندرية",
 "Al Qahirah": "القاهرة", "Al Jizah": "الجيزة", "Al Minya": "المنيا", "Al Fayyum": "الفيوم",
 "Bani Suwayf": "بني سويف", "Al Minufiyah": "المنوفية", "Al Qalyubiyah": "القليوبية",
 "Al Gharbiyah": "الغربية", "Suhaj": "سوهاج", "Qina": "قنا", "Asyut": "أسيوط",
 "Luxor": "الأقصر",
}

def load_govs():
    fn = "ne10-egypt.geojson" if os.path.exists(os.path.join(RAW, "ne10-egypt.geojson")) else "ne10.geojson"
    d = json.load(open(os.path.join(RAW, fn), encoding="utf-8"))
    out = []
    for f in d["features"]:
        p = f["properties"]
        if p.get("adm0_a3") != "EGY":
            continue
        g = f["geometry"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        rings = []
        for poly in polys:
            for ri, ring in enumerate(poly):
                if ri > 0:
                    continue  # outer rings only: holes are not needed at this scale
                simp = rdp([(round(x, 4), round(y, 4)) for x, y in ring], 0.001)
                if len(simp) >= 4:
                    rings.append([[round(x, 4), round(y, 4)] for x, y in simp])
        nm = p.get("name")
        out.append({"id": (p.get("iso_3166_2") or nm).replace("EG-", ""),
                    "en": nm, "ar": AR.get(nm, nm), "rings": rings})
    out.sort(key=lambda x: x["en"])
    return out

def load_outline():
    fn = "ne50-egypt.geojson" if os.path.exists(os.path.join(RAW, "ne50-egypt.geojson")) else "ne50c.geojson"
    d = json.load(open(os.path.join(RAW, fn), encoding="utf-8"))
    rings = []
    for f in d["features"]:
        p = f["properties"]
        if p.get("ADM0_A3") != "EGY" and p.get("ISO_A3") != "EGY":
            continue
        g = f["geometry"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        for poly in polys:
            simp = rdp([(round(x, 4), round(y, 4)) for x, y in poly[0]], 0.004)
            if len(simp) >= 4:
                rings.append([[round(x, 4), round(y, 4)] for x, y in simp])
    return rings

def main():
    d, raw_bytes, json_bytes, trailing = load_net()
    nodes, lines = [], []
    for f in d["features"]:
        p, g = f["properties"], f["geometry"]
        if g["type"] == "Point":
            nodes.append({"name": p["name"], "type": p["nodeType"],
                          "lon": g["coordinates"][0], "lat": g["coordinates"][1]})
        else:
            lines.append({"from": p["nodes"][0], "to": p["nodes"][1],
                          "kv": p["transmissionPower"],
                          "type": p["lineType"],
                          "circuits": 2 if p["lineType"] == "double" else 1,
                          "inter": p.get("interconnection"),
                          "coords": [[round(x, 6), round(y, 6)] for x, y in g["coordinates"]]})
    govs = load_govs()
    outline = load_outline()
    snap = {
        "meta": {
            "title_ar": "شبكة نقل الكهرباء المصرية",
            "title_en": "Egypt electricity transmission network",
            "publisher_ar": "البنك الدولي — برنامج المساعدة في إدارة قطاع الطاقة (ESMAP)، عبر بوابة ENERGYDATA.INFO",
            "publisher_en": "World Bank Group — Energy Sector Management Assistance Program (ESMAP), via ENERGYDATA.INFO",
            "portal": "https://energydata.info/dataset/egypt-electricity-transmission-network",
            "dataset_url": "https://energydata.info/dataset/egypt-electricity-transmission-network",
            "resource_url": "https://datacatalogfiles.worldbank.org/ddh-published/0039341/DR0048843/electric-network-egypt.geojson",
            "api_used": "CKAN package_show API of energydata.info (metadata) + the World Bank Data Catalog file URL it lists (data). No other download route was used.",
            "download_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "licence": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
            "licence_url": "https://creativecommons.org/licenses/by/4.0/",
            "licence_note_ar": "CC BY 4.0 يسمح بالاستخدام التجاري مع نسبة العمل. الترخيص كما تعلنه البوابة لا يضع قيداً غير تجاري؛ القيد الوحيد هو نسبة العمل إلى ESMAP / البنك الدولي وذكر الترخيص.",
            "licence_note_en": "CC BY 4.0 allows commercial use with attribution. The licence as the portal states it carries no non-commercial restriction; the only condition is attribution to ESMAP / the World Bank Group and a link to the licence.",
            "attribution": "Energy Sector Management Assistance Program (ESMAP), World Bank Group — 'Egypt - Electricity Transmission Network', CC BY 4.0.",
            "version": "July 2017 network version; dataset released 2018; dataset page last updated 2025-08-27",
            "release_year": 2018,
            "vintage": "July 2017",
            "coverage_ar": "مصر فقط — 27 عقدة و33 خطاً. البوابة تصنّف المجموعة ضمن منطقة الشرق الأوسط وشمال أفريقيا، لكن الملف لا يحتوي أي دولة أخرى غير مصر (بخلاف نقاط نهاية خطوط الربط الدولي الثلاثة).",
            "coverage_en": "Egypt only — 27 point features and 33 lines. The portal files the dataset under Middle East and North Africa, but the file holds no country other than Egypt (beyond the end points of the three international interconnection lines).",
            "boundary": {
                "name": "Natural Earth 10m admin-1 states and provinces (27 governorates) and 50m admin-0 countries (Egypt outline)",
                "source": "Natural Earth (naturalearthdata.com)",
                "url": "https://github.com/nvkelso/natural-earth-vector/tree/master/geojson (ne_10m_admin_1_states_provinces.geojson, ne_50m_admin_0_countries.geojson)",
                "licence": "Public domain (Natural Earth terms of use: no restrictions, no attribution required)",
                "licence_url": "https://www.naturalearthdata.com/about/terms-of-use/",
                "vintage": "Natural Earth v5.x current release at download",
                "role_ar": "طبقة حدود المحافظات للعرض الجغرافي فقط، وليست من ESMAP. أي رقم محسوب لكل محافظة هو حساب هذا البرنامج على هندسة الحدود هذه، لا رقم منشور.",
                "role_en": "Governorate boundaries for the map context only; not part of ESMAP. Any per-governorate figure is this app's computation on this boundary geometry, not a published number."
            },
            "raw_file": {"bytes": raw_bytes, "json_bytes": json_bytes, "trailing_artifact": trailing,
                         "note": "The published file ends with 22 bytes of a .NET serialisation artifact after the closing JSON brace; strict parsers reject the file as downloaded."}
        },
        "nodes": nodes,
        "lines": lines,
        "govs": govs,
        "outline": outline
    }
    out = os.path.join(ROOT, "data", "snapshot.json")
    json.dump(snap, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("snapshot:", os.path.getsize(out), "bytes; nodes", len(nodes), "lines", len(lines), "govs", len(govs))
    print("raw", raw_bytes, "json", json_bytes, "trailing", repr(trailing))

if __name__ == "__main__":
    main()
