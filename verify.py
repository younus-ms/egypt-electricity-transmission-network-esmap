#!/usr/bin/env python3
"""Independent verification.

Nothing here imports or reuses the app's code. Every figure is recomputed from
the raw downloaded files with this script's own implementation, then compared
with the number the rendered page prints in a real browser (headless Chrome,
DOM dumped after the JavaScript ran).

    python3 verify.py
"""
import json, math, re, subprocess, sys, os, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW_NET = os.path.join(ROOT, "raw", "egypt-net.geojson")
RAW_NE1 = os.path.join(ROOT, "raw", "ne10.geojson")
APP = "file://" + os.path.join(ROOT, "app", "Egypt-Transmission-Network.html")
ARTIFACT = "System.IO.MemoryStream"

# ---------------------------------------------------------------- raw data
def load_net():
    txt = open(RAW_NET, "rb").read().decode("utf-8")
    if txt.rstrip().endswith(ARTIFACT):
        txt = txt[:txt.rindex(ARTIFACT)]
    return json.loads(txt)

def km(a, b):
    R = 6371.0088
    lon1, lat1 = a; lon2, lat2 = b
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1); dl = math.radians(lon2 - lon1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(min(1.0, math.sqrt(h)))

def plen(cs):
    return sum(km(cs[i], cs[i + 1]) for i in range(len(cs) - 1))

def stats(vals):
    v = sorted(vals); n = len(v)
    med = v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2
    return sum(v) / n, med

# ---------------------------------------------------------------- boundaries
def load_govs():
    d = json.load(open(RAW_NE1, encoding="utf-8"))
    out = []
    for f in d["features"]:
        p = f["properties"]
        if p.get("adm0_a3") != "EGY":
            continue
        g = f["geometry"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        rings = [[(x, y) for x, y in poly[0]] for poly in polys]
        out.append({"name": p.get("name"), "rings": rings})
    return out

def inside(pt, ring):
    x, y = pt
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y):
            if x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                c = not c
        j = i
    return c

def gov_of(pt, govs):
    # smallest polygon wins when polygons overlap: order-independent rule
    best, best_a = None, None
    for g in govs:
        if not any(inside(pt, r) for r in g["rings"]):
            continue
        a = sum(ring_area(r) for r in g["rings"])
        if best_a is None or a < best_a:
            best, best_a = g["name"], a
    return best

def ring_area(ring):
    R = 6371.0088
    s = 0.0
    for i in range(len(ring)):
        l1, p1 = math.radians(ring[i][0]), math.radians(ring[i][1])
        l2, p2 = math.radians(ring[(i + 1) % len(ring)][0]), math.radians(ring[(i + 1) % len(ring)][1])
        s += (l2 - l1) * (2 + math.sin(p1) + math.sin(p2))
    return abs(s * R * R / 2)

# ---------------------------------------------------------------- graph
def graph(lines):
    adj = {}
    for i, l in enumerate(lines):
        adj.setdefault(l["from"], []).append((l["to"], i))
        adj.setdefault(l["to"], []).append((l["from"], i))
    return adj

def comps(adj):
    seen, out = set(), []
    for v in adj:
        if v in seen:
            continue
        st, c = [v], []
        seen.add(v)
        while st:
            u = st.pop(); c.append(u)
            for w, _ in adj[u]:
                if w not in seen:
                    seen.add(w); st.append(w)
        out.append(c)
    return sorted(out, key=len, reverse=True)

def bridges(adj):
    tin, low, timer, out = {}, {}, [0], []
    sys.setrecursionlimit(10000)
    def dfs(v, pe):
        tin[v] = low[v] = timer[0]; timer[0] += 1
        for w, eid in adj[v]:
            if eid == pe:
                continue
            if w in tin:
                low[v] = min(low[v], tin[w])
            else:
                dfs(w, eid)
                low[v] = min(low[v], low[w])
                if low[w] > tin[v]:
                    out.append(eid)
    for v in adj:
        if v not in tin:
            dfs(v, -1)
    return out

def articulations(adj):
    tin, low, timer, out = {}, {}, [0], set()
    def dfs(v, pe):
        tin[v] = low[v] = timer[0]; timer[0] += 1
        child = 0
        for w, eid in adj[v]:
            if eid == pe:
                continue
            if w in tin:
                low[v] = min(low[v], tin[w])
            else:
                dfs(w, eid); low[v] = min(low[v], low[w]); child += 1
                if pe != -1 and low[w] >= tin[v]:
                    out.add(v)
        if pe == -1 and child > 1:
            out.add(v)
    for v in adj:
        if v not in tin:
            dfs(v, -1)
    return out

def bfs(adj, s):
    d = {s: 0}; q = [s]
    while q:
        u = q.pop(0)
        for w, _ in adj[u]:
            if w not in d:
                d[w] = d[u] + 1; q.append(w)
    return d

# ---------------------------------------------------------------- browser
def dom(url, wait=6000):
    out = subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu",
                          "--virtual-time-budget=%d" % wait, "--dump-dom", url],
                         capture_output=True, text=True, timeout=180)
    return out.stdout

def page_numbers(html):
    vals = {}
    for m in re.finditer(r'data-k="([a-z0-9_]+)"[^>]*>([^<]*)<', html):
        raw = m.group(2).replace(",", "").replace("—", "").strip()
        try:
            vals[m.group(1)] = float(raw)
        except ValueError:
            pass
    return vals

def page_node_coords(html):
    rows = {}
    for m in re.finditer(r"<tr>(.*?)</tr>", html, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", m.group(1), re.S)
        if len(cells) < 6:
            continue
        name = re.sub(r"<[^>]+>", "", cells[0]).strip()
        try:
            lat = float(re.sub(r"<[^>]+>", "", cells[4]).replace(",", "").strip())
            lon = float(re.sub(r"<[^>]+>", "", cells[5]).replace(",", "").strip())
        except ValueError:
            continue
        rows[name] = (lat, lon)
    return rows

# ---------------------------------------------------------------- main
DEC = {"lines": 0, "nodes_points": 0, "nodes_unique": 0, "bridges": 0, "components": 0, "diameter": 0,
       "articulations": 0, "gov_with_node": 0, "max_degree": 0, "egypt_area": 0,
       "centroid_lat": 3, "centroid_lon": 3, "km_per_1000km2": 2}

def main():
    d = load_net()
    nodes = [f for f in d["features"] if f["geometry"]["type"] == "Point"]
    lines = [f for f in d["features"] if f["geometry"]["type"] == "LineString"]

    L = []
    for f in lines:
        p = f["properties"]
        ln = plen(f["geometry"]["coordinates"])
        L.append({"from": p["nodes"][0], "to": p["nodes"][1], "kv": p["transmissionPower"],
                  "circuits": 2 if p["lineType"] == "double" else 1, "len": ln,
                  "inter": p.get("interconnection")})
    lens = [x["len"] for x in L]
    tot = sum(lens)
    mean_len, med_len = stats(lens)
    b500 = [x for x in L if x["kv"] == 500]
    b225 = [x for x in L if x["kv"] == 225]
    k500 = sum(x["len"] for x in b500)
    k225 = sum(x["len"] for x in b225)
    ckm = sum(x["len"] * x["circuits"] for x in L)
    dbl_km = sum(x["len"] for x in L if x["circuits"] == 2)
    intl = [x for x in L if x["inter"]]
    intl_km = sum(x["len"] for x in intl)
    adj = graph(L)
    comp_list = comps(adj)
    br = bridges(adj)
    art = articulations(adj)
    diam = 0
    for v in comp_list[0]:
        dd = bfs(adj, v)
        diam = max(diam, max(dd.values()))
    max_deg = max(len(adj[v]) for v in adj)

    govs = load_govs()
    area = sum(ring_area(r) for g in govs for r in g["rings"])
    gov_names = set()
    for n in nodes:
        g = gov_of((n["geometry"]["coordinates"][0], n["geometry"]["coordinates"][1]), govs)
        if g:
            gov_names.add(g)

    wsum = wlon = wlat = 0.0
    for f in lines:
        cs = f["geometry"]["coordinates"]
        for i in range(len(cs) - 1):
            a, b = cs[i], cs[i + 1]
            dd = km(a, b)
            wsum += dd; wlon += dd * (a[0] + b[0]) / 2; wlat += dd * (a[1] + b[1]) / 2

    expect = {
        "total_km": tot, "lines": len(lines), "nodes_points": len(nodes),
        "nodes_unique": len({x["from"] for x in L} | {x["to"] for x in L}),
        "kv500_km": k500, "kv225_km": k225, "kv500_share": k500 / tot * 100,
        "circuit_km": ckm, "double_km": dbl_km,
        "longest_km": max(lens), "shortest_km": min(lens),
        "median_km": med_len, "mean_km": mean_len,
        "intl_km": intl_km, "intl_share": intl_km / tot * 100,
        "bridges": len(br), "components": len(comp_list), "diameter": diam,
        "articulations": len(art), "gov_with_node": len(gov_names),
        "egypt_area": area, "km_per_1000km2": tot / (area / 1000),
        "centroid_lat": wlat / wsum, "centroid_lon": wlon / wsum, "max_degree": max_deg,
    }

    html_ov = dom(APP + "#overview")
    html_src = dom(APP + "#sources")
    shown = page_numbers(html_ov)
    if not shown:
        print("FAIL: could not read any figure from the rendered page")
        return 2
    coords = page_node_coords(html_src)

    rows, ok = [], 0
    for k in sorted(expect):
        want = expect[k]
        got = shown.get(k)
        dec = DEC.get(k, 1)
        tol = 0.5 * 10 ** (-dec) + 1e-6
        rel = 5e-4 if k == "egypt_area" else 1e-6   # area: boundary simplification tolerance
        good = got is not None and abs(want - got) <= max(tol, abs(want) * rel)
        ok += 1 if good else 0
        rows.append((k, want, got, good, dec))

    # geometry checks: node coordinates as printed on the sources screen
    geo_ok = 0
    geo_rows = []
    for name in ("Cairo", "Obour", "Aswan Dam", "Sallum", "Nag Hammadi"):
        src = [n for n in nodes if n["properties"]["name"] == name]
        if not src or name not in coords:
            geo_rows.append((name, None, None, False)); continue
        lat, lon = src[0]["geometry"]["coordinates"][1], src[0]["geometry"]["coordinates"][0]
        glat, glon = coords[name]
        good = abs(lat - glat) < 5e-4 and abs(lon - glon) < 5e-4
        geo_ok += 1 if good else 0
        geo_rows.append((name, (lat, lon), (glat, glon), good))

    print("%-16s %14s %14s  %s" % ("figure", "independent", "app (browser)", "verdict"))
    for k, want, got, good, dec in rows:
        print("%-16s %14.*f %14s  %s" % (k, dec, want, ("%.*f" % (dec, got)) if got is not None else "—", "PASS" if good else "FAIL"))
    print()
    print("geometry checks (node coordinates printed by the page vs the raw file):")
    for name, src, shown_c, good in geo_rows:
        print("  %-12s raw=%s page=%s  %s" % (name, src, shown_c, "PASS" if good else "FAIL"))
    total_checks = len(rows) + len(geo_rows)
    passed = ok + geo_ok
    print("\n%d / %d checks passed (%d figures + %d geometries)" % (passed, total_checks, ok, geo_ok))

    json.dump({"checked_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
               "figures": [{"key": k, "independent": w, "app_rendered": g, "pass": p} for k, w, g, p, _ in rows],
               "geometries": [{"node": n, "raw": s, "app_rendered": g, "pass": p} for n, s, g, p in geo_rows],
               "passed": passed, "total": total_checks},
              open(os.path.join(ROOT, "data", "verification.json"), "w"), indent=1)
    return 0 if passed == total_checks else 1

if __name__ == "__main__":
    sys.exit(main())
