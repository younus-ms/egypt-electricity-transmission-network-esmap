/* ============================================================================
   Egypt electricity transmission network (ESMAP) — offline single-file app
   Part 1 of 4: data, geodesy, geometry, graph, statistics, charts, map
   ========================================================================== */
(function () {
"use strict";

var ERRORS = [];
window.addEventListener("error", function (e) { ERRORS.push(String(e.message || e)); });

var DATA = JSON.parse(document.getElementById("egt-data").textContent);
var META = DATA.meta, NODES = DATA.nodes, LINES = DATA.lines, GOVS = DATA.govs, OUTLINE = DATA.outline || [];

var LS = window.localStorage;
function lsGet(k, d) { try { var v = LS.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }

var LANG = lsGet("egt.lang", lsGet("egt.deflang", "ar"));
var DEFLANG = lsGet("egt.deflang", "ar");
if (LANG !== "ar" && LANG !== "en") LANG = "ar";

function isAr() { return LANG === "ar"; }
function t(a, b) { return LANG === "ar" ? a : b; }
function el(id) { return document.getElementById(id); }
function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function nd(s) { return '<bdi class="nd">' + s + "</bdi>"; }
function fmt(v, dec) {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  var d = dec === undefined ? 1 : dec;
  var s = Math.abs(v).toFixed(d);
  var p = s.split(".");
  p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (v < 0 ? "-" : "") + p.join(".");
}
function pct(v, dec) { return v === null || v === undefined || !isFinite(v) ? "—" : fmt(v, dec === undefined ? 1 : dec) + "%"; }
function km(v, dec) { return fmt(v, dec === undefined ? 1 : dec) + t(" كم", " km"); }
function num(v) { return fmt(v, 0); }

/* ---------------- geodesy ---------------- */
var R_EARTH = 6371.0088;
function rad(d) { return d * Math.PI / 180; }
function hav(a, b) {
  var p1 = rad(a[1]), p2 = rad(b[1]), dp = rad(b[1] - a[1]), dl = rad(b[0] - a[0]);
  var h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}
function pathLen(cs) { var s = 0; for (var i = 0; i < cs.length - 1; i++) s += hav(cs[i], cs[i + 1]); return s; }

/* ---------------- statistics ---------------- */
function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
function mean(a) { return a.length ? sum(a) / a.length : null; }
function median(a) {
  if (!a.length) return null;
  var b = a.slice().sort(function (x, y) { return x - y; });
  var m = Math.floor(b.length / 2);
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
}
function quantile(a, q) {
  if (!a.length) return null;
  var b = a.slice().sort(function (x, y) { return x - y; });
  var p = (b.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p);
  return b[lo] + (b[hi] - b[lo]) * (p - lo);
}
function pearson(pairs) {
  var n = pairs.length; if (n < 2) return null;
  var sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  pairs.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; syy += p[1] * p[1]; sxy += p[0] * p[1]; });
  var num2 = n * sxy - sx * sy, den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  return den === 0 ? null : num2 / den;
}
function gini(vals) {
  var a = vals.slice().sort(function (x, y) { return x - y; }), n = a.length, s = sum(a);
  if (!n || s === 0) return null;
  var acc = 0;
  for (var i = 0; i < n; i++) acc += (i + 1) * a[i];
  return (2 * acc) / (n * s) - (n + 1) / n;
}
function hhi(shares) { var s = 0; shares.forEach(function (x) { s += x * x; }); return s; }

/* ---------------- geometry: boundaries ---------------- */
function inRing(pt, ring) {
  var x = pt[0], y = pt[1], ins = false, n = ring.length;
  for (var i = 0, j = n - 1; i < n; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
  }
  return ins;
}
function govOf(pt) {
  /* When a point falls inside more than one governorate polygon (the boundary
     layer overlaps slightly along the Luxor/Qina edge), the smallest polygon
     wins: an order-independent rule, documented on the sources screen. */
  var best = null, bestA = Infinity;
  for (var g = 0; g < GOVS.length; g++) {
    var rings = GOVS[g].rings, hit = false;
    for (var r = 0; r < rings.length; r++) if (inRing(pt, rings[r])) { hit = true; break; }
    if (!hit) continue;
    var a = govAreaCached(GOVS[g]);
    if (a < bestA) { bestA = a; best = GOVS[g]; }
  }
  return best;
}
var GOV_AREA = {};
function govAreaCached(g) {
  if (!(g.id in GOV_AREA)) GOV_AREA[g.id] = govArea(g);
  return GOV_AREA[g.id];
}
function govName(g) { return g ? t(g.ar, g.en) : t("خارج حدود المحافظات", "outside governorate polygons"); }
function ringArea(ring) {
  /* spherical area of a ring in km2 (authalic approximation) */
  var a = 0, n = ring.length;
  for (var i = 0; i < n; i++) {
    var p1 = ring[i], p2 = ring[(i + 1) % n];
    a += rad(p2[0] - p1[0]) * (2 + Math.sin(rad(p1[1])) + Math.sin(rad(p2[1])));
  }
  return Math.abs(a * R_EARTH * R_EARTH / 2);
}
function govArea(g) { var s = 0; for (var i = 0; i < g.rings.length; i++) s += ringArea(g.rings[i]); return s; }
function ringCentroid(ring) {
  var a = 0, cx = 0, cy = 0, n = ring.length;
  for (var i = 0, j = n - 1; i < n; j = i++) {
    var f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    a += f; cx += (ring[j][0] + ring[i][0]) * f; cy += (ring[j][1] + ring[i][1]) * f;
  }
  if (a === 0) return ring[0];
  return [cx / (3 * a), cy / (3 * a)];
}

/* ---------------- lines: derived facts ---------------- */
LINES.forEach(function (l, i) {
  l.i = i;
  l.len = pathLen(l.coords);
  l.circuitKm = l.len * l.circuits;
  l.name = l.from + " – " + l.to;
  l.govKm = {};      /* governorate id -> km allocated by 1-km sampling */
  l.govCross = [];   /* governorate ids touched (>= 1 sample) */
});
/* allocate every line's length to governorates by sampling the geometry every 1 km */
var SAMPLE_STEP = 1.0;
LINES.forEach(function (l) {
  var cs = l.coords;
  for (var i = 0; i < cs.length - 1; i++) {
    var a = cs[i], b = cs[i + 1], seg = hav(a, b);
    var steps = Math.max(1, Math.round(seg / SAMPLE_STEP));
    for (var k = 0; k < steps; k++) {
      var f = (k + 0.5) / steps;
      var p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      var g = govOf(p), key = g ? g.id : "OUT";
      l.govKm[key] = (l.govKm[key] || 0) + seg / steps;
    }
  }
  for (var key in l.govKm) if (l.govKm[key] > 0.05) l.govCross.push(key);
  l.govCross.sort();
});
var GOV_KM = {}, GOV_OUT = 0;
LINES.forEach(function (l) {
  for (var k in l.govKm) {
    if (k === "OUT") GOV_OUT += l.govKm[k];
    else GOV_KM[k] = (GOV_KM[k] || 0) + l.govKm[k];
  }
});
var EGY_AREA = sum(GOVS.map(govArea));

/* ---------------- graph ---------------- */
var V = {}, VLIST = [];
function vertex(name) {
  if (!V[name]) { V[name] = { name: name, edges: [], pts: [] }; VLIST.push(V[name]); }
  return V[name];
}
NODES.forEach(function (n) { vertex(n.name).pts.push(n); });
LINES.forEach(function (l, i) { vertex(l.from).edges.push(i); vertex(l.to).edges.push(i); });
VLIST.forEach(function (v) {
  v.deg = v.edges.length;
  v.gov = v.pts.length ? govOf([v.pts[0].lon, v.pts[0].lat]) : null;
  v.type = v.pts.length ? v.pts[0].type : "unlocated";
  v.lon = v.pts.length ? v.pts[0].lon : null;
  v.lat = v.pts.length ? v.pts[0].lat : null;
});
function neighbors(v) {
  var out = [];
  v.edges.forEach(function (e) { var l = LINES[e]; out.push(V[l.from === v.name ? l.to : l.from]); });
  return out;
}
function components() {
  var seen = {}, out = [];
  VLIST.forEach(function (v) {
    if (seen[v.name]) return;
    var st = [v], c = []; seen[v.name] = 1;
    while (st.length) {
      var u = st.pop(); c.push(u);
      neighbors(u).forEach(function (w) { if (!seen[w.name]) { seen[w.name] = 1; st.push(w); } });
    }
    out.push(c);
  });
  out.sort(function (a, b) { return b.length - a.length; });
  return out;
}
function bfs(v) {
  var d = {}; d[v.name] = 0; var q = [v];
  while (q.length) {
    var u = q.shift();
    neighbors(u).forEach(function (w) { if (d[w.name] === undefined) { d[w.name] = d[u.name] + 1; q.push(w); } });
  }
  return d;
}
function bridges() {
  var tin = {}, low = {}, timer = 0, out = [];
  function dfs(v, pe) {
    tin[v.name] = low[v.name] = timer++;
    for (var i = 0; i < v.edges.length; i++) {
      var eid = v.edges[i];
      if (eid === pe) continue;
      var l = LINES[eid], w = V[l.from === v.name ? l.to : l.from];
      if (tin[w.name] !== undefined) low[v.name] = Math.min(low[v.name], tin[w.name]);
      else {
        dfs(w, eid);
        low[v.name] = Math.min(low[v.name], low[w.name]);
        if (low[w.name] > tin[v.name]) out.push(eid);
      }
    }
  }
  VLIST.forEach(function (v) { if (tin[v.name] === undefined) dfs(v, -1); });
  return out;
}
function articulation() {
  var tin = {}, low = {}, timer = 0, out = {};
  function dfs(v, pe) {
    tin[v.name] = low[v.name] = timer++;
    var child = 0;
    for (var i = 0; i < v.edges.length; i++) {
      var eid = v.edges[i], l = LINES[eid], w = V[l.from === v.name ? l.to : l.from];
      if (eid === pe) continue;
      if (tin[w.name] !== undefined) low[v.name] = Math.min(low[v.name], tin[w.name]);
      else {
        dfs(w, eid); low[v.name] = Math.min(low[v.name], low[w.name]); child++;
        if (pe !== -1 && low[w.name] >= tin[v.name]) out[v.name] = 1;
      }
    }
    if (pe === -1 && child > 1) out[v.name] = 1;
  }
  VLIST.forEach(function (v) { if (tin[v.name] === undefined) dfs(v, -1); });
  return Object.keys(out);
}
function betweenness() {
  var CB = {};
  VLIST.forEach(function (v) { CB[v.name] = 0; });
  VLIST.forEach(function (s) {
    var S = [], P = {}, sigma = {}, d = {};
    VLIST.forEach(function (v) { P[v.name] = []; sigma[v.name] = 0; d[v.name] = -1; });
    sigma[s.name] = 1; d[s.name] = 0;
    var q = [s];
    while (q.length) {
      var v = q.shift(); S.push(v);
      neighbors(v).forEach(function (w) {
        if (d[w.name] < 0) { d[w.name] = d[v.name] + 1; q.push(w); }
        if (d[w.name] === d[v.name] + 1) { sigma[w.name] += sigma[v.name]; P[w.name].push(v); }
      });
    }
    var delta = {};
    VLIST.forEach(function (v) { delta[v.name] = 0; });
    while (S.length) {
      var w2 = S.pop();
      P[w2.name].forEach(function (v2) { delta[v2.name] += (sigma[v2.name] / sigma[w2.name]) * (1 + delta[w2.name]); });
      if (w2.name !== s.name) CB[w2.name] += delta[w2.name];
    }
  });
  for (var k in CB) CB[k] = CB[k] / 2;
  return CB;
}
var CACHE = {};
function cached(k, fn) { if (!(k in CACHE)) CACHE[k] = fn(); return CACHE[k]; }

/* ---------------- totals ---------------- */
var TOT = {
  km: sum(LINES.map(function (l) { return l.len; })),
  ckm: sum(LINES.map(function (l) { return l.circuitKm; })),
  lines: LINES.length,
  nodes: NODES.length,
  uniq: VLIST.length,
  intl: LINES.filter(function (l) { return l.inter; }),
  byKv: {}
};
LINES.forEach(function (l) {
  var b = TOT.byKv[l.kv] || (TOT.byKv[l.kv] = { kv: l.kv, n: 0, km: 0, ckm: 0, dbl: 0, dblKm: 0, lens: [] });
  b.n++; b.km += l.len; b.ckm += l.circuitKm; b.lens.push(l.len);
  if (l.circuits === 2) { b.dbl++; b.dblKm += l.len; }
});
var KV_LIST = Object.keys(TOT.byKv).map(Number).sort(function (a, b) { return b - a; });
var INTL_KM = sum(TOT.intl.map(function (l) { return l.len; }));

/* ---------------- charts (hand-written SVG, no libraries) ---------------- */
function svgBarsH(items, opts) {
  /* items: [{label, v, sub, hi}] */
  opts = opts || {};
  items = items.filter(function (d) { return d && typeof d.v === "number" && isFinite(d.v); });
  if (!items.length) return '<div class="note">' + t("لا توجد بيانات للرسم.", "No data to plot.") + "</div>";
  var W = 940, rowH = opts.rowH || 30, mt = 8, mb = 26, ml = opts.ml || 190, mr = 74;
  var H = mt + mb + items.length * rowH;
  var max = Math.max.apply(null, items.map(function (d) { return d.v; }).concat([0.0001]));
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  var plotW = W - ml - mr;
  items.forEach(function (d, i) {
    var y = mt + i * rowH, h = rowH - 11;
    var w = Math.max(1, (d.v / max) * plotW);
    s += '<text x="' + (ml - 8) + '" y="' + (y + h / 2 + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" fill="#2f404b">' + esc(d.label) + "</text>";
    s += '<rect x="' + ml + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + h + '" rx="3" fill="' + (d.hi ? "#0b5f57" : "#7ba7a1") + '"/>';
    s += '<text x="' + (ml + w + 6).toFixed(1) + '" y="' + (y + h / 2 + 4).toFixed(1) + '" font-size="11.5" fill="#0f1d26" font-weight="600" style="direction:ltr">' + esc(d.sub) + "</text>";
  });
  s += '<line x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + (H - mb + 4) + '" stroke="#d5dde2"/>';
  s += "</svg>";
  return s;
}
function svgBarsV(bins, opts) {
  /* bins: [{label, n, km}] */
  opts = opts || {};
  var W = 940, H = opts.height || 260, ml = 46, mr = 14, mt = 16, mb = 44;
  var max = Math.max.apply(null, bins.map(function (b) { return b.n; }).concat([1]));
  var bw = (W - ml - mr) / bins.length;
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  for (var i = 0; i <= 4; i++) {
    var v = max * i / 4, y = mt + (1 - i / 4) * (H - mt - mb);
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#e4e9ec"/>';
    s += '<text x="' + (ml - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="#8695a0">' + fmt(v, 0) + "</text>";
  }
  bins.forEach(function (b, i) {
    var h = (b.n / max) * (H - mt - mb), x = ml + i * bw + bw * 0.16, w = bw * 0.68;
    s += '<rect x="' + x.toFixed(1) + '" y="' + (H - mb - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" rx="3" fill="#0b5f57" opacity="0.88"/>';
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - mb - h - 5).toFixed(1) + '" text-anchor="middle" font-size="10.5" fill="#0f1d26" font-weight="600">' + b.n + "</text>";
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - mb + 14) + '" text-anchor="middle" font-size="10" fill="#5a6a76">' + esc(b.label) + "</text>";
    s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - mb + 28) + '" text-anchor="middle" font-size="9.5" fill="#8695a0">' + fmt(b.km, 0) + " km</text>";
  });
  s += "</svg>";
  return s;
}

/* ---------------- the map ---------------- */
function mapBox() {
  var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  var boxes = GOVS.map(function (g) { return g.rings; }).concat([OUTLINE]);
  boxes.forEach(function (rings) { rings.forEach(function (r) { r.forEach(function (p) {
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
  }); }); });
  return { x0: x0, x1: x1, y0: y0, y1: y1 };
}
function svgMap(opts) {
  opts = opts || {};
  var B = mapBox(), W = 940;
  var kx = Math.cos(rad((B.y0 + B.y1) / 2));
  var spanX = (B.x1 - B.x0) * kx, spanY = (B.y1 - B.y0);
  var padL = 14, padR = 14, padT = 10, padB = 10;
  var scale = Math.min((W - padL - padR) / spanX, 9999);
  var H = Math.round(spanY * scale + padT + padB);
  scale = Math.min((W - padL - padR) / spanX, (H - padT - padB) / spanY);
  function X(lon) { return padL + (lon - B.x0) * kx * scale; }
  function Y(lat) { return padT + (B.y1 - lat) * scale; }
  var show = opts.show || { "500": true, "225": true, intl: true };
  var s = '<svg class="map" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(t("خريطة شبكة النقل المصرية", "Map of Egypt's transmission network")) + '">';
  s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#f2f7f7"/>';
  /* graticule every 2 degrees */
  for (var lon = 26; lon <= 36; lon += 2) {
    s += '<line class="gr" x1="' + X(lon).toFixed(1) + '" x2="' + X(lon).toFixed(1) + '" y1="' + padT + '" y2="' + (H - padB) + '"/>';
    s += '<text class="gr-l" x="' + X(lon).toFixed(1) + '" y="' + (H - padB - 4) + '" text-anchor="middle">' + lon + "°E</text>";
  }
  for (var lat = 24; lat <= 30; lat += 2) {
    s += '<line class="gr" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + Y(lat).toFixed(1) + '" y2="' + Y(lat).toFixed(1) + '"/>';
    s += '<text class="gr-l" x="' + (padL + 3) + '" y="' + (Y(lat) - 3).toFixed(1) + '">' + lat + "°N</text>";
  }
  if (opts.govs !== false) {
    GOVS.forEach(function (g) {
      var d = "";
      g.rings.forEach(function (r) {
        for (var i = 0; i < r.length; i++) d += (i ? "L" : "M") + X(r[i][0]).toFixed(1) + " " + Y(r[i][1]).toFixed(1);
        d += "Z";
      });
      s += '<path class="gov" d="' + d + '"><title>' + esc(govName(g)) + "</title></path>";
    });
  }
  if (OUTLINE.length) {
    var od = "";
    OUTLINE.forEach(function (r) {
      for (var i = 0; i < r.length; i++) od += (i ? "L" : "M") + X(r[i][0]).toFixed(1) + " " + Y(r[i][1]).toFixed(1);
      od += "Z";
    });
    s += '<path d="' + od + '" fill="none" stroke="#6f8d89" stroke-width="1.5" stroke-linejoin="round"/>';
  }
  /* lines */
  LINES.forEach(function (l) {
    var on = l.inter ? show.intl : show[String(l.kv)];
    if (!on) return;
    var d = "";
    l.coords.forEach(function (c, i) { d += (i ? "L" : "M") + X(c[0]).toFixed(1) + " " + Y(c[1]).toFixed(1); });
    var cls = l.inter ? "lint" : (l.kv >= 400 ? "l500" : "l225");
    var sel = opts.pick && opts.pick.kind === "line" && opts.pick.i === l.i;
    s += '<path class="' + cls + '" d="' + d + '"' + (sel ? ' stroke-width="4"' : "") + '><title>' +
      esc(l.name + " · " + l.kv + " kV · " + l.type + " · " + fmt(l.len, 1) + " km") + "</title></path>";
    s += '<path class="lhit" d="' + d + '" data-line="' + l.i + '"/>';
  });
  /* nodes */
  var labels = [];
  VLIST.forEach(function (v) {
    if (!v.pts.length) return;
    var big = v.deg >= 3;
    v.pts.forEach(function (p) {
      var r = 3.2 + Math.min(v.deg, 6) * 0.75;
      var cls = "nd" + (v.type === "dam" ? " dam" : v.type === "town" ? " town" : "");
      if (opts.pick && opts.pick.kind === "node" && opts.pick.name === v.name) cls += " sel";
      s += '<circle class="' + cls + '" cx="' + X(p.lon).toFixed(1) + '" cy="' + Y(p.lat).toFixed(1) + '" r="' + r.toFixed(1) + '" data-node="' + esc(v.name) + '"><title>' +
        esc(v.name + " · " + v.type + " · " + v.deg + t(" خط", " lines") + (v.gov ? " · " + govName(v.gov) : "")) + "</title></circle>";
    });
    if (opts.labels !== false && (big || opts.allLabels || (opts.pick && opts.pick.kind === "node" && opts.pick.name === v.name))) labels.push(v);
  });
  /* labels placed with simple collision avoidance: right, left, above, below */
  labels.sort(function (a, b) { return b.deg - a.deg; });
  var boxes = [];
  labels.forEach(function (v) {
    var lx = X(v.lon), ly = Y(v.lat), w = 6.1 * v.name.length + 6, h = 12;
    var cands = [[7, -5, "start"], [-7, -5, "end"], [0, -10, "middle"], [0, 14, "middle"], [0, -24, "middle"]];
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var x0 = lx + c[0] - (c[2] === "end" ? w : c[2] === "middle" ? w / 2 : 0), y0 = ly + c[1] - 9;
      var box = { x0: x0, y0: y0, x1: x0 + w, y1: y0 + h };
      var clash = boxes.some(function (b) { return !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1); });
      if (clash) continue;
      boxes.push(box);
      s += '<text class="nd-l' + (v.deg >= 3 ? " major" : "") + '" x="' + (lx + c[0]).toFixed(1) + '" y="' + (ly + c[1]).toFixed(1) + '" text-anchor="' + c[2] + '">' + esc(v.name) + "</text>";
      break;
    }
  });
  /* scale bar: 200 km */
  var kmPerPx = 111.32 / scale;
  var barKm = 200, barPx = barKm / kmPerPx;
  var bx = W - padR - barPx - 16, by = H - padB - 22;
  s += '<g><line class="scalebar" x1="' + bx.toFixed(1) + '" x2="' + (bx + barPx).toFixed(1) + '" y1="' + by + '" y2="' + by + '"/>' +
    '<line class="scalebar" x1="' + bx.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y1="' + (by - 4) + '" y2="' + (by + 4) + '"/>' +
    '<line class="scalebar" x1="' + (bx + barPx).toFixed(1) + '" x2="' + (bx + barPx).toFixed(1) + '" y1="' + (by - 4) + '" y2="' + (by + 4) + '"/>' +
    '<text class="scalebar-t" x="' + (bx + barPx / 2).toFixed(1) + '" y="' + (by - 6) + '" text-anchor="middle">200 km</text></g>';
  s += '<g transform="translate(' + (W - 34) + ',24)"><path class="narr" d="M0 -12 L5 6 L0 2 L-5 6 Z" fill="#3d4d4b"/><text class="narr" x="0" y="18" text-anchor="middle">N</text></g>';
  s += "</svg>";
  return s;
}

/* ============================================================================
   Part 2 of 4: plain explanations for every screen, chart, table and control
   ========================================================================== */
var EX = {
"screen:overview": {
 what: ["الصفحة دي بتلخّص الشبكة اللي في الملف: كام خط نقل، وكام كيلومتر، وبأي جهد، وكام عقدة (محطة أو مدينة)، وكام خط ربط دولي. كل رقم جنبه من فين جاي.",
        "This screen summarises the network in the file: how many transmission lines, how many kilometres, at which voltages, how many nodes (plants or cities), and how many international links. Every figure says where it comes from."],
 ana: ["زي ما تفتح شنطة عدّة وتعدّ المفكات قبل الشغل: مش هتعرف الشغل هياخد كام ساعة من العدّ، لكنك تعرف عندك إيه بالظبط ومحتاج إيه.",
        "Like emptying a toolbox and counting the tools before a job: counting does not tell you how long the job takes, but it tells you exactly what you have and what is missing."],
 where: ["من ملف GeoJSON منشور من البنك الدولي (ESMAP) على بوابة ENERGYDATA.INFO، نسخة يوليو 2017. الأطوال محسوبة داخل البرنامج من إحداثيات كل خط بمعادلة المسافة على الكرة الأرضية، مش مكتوبة في الملف.",
        "From the GeoJSON file published by the World Bank (ESMAP) on ENERGYDATA.INFO, July 2017 version. The lengths are computed inside this app from each line's coordinates using the great-circle distance, not written in the file."],
 why: ["عشان تعرف حجم اللي بتتكلم عنه قبل أي تحليل: 33 خطاً و27 عقدة مش شبكة كاملة، لكنها تمثّل الخطوط الرئيسية والمحطات الكبرى. الرقم بيحميك من تعميمات أكبر من البيانات.",
        "So you know the size of what you are talking about before any analysis: 33 lines and 27 nodes are not a complete network, but they stand for the main lines and major stations. The figure protects you from claims bigger than the data."]
},
"screen:spatial": {
 what: ["خريطة مصر بمحافظاتها، وعليها خطوط النقل بسمك ولون حسب الجهد، والعقد دوائر بحجم حسب عدد الخطوط المتصلة بها. تقدر تضغط على أي خط أو عقدة تشوف تفاصيلها.",
        "A map of Egypt with its governorates, the transmission lines drawn by voltage, and nodes as circles sized by how many lines connect to them. Click any line or node to see its details."],
 ana: ["زي خريطة مترو: الخطوط هي السكك، والدواير هي المحطات، وحجم الدايرة بيقول المحطة دي كام خط بيعدّي عليها. الخريطة بتوريك الشكل، مش كفاءة التشغيل.",
        "Like a metro map: the lines are the tracks, the circles are the stations, and the circle size says how many lines pass through. The map shows shape, not operating efficiency."],
 where: ["الخطوط والعقد من ملف ESMAP. حدود المحافظات طبقة سياق من Natural Earth (ملك عام) وليست من ESMAP، ومكتوب عليها كده في صفحة المصادر.",
        "The lines and nodes come from the ESMAP file. The governorate boundaries are a context layer from Natural Earth (public domain), not from ESMAP, and the sources screen says so."],
 why: ["عشان تشوف بعينك إن الشبكة متمركزة في وادي النيل والدلتا، وإن الصحراء الغربية وخطوط سيناء والساحل خطوط طويلة قليلة العدد. ده اللي بيخلي متوسط طول الخط مضلّل لو ماشفتهوش على الخريطة.",
        "So you can see for yourself that the network clusters along the Nile valley and the Delta, while the Western Desert, Sinai and the coast carry few but very long lines. That is why the average line length misleads unless you look at the map."]
},
"screen:compare": {
 what: ["مقارنة داخل مصر: نفس المقياس (طول، عدد خطوط، كيلومتر-دائرة) بين فئات مختلفة — مستوى الجهد، أو المحافظة، أو نوع الخط (مفرد/مزدوج)، أو نوع العقدة.",
        "A comparison inside Egypt: the same measure (route length, line count, circuit-kilometres) across categories — voltage level, governorate, line type (single/double circuit), or node type."],
 ana: ["زي ما تقارن فروع شركة واحدة: نفس المقياس لكل فرع، بدل ما تقارن فرع في مصر بفرع في بلد تاني بمقياس مختلف.",
        "Like comparing branches of one company: the same measure for each branch, instead of comparing a branch in Egypt with one abroad on a different measure."],
 where: ["من ملف ESMAP نفسه. تقسيم الطول على المحافظات حساب هذا البرنامج: بنمشي على هندسة الخط كل كيلومتر ونسأل «النقطة دي جوه أي محافظة؟». ده تقدير هندسي، ومكتوب كافتراض في كل تحليل بيستخدمه.",
        "From the ESMAP file itself. Splitting length by governorate is this app's own computation: we walk along each line's geometry every kilometre and ask which governorate the point falls in. That is a geometric estimate, and every analysis that uses it says so."],
 why: ["عشان تعرف فين الكثافة وفين الامتداد الطويل: خط واحد طوله 600 كم ممكن يوزن أكتر من عشر خطوط قصيرة في الدلتا، والمقارنة بالعدد بس بتخفي ده.",
        "So you can see where density sits and where long reaches are: one 600 km line can outweigh ten short Delta lines, and counting lines alone hides that."]
},
"screen:simulate": {
 what: ["ثلاث محاكاكات محسوبة من نفس البيانات: (1) لو خط اتقفل، مين يفصل عن الشبكة؛ (2) لو خط اترفع جهده من 225 إلى 500 ك.ف، الشكل الإجمالي يتغير إزاي؛ (3) محافظة من غير عقدة: أقرب عقدة ليها كام كيلومتر.",
        "Three simulations computed from the same data: (1) if one line goes out, which nodes lose their connection; (2) if a line is upgraded from 225 to 500 kV, how the totals shift; (3) a governorate with no node: how far is its nearest existing node."],
 ana: ["زي ما تشيل كوبري من خريطة طرق وتشوف مين بقى محصور: مش معناه إن الكوبري ده هيقفل فعلاً، لكنه بيوريك مين معتمد على مسار واحد.",
        "Like removing one bridge from a road map and seeing who is cut off: it does not mean the bridge will close, but it shows who depends on a single route."],
 where: ["كل الأرقام حساب البرنامج على هندسة الملف نفسه. مفيش هنا أي بيانات أحمال أو قدرات أو أعطال — الملف ما فيهوش أي منها، فالمحاكاة عن الشكل الهندسي فقط.",
        "Every figure is this app's arithmetic on the file's own geometry. There is no load, capacity or outage data here — the file contains none — so the simulation is about shape only."],
 why: ["عشان تفرّق بين «الشبكة متصلة» و«الشبكة مأمّنة»: الخطوط اللي لو اتقفلت تفصل عقدة بالكامل بتوريك نقاط الاعتماد، والمسافات للمحافظات من غير عقدة بتوريك فين الامتداد المطلوب.",
        "So you can tell 'connected' from 'secure': lines whose loss isolates a node show the points of dependence, and distances to governorates with no node show where an extension would be needed."]
},
"screen:analyses": {
 what: ["الصفحة دي فيها التحليلات المرقّمة: كل واحد بيحسب أرقامه من البيانات المخزّنة، ويكتب المعادلة بأرقامها الحقيقية، والافتراض اللي بيمشي عليه، وجملة خلاصة بالكلام العادي.",
        "This screen holds the numbered analyses: each computes its figures from the stored data, writes the formula with its real numbers, the assumption it runs on, and a one-sentence plain conclusion."],
 ana: ["زي تقرير فني لورشة: قياس، ثم طريقة القياس، ثم جملة واحدة معناها إيه. مش جدول أرقام من غير تفسير.",
        "Like a workshop technical note: a measurement, then how it was measured, then one sentence on what it means. Not a table of numbers with no reading."],
 where: ["من نفس اللقطة المخزّنة من ESMAP. كل تحليل بيسمّي الجهد والسنة (نسخة يوليو 2017) جوه أرقامه.",
        "From the same stored ESMAP snapshot. Every analysis names the voltage and the vintage (July 2017 version) inside its own figures."],
 why: ["عشان تعرف مش بس الرقم، لكن إيه اللي بيقوله وإيه اللي مايقولهوش. التحليلات بتقف عند الوصف الهندسي، ومابتستنتجش أسباباً ولا قدرات.",
        "So you get not just the number but what it does and does not say. The analyses stop at geometric description and infer no causes and no capacities."]
},
"screen:sources": {
 what: ["الصفحة دي بتقول المصدر بالظبط: مين نشر الملف، بأي ترخيص، الرابط اللي اتسحب منه، تاريخ السحب، إصدار البيانات، وإيه اللي البيانات مش بتقوله.",
        "This screen states the source exactly: who published the file, under which licence, the URL it was downloaded from, the download date, the data vintage, and what the data does not say."],
 ana: ["زي الملصق على علبة دواء: المادة، الجرعة، وتاريخ الانتهاء. من غير الملصق مش تقدر تعتمد على الرقم.",
        "Like a medicine label: the ingredient, the dose and the expiry date. Without the label you cannot rely on the number."],
 where: ["فيها رابط مجموعة البيانات، ورابط الملف اللي اتنزّل فعلاً، وتاريخ السحب، واسم طبقة الحدود الإدارية وترخيصها لأنها مش من ESMAP.",
        "It carries the dataset page, the exact file URL that was downloaded, the download date, and the name and licence of the boundary layer because that layer is not from ESMAP."],
 why: ["عشان أي حد يعيد نفس الأرقام بنفسه، ويعرف بالظبط إيه اللي البرنامج مش قادر يجيب عليه إجابة من هذه البيانات.",
        "So anyone can reproduce the same numbers, and know exactly what this app cannot answer from this data."]
},
"chart:kv": {
 what: ["أعمدة أفقية: طول مسار الخطوط بالكيلومتر لكل مستوى جهد (500 ك.ف و225 ك.ف).",
        "Horizontal bars: the route length in kilometres for each voltage level (500 kV and 225 kV)."],
 ana: ["زي ما تقيس طول شرايين في الجسم لكل نوع: العدد مش المهم، الطول هو اللي بيقول التغطية.",
        "Like measuring the length of each kind of vessel in a body: the count is not the point, the length says the coverage."],
 where: ["مجموع أطوال كل خط في الفئة، والأطوال محسوبة من إحداثيات الملف.",
        "The sum of each line's length in that class, with lengths computed from the file's coordinates."],
 why: ["عشان تعرف هل الشبكة مبنية على الجهد العالي (نقل لمسافات طويلة) ولا على جهد أقل (توزيع إقليمي). الفرق بيغيّر معنى أي رقم بعده.",
        "So you know whether the network is built on high voltage (long-distance transfer) or on a lower level (regional distribution). That difference changes the meaning of every later figure."]
},
"chart:hist": {
 what: ["توزيع أطوال الخطوط في فئات: كام خط طوله أقل من 50 كم، وكام بين 50 و150، وهكذا. فوق كل عمود عدد الخطوط، وتحته مجموع الكيلومترات في الفئة.",
        "The distribution of line lengths in bands: how many lines are under 50 km, how many 50–150, and so on. Above each bar is the number of lines; below it the kilometres in that band."],
 ana: ["زي ما توزّع مشاويرك اليومية: مشاوير كتير قصيرة ومشوار أو اتنين طويلين. المتوسط لوحده بيخفي الشكل ده.",
        "Like the distribution of your daily trips: many short ones and one or two long ones. The average alone hides that shape."],
 where: ["أطوال الخطوط الـ33 محسوبة من إحداثيات الملف، مقسّمة على فئات ثابتة مكتوبة على المحور.",
        "The 33 line lengths computed from the file's coordinates, split into fixed bands written on the axis."],
 why: ["عشان تعرف إن المتوسط مضلّل: لو فيه خطين طويلين جداً، المتوسط بيطلع أكبر من طول أغلب الخطوط الفعلية.",
        "So you know the average misleads: with two very long lines the mean rises above the length of most actual lines."]
},
"chart:map": {
 what: ["خريطة بمقياس رسم: خط 200 كم مرسوم في الركن. المسافة على الشاشة بالنسبة للخط ده هي المسافة الحقيقية.",
        "A map with a scale bar: a 200 km line is drawn in the corner. Distances on screen relative to that bar are real distances."],
 ana: ["زي مسطرة مطبوعة على الخريطة الورقية: بتحوّل المسافة اللي بشوفها لمسافة حقيقية.",
        "Like the printed ruler on a paper map: it turns what you see into a real distance."],
 where: ["الخطوط والعقد من ESMAP، والمقياس محسوب من إحداثيات الخريطة نفسها (درجة عرض = 111.32 كم).",
        "Lines and nodes from ESMAP; the scale is computed from the map's own coordinates (one degree of latitude = 111.32 km)."],
 why: ["عشان ماتقيسش بالعين: خط يبان قصير على الشاشة ممكن يكون 200 كم، وخط يبان طويل ممكن يكون في الصحراء اللي مافيهاش عقد في النص.",
        "So you do not measure by eye: a line that looks short can be 200 km, and a long-looking line may simply cross desert with no node in between."]
},
"table:lines": {
 what: ["جدول بكل خط: من، إلى، الجهد، نوع الخط (مفرد/مزدوج)، الطول بالكيلومتر، كيلومتر-دائرة، والمحافظات اللي بيعدّي فيها حسب حساب البرنامج.",
        "A table of every line: from, to, voltage, line type (single/double circuit), length in km, circuit-km, and the governorates it passes through per this app's computation."],
 ana: ["زي كشف بخطوط الأتوبيس: كل خط بمحطاته وطوله، بدل ما تشوف الخطوط مرسومة على الخريطة من غير أسماء.",
        "Like a bus route sheet: each route with its stops and length, instead of lines drawn on a map with no names."],
 where: ["كل الأعمدة من الملف ما عدا الطول وكيلومتر-الدائرة والمحافظات: دول حساب البرنامج، ومكتوب إزاي.",
        "Every column comes from the file except length, circuit-km and governorates: those are this app's computation, described in the method."],
 why: ["عشان تنقل رقم خط واحد بالاسم، وتعرف الخط اللي بيعمل الفرق في أي إحصاء.",
        "So you can quote one named line's figure, and know which line drives any statistic."]
},
"ctl:mapfilters": {
 what: ["أزرار بتشغّل وتطفي طبقات الخريطة: خطوط 500 ك.ف، خطوط 225 ك.ف، خطوط الربط الدولي، أسماء العقد، وحدود المحافظات.",
        "Buttons that switch map layers on and off: 500 kV lines, 225 kV lines, international links, node labels, and governorate boundaries."],
 ana: ["زي ما تشيل ورقة شفافة من فوق خريطة: الطبقة اللي تحتها تبان أوضح.",
        "Like lifting one acetate sheet off a map: what lies under it becomes clearer."],
 where: ["الطبقات كلها من نفس الملف، ما عدا الحدود الإدارية (Natural Earth).",
        "All layers come from the same file, except the boundaries (Natural Earth)."],
 why: ["عشان تفصل الجهد العالي عن المتوسط وتشوف إن خطوط 225 متركزة في الدلتا والقاهرة، وإن الطول الطويل كله تقريباً 500 ك.ف.",
        "So you can separate high from medium voltage and see that 225 kV lines cluster in the Delta and Cairo, while nearly all the long reaches are 500 kV."]
},
"ctl:compare": {
 what: ["قائمتان: الأولى بتختار نوع المقارنة (جهد، محافظة، نوع خط، نوع عقدة)، والتانية بتختار المقياس (طول، عدد خطوط، كيلومتر-دائرة، متوسط طول الخط، عدد العقد).",
        "Two lists: the first picks what to compare (voltage, governorate, line type, node type), the second picks the measure (length, line count, circuit-km, mean line length, node count)."],
 ana: ["زي ما تختار عمود وصف في جدول واحد: نفس الجدول، تقطيع مختلف.",
        "Like choosing a row and a column in one table: same table, different cut."],
 where: ["المقياس بيتحسب من نفس البيانات في كل مرة، ومفيش رقم محفوظ مسبقاً.",
        "The measure is recomputed from the same data each time; no figure is stored in advance."],
 why: ["عشان تشوف نفس الحقيقة من زاوية تانية: عدد الخطوط بيقول التقسيم، والطول بيقول الوزن، والاتنين مش دايمًا متفقين.",
        "So you can see the same fact from another angle: the line count shows the split, the length shows the weight, and the two do not always agree."]
},
"ctl:simline": {
 what: ["قائمة بتختار خطاً واحداً للمحاكاة. كل اختيار بيعيد الحساب من الأول.",
        "A list that picks one line for the simulation. Each pick recomputes from scratch."],
 ana: ["زي ما تختار كوبري واحد وتشوف مين كان بيعدّي عليه.",
        "Like picking one bridge and seeing who was crossing it."],
 where: ["قائمة الخطوط من الملف، والحساب على الشبكة كما هي مرسومة فيه.",
        "The line list comes from the file; the computation runs on the network exactly as drawn in it."],
 why: ["عشان تختبر الخط اللي انت شايف إنه مهم، وتشوف هل شكلك صح ولا الشبكة عندها مسار بديل.",
        "So you can test the line you think matters and see whether you are right or the network has an alternative path."]
},
"ctl:simgov": {
 what: ["قائمة بتختار محافظة، والبرنامج بيحسب المسافة بخط مستقيم من مركزها إلى أقرب عقدة موجودة.",
        "A list that picks a governorate; the app computes the straight-line distance from its centroid to the nearest existing node."],
 ana: ["زي ما تقيس المسافة من بيتك لأقرب محطة وقود بخط مستقيم على الخريطة، قبل ما تسأل عن الطريق الفعلي.",
        "Like measuring the straight-line distance from your home to the nearest petrol station on a map, before asking about the actual road."],
 where: ["مركز المحافظة محسوب من مضلع الحدود (Natural Earth)، والعقد من ESMAP. المسافة بخط مستقيم، مش بطول الطريق.",
        "The governorate centroid is computed from the boundary polygon (Natural Earth) and the nodes from ESMAP. The distance is straight-line, not road distance."],
 why: ["عشان تعرف المحافظات اللي بعيدة عن أي عقدة نقل، وده مؤشر أولي على مسافة امتداد مطلوبة لو حبيت توصلها — مش تكلفة ولا مسار.",
        "So you can see which governorates sit far from any transmission node, a first indication of how far an extension would run — not a cost and not a route."]
},
"table:cmp": {
 what: ["نفس المقياس لكل فئة في المقارنة، مع النسبة من الإجمالي وعدد العناصر في كل فئة.",
        "The same measure for every category in the comparison, with its share of the total and the number of items in each category."],
 ana: ["زي جدول نتائج مقسّم على مجموعات: كل مجموعة برقمها ونسبتها من الإجمالي.",
        "Like a results table split by group: each group with its figure and its share of the total."],
 where: ["محسوب من الملف مباشرة. النسبة من الإجمالي مكتوبة عشان المجاميع تتحقق بالعين.",
        "Computed from the file directly. The share of total is shown so the parts can be checked against the whole by eye."],
 why: ["عشان تتأكد إن المجاميع بتجمع للكل، وإن مفيش فئة مخفية بتاخد جزء كبير من الرقم.",
        "So you can confirm the parts add up to the whole, and that no hidden category holds a large slice."]
},
"method:source": {
 what: ["المصدر هو مجموعة واحدة على بوابة ENERGYDATA.INFO: «شبكة نقل الكهرباء المصرية»، منشورة من البنك الدولي — ESMAP، وملفها GeoJSON واحد.",
        "The source is one dataset on ENERGYDATA.INFO: 'Egypt - Electricity Transmission Network', published by the World Bank — ESMAP, with a single GeoJSON file."],
 ana: ["زي ما تاخد المية من الحنفية الرئيسية بدل زجاجات: نفس المية وأقرب للمصدر.",
        "Like taking water from the mains instead of bottles: same water, closer to the source."],
 where: ["البرنامج سحب بيانات التعريف من واجهة CKAN للبوابة، والملف نفسه من رابط World Bank Data Catalog اللي البوابة بتعلنه. الرابط وتاريخ السحب مكتوبين في صفحة المصادر.",
        "The app read the metadata from the portal's CKAN API and the file itself from the World Bank Data Catalog URL the portal lists. The URL and download date are on the sources screen."],
 why: ["عشان أي حد يعيد نفس الأرقام بنفسه، ويعرف إن الملف اللي اتقرأ هو نفس الملف اللي البوابة بتشاور عليه.",
        "So anyone can reproduce the numbers, and know the file read is the file the portal points to."]
},
"method:licence": {
 what: ["الترخيص المعلن على البوابة: Creative Commons Attribution 4.0 (CC BY 4.0).",
        "The licence the portal states: Creative Commons Attribution 4.0 (CC BY 4.0)."],
 ana: ["زي ما تستلف كتاب وتكتب اسم صاحبه: تستخدمه كيف شئت، بشرط النسبة.",
        "Like borrowing a book and writing the owner's name inside: use it as you like, as long as you credit it."],
 where: ["الترخيص مأخوذ من بيانات تعريف المجموعة نفسها (حقل الترخيص في واجهة البوابة)، مش من تقدير.",
        "The licence is taken from the dataset's own metadata (the licence field in the portal API), not estimated."],
 why: ["عشان تعرف حدود الاستخدام قبل ما تبني عليه: CC BY 4.0 بيسمح بالاستخدام التجاري مع نسبة العمل، ومابيفرضش مشاركة بالمثل ولا منع تجاري. القيد الوحيد هو النسبة وذكر الترخيص.",
        "So you know the limits before building on it: CC BY 4.0 allows commercial use with attribution, and imposes neither share-alike nor a non-commercial restriction. The only condition is credit and the licence notice."]
},
"method:boundary": {
 what: ["حدود المحافظات الـ27 طبقة سياق من Natural Earth (ملك عام)، مش من ESMAP، ومستخدمة للعرض وتقسيم الأطوال فقط.",
        "The 27 governorate boundaries are a context layer from Natural Earth (public domain), not from ESMAP, used for display and for splitting lengths only."],
 ana: ["زي ما تحط ورقة كنترول شفافة فوق صورة: الصورة هي الصورة، والخطوط اللي فوقها للقراءة.",
        "Like laying a transparent grid over a photo: the photo is the photo, the grid is only for reading it."],
 where: ["الملف من مستودع Natural Earth، ومنسوخ ومبسّط داخل التطبيق. أي رقم محافظة هو حساب البرنامج على هذه الحدود.",
        "The file comes from the Natural Earth repository, copied and simplified inside the app. Any per-governorate figure is this app's computation on these boundaries."],
 why: ["عشان ماتخلطش بين مصدر ومصدر: رقم الخط من ESMAP، ورقم المحافظة حساب على حدود Natural Earth. الخلط بينهم بيخلي الرقم يبان منشوراً وهو مش كده.",
        "So you do not mix sources: a line figure is ESMAP's, a governorate figure is computed on Natural Earth boundaries. Mixing them would make a computed number look published."]
},
"method:limits": {
 what: ["حدود البيانات: الملف فيه محطات رئيسية وخطوط رئيسية فقط، بلا قدرات (ميجاوات أو ميجافولت أمبير)، وبلا سنوات إنشاء، وبلا أحمال أو فقد.",
        "The data's limits: the file holds main nodes and major lines only, with no capacities (MW or MVA), no commissioning years, and no loads or losses."],
 ana: ["زي خريطة طرق من غير عدد حارات: بتعرف المسار، ومابتعرش كام عربية بتعدّي في الساعة.",
        "Like a road map with no lane counts: you know the route, not how many cars pass per hour."],
 where: ["الحقول الموجودة في الملف: اسم العقدة ونوعها، والجهد، ونوع الخط، والعقد المرتبطة، والدول في خطوط الربط. أي حقل غير دول مش موجود.",
        "The fields actually in the file: node name and type, voltage, line type, linked nodes, and the countries on interconnection lines. Any other field is absent."],
 why: ["عشان ماتحسبش قدرة نقل من جهد وطول: الجهد مش قدرة، والطول مش سعة. اللي مش في البيانات بيتسجّل فراغاً، ومش بيتقدّر.",
        "So you never derive transfer capacity from voltage and length: voltage is not capacity and length is not throughput. What is missing stays a named gap, not an estimate."]
},
"method:gaps": {
 what: ["الفراغات المسجّلة: عقدة مذكورة في خطوط بلا نقطة على الخريطة، واسم عقدة مكرر بإحداثيات مختلفة، وقيمة جهد 225 ك.ف بينما الجهد الاسمي في مصر 220 ك.ف.",
        "The recorded gaps: a node named by lines with no point on the map, a duplicated node name with different coordinates, and a voltage of 225 kV where Egypt's nominal level is 220 kV."],
 ana: ["زي كشف حساب فيه سطر مكرر: مش بتشيله ولا بتعدّله، بتعلّمه وبتكمّل، وبتقول للناس إنه موجود.",
        "Like a bank statement with a duplicated line: you neither delete nor rewrite it, you flag it, carry on, and tell people it is there."],
 where: ["دي ملاحظات على الملف كما نُشر، مسجّلة في سجل المشروع LOG.md، ومكتوبة هنا كما هي بدون تعديل في البيانات.",
        "These are observations on the file as published, recorded in the project log LOG.md and stated here without any change to the data."],
 why: ["عشان تعرف إن التحليل مبني على بيانات فيها شوائب معروفة، وإن الشوائب دي مأثرة على أرقام محددة (زي طول خطوط أسيوط) ومش على غيرها.",
        "So you know the analysis rests on data with known defects, and that those defects affect specific figures (such as the Asyut lines' lengths) and not others."]
}
};
function explainHtml(e) {
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" + t(e.where[0], e.where[1]) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function ex(k) { return explainHtml(EX[k]); }
function formula(txt) { return '<div class="formula">' + esc(txt) + "</div>"; }
function note(txt, cls) { return '<div class="note' + (cls ? " " + cls : "") + '">' + txt + "</div>"; }
function concl(txt) { return '<div class="concl"><span class="cl">' + t("الخلاصة", "Conclusion") + "</span>" + txt + "</div>"; }
function cap(txt) { return '<div class="cap">' + txt + "</div>"; }
function tbl(headers, rows, cls, caption) {
  var h = '<div class="tbl-wrap"><table class="tbl' + (cls ? " " + cls : "") + '">';
  if (caption) h += "<caption>" + caption + "</caption>";
  h += "<thead><tr>";
  headers.forEach(function (x) { h += "<th>" + x + "</th>"; });
  h += "</tr></thead><tbody>";
  rows.forEach(function (r) {
    h += "<tr" + (r.cls ? ' class="' + r.cls + '"' : "") + ">";
    (r.cells || r).forEach(function (cell, i) {
      var c = cell === null || cell === undefined ? "—" : cell;
      h += '<td' + (i > 0 && typeof c === "string" && /^[-\d.,%]+$/.test(c) ? ' class="num"' : "") + ">" + c + "</td>";
    });
    h += "</tr>";
  });
  return h + "</tbody></table></div>";
}
function toast(msg) {
  var box = el("toast"); if (!box) return;
  box.textContent = msg; box.classList.add("on");
  clearTimeout(toast._t); toast._t = setTimeout(function () { box.classList.remove("on"); }, 2600);
}
function csvDownload(name, rows) {
  var out = rows.map(function (r) {
    return r.map(function (c) {
      var s = c === null || c === undefined ? "" : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",");
  }).join("\r\n");
  var blob = new Blob(["\ufeff" + out], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ============================================================================
   Part 3 of 4: shell, overview, spatial, comparison, simulation
   ========================================================================== */
var TABS = [
  { id: "overview", ar: "نظرة عامة", en: "Overview" },
  { id: "spatial", ar: "الخريطة والشبكة", en: "Map & network" },
  { id: "compare", ar: "المقارنة داخل مصر", en: "Comparison inside Egypt" },
  { id: "simulate", ar: "محاكاة", en: "Simulation" },
  { id: "analyses", ar: "التحليلات", en: "Analyses" },
  { id: "sources", ar: "المصادر والمنهج", en: "Sources & method" }
];
var state = {
  screen: "overview",
  pick: null,
  show: { "500": true, "225": true, intl: true },
  labels: true,
  govs: true,
  cmpBy: "kv", cmpMetric: "km",
  simLine: 0, simGov: "", simUp: -1,
  anaQ: "", jump: null
};

function derived() {
  return cached("derived", function () {
    var lens = LINES.map(function (l) { return l.len; });
    var comps = components();
    var br = bridges();
    var art = articulation();
    var cb = betweenness();
    var maxDeg = 0, maxNode = null;
    VLIST.forEach(function (v) { if (v.deg > maxDeg) { maxDeg = v.deg; maxNode = v; } });
    var diam = 0, dpair = null;
    comps[0].forEach(function (v) {
      var d = bfs(v);
      for (var k in d) if (d[k] > diam) { diam = d[k]; dpair = [v.name, k]; }
    });
    var wsum = 0, wlon = 0, wlat = 0;
    LINES.forEach(function (l) {
      for (var i = 0; i < l.coords.length - 1; i++) {
        var a = l.coords[i], b = l.coords[i + 1], d = hav(a, b);
        wsum += d; wlon += d * (a[0] + b[0]) / 2; wlat += d * (a[1] + b[1]) / 2;
      }
    });
    var govWith = GOVS.filter(function (g) {
      return NODES.some(function (n) { var gg = govOf([n.lon, n.lat]); return gg && gg.id === g.id; });
    });
    return {
      lens: lens, comps: comps, bridges: br, art: art, cb: cb,
      maxDeg: maxDeg, maxNode: maxNode, diam: diam, dpair: dpair,
      centroid: [wlon / wsum, wlat / wsum],
      govWith: govWith, govMissing: GOVS.filter(function (g) { return govWith.indexOf(g) < 0; }),
      kmPer1000: TOT.km / (EGY_AREA / 1000)
    };
  });
}
function kvClass(kv) { return kv >= 400 ? "k500" : "k225"; }
function kvPill(kv) { return '<span class="pill ' + kvClass(kv) + '">' + kv + " kV</span>"; }

/* ---------------- overview ---------------- */
function kpiCard(name, value, unit, prov) {
  return '<div class="card kpi"><div class="n">' + name + '</div><div class="v">' + value +
    (unit ? '<span class="u">' + unit + "</span>" : "") + '</div><div class="prov">' + prov + "</div></div>";
}
function keyFiguresTable() {
  var d = derived();
  var b500 = TOT.byKv[500], b225 = TOT.byKv[225];
  var rows = [
    ["total_km", t("طول المسار الإجمالي (كل الخطوط)", "Total route length (all lines)"), fmt(TOT.km, 1), t("كم — مجموع أطوال الـ33 خطاً", "km — sum over all 33 lines")],
    ["lines", t("عدد خطوط النقل", "Transmission lines"), fmt(TOT.lines, 0), t("كل سجل خط في الملف", "every line record in the file")],
    ["nodes_points", t("عدد نقاط العقد في الملف", "Node point features"), fmt(TOT.nodes, 0), t("نقاط على الخريطة", "points on the map")],
    ["nodes_unique", t("أسماء العقد المختلفة", "Distinct node names"), fmt(TOT.uniq, 0), t("بما فيها 3 عقد خارج مصر وعقدة بلا نقطة", "including 3 nodes outside Egypt and 1 without a point")],
    ["kv500_km", t("طول خطوط 500 ك.ف", "500 kV route length"), fmt(b500.km, 1), t("كم", "km")],
    ["kv225_km", t("طول خطوط 225 ك.ف", "225 kV route length"), fmt(b225.km, 1), t("كم", "km")],
    ["kv500_share", t("حصة 500 ك.ف من الطول", "500 kV share of route length"), fmt(b500.km / TOT.km * 100, 1), t("% من إجمالي الطول", "% of total route length")],
    ["circuit_km", t("كيلومتر-دائرة (الطول × عدد الدوائر)", "Circuit-kilometres (length × circuits)"), fmt(TOT.ckm, 1), t("كم-دائرة", "circuit-km")],
    ["double_km", t("طول الخطوط المزدوجة الدائرة", "Double-circuit route length"), fmt(sum(LINES.filter(function (l) { return l.circuits === 2; }).map(function (l) { return l.len; })), 1), fmt(LINES.filter(function (l) { return l.circuits === 2; }).length, 0) + t(" خطوط مزدوجة", " double-circuit lines")],
    ["longest_km", t("أطول خط", "Longest line"), fmt(Math.max.apply(null, d.lens), 1), "Obour – Tabuk · 500 kV"],
    ["shortest_km", t("أقصر خط", "Shortest line"), fmt(Math.min.apply(null, d.lens), 1), "Cairo – Gizah · 500 kV"],
    ["median_km", t("وسيط طول الخط", "Median line length"), fmt(median(d.lens), 1), t("كم — نصف الخطوط أطول منه ونصفها أقصر", "km — half the lines longer, half shorter")],
    ["mean_km", t("متوسط طول الخط", "Mean line length"), fmt(mean(d.lens), 1), t("كم — مجموع الأطوال ÷ 33", "km — total length ÷ 33")],
    ["intl_km", t("طول خطوط الربط الدولي", "International link length"), fmt(INTL_KM, 1), t("كم على 3 خطوط", "km on 3 lines")],
    ["intl_share", t("حصة خطوط الربط الدولي", "International share of route length"), fmt(INTL_KM / TOT.km * 100, 1), t("% من إجمالي الطول", "% of total route length")],
    ["bridges", t("خطوط جسر (لو اتقفلت يفصل جزء)", "Bridge lines (loss disconnects part of the network)"), fmt(d.bridges.length, 0), t("من 33 خطاً", "of 33 lines")],
    ["components", t("عدد المكونات المتصلة", "Connected components"), fmt(d.comps.length, 0), t("الشبكة كلها مكوّن واحد", "the whole network is one component")],
    ["diameter", t("قطر الشبكة بالخطوات", "Network diameter in hops"), fmt(d.diam, 0), t("أطول أقصر مسار: " + (d.dpair ? d.dpair[0] + " – " + d.dpair[1] : ""), "longest shortest path: " + (d.dpair ? d.dpair[0] + " – " + d.dpair[1] : ""))],
    ["articulations", t("عقد فصل (لو اتشالت تفصل الشبكة)", "Articulation nodes"), fmt(d.art.length, 0), t("عقدة", "nodes")],
    ["gov_with_node", t("محافظات فيها عقدة نقل واحدة على الأقل", "Governorates with at least one node"), fmt(d.govWith.length, 0), t("من 27 محافظة", "of 27 governorates")],
    ["egypt_area", t("مساحة مصر حسب مضلعات الحدود", "Egypt area from the boundary polygons"), fmt(EGY_AREA, 0), t("كم² — حساب على طبقة Natural Earth", "km² — computed on the Natural Earth layer")],
    ["km_per_1000km2", t("كثافة الخطوط لكل 1000 كم²", "Line density per 1,000 km²"), fmt(d.kmPer1000, 2), t("كم لكل 1000 كم²", "km per 1,000 km²")],
    ["centroid_lat", t("مركز ثقل الشبكة — خط العرض", "Network centroid — latitude"), fmt(d.centroid[1], 3), t("درجة شمالاً (مرجّح بالطول)", "degrees north (length-weighted)")],
    ["centroid_lon", t("مركز ثقل الشبكة — خط الطول", "Network centroid — longitude"), fmt(d.centroid[0], 3), t("درجة شرقاً (مرجّح بالطول)", "degrees east (length-weighted)")],
    ["max_degree", t("أعلى درجة في الشبكة", "Highest node degree"), fmt(d.maxDeg, 0), t("عقدة: ", "node: ") + (d.maxNode ? d.maxNode.name : "")]
  ];
  var h = '<div class="tbl-wrap"><table class="tbl" id="keyfigs"><caption>' +
    t("الأرقام الأساسية للشبكة — كل رقم بمعناه ووحدته. الجدول ده هو نفسه اللي بيقارن بيه سكربت التحقق.",
      "The network's key figures — each with its meaning and unit. This is the same table the verification script checks against.") +
    "</caption><thead><tr><th>" + t("الرقم", "Figure") + "</th><th>" + t("القيمة", "Value") + "</th><th>" + t("إيه ده بالظبط", "What it is exactly") + "</th></tr></thead><tbody>";
  rows.forEach(function (r) {
    h += '<tr><td data-fig="' + r[0] + '">' + r[1] + '</td><td class="num" data-k="' + r[0] + '">' + r[2] + "</td><td>" + r[3] + "</td></tr>";
  });
  return h + "</tbody></table></div>";
}
function overviewFacts() {
  var d = derived();
  var b500 = TOT.byKv[500], b225 = TOT.byKv[225];
  var longest = LINES.slice().sort(function (a, b) { return b.len - a.len; })[0];
  var shortest = LINES.slice().sort(function (a, b) { return a.len - b.len; })[0];
  var out = [];
  out.push(t(
    "الملف فيه <b>" + TOT.lines + "</b> خط نقل بطول مسار إجمالي <b>" + km(TOT.km) + "</b>. <b>" + pct(b500.km / TOT.km * 100) +
    "</b> من الطول على جهد 500 ك.ف (" + km(b500.km) + ")، والباقي " + km(b225.km) + " على 225 ك.ف.",
    "The file holds <b>" + TOT.lines + "</b> transmission lines with a total route length of <b>" + km(TOT.km) + "</b>. <b>" +
    pct(b500.km / TOT.km * 100) + "</b> of that length is at 500 kV (" + km(b500.km) + "), and " + km(b225.km) + " is at 225 kV."));
  out.push(t(
    "أطول خط <b>" + esc(longest.name) + "</b> بطول " + km(longest.len) + " (" + pct(longest.len / TOT.km * 100) + " من الشبكة)، وأقصرها <b>" +
    esc(shortest.name) + "</b> بطول " + km(shortest.len) + ". الوسيط " + km(median(d.lens)) + " — أي أن نصف الخطوط أقصر من ذلك.",
    "The longest line is <b>" + esc(longest.name) + "</b> at " + km(longest.len) + " (" + pct(longest.len / TOT.km * 100) + " of the network); the shortest is <b>" +
    esc(shortest.name) + "</b> at " + km(shortest.len) + ". The median is " + km(median(d.lens)) + ", so half the lines are shorter than that."));
  out.push(t(
    "الشبكة كلها مكوّن واحد متصل، لكن <b>" + d.bridges.length + "</b> خطاً من 33 (" + pct(d.bridges.length / 33 * 100) +
    ") جسر: لو اتقفل لوحده، جزء من الشبكة يفصل عن الباقي. وفيها <b>" + d.art.length + "</b> عقدة فصل.",
    "The network is one connected component, but <b>" + d.bridges.length + "</b> of its 33 lines (" + pct(d.bridges.length / 33 * 100) +
    ") are bridges: if one is out on its own, part of the network separates. There are <b>" + d.art.length + "</b> articulation nodes."));
  out.push(t(
    "<b>" + TOT.intl.length + "</b> خطوط ربط دولي بطول " + km(INTL_KM) + " (" + pct(INTL_KM / TOT.km * 100) + " من الطول): " +
    TOT.intl.map(function (l) { return esc(l.from + " – " + l.to) + " " + l.kv + " ك.ف"; }).join("، ") + ".",
    "<b>" + TOT.intl.length + "</b> international links run " + km(INTL_KM) + " (" + pct(INTL_KM / TOT.km * 100) + " of the length): " +
    TOT.intl.map(function (l) { return esc(l.from + " – " + l.to) + " " + l.kv + " kV"; }).join(", ") + "."));
  return '<ul class="assump">' + out.map(function (s) { return "<li><span class=\"val\">" + s + "</span></li>"; }).join("") + "</ul>";
}
function histBins() {
  var edges = [0, 25, 50, 100, 200, 400, 700];
  var labels = ["<25", "25–50", "50–100", "100–200", "200–400", "400+"];
  var bins = labels.map(function (lb) { return { label: lb, n: 0, km: 0 }; });
  LINES.forEach(function (l) {
    for (var i = 0; i < labels.length; i++) {
      if (l.len >= edges[i] && l.len < edges[i + 1]) { bins[i].n++; bins[i].km += l.len; break; }
    }
  });
  return bins;
}
function viewOverview() {
  var b500 = TOT.byKv[500], b225 = TOT.byKv[225];
  var h = "<h2>" + t("نظرة عامة على الشبكة", "The network at a glance") + "</h2>" +
    '<p class="lede">' + t("الشبكة كما هي في ملف ESMAP: " + TOT.lines + " خطاً، " + TOT.nodes + " عقدة، جهدان، و3 خطوط ربط دولي. كل رقم محسوب من إحداثيات الملف ومسمّى بجهده وسنته (نسخة يوليو 2017).",
      "The network as the ESMAP file has it: " + TOT.lines + " lines, " + TOT.nodes + " nodes, two voltage levels and 3 international links. Every figure is computed from the file's coordinates and names its voltage and vintage (July 2017 version).") + "</p>" +
    ex("screen:overview");
  h += '<div class="grid g3" style="margin-top:var(--sp-3)">' +
    kpiCard(t("خطوط النقل", "Transmission lines"), fmt(TOT.lines, 0), "", t("نسخة يوليو 2017", "July 2017 version")) +
    kpiCard(t("طول المسار", "Route length"), fmt(TOT.km, 1), t("كم", "km"), t("مجموع أطوال الـ33 خطاً", "sum of all 33 lines")) +
    kpiCard(t("العقد على الخريطة", "Nodes on the map"), fmt(TOT.nodes, 0), "", t("نقطة، منها اسم مكرر واحد", "points, one name duplicated")) +
    kpiCard(t("مستويات الجهد", "Voltage levels"), fmt(KV_LIST.length, 0), "", KV_LIST.join(" · ") + t(" ك.ف", " kV")) +
    kpiCard(t("حصة 500 ك.ف من الطول", "500 kV share of length"), fmt(b500.km / TOT.km * 100, 1), "%", t("225 ك.ف: ", "225 kV: ") + pct(b225.km / TOT.km * 100)) +
    kpiCard(t("خطوط ربط دولي", "International links"), fmt(TOT.intl.length, 0), "", t("ليبيا · السعودية · الأردن", "Libya · Saudi Arabia · Jordan")) +
    "</div>";
  h += '<div class="card"><h3>' + t("أربع جمل محسوبة من الأرقام", "Four sentences computed from the figures") + "</h3>" + overviewFacts() + "</div>";
  h += '<div class="grid g2"><div class="card"><h3>' + t("الطول حسب الجهد", "Length by voltage") + "</h3>" +
    svgBarsH([
      { label: t("500 ك.ف", "500 kV"), v: b500.km, sub: fmt(b500.km, 1) + " km", hi: true },
      { label: t("225 ك.ف", "225 kV"), v: b225.km, sub: fmt(b225.km, 1) + " km" }
    ], { aria: t("طول الخطوط حسب الجهد", "Route length by voltage"), ml: 110 }) +
    cap(t("طول المسار بالكيلومتر لكل مستوى جهد. الأطوال محسوبة من إحداثيات الملف.", "Route length in km for each voltage level. Lengths computed from the file's coordinates.")) + ex("chart:kv") + "</div>" +
    '<div class="card"><h3>' + t("توزيع أطوال الخطوط", "Distribution of line lengths") + "</h3>" +
    svgBarsV(histBins(), { aria: t("توزيع أطوال الخطوط", "Distribution of line lengths") }) +
    cap(t("عدد الخطوط في كل فئة طول، وتحتها مجموع الكيلومترات في الفئة.", "Number of lines in each length band, with the kilometres in that band below.")) + ex("chart:hist") + "</div></div>";
  h += '<div class="card"><h3>' + t("الأرقام الأساسية", "Key figures") + "</h3>" + keyFiguresTable() +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="key">' + t("تنزيل CSV", "Download CSV") + "</button></div></div>";
  h += note(t("الملف بيغطي <b>مصر فقط</b>: " + TOT.lines + " خطاً و" + TOT.nodes + " عقدة، وهي «المحطات الرئيسية والخطوط الرئيسية» بتعبير الناشر — مش كل الشبكة. البوابة بتصنّف المجموعة ضمن منطقة الشرق الأوسط وشمال أفريقيا، لكن الملف نفسه ما فيهوش أي دولة تانية غير مصر (بخلاف نقاط نهاية خطوط الربط الثلاثة).",
    "The file covers <b>Egypt only</b>: " + TOT.lines + " lines and " + TOT.nodes + " nodes, described by the publisher as 'main nodes and major lines' — not the whole network. The portal files the dataset under Middle East and North Africa, but the file itself holds no country other than Egypt (beyond the end points of the three interconnection lines)."));
  return h;
}

/* ---------------- spatial ---------------- */
function lineDetail(l) {
  var govRows = Object.keys(l.govKm).sort(function (a, b) { return l.govKm[b] - l.govKm[a]; }).map(function (k) {
    var g = GOVS.filter(function (x) { return x.id === k; })[0];
    return [k === "OUT" ? t("خارج مضلعات المحافظات", "outside governorate polygons") : govName(g), fmt(l.govKm[k], 1), pct(l.govKm[k] / l.len * 100)];
  });
  return '<div class="card selcard"><h4>' + esc(l.name) + " " + kvPill(l.kv) + "</h4>" +
    '<div class="kv">' +
    '<div><span class="k">' + t("الجهد", "Voltage") + '</span><span class="v">' + l.kv + " kV</span></div>" +
    '<div><span class="k">' + t("نوع الخط", "Line type") + '</span><span class="v">' + (l.circuits === 2 ? t("مزدوج", "double") : t("مفرد", "single")) + "</span></div>" +
    '<div><span class="k">' + t("الطول", "Length") + '</span><span class="v">' + fmt(l.len, 1) + " km</span></div>" +
    '<div><span class="k">' + t("كيلومتر-دائرة", "Circuit-km") + '</span><span class="v">' + fmt(l.circuitKm, 1) + "</span></div>" +
    '<div><span class="k">' + t("نقاط الهندسة", "Geometry vertices") + '</span><span class="v">' + l.coords.length + "</span></div>" +
    '<div><span class="k">' + t("محافظات يعبرها", "Governorates crossed") + '</span><span class="v">' + l.govCross.length + "</span></div>" +
    (l.inter ? '<div><span class="k">' + t("ربط دولي", "Interconnection") + '</span><span class="v">' + esc(l.inter.join(" – ")) + "</span></div>" : "") +
    "</div>" +
    (govRows.length ? tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("النسبة", "Share")], govRows, "", t("توزيع طول الخط على المحافظات (حساب البرنامج، عيّنات كل 1 كم)", "Line length allocated to governorates (app computation, 1 km samples)")) : "") +
    "</div>";
}
function nodeDetail(v) {
  var rows = v.edges.map(function (e) {
    var l = LINES[e], other = l.from === v.name ? l.to : l.from;
    return [other, l.kv + " kV", (l.circuits === 2 ? t("مزدوج", "double") : t("مفرد", "single")), fmt(l.len, 1)];
  });
  return '<div class="card selcard"><h4>' + esc(v.name) + ' <span class="pill">' + esc(v.type) + "</span></h4>" +
    '<div class="kv">' +
    '<div><span class="k">' + t("المحافظة", "Governorate") + '</span><span class="v">' + esc(v.gov ? govName(v.gov) : t("خارج المضلعات", "outside polygons")) + "</span></div>" +
    '<div><span class="k">' + t("عدد الخطوط", "Lines") + '</span><span class="v">' + v.deg + "</span></div>" +
    '<div><span class="k">' + t("الإحداثيات", "Coordinates") + '</span><span class="v">' + (v.lon !== null ? fmt(v.lat, 4) + ", " + fmt(v.lon, 4) : "—") + "</span></div>" +
    '<div><span class="k">' + t("بينيّة (betweenness)", "Betweenness") + '</span><span class="v">' + fmt(derived().cb[v.name], 1) + "</span></div>" +
    "</div>" +
    (rows.length ? tbl([t("العقدة المتصلة", "Connected node"), t("الجهد", "Voltage"), t("النوع", "Type"), t("الطول كم", "Length km")], rows) : "") +
    "</div>";
}
function viewSpatial() {
  var h = "<h2>" + t("الخريطة والشبكة", "Map and network") + "</h2>" +
    '<p class="lede">' + t("خطوط النقل على خريطة مصر: 500 ك.ف بخط سميك داكن، 225 ك.ف بخط أنحف بلون نحاسي، والربط الدولي بخط متقطع. اضغط على أي خط أو عقدة.",
      "Transmission lines on a map of Egypt: 500 kV as a thick dark line, 225 kV thinner in copper, international links dashed. Click any line or node.") + "</p>" + ex("screen:spatial");
  h += '<div class="card"><div class="controls"><div class="ctl-row">' +
    '<div class="chips">' +
    '<button type="button" class="chip" data-layer="500" aria-pressed="' + state.show["500"] + '">500 kV</button>' +
    '<button type="button" class="chip" data-layer="225" aria-pressed="' + state.show["225"] + '">225 kV</button>' +
    '<button type="button" class="chip" data-layer="intl" aria-pressed="' + state.show.intl + '">' + t("ربط دولي", "International") + "</button>" +
    '<button type="button" class="chip" data-layer="labels" aria-pressed="' + state.labels + '">' + t("أسماء العقد", "Node labels") + "</button>" +
    '<button type="button" class="chip" data-layer="govs" aria-pressed="' + state.govs + '">' + t("حدود المحافظات", "Governorate boundaries") + "</button>" +
    "</div></div><div class=\"ctl-notes\">" + ex("ctl:mapfilters") + "</div></div>";
  h += '<div class="legend"><span><i></i>' + t("500 ك.ف", "500 kV") + '</span><span><i class="l225"></i>' + t("225 ك.ف", "225 kV") +
    '</span><span><i class="dash"></i>' + t("ربط دولي", "International") + '</span><span><i class="dot"></i>' + t("عقدة (حجم الدايرة = عدد الخطوط)", "node (circle size = number of lines)") + "</span></div>";
  h += '<div class="mapwrap">' + svgMap({ show: state.show, labels: state.labels, govs: state.govs, pick: state.pick }) + "</div>";
  h += cap(t("المصدر: ESMAP (الخطوط والعقد) + Natural Earth (الحدود الإدارية). المقياس 200 كم مرسوم في الركن.", "Source: ESMAP (lines and nodes) + Natural Earth (boundaries). The 200 km scale bar is drawn in the corner.")) + ex("chart:map");
  h += "</div>";
  if (state.pick) {
    if (state.pick.kind === "line") h += lineDetail(LINES[state.pick.i]);
    else if (state.pick.kind === "node" && V[state.pick.name]) h += nodeDetail(V[state.pick.name]);
  }
  h += '<div class="card"><h3>' + t("كل الخطوط", "Every line") + "</h3>" +
    tbl([t("من", "From"), t("إلى", "To"), t("الجهد", "kV"), t("النوع", "Type"), t("الطول كم", "Length km"), t("كم-دائرة", "Circuit-km"), t("محافظات", "Governorates"), ""],
      LINES.slice().sort(function (a, b) { return b.len - a.len; }).map(function (l) {
        return { cells: [esc(l.from), esc(l.to), String(l.kv), l.circuits === 2 ? t("مزدوج", "double") : t("مفرد", "single"),
          fmt(l.len, 1), fmt(l.circuitKm, 1), String(l.govCross.length),
          l.inter ? '<span class="pill gap">' + esc(l.inter.join(" – ")) + "</span>" : ""] };
      }), "", t("مرتبة من الأطول إلى الأقصر. الطول حساب البرنامج من إحداثيات كل خط.", "Sorted longest first. Length is the app's computation from each line's coordinates.")) +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="lines">' + t("تنزيل CSV", "Download CSV") + "</button></div>" + ex("table:lines") + "</div>";
  return h;
}

/* ---------------- comparison ---------------- */
function cmpData(by) {
  var out = [], total = 0;
  if (by === "kv") {
    KV_LIST.forEach(function (kv) {
      var b = TOT.byKv[kv];
      var ns = VLIST.filter(function (v) { return v.edges.some(function (e) { return LINES[e].kv === kv; }); });
      out.push({ key: String(kv), label: kv + " kV", n: b.n, km: b.km, ckm: b.ckm, mean: mean(b.lens), nodes: ns.length });
    });
    total = TOT.km;
  } else if (by === "type") {
    [1, 2].forEach(function (c) {
      var ls = LINES.filter(function (l) { return l.circuits === c; });
      var ns = VLIST.filter(function (v) { return v.edges.some(function (e) { return LINES[e].circuits === c; }); });
      out.push({ key: String(c), label: c === 2 ? t("مزدوج الدائرة", "Double circuit") : t("مفرد الدائرة", "Single circuit"),
        n: ls.length, km: sum(ls.map(function (l) { return l.len; })), ckm: sum(ls.map(function (l) { return l.circuitKm; })),
        mean: mean(ls.map(function (l) { return l.len; })), nodes: ns.length });
    });
    total = TOT.km;
  } else if (by === "gov") {
    GOVS.forEach(function (g) {
      var k = GOV_KM[g.id] || 0;
      var ns = VLIST.filter(function (v) { return v.gov && v.gov.id === g.id && v.pts.length; });
      var ckm = 0;
      LINES.forEach(function (l) { var part = (l.govKm[g.id] || 0) / l.len; ckm += l.circuitKm * part; });
      out.push({ key: g.id, label: govName(g), n: ns.length, km: k, ckm: ckm, mean: null, nodes: ns.length });
    });
    if (GOV_OUT > 0.5) {
      var ckmOut = 0;
      LINES.forEach(function (l) { ckmOut += l.circuitKm * ((l.govKm.OUT || 0) / l.len); });
      out.push({ key: "OUT", label: t("خارج المضلعات (عبور حدودي)", "Outside polygons (cross-border)"), n: 0, km: GOV_OUT, ckm: ckmOut, mean: null, nodes: 0 });
    }
    total = TOT.km;
    out.sort(function (a, b) { return b.km - a.km; });
  } else {
    var types = {};
    VLIST.forEach(function (v) {
      if (!v.pts.length) return;
      var ty = v.type;
      if (!types[ty]) types[ty] = { key: ty, label: ty === "city" ? t("مدينة", "city") : ty === "town" ? t("بلدة", "town") : ty === "dam" ? t("سد", "dam") : ty, n: 0, km: 0, ckm: 0, nodes: 0 };
      types[ty].n += v.deg; types[ty].nodes++; types[ty].mean = null;
      v.edges.forEach(function (e) { types[ty].km += LINES[e].len / 2; types[ty].ckm += LINES[e].circuitKm / 2; });
    });
    out = Object.keys(types).map(function (k) { return types[k]; });
    total = TOT.km;
  }
  out.forEach(function (r) { r.share = total ? r.km / total * 100 : null; });
  return out;
}
function cmpMetricVal(r, m) {
  if (m === "n") return r.n;
  if (m === "km") return r.km;
  if (m === "ckm") return r.ckm;
  if (m === "mean") return r.mean;
  return r.nodes;
}
var METRICS_BY = { kv: ["km", "n", "ckm", "mean", "nodes"], type: ["km", "n", "ckm", "mean", "nodes"],
  gov: ["km", "n", "ckm", "nodes"], ntype: ["km", "n", "nodes"] };
var METRICS = {
  km: { ar: "طول المسار (كم)", en: "Route length (km)", dec: 1, unit: " km" },
  n: { ar: "عدد الخطوط", en: "Line count", dec: 0, unit: "" },
  ckm: { ar: "كيلومتر-دائرة", en: "Circuit-km", dec: 1, unit: "" },
  mean: { ar: "متوسط طول الخط (كم)", en: "Mean line length (km)", dec: 1, unit: " km" },
  nodes: { ar: "عدد العقد", en: "Node count", dec: 0, unit: "" }
};
function viewCompare() {
  var allowed = METRICS_BY[state.cmpBy] || ["km"];
  if (allowed.indexOf(state.cmpMetric) < 0) state.cmpMetric = "km";
  var rows = cmpData(state.cmpBy), m = state.cmpMetric, M = METRICS[m];
  var items = rows.filter(function (r) { return cmpMetricVal(r, m) !== null; })
    .map(function (r) { return { label: r.label, v: cmpMetricVal(r, m), sub: fmt(cmpMetricVal(r, m), M.dec) + M.unit, hi: r.share !== null && r.share > 40 }; });
  var h = "<h2>" + t("المقارنة داخل مصر", "Comparison inside Egypt") + "</h2>" +
    '<p class="lede">' + t("نفس المقياس بين فئات مختلفة داخل الشبكة المصرية: الجهد، أو نوع الخط، أو المحافظة، أو نوع العقدة. المصدر مصري بالكامل، فمافيش مقارنة بين دول هنا.",
      "The same measure across categories inside the Egyptian network: voltage, line type, governorate or node type. The source is Egypt-only, so no cross-country comparison appears here.") + "</p>" + ex("screen:compare");
  h += '<div class="card"><div class="controls"><div class="ctl-row">' +
    '<div class="fld"><label for="cmpBy">' + t("قارن بين", "Compare across") + "</label><select id=\"cmpBy\">" +
    [["kv", t("مستوى الجهد", "voltage level")], ["type", t("نوع الخط", "line type")], ["gov", t("المحافظة", "governorate")], ["ntype", t("نوع العقدة", "node type")]]
      .map(function (o) { return '<option value="' + o[0] + '"' + (state.cmpBy === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") +
    "</select></div>" +
    '<div class="fld"><label for="cmpMetric">' + t("المقياس", "Measure") + "</label><select id=\"cmpMetric\">" +
    allowed.map(function (k) { return '<option value="' + k + '"' + (m === k ? " selected" : "") + ">" + esc(t(METRICS[k].ar, METRICS[k].en)) + "</option>"; }).join("") +
    "</select></div></div><div class=\"ctl-notes\">" + ex("ctl:compare") + "</div></div>";
  h += '<h3>' + esc(t(METRICS[m].ar, METRICS[m].en)) + "</h3>" +
    svgBarsH(items, { aria: t("مقارنة", "Comparison") + ": " + t(METRICS[m].ar, METRICS[m].en), ml: 210 });
  h += cap(t("كل عمود فئة، وطوله قيمة المقياس المختار، والرقم مكتوب بجانبه.", "Each bar is a category, its length the chosen measure, and the number is written beside it.")) + "</div>";
  h += '<div class="card"><h3>' + t("الجدول الكامل", "The full table") + "</h3>" +
    tbl([t("الفئة", "Category"), t("عدد الخطوط", "Lines"), t("طول المسار كم", "Route km"), t("كم-دائرة", "Circuit-km"), t("متوسط الطول كم", "Mean km"), t("عقد", "Nodes"), t("النسبة من الطول", "Share of length")],
      rows.map(function (r) {
        return [esc(r.label), fmt(r.n, 0), fmt(r.km, 1), r.ckm === null ? "—" : fmt(r.ckm, 1), r.mean === null ? "—" : fmt(r.mean, 1), r.nodes === null ? "—" : fmt(r.nodes, 0), r.share === null ? "—" : pct(r.share)];
      }), "", t("المجاميع بتجمع للطول الإجمالي " + km(TOT.km) + ".", "The parts add up to the total route length of " + km(TOT.km) + ".")) +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="cmp">' + t("تنزيل CSV", "Download CSV") + "</button></div>" + ex("table:cmp") + "</div>";
  if (state.cmpBy === "gov") {
    h += note(t("توزيع الطول على المحافظات <b>حساب هذا البرنامج</b> وليس رقماً منشوراً: نمشي على هندسة كل خط كل كيلومتر ونسأل النقطة دي جوه أي محافظة، والكيلومترات اللي تقع خارج كل المضلعات (خطوط عابرة للحدود أو قريبة من الساحل) بتظهر في فئة منفصلة اسمها «خارج المضلعات». مجموع الفئات = " + km(TOT.km) + ".",
      "The per-governorate split is <b>this app's computation</b>, not a published figure: we walk each line's geometry every kilometre and ask which governorate the point falls in. Kilometres that fall outside every polygon (cross-border lines or coastal offsets) appear in a separate category called 'outside polygons'. The categories add up to " + km(TOT.km) + "."));
  }
  return h;
}

/* ---------------- simulation ---------------- */
function simRemoveLine(i) {
  var l = LINES[i];
  var before = components();
  var seen = {}, comps = [];
  var adj = {};
  VLIST.forEach(function (v) { adj[v.name] = []; });
  LINES.forEach(function (x, j) { if (j === i) return; adj[x.from].push(x.to); adj[x.to].push(x.from); });
  VLIST.forEach(function (v) {
    if (seen[v.name]) return;
    var st = [v.name], c = []; seen[v.name] = 1;
    while (st.length) {
      var u = st.pop(); c.push(u);
      adj[u].forEach(function (w) { if (!seen[w]) { seen[w] = 1; st.push(w); } });
    }
    comps.push(c);
  });
  comps.sort(function (a, b) { return b.length - a.length; });
  var main = comps[0] || [];
  var cut = [];
  VLIST.forEach(function (v) { if (main.indexOf(v.name) < 0) cut.push(v.name); });
  var isolated = cut.filter(function (n) { return adj[n].length === 0; });
  return { line: l, before: before, after: comps, cut: cut, isolated: isolated };
}
function viewSimulate() {
  var h = "<h2>" + t("محاكاة", "Simulation") + "</h2>" +
    '<p class="lede">' + t("ثلاث محاكاكات على نفس البيانات: فصل خط، وترقية جهد خط، ومسافة من محافظة بلا عقدة لأقرب عقدة. كل رقم هنا حساب البرنامج، ومفيش رقم منشور في هذا القسم.",
      "Three simulations on the same data: taking a line out, upgrading a line's voltage, and the distance from a governorate with no node to the nearest node. Every number here is this app's arithmetic; nothing in this section is a published figure.") + "</p>" + ex("screen:simulate");

  var r = simRemoveLine(state.simLine);
  h += '<div class="card"><h3>1 · ' + t("لو خط اتقفل: مين يفصل؟", "If a line goes out: who is cut off?") + "</h3>" +
    '<div class="ctl-row"><div class="fld" style="flex:1 1 420px"><label for="simLine">' + t("الخط", "Line") + "</label><select id=\"simLine\" style=\"width:100%\">" +
    LINES.map(function (l, i) { return '<option value="' + i + '"' + (state.simLine === i ? " selected" : "") + ">" + esc(l.name + " · " + l.kv + " kV · " + fmt(l.len, 1) + " km") + "</option>"; }).join("") +
    "</select></div></div><div class=\"ctl-notes\">" + ex("ctl:simline") + "</div>" +
    '<div class="kv" style="margin-top:var(--sp-3)">' +
    '<div><span class="k">' + t("مكونات قبل", "Components before") + '</span><span class="v">' + r.before.length + "</span></div>" +
    '<div><span class="k">' + t("مكونات بعد", "Components after") + '</span><span class="v">' + r.after.length + "</span></div>" +
    '<div><span class="k">' + t("عقد تفصل عن الشبكة", "Nodes cut from the network") + '</span><span class="v">' + r.cut.length + "</span></div>" +
    '<div><span class="k">' + t("عقد تبقى بلا أي خط", "Nodes left with no line") + '</span><span class="v">' + r.isolated.length + "</span></div>" +
    '<div><span class="k">' + t("طول يفقد من المسار", "Route length lost") + '</span><span class="v">' + fmt(r.line.len, 1) + " km</span></div>" +
    "</div>" +
    (r.cut.length ? '<p style="margin-top:var(--sp-3)"><b>' + t("العقد اللي بتفصل:", "Nodes that separate:") + "</b> " + r.cut.map(esc).join("، ") + "</p>" : "") +
    (r.before.length === 1 && r.after.length === 1 ? '<p style="margin-top:6px">' + t("الشبكة تفضل مكوّن واحد: الخط ده مش جسر، فيه مسار بديل.", "The network stays one component: this line is not a bridge, an alternative path exists.") + "</p>" : "") +
    concl(t("النتيجة دي عن <b>الشكل الهندسي</b> فقط: مين متصل بمين في الملف. مفيش بيانات أحمال ولا سعات ولا أعطال، فمانقدرش نقول إذا كان الفصل ده بيقطع كهرباء فعلاً ولا لأ.",
      "This result is about <b>shape</b> only: who is connected to whom in the file. There is no load, capacity or outage data, so we cannot say whether such a cut would actually interrupt supply.")) +
    "</div>";

  var up = state.simUp;
  var kv225 = LINES.map(function (l, i) { return { l: l, i: i }; }).filter(function (x) { return x.l.kv < 400; });
  var base500 = TOT.byKv[500].km, baseShare = base500 / TOT.km * 100;
  var upRes = null;
  if (up >= 0 && LINES[up]) {
    var l2 = LINES[up];
    var new500 = base500 + l2.len, newShare = new500 / TOT.km * 100;
    var wv0 = sum(LINES.map(function (x) { return x.len * x.kv; })) / TOT.km;
    var wv1 = (sum(LINES.map(function (x) { return x.len * x.kv; })) + l2.len * (500 - l2.kv)) / TOT.km;
    upRes = { l: l2, new500: new500, newShare: newShare, wv0: wv0, wv1: wv1 };
  }
  h += '<div class="card"><h3>2 · ' + t("لو خط اترفع جهده إلى 500 ك.ف", "If a line were upgraded to 500 kV") + "</h3>" +
    '<div class="ctl-row"><div class="fld" style="flex:1 1 420px"><label for="simUp">' + t("الخط (خطوط 225 ك.ف فقط)", "Line (225 kV lines only)") + "</label><select id=\"simUp\" style=\"width:100%\">" +
    '<option value="-1"' + (up < 0 ? " selected" : "") + ">" + t("— اختر خطاً —", "— pick a line —") + "</option>" +
    kv225.map(function (x) { return '<option value="' + x.i + '"' + (up === x.i ? " selected" : "") + ">" + esc(x.l.name + " · " + fmt(x.l.len, 1) + " km") + "</option>"; }).join("") +
    "</select></div></div>";
  if (upRes) {
    h += '<div class="kv" style="margin-top:var(--sp-3)">' +
      '<div><span class="k">' + t("حصة 500 ك.ف قبل", "500 kV share before") + '</span><span class="v">' + pct(baseShare) + "</span></div>" +
      '<div><span class="k">' + t("حصة 500 ك.ف بعد", "500 kV share after") + '</span><span class="v">' + pct(upRes.newShare) + "</span></div>" +
      '<div><span class="k">' + t("الفرق", "Change") + '</span><span class="v">+' + fmt(upRes.newShare - baseShare, 2) + " pp</span></div>" +
      '<div><span class="k">' + t("متوسط الجهد المرجّح بالطول قبل", "Length-weighted mean voltage before") + '</span><span class="v">' + fmt(upRes.wv0, 1) + " kV</span></div>" +
      '<div><span class="k">' + t("متوسط الجهد المرجّح بالطول بعد", "Length-weighted mean voltage after") + '</span><span class="v">' + fmt(upRes.wv1, 1) + " kV</span></div>" +
      "</div>" +
      formula(t("حصة 500 بعد = (" + fmt(base500, 1) + " + " + fmt(upRes.l.len, 1) + ") ÷ " + fmt(TOT.km, 1) + " = " + fmt(upRes.newShare, 2) + "%",
        "new 500 share = (" + fmt(base500, 1) + " + " + fmt(upRes.l.len, 1) + ") ÷ " + fmt(TOT.km, 1) + " = " + fmt(upRes.newShare, 2) + "%")) +
      cap(t("الافتراض: الخط يتحول بالكامل لجهد 500 ك.ف بنفس المسار، والطول لا يتغير. ده مؤشر على شكل الشبكة، وليس قدرة نقل ولا تكلفة.",
        "Assumption: the line becomes 500 kV along the same route and its length does not change. This is an index of network shape, not a transfer capacity and not a cost."));
  } else {
    h += cap(t("اختر خطاً من القائمة لعرض الحساب.", "Pick a line from the list to see the computation."));
  }
  h += "</div>";

  var d = derived();
  var noNode = d.govMissing;
  var govPick = state.simGov ? GOVS.filter(function (g) { return g.id === state.simGov; })[0] : null;
  var rowsG = GOVS.map(function (g) {
    var c = g.rings.length ? ringCentroid(g.rings[0]) : [0, 0];
    var best = null, bestKm = null;
    VLIST.forEach(function (v) {
      if (v.lon === null) return;
      var k = hav(c, [v.lon, v.lat]);
      if (bestKm === null || k < bestKm) { bestKm = k; best = v; }
    });
    var has = NODES.some(function (n) { var gg = govOf([n.lon, n.lat]); return gg && gg.id === g.id; });
    return { g: g, c: c, km: bestKm, node: best, has: has };
  }).sort(function (a, b) { return b.km - a.km; });
  h += '<div class="card"><h3>3 · ' + t("محافظة بلا عقدة نقل: المسافة لأقرب عقدة", "A governorate with no node: distance to the nearest one") + "</h3>" +
    '<p>' + t("من 27 محافظة، <b>" + d.govWith.length + "</b> فيها عقدة واحدة على الأقل و<b>" + noNode.length + "</b> بلا أي عقدة: " +
      noNode.map(function (g) { return esc(govName(g)); }).join("، ") + ".",
      "Of the 27 governorates, <b>" + d.govWith.length + "</b> hold at least one node and <b>" + noNode.length + "</b> hold none: " +
      noNode.map(function (g) { return esc(govName(g)); }).join(", ") + ".") + "</p>";
  h += '<div class="ctl-row"><div class="fld" style="flex:1 1 420px"><label for="simGov">' + t("المحافظة", "Governorate") + "</label><select id=\"simGov\" style=\"width:100%\">" +
    '<option value="">' + t("— كل المحافظات —", "— all governorates —") + "</option>" +
    rowsG.map(function (r) { return '<option value="' + r.g.id + '"' + (state.simGov === r.g.id ? " selected" : "") + ">" + esc(govName(r.g)) + "</option>"; }).join("") +
    "</select></div></div><div class=\"ctl-notes\">" + ex("ctl:simgov") + "</div>";
  if (govPick) {
    var rr = rowsG.filter(function (x) { return x.g.id === govPick.id; })[0];
    h += '<div class="kv" style="margin-top:var(--sp-3)">' +
      '<div><span class="k">' + t("المحافظة", "Governorate") + '</span><span class="v">' + esc(govName(govPick)) + "</span></div>" +
      '<div><span class="k">' + t("مركزها", "Centroid") + '</span><span class="v">' + fmt(rr.c[1], 3) + ", " + fmt(rr.c[0], 3) + "</span></div>" +
      '<div><span class="k">' + t("أقرب عقدة", "Nearest node") + '</span><span class="v">' + esc(rr.node.name) + "</span></div>" +
      '<div><span class="k">' + t("المسافة بخط مستقيم", "Straight-line distance") + '</span><span class="v">' + fmt(rr.km, 1) + " km</span></div>" +
      '<div><span class="k">' + t("فيها عقدة؟", "Has a node?") + '</span><span class="v">' + (rr.has ? t("نعم", "yes") : t("لا", "no")) + "</span></div>" +
      "</div>" +
      formula(t("المسافة = مسافة الدائرة الكبرى بين مركز " + govName(govPick) + " (" + fmt(rr.c[1], 3) + "N, " + fmt(rr.c[0], 3) + "E) و" + rr.node.name + " = " + fmt(rr.km, 1) + " كم",
        "distance = great-circle distance between the centroid of " + govName(govPick) + " (" + fmt(rr.c[1], 3) + "N, " + fmt(rr.c[0], 3) + "E) and " + rr.node.name + " = " + fmt(rr.km, 1) + " km")) +
      cap(t("الافتراض: المسافة بخط مستقيم بين مركز مضلع المحافظة وأقرب عقدة، مش بطول الطريق ولا مسار الخط. مركز المضلع محسوب من الحدود، فقد يقع في الصحراء بعيداً عن العمران.",
        "Assumption: straight-line distance between the governorate polygon's centroid and the nearest node, not a road or line route. The centroid is computed from the boundary, so it can fall in desert far from settlement."));
  }
  h += tbl([t("المحافظة", "Governorate"), t("فيها عقدة", "Has a node"), t("أقرب عقدة", "Nearest node"), t("المسافة كم", "Distance km")],
    rowsG.map(function (r) { return [esc(govName(r.g)), r.has ? t("نعم", "yes") : t("لا", "no"), esc(r.node ? r.node.name : "—"), fmt(r.km, 1)]; }),
    "", t("كل المحافظات مرتبة من الأبعد إلى الأقرب. المسافة من مركز المضلع.", "All governorates, farthest first. Distance from the polygon centroid.")) +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="govdist">' + t("تنزيل CSV", "Download CSV") + "</button></div></div>";
  return h;
}

/* ============================================================================
   Part 4 of 4: analyses framework, sources, routing, self-test
   ========================================================================== */
var SECS = [], ANA = [];
function sec(id, ar, en) { SECS.push({ id: id, ar: ar, en: en }); }
function ana(o) { o.n = ANA.length + 1; ANA.push(o); return o; }
function secName(id) { for (var i = 0; i < SECS.length; i++) if (SECS[i].id === id) return t(SECS[i].ar, SECS[i].en); return ""; }

/*__ANALYSES__*/

function anaBody(a) {
  var r = a.run();
  var h = r.html || "";
  if (r.f) h += formula(r.f);
  if (r.as) h += cap("<b>" + t("الافتراض", "Assumption") + ":</b> " + r.as);
  if (r.cn) h += concl(r.cn);
  return h;
}
function anaExplain(a) {
  var e = a.ex;
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" +
      (e.where ? t(e.where[0], e.where[1]) : t("من ملف ESMAP المخزّن (نسخة يوليو 2017)، وحساب البرنامج على إحداثياته.",
        "From the stored ESMAP file (July 2017 version) and the app's computation on its coordinates.")) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function anaCard(a) {
  var lbl = t("نسخ رابط التحليل ", "Copy link to analysis ");
  return '<section class="ana" id="a' + a.n + '" data-n="' + a.n + '" data-sec="' + a.sec + '">' +
    '<div class="ana-h"><span class="ana-n" aria-hidden="true">' + a.n + "</span>" +
    '<div class="ana-ht"><h4 class="ana-t">' + esc(t(a.t[0], a.t[1])) + "</h4>" +
    '<div class="ana-s">' + esc(t(a.s[0], a.s[1])) + "</div></div>" +
    '<button type="button" class="ana-link" data-copy="' + a.n + '" title="' + esc(lbl + a.n) + '" aria-label="' + esc(lbl + a.n) + '">' +
    t("رابط", "Link") + "</button></div>" +
    '<div class="ana-b">' + anaBody(a) + "</div>" + anaExplain(a) + "</section>";
}
function normQ(s) {
  return String(s || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/\s+/g, " ").trim();
}
function viewAnalyses() {
  var h = "<h2>" + t("التحليلات المرقّمة", "Numbered analyses") + "</h2>" +
    '<p class="lede">' + t("كل تحليل بيحسب أرقامه من اللقطة المخزّنة، وبيعرض المعادلة بأرقامها والافتراض والخلاصة. مفيش استنتاج عن أسباب، ومفيش قدرة نقل محسوبة من الجهد.",
      "Each analysis computes its figures from the stored snapshot and shows the formula with its numbers, the assumption and the conclusion. None infers causes, and none derives transfer capacity from voltage.") + "</p>" + ex("screen:analyses");
  h += '<div class="card"><div class="controls"><div class="ctl-row"><div class="fld" style="flex:1 1 320px">' +
    '<label for="anaQ">' + t("ابحث في التحليلات", "Search the analyses") + '</label>' +
    '<input id="anaQ" type="search" value="' + esc(state.anaQ) + '" placeholder="' +
    esc(t("مثال: جسر، أسيوط، محافظة، 12", "e.g. bridge, Asyut, governorate, 12")) + '" style="width:100%"></div></div>' +
    '<div class="ctl-notes"><span class="muted">' + t("إجمالي التحليلات: ", "Total analyses: ") + "<b>" + ANA.length + "</b> · " +
    t("الأقسام: ", "Sections: ") + "<b>" + SECS.length + "</b></span></div></div>";
  h += '<div class="toc">';
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="toc-s"><div class="toc-h">' + esc(t(s.ar, s.en)) + " · " + list.length + '</div><div class="toc-l">' +
      list.map(function (a) { return '<a href="#a' + a.n + '" data-goto="' + a.n + '"><span class="toc-n">' + a.n + "</span>" + esc(t(a.t[0], a.t[1])) + "</a>"; }).join("") +
      "</div></div>";
  });
  h += "</div></div>";
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="sec-h"><h3>' + esc(t(s.ar, s.en)) + "</h3><span><bdi>" + list[0].n + "–" + list[list.length - 1].n + "</bdi></span></div>";
    list.forEach(function (a) {
      a._q = normQ([a.n, a.t[0], a.t[1], a.s[0], a.s[1]].join(" "));
      h += anaCard(a);
    });
  });
  return h;
}
function applyAnaFilter() {
  var q = normQ(state.anaQ);
  ANA.forEach(function (a) {
    var card = el("a" + a.n); if (!card) return;
    var show = !q || (a._q && a._q.indexOf(q) >= 0);
    card.style.display = show ? "" : "none";
  });
  document.querySelectorAll(".sec-h").forEach(function (sh) {
    var nx = sh.nextElementSibling, any = false;
    while (nx && nx.classList && nx.classList.contains("ana")) {
      if (nx.style.display !== "none") any = true;
      nx = nx.nextElementSibling;
    }
    sh.style.display = any ? "" : "none";
  });
}

/* ---------------- sources & method ---------------- */
function nodeInventory() {
  return tbl([t("العقدة", "Node"), t("النوع", "Type"), t("المحافظة", "Governorate"), t("خطوط", "Lines"), t("خط العرض", "Lat"), t("خط الطول", "Lon")],
    VLIST.slice().sort(function (a, b) { return b.deg - a.deg; }).map(function (v) {
      return [esc(v.name), esc(v.type), esc(v.gov ? govName(v.gov) : t("خارج المضلعات", "outside polygons")), fmt(v.deg, 0),
        v.lat === null ? "—" : fmt(v.lat, 4), v.lon === null ? "—" : fmt(v.lon, 4)];
    }), "", t("كل الأسماء المذكورة في الخطوط، مرتبة بعدد الخطوط. العقدة بلا إحداثيات معناها اسم مذكور في خطوط بلا نقطة في الملف.", "Every name the lines mention, sorted by line count. A node with no coordinates is a name used by lines with no point in the file."));
}
function viewSources() {
  var h = "<h2>" + t("المصادر والمنهج", "Sources and method") + "</h2>" +
    '<p class="lede">' + t("مين نشر الملف، بأي ترخيص، الرابط اللي اتسحب منه، إزاي الأرقام اتحسبت، وإيه اللي البيانات مش بتقوله.",
      "Who published the file, under which licence, the URL it came from, how the figures were computed, and what the data does not say.") + "</p>" + ex("screen:sources");
  h += '<div class="card"><h3>' + t("المصدر", "The source") + "</h3><ul class=\"assump\">" +
    '<li><span class="k">' + t("الناشر", "Publisher") + '</span><span class="val">' + esc(t(META.publisher_ar, META.publisher_en)) + "</span></li>" +
    '<li><span class="k">' + t("صفحة المجموعة", "Dataset page") + '</span><span class="val"><a href="' + esc(META.dataset_url) + '" target="_blank" rel="noopener">' + esc(META.dataset_url) + "</a></span></li>" +
    '<li><span class="k">' + t("الملف اللي اتنزّل فعلاً", "The file actually downloaded") + '</span><span class="val"><a href="' + esc(META.resource_url) + '" target="_blank" rel="noopener">' + esc(META.resource_url) + "</a></span></li>" +
    '<li><span class="k">' + t("طريقة السحب", "Download route") + '</span><span class="val">' + esc(META.api_used) + "</span></li>" +
    '<li><span class="k">' + t("تاريخ السحب", "Downloaded") + '</span><span class="val">' + esc(META.download_utc) + "</span></li>" +
    '<li><span class="k">' + t("إصدار البيانات", "Data vintage") + '</span><span class="val">' + esc(t("نسخة يوليو 2017 من الشبكة؛ المجموعة صدرت سنة 2018؛ آخر تحديث لصفحة المجموعة 2025-08-27", META.version)) + "</span></li>" +
    '<li><span class="k">' + t("حجم الملف", "File size") + '</span><span class="val">' + fmt(META.raw_file.bytes, 0) + t(" بايت كما نُشر (منها 22 بايت أثر تسلسل بعد القوس الأخير)", " bytes as published (including 22 bytes of serialisation artifact after the closing brace)") + "</span></li>" +
    '<li><span class="k">' + t("المحتوى", "Contents") + '</span><span class="val">' + TOT.lines + t(" خطاً · ", " lines · ") + TOT.nodes + t(" نقطة عقدة · ", " node points · ") + TOT.uniq + t(" اسم عقدة", " node names") + "</span></li>" +
    "</ul>" + ex("method:source") + "</div>";

  h += '<div class="card"><h3>' + t("الترخيص", "Licence") + "</h3><ul class=\"assump\">" +
    '<li><span class="k">' + t("الترخيص المعلن", "Stated licence") + '</span><span class="val"><a href="' + esc(META.licence_url) + '" target="_blank" rel="noopener">' + esc(META.licence) + "</a></span></li>" +
    '<li><span class="k">' + t("نسبة العمل المطلوبة", "Required attribution") + '</span><span class="val">' + esc(META.attribution) + "</span></li>" +
    '<li><span class="k">' + t("الاستخدام التجاري", "Commercial use") + '</span><span class="val">' + esc(t(META.licence_note_ar, META.licence_note_en)) + "</span></li>" +
    "</ul>" + ex("method:licence") +
    note(t("مفيش في الترخيص المعلن أي قيد غير تجاري ولا شرط مشاركة بالمثل: القيد الوحيد هو نسبة العمل وذكر الترخيص. لو هتعيد نشر البيانات نفسها، اذكر ESMAP/البنك الدولي والترخيص CC BY 4.0.",
      "The stated licence carries no non-commercial restriction and no share-alike condition: the only requirement is attribution and the licence notice. If you redistribute the data itself, credit ESMAP/the World Bank Group and CC BY 4.0.")) + "</div>";

  h += '<div class="card"><h3>' + t("طبقة حدود المحافظات (سياق، ليست من ESMAP)", "Governorate boundaries (context, not ESMAP)") + "</h3><ul class=\"assump\">" +
    '<li><span class="k">' + t("الطبقة", "Layer") + '</span><span class="val">' + esc(META.boundary.name) + "</span></li>" +
    '<li><span class="k">' + t("المصدر", "Source") + '</span><span class="val"><a href="' + esc(META.boundary.url) + '" target="_blank" rel="noopener">' + esc(META.boundary.source) + "</a></span></li>" +
    '<li><span class="k">' + t("الترخيص", "Licence") + '</span><span class="val">' + esc(META.boundary.licence) + "</span></li>" +
    '<li><span class="k">' + t("دورها هنا", "Its role here") + '</span><span class="val">' + esc(t(META.boundary.role_ar, META.boundary.role_en)) + "</span></li>" +
    "</ul>" + ex("method:boundary") + "</div>";

  h += '<div class="card"><h3>' + t("المنهج: إزاي كل رقم اتولد", "Method: how every figure is produced") + "</h3>" +
    '<ul class="assump">' +
    '<li><span class="k">' + t("طول الخط", "Line length") + '</span><span class="val">' + t("مجموع المسافات الكبرى بين كل نقطتين متتاليتين في هندسة الخط، نصف قطر الأرض 6371.0088 كم. مش مكتوب في الملف، ومحسوب مرة في البرنامج ومرة مستقلة في سكربت التحقق.",
      "Sum of great-circle distances between consecutive vertices of the line's geometry, Earth radius 6371.0088 km. Not in the file; computed once in the app and once independently in the verification script.") + "</span></li>" +
    '<li><span class="k">' + t("كيلومتر-دائرة", "Circuit-km") + '</span><span class="val">' + t("طول المسار × عدد الدوائر: الخط المزدوج = 2، المفرد = 1، حسب حقل lineType في الملف.",
      "Route length × number of circuits: double = 2, single = 1, from the file's lineType field.") + "</span></li>" +
    '<li><span class="k">' + t("توزيع الطول على المحافظات", "Length by governorate") + '</span><span class="val">' + t("عيّنات كل 1 كم على طول هندسة كل خط، وكل نقطة بتتسأل «جوه أي محافظة؟»؛ الكيلومترات بره كل المضلعات بتتجمع في فئة منفصلة. ده تقدير هندسي، مش رقم منشور.",
      "1 km samples along each line's geometry, each point asked which governorate it falls in; kilometres outside every polygon are collected in a separate category. A geometric estimate, not a published figure.") + "</span></li>" +
    '<li><span class="k">' + t("مركز ثقل الشبكة", "Network centroid") + '</span><span class="val">' + t("متوسط إحداثيات نقاط العيّنات مرجّحاً بطول كل قطعة.",
      "Mean of the sample coordinates weighted by each segment's length.") + "</span></li>" +
    '<li><span class="k">' + t("مساحة مصر", "Egypt area") + '</span><span class="val">' + t("مجموع مساحات مضلعات المحافظات بمعادلة المساحة الكروية، مش رقم منشور.",
      "Sum of the governorate polygons' spherical areas, not a published figure.") + "</span></li>" +
    '<li><span class="k">' + t("الشبكة كرسم بياني", "The network as a graph") + '</span><span class="val">' + t("العقد بأسمائها كما وردت في الخطوط، والخطوط حواف. الجسر = خط لو اتشال زاد عدد المكونات. عقدة الفصل = عقدة لو اتشالت زاد عدد المكونات. القطر = أطول أقصر مسار بعدد الخطوات.",
      "Nodes by the names the lines use, lines as edges. Bridge = an edge whose removal increases the component count. Articulation = a node whose removal does. Diameter = the longest shortest path in hops.") + "</span></li>" +
    '<li><span class="k">' + t("الإسقاط على الخريطة", "Map projection") + '</span><span class="val">' + t("إسقاط متساوي المسافات مضبوط بجيب تمام خط العرض الأوسط، عشان الشكل ما يتمطشش أفقياً. المقياس مرسوم على الخريطة.",
      "Equirectangular projection scaled by the cosine of the mean latitude so the shape is not stretched horizontally. The scale bar is drawn on the map.") + "</span></li>" +
    '<li><span class="k">' + t("نقطة على حدود محافظتين", "A point on two governorates") + '</span><span class="val">' + t("طبقة الحدود فيها تداخل بسيط عند حدود الأقصر/قنا. القاعدة المستخدمة: لو النقطة وقعت جوه أكتر من مضلع، تتنسب للمضلع الأصغر مساحةً — قاعدة ثابتة لا تعتمد على ترتيب الملفات، وهي مطبَّقة بنفس الشكل في البرنامج وفي سكربت التحقق.",
      "The boundary layer overlaps slightly along the Luxor/Qina edge. The rule used: when a point falls inside more than one polygon, it goes to the smallest polygon — a fixed rule independent of file order, applied identically in the app and in the verification script.") + "</span></li>" +
    "</ul></div>";

  h += '<div class="card"><h3>' + t("حدود البيانات والفراغات المسجّلة", "Data limits and recorded gaps") + "</h3>" +
    '<ul class="assump">' +
    '<li><span class="k">' + t("نطاق التغطية", "Coverage") + '</span><span class="val">' + esc(t(META.coverage_ar, META.coverage_en)) + "</span></li>" +
    '<li><span class="k">' + t("مفيش قدرات", "No capacities") + '</span><span class="val">' + t("الملف مافيهوش أي قدرة بالميجاوات أو الميجافولت أمبير، ولا أحمال، ولا فقد، ولا سنوات إنشاء. أي رقم قدرة في أي مكان في هذا التطبيق غير موجود، وما اتحسبش.",
      "The file has no capacity in MW or MVA, no loads, no losses and no commissioning years. No capacity figure appears anywhere in this app; none was derived.") + "</span></li>" +
    '<li><span class="k">' + t("اسم عقدة مكرر", "Duplicated node name") + '</span><span class="val">' + t("فيه نقطتان باسم «Ras Gharib»: واحدة على ساحل البحر الأحمر (33.0816, 28.3628) والتانية على 31.1879, 27.1806 — وده موقع أسيوط، على بعد حوالي 200 كم داخل الصحراء. سجلنا الملاحظة وما غيّرناش الاسم في البيانات.",
      "Two points are named 'Ras Gharib': one on the Red Sea coast (33.0816, 28.3628) and one at 31.1879, 27.1806 — Asyut's location, about 230 km inland from the Red Sea coast. The observation is recorded; the name in the data was not changed.") + "</span></li>" +
    '<li><span class="k">' + t("عقدة بلا نقطة", "Node without a point") + '</span><span class="val">' + t("خطان بيذكروا عقدة باسم «Asyut» ومفيش لها نقطة في الملف؛ الطول اتحسب من هندسة الخط نفسه، فالأطوال سليمة، لكن العقدة مش على الخريطة.",
      "Two lines mention a node named 'Asyut' and the file has no point for it; lengths are computed from the lines' own geometry, so the lengths stand, but the node is not on the map.") + "</span></li>" +
    '<li><span class="k">' + t("جهد 225 ك.ف", "225 kV label") + '</span><span class="val">' + t("الملف بيسمّي مستوى الجهد 225 ك.ف، والجهد الاسمي المتعارف عليه في مصر 220 ك.ف. البرنامج بيعرض 225 كما في الملف، وما بيصحّحش الرقم.",
      "The file labels the level 225 kV, while Egypt's usual nominal level is 220 kV. The app shows 225 as published and does not correct it.") + "</span></li>" +
    '<li><span class="k">' + t("أثر في نهاية الملف", "Trailing artifact") + '</span><span class="val">' + t("الملف المنشور بينتهي بـ 22 بايت نص «System.IO.MemoryStream» بعد القوس الأخير، فقارئ JSON الصارم بيرفضه. البرنامج بيقطع الأثر ويسجّله، والملف الأصلي محفوظ كما هو في الأرشيف المرفق.",
      "The published file ends with 22 bytes of text reading 'System.IO.MemoryStream' after the closing brace, so a strict JSON parser rejects it. The app trims the artifact and records it; the original file is kept as-is in the attached archive.") + "</span></li>" +
    '<li><span class="k">' + t("دقة الهندسة", "Geometry resolution") + '</span><span class="val">' + t("معظم الخطوط مستقيمة بين نقطتين، فطول المسار هو طول الخط المستقيم بين العقدتين، ومش طول المسار الفعلي على الأرض (اللي بيلف حول العمران والجبال).",
      "Most lines are straight between two points, so the length is the straight-line distance between the two nodes, not the actual route on the ground (which bends around settlements and mountains).") + "</span></li>" +
    "</ul>" + ex("method:limits") + ex("method:gaps") + "</div>";

  h += '<div class="card"><h3>' + t("العقد كما في الملف", "Nodes as the file has them") + "</h3>" + nodeInventory() + "</div>";
  h += '<div class="card"><h3>' + t("تنزيل البيانات", "Download the data") + "</h3><div class=\"ctl-notes\">" +
    '<button type="button" class="dl" data-csv="lines">' + t("كل الخطوط CSV", "All lines CSV") + "</button>" +
    '<button type="button" class="dl" data-csv="nodes">' + t("كل العقد CSV", "All nodes CSV") + "</button>" +
    '<button type="button" class="dl" data-csv="key">' + t("الأرقام الأساسية CSV", "Key figures CSV") + "</button>" +
    "</div></div>";
  return h;
}

/* ---------------- CSV rows ---------------- */
function csvRows(w) {
  if (w === "lines") {
    return [[t("من", "from"), t("إلى", "to"), t("الجهد", "kv"), t("النوع", "type"), t("عدد الدوائر", "circuits"),
      t("الطول كم", "length_km"), t("كم-دائرة", "circuit_km"), t("محافظات", "governorates"), t("ربط دولي", "interconnection")]].concat(
      LINES.map(function (l) { return [l.from, l.to, l.kv, l.type, l.circuits, l.len.toFixed(2), l.circuitKm.toFixed(2), l.govCross.join(" | "), (l.inter || []).join(" - ")]; }));
  }
  if (w === "nodes") {
    return [[t("العقدة", "name"), t("النوع", "type"), t("المحافظة", "governorate"), t("خطوط", "lines"), t("خط العرض", "lat"), t("خط الطول", "lon"), t("بينيّة", "betweenness")]].concat(
      VLIST.map(function (v) { return [v.name, v.type, v.gov ? govName(v.gov) : "outside", v.deg, v.lat === null ? "" : v.lat.toFixed(5), v.lon === null ? "" : v.lon.toFixed(5), derived().cb[v.name].toFixed(2)]; }));
  }
  if (w === "key") {
    var d = derived(), b5 = TOT.byKv[500];
    return [["figure", "value"],
      ["total_km", TOT.km.toFixed(2)], ["lines", TOT.lines], ["nodes_points", TOT.nodes], ["nodes_unique", TOT.uniq],
      ["kv500_km", b5.km.toFixed(2)], ["kv225_km", TOT.byKv[225].km.toFixed(2)], ["circuit_km", TOT.ckm.toFixed(2)],
      ["bridges", d.bridges.length], ["components", d.comps.length], ["diameter", d.diam], ["articulations", d.art.length],
      ["egypt_area_km2", EGY_AREA.toFixed(0)], ["gov_with_node", d.govWith.length]];
  }
  if (w === "cmp") {
    var rows = cmpData(state.cmpBy);
    return [[t("الفئة", "category"), t("خطوط", "lines"), t("طول كم", "route_km"), t("كم-دائرة", "circuit_km"), t("النسبة", "share_pct")]].concat(
      rows.map(function (r) { return [r.label, r.n, r.km.toFixed(2), r.ckm === null ? "" : r.ckm.toFixed(2), r.share === null ? "" : r.share.toFixed(2)]; }));
  }
  if (w === "govdist") {
    return [[t("المحافظة", "governorate"), t("فيها عقدة", "has_node"), t("أقرب عقدة", "nearest_node"), t("المسافة كم", "distance_km")]].concat(
      GOVS.map(function (g) {
        var c = g.rings.length ? ringCentroid(g.rings[0]) : [0, 0], best = null, bk = null;
        VLIST.forEach(function (v) { if (v.lon === null) return; var k = hav(c, [v.lon, v.lat]); if (bk === null || k < bk) { bk = k; best = v; } });
        var has = VLIST.some(function (v) { return v.gov && v.gov.id === g.id && v.pts.length; });
        return [govName(g), has ? "yes" : "no", best ? best.name : "", bk.toFixed(1)];
      }));
  }
  return [];
}

/* ---------------- shell ---------------- */
function setHash() {
  var h = "#" + state.screen;
  try { history.replaceState(null, "", h); } catch (e) {}
}
function readHash() {
  var h = (location.hash || "").replace(/^#/, "");
  if (!h) return;
  var parts = h.split("/"), s = parts[0];
  if (s === "a" && parts[1]) { state.screen = "analyses"; state.jump = Number(parts[1]); return; }
  for (var i = 0; i < TABS.length; i++) if (TABS[i].id === s) state.screen = s;
}
function renderTabs() {
  var box = el("tabs"); if (!box) return;
  box.innerHTML = TABS.map(function (x) {
    return '<button type="button" role="tab" id="tab-' + x.id + '" data-tab="' + x.id + '" aria-selected="' +
      (state.screen === x.id ? "true" : "false") + '">' + esc(t(x.ar, x.en)) + "</button>";
  }).join("");
}
function renderHead() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = isAr() ? "rtl" : "ltr";
  document.title = t("شبكة نقل الكهرباء المصرية — ESMAP", "Egypt electricity transmission network — ESMAP");
  var ti = el("appTitle"); if (ti) ti.textContent = t("شبكة نقل الكهرباء المصرية", "Egypt electricity transmission network");
  var sub = el("appSub");
  if (sub) sub.textContent = t("ESMAP / البنك الدولي · نسخة يوليو 2017 · لقطة " + META.download_utc.slice(0, 10),
    "ESMAP / World Bank Group · July 2017 version · snapshot " + META.download_utc.slice(0, 10));
  var lbl = el("lblDefault"); if (lbl) lbl.textContent = t("اللغة الافتراضية", "Default language");
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.setAttribute("aria-pressed", b.getAttribute("data-lang") === LANG ? "true" : "false");
  });
  var dl = document.querySelector("[data-deflang]");
  if (dl) dl.value = DEFLANG;
  var pos = el("posbar");
  if (pos) pos.classList.toggle("on", state.screen === "analyses");
}
function renderFoot() {
  var f = el("foot"); if (!f) return;
  f.innerHTML = '<div class="foot-in">' + t(
    "المصدر: ESMAP / البنك الدولي — «شبكة نقل الكهرباء المصرية»، CC BY 4.0. اللقطة: " + META.download_utc.slice(0, 10) +
    ". حدود المحافظات: Natural Earth (ملك عام). البرنامج يعمل بالكامل بدون إنترنت من بيانات مخزّنة داخله، وكل رقم فيه يحمل اسم مؤشره وسنته.",
    "Source: ESMAP / World Bank Group — 'Egypt - Electricity Transmission Network', CC BY 4.0. Snapshot: " + META.download_utc.slice(0, 10) +
    ". Governorate boundaries: Natural Earth (public domain). The app runs fully offline from data stored inside it, and every figure names its indicator and vintage.") + "</div>";
}
function view() {
  if (state.screen === "overview") return viewOverview();
  if (state.screen === "spatial") return viewSpatial();
  if (state.screen === "compare") return viewCompare();
  if (state.screen === "simulate") return viewSimulate();
  if (state.screen === "analyses") return viewAnalyses();
  return viewSources();
}
function render() {
  renderHead();
  renderTabs();
  var v = el("view");
  v.innerHTML = view();
  renderFoot();
  if (state.screen === "analyses") {
    applyAnaFilter();
    var q = el("anaQ");
    if (q) q.addEventListener("input", function () { state.anaQ = q.value; applyAnaFilter(); });
    var pb = el("posTxt");
    if (pb) pb.innerHTML = "<b>" + ANA.length + "</b> " + t("تحليلاً", "analyses");
    if (state.jump) {
      var card = el("a" + state.jump);
      if (card) { card.classList.add("is-target"); setTimeout(function () { card.scrollIntoView({ block: "start" }); }, 30); }
      state.jump = null;
    }
  }
  setHash();
}
function setLang(l) { LANG = l === "en" ? "en" : "ar"; lsSet("egt.lang", LANG); render(); }
function setDefLang(l) { DEFLANG = l === "en" ? "en" : "ar"; lsSet("egt.deflang", DEFLANG); setLang(DEFLANG); }

/* ---------------- events ---------------- */
document.addEventListener("click", function (ev) {
  var b = ev.target.closest ? ev.target.closest("[data-tab],[data-lang],[data-layer],[data-line],[data-node],[data-csv],[data-goto],[data-copy]") : null;
  if (!b) return;
  if (b.hasAttribute("data-tab")) { state.screen = b.getAttribute("data-tab"); render(); window.scrollTo(0, 0); return; }
  if (b.hasAttribute("data-lang")) { setLang(b.getAttribute("data-lang")); return; }
  if (b.hasAttribute("data-layer")) {
    var k = b.getAttribute("data-layer");
    if (k === "labels") state.labels = !state.labels;
    else if (k === "govs") state.govs = !state.govs;
    else state.show[k] = !state.show[k];
    render(); return;
  }
  if (b.hasAttribute("data-line")) { state.pick = { kind: "line", i: Number(b.getAttribute("data-line")) }; render(); return; }
  if (b.hasAttribute("data-node")) { state.pick = { kind: "node", name: b.getAttribute("data-node") }; render(); return; }
  if (b.hasAttribute("data-csv")) {
    var w = b.getAttribute("data-csv");
    csvDownload("egypt-transmission-" + w + "-" + new Date().toISOString().slice(0, 10) + ".csv", csvRows(w));
    toast(t("تم تنزيل الملف", "File downloaded")); return;
  }
  if (b.hasAttribute("data-goto")) {
    var n = b.getAttribute("data-goto"), c2 = el("a" + n);
    if (c2) c2.scrollIntoView({ block: "start" });
    return;
  }
  if (b.hasAttribute("data-copy")) {
    var nn = b.getAttribute("data-copy"), url = location.href.split("#")[0] + "#a" + nn;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast(t("تم نسخ الرابط", "Link copied")); }, function () { toast(url); });
    else toast(url);
    return;
  }
});
document.addEventListener("change", function (ev) {
  var x = ev.target;
  if (x.id === "cmpBy") { state.cmpBy = x.value; render(); return; }
  if (x.id === "cmpMetric") { state.cmpMetric = x.value; render(); return; }
  if (x.id === "simLine") { state.simLine = Number(x.value); render(); return; }
  if (x.id === "simUp") { state.simUp = Number(x.value); render(); return; }
  if (x.id === "simGov") { state.simGov = x.value; render(); return; }
  if (x.hasAttribute("data-deflang")) { setDefLang(x.value); return; }
});
window.addEventListener("hashchange", function () { readHash(); render(); });

/* ---------------- self-test ---------------- */
function clickEl(node) {
  if (!node) return;
  if (typeof node.click === "function") { node.click(); return; }
  node.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
}
function selfTest() {
  var rep = { errors: [], steps: 0, langs: {}, counts: {} };
  var tabIds = TABS.map(function (x) { return x.id; });
  ["ar", "en"].forEach(function (lg) {
    LANG = lg;
    var r = { screens: {}, analyses: 0, details: 0, charts: 0, tables: 0, svgs: 0 };
    tabIds.forEach(function (id) {
      state.screen = id; render();
      var v = el("view"), txt = v.textContent || "";
      r.screens[id] = { chars: txt.length, charts: v.querySelectorAll("svg.chart").length, maps: v.querySelectorAll("svg.map").length,
        tables: v.querySelectorAll("table").length, expl: v.querySelectorAll("details.explain").length };
      r.charts += v.querySelectorAll("svg.chart").length; r.svgs += v.querySelectorAll("svg").length;
      r.tables += v.querySelectorAll("table").length;
      rep.steps++;
      if (txt.length < 400) rep.errors.push("screen too thin: " + id + "/" + lg);
    });
    state.screen = "analyses"; render();
    ANA.forEach(function (a) {
      var card = el("a" + a.n);
      if (!card) { rep.errors.push("missing analysis card " + a.n); return; }
      var txt = card.textContent || "";
      if (txt.length > 160) r.analyses++; else rep.errors.push("analysis " + a.n + " too thin (" + txt.length + " chars)");
      if (card.querySelector(".formula")) { } else rep.errors.push("analysis " + a.n + " has no formula");
      if (card.querySelector(".concl")) { } else rep.errors.push("analysis " + a.n + " has no conclusion");
      r.details += card.querySelectorAll("details.explain").length;
    });
    /* open every explanation */
    document.querySelectorAll("details.explain").forEach(function (x) { x.open = true; rep.steps++; });
    /* search control */
    var q = el("anaQ"); if (q) { q.value = lg === "ar" ? "جسر" : "bridge"; q.dispatchEvent(new Event("input", { bubbles: true })); rep.steps++; }
    /* compare controls: every combination */
    state.screen = "compare"; render();
    ["kv", "type", "gov", "ntype"].forEach(function (by) {
      (METRICS_BY[by] || ["km"]).forEach(function (m) {
        state.cmpBy = by; state.cmpMetric = m; render();
        var v = el("view");
        if (!v.querySelector("svg.chart")) rep.errors.push("compare has no chart: " + by + "/" + m + "/" + lg);
        rep.steps++;
      });
    });
    state.cmpBy = "kv"; state.cmpMetric = "km";
    /* map layers + clicks */
    state.screen = "spatial"; render();
    ["500", "225", "intl", "labels", "govs"].forEach(function (k) {
      var chip = document.querySelector('[data-layer="' + k + '"]');
      if (chip) { clickEl(chip); rep.steps++; }
      var chip2 = document.querySelector('[data-layer="' + k + '"]');
      if (chip2) { clickEl(chip2); rep.steps++; }
    });
    var lineHit = document.querySelector("[data-line]");
    if (lineHit) { clickEl(lineHit); rep.steps++; }
    if (!document.querySelector(".selcard")) rep.errors.push("line click shows no detail card (" + lg + ")");
    var nodeHit = document.querySelector("[data-node]");
    if (nodeHit) { clickEl(nodeHit); rep.steps++; }
    if (!document.querySelector(".selcard")) rep.errors.push("node click shows no detail card (" + lg + ")");
    state.pick = null;
    /* simulation controls */
    state.screen = "simulate"; render();
    var sl = el("simLine");
    if (sl) { sl.value = sl.options[sl.options.length - 1].value; sl.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    var su = el("simUp");
    if (su) { su.value = su.options[su.options.length - 1].value; su.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    if (!document.querySelector(".formula")) rep.errors.push("upgrade simulation shows no formula (" + lg + ")");
    var sg = el("simGov");
    if (sg) { sg.value = sg.options[1].value; sg.dispatchEvent(new Event("change", { bubbles: true })); rep.steps++; }
    /* sources: every link and table */
    state.screen = "sources"; render();
    rep.steps++;
    rep.langs[lg] = r;
  });
  state.screen = "overview"; render();
  rep.errors = rep.errors.concat(ERRORS);
  rep.counts = { analyses: ANA.length, sections: SECS.length, lines: TOT.lines, nodes: TOT.nodes, govs: GOVS.length };
  var pre = document.createElement("pre");
  pre.id = "selftest";
  pre.textContent = "SELFTEST " + JSON.stringify(rep);
  document.body.appendChild(pre);
  window.__SELFTEST__ = rep;
}

/* ---------------- boot ---------------- */
function boot() {
  var m = /[?&]lang=(ar|en)/.exec(location.search);
  if (m) { LANG = m[1]; lsSet("egt.lang", LANG); }
  var dl = document.querySelector("[data-deflang]");
  if (dl) { dl.value = DEFLANG; dl.addEventListener("change", function () { setDefLang(dl.value); }); }
  readHash();
  render();
  if (/[?&]selftest=1/.test(location.search)) selfTest();
}
boot();
})();
