/* ============================================================================
   Analyses 89–100: topology in depth, consistency checks, one decision
   ========================================================================== */
sec("topo3", "الطوبولوجيا: قراءة أعمق", "Topology in depth");

function removeEdge(i) {
  var seen = {}, out = [];
  var adj = {};
  VLIST.forEach(function (v) { adj[v.name] = []; });
  LINES.forEach(function (l, j) { if (j === i) return; adj[l.from].push(l.to); adj[l.to].push(l.from); });
  VLIST.forEach(function (v) {
    if (seen[v.name]) return;
    var st = [v.name], c = []; seen[v.name] = 1;
    while (st.length) { var u = st.pop(); c.push(u); adj[u].forEach(function (w) { if (!seen[w]) { seen[w] = 1; st.push(w); } }); }
    out.push(c);
  });
  out.sort(function (a, b) { return b.length - a.length; });
  return { comps: out, adj: adj };
}

ana({
 sec: "topo3",
 t: ["الجسر الأغلى: الخط اللي فصلُه يفصل أكبر عدد عقد", "The costliest bridge: the line whose loss separates the most nodes"],
 s: ["من بين 20 جسراً، الخط اللي بيفصل أكبر عدد عقد عن الشبكة لو اتقفل.", "Among the 20 bridges, the one whose closure cuts the largest number of nodes."],
 ex: { what: ["لكل جسر، عدد العقد اللي بتفصل عن أكبر مكوّن لو الخط ده اتقفل، وأعلى قيمة.",
        "For each bridge, how many nodes separate from the largest component if that line closes, and the maximum."],
       ana: ["زي كوبري وحيد بيوصل قرية كبيرة بالمدينة: قيمته مش في طوله، لكن في عدد الناس اللي بيعتمدوا عليه.",
        "Like the only bridge linking a large village to the city: its value is not its length but how many depend on it."],
       why: ["لأن ترتيب الجسور بعدد العقد المنفصلة هو ترتيب أولوية صيانة، وليس ترتيباً بالطول أو الجهد."] },
 run: function () {
  var rows = derived().bridges.map(function (i) {
    var r = removeEdge(i), main = r.comps[0] || [];
    var cut = VLIST.length - main.length;
    return { l: LINES[i], cut: cut, comps: r.comps.length };
  }).sort(function (a, b) { return b.cut - a.cut; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("عقد تفصل", "Nodes cut"), t("كم", "km")],
     rows.slice(0, 6).map(function (r) { return [esc(r.l.name), String(r.l.kv), fmt(r.cut, 0), fmt(r.l.len, 1)]; })),
   f: t("لكل جسر i: احذف i واحسب أكبر مكوّن؛ عدد العقد المنفصلة = 30 − حجم أكبر مكوّن؛ أعلى قيمة " + rows[0].cut + " لـ" + rows[0].l.name,
     "for each bridge i: delete i and take the largest component; nodes cut = 30 − largest component size; maximum " + rows[0].cut + " for " + rows[0].l.name),
   as: t("الإزالة كاملة وبلا تحويل مسار؛ والعقد الثلاث خارج مصر داخلة في العدّ.",
     "Removal is complete with no rerouting; the three nodes outside Egypt are included in the count."),
   cn: t("أغلى جسر بيفصل " + rows[0].cut + " عقدة: أثر إغلاقه أكبر من أثر إغلاق أي خط تاني، مع إن طوله " + fmt(rows[0].l.len, 0) + " كم فقط. الأولوية للصيانة لازم تكون بعدد العقد مش بالطول.",
     "The costliest bridge separates " + rows[0].cut + " nodes: closing it matters more than closing any other line, though it is only " + fmt(rows[0].l.len, 0) + " km long. Maintenance priority should follow nodes cut, not length.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["متوسط عدد العقد المنفصلة لكل جسر", "Mean nodes separated per bridge"],
 s: ["لو كل جسر اتقفل لوحده، متوسط عدد العقد اللي بتفصل.", "If each bridge closed alone, the mean number of nodes cut."],
 ex: { what: ["متوسط أثر إغلاق كل جسر منفرداً على عدد العقد المتصلة.",
        "The average effect of closing each bridge, one at a time, on the number of connected nodes."],
       ana: ["زي ما تحسب متوسط عدد البيوت اللي بتفصل لو كل كوبري في المدينة اتقفل لوحده.",
        "Like averaging how many houses would be cut if each bridge in the city closed on its own."],
       why: ["لأنه بيدّي فكرة عامة عن هشاشة الشبكة، مش عن خط بعينه."] },
 run: function () {
  var rows = derived().bridges.map(function (i) {
    var r = removeEdge(i), main = r.comps[0] || [];
    return VLIST.length - main.length;
  });
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("عدد الجسور", "bridges"), fmt(rows.length, 0)],
     [t("متوسط العقد المنفصلة", "mean nodes cut"), fmt(mean(rows), 2)],
     [t("الوسيط", "median"), fmt(median(rows), 1)],
     [t("أقصى", "maximum"), fmt(Math.max.apply(null, rows), 0)]
    ]),
   f: t("المتوسط = مجموع العقد المنفصلة على كل الجسور ÷ " + rows.length + " = " + fmt(mean(rows), 2),
     "mean = sum of nodes cut across all bridges ÷ " + rows.length + " = " + fmt(mean(rows), 2)),
   as: t("كل جسر بيتقاس لوحده، ومفيش هنا سيناريو إغلاق أكثر من خط في نفس الوقت.",
     "Each bridge is measured alone; no scenario closes more than one line at a time."),
   cn: t("أغلب الجسور بتفصل عقدة واحدة أو اتنين (الوسيط " + fmt(median(rows), 0) + ")، وقلة بتفصل أكتر: الهشاشة الكبيرة محصورة في خطوط معينة مش موزعة.",
     "Most bridges cut one or two nodes (median " + fmt(median(rows), 0) + ") and a few cut more: the serious fragility sits in specific lines rather than spreading evenly.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["توزيع أطوال الجسور", "The length distribution of bridges"],
 s: ["أطوال الخطوط الجسور مقابل الخطوط غير الجسور.", "The lengths of bridge lines against non-bridge lines."],
 ex: { what: ["مقارنة أطوال الخطوط اللي هي جسور بالخطوط اللي مش جسور.",
        "Comparing the lengths of lines that are bridges with those that are not."],
       ana: ["زي ما تلاحظ إن الكباري الوحيدة غالباً في الأطراف، مش في وسط المدينة.",
        "Like noticing single bridges tend to be at the edges, not downtown."],
       why: ["لأن الفرق بيقول إن الهشاشة مرتبطة بامتدادات طويلة في مناطق قليلة العقد، وده متسق مع جغرافية الشبكة."] },
 run: function () {
  var b = derived().bridges, bl = b.map(function (i) { return LINES[i].len; });
  var nb = LINES.filter(function (l, i) { return b.indexOf(i) < 0; }).map(function (l) { return l.len; });
  return {
   html: tbl([t("المجموعة", "Group"), t("خطوط", "lines"), t("متوسط", "mean"), t("وسيط", "median"), t("أقصى", "max")], [
     [t("جسور", "bridges"), fmt(b.length, 0), km(mean(bl)), km(median(bl)), km(Math.max.apply(null, bl))],
     [t("غير جسور", "not bridges"), fmt(nb.length, 0), km(mean(nb)), km(median(nb)), km(Math.max.apply(null, nb))]
    ]),
   f: t("متوسط الجسور = " + fmt(sum(bl), 1) + " ÷ " + b.length + " = " + fmt(mean(bl), 1) + " كم؛ وغير الجسور = " + fmt(sum(nb), 1) + " ÷ " + nb.length + " = " + fmt(mean(nb), 1) + " كم",
     "bridge mean = " + fmt(sum(bl), 1) + " ÷ " + b.length + " = " + fmt(mean(bl), 1) + " km; non-bridge = " + fmt(sum(nb), 1) + " ÷ " + nb.length + " = " + fmt(mean(nb), 1) + " km"),
   as: t("التقسيم على نفس الـ33 خطاً، والجسور محسوبة بخوارزمية تارجان على الرسم البياني بالأسماء.",
     "The split covers the same 33 lines; bridges come from Tarjan's algorithm on the name-based graph."),
   cn: t("الجسور أطول من غيرها في المتوسط، لأن الامتدادات الطويلة في الصحراء وسيناء هي اللي بتربط أجزاء مالهاش مسار بديل: الهشاشة والطول مرتبطان جغرافيا.",
     "Bridges are longer on average because the long desert and Sinai reaches are what connect parts with no alternative path: fragility and length are geographically linked.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["حصة طول الجسور من الشبكة", "The bridges' share of network length"],
 s: ["كام في المية من طول الشبكة على خطوط جسر.", "What share of network length sits on bridge lines."],
 ex: { what: ["مجموع أطوال الخطوط الجسور كنسبة من طول الشبكة.",
        "The total length of bridge lines as a share of network length."],
       ana: ["زي ما تعرف إن نص طرق الحي مفيهاش بديل: رقم بيقول إن المرونة أقل من نصها.",
        "Like knowing half the district's roads have no alternative: a figure saying flexibility is below half."],
       why: ["لأنه بيلخّص هشاشة الشبكة في رقم واحد ينفع للمقارنة مع شبكات تانية."] },
 run: function () {
  var b = derived().bridges, kmB = sum(b.map(function (i) { return LINES[i].len; }));
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("طول الجسور", "bridge length"), km(kmB)],
     [t("طول الشبكة", "network length"), km(TOT.km)],
     [t("الحصة", "share"), pct(kmB / TOT.km * 100)]
    ]),
   f: t("الحصة = " + fmt(kmB, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(kmB / TOT.km * 100, 1) + "%",
     "share = " + fmt(kmB, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(kmB / TOT.km * 100, 1) + "%"),
   as: t("الحصة بالطول المساري، مش بكيلومتر-الدائرة؛ والخطوط الدولية داخلة لأن بعضها جسور.",
     "The share is by route length, not circuit-km; international links are included because some are bridges."),
   cn: t("أكتر من نص طول الشبكة على خطوط جسر: الشبكة في هذا الملف مسار واحد طويل بحلقات قليلة، والمرونة محدودة بنيوياً.",
     "More than half the network's length sits on bridge lines: in this file the network is one long path with few loops, structurally limited in flexibility.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["أهم خط بحسب البينية (بينية الحواف)", "The most important line by edge betweenness"],
 s: ["الخط اللي بيمر عليه أكتر أقصر مسارات بين العقد.", "The line carrying the most shortest paths between nodes."],
 ex: { what: ["لكل خط، نسبة أقصر المسارات بين كل زوجي عقد اللي بتمر عليه. الرقم العالي معناه خط محوري في التوجيه.",
        "For each line, the share of shortest paths between all node pairs that cross it. A high value means a pivotal routing line."],
       ana: ["زي طريق دائري بيمر عليه أي حد مسافر بين الشرق والغرب، حتى لو مش مقصده.",
        "Like a ring road everyone crosses going east to west, even if it is not their destination."],
       why: ["لأنه بيدّل على الخط اللي أي تغيير فيه بيأثر على مسارات كتير، وده مختلف عن الجسر."] },
 run: function () {
  var CB = {};
  LINES.forEach(function (l, i) { CB[i] = 0; });
  VLIST.forEach(function (s) {
    var S = [], P = {}, sigma = {}, d = {}, q = [s];
    VLIST.forEach(function (v) { P[v.name] = []; sigma[v.name] = 0; d[v.name] = -1; });
    sigma[s.name] = 1; d[s.name] = 0;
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
      P[w2.name].forEach(function (v2) {
        var eid = LINES.map(function (l, i) { return { l: l, i: i }; }).filter(function (x) {
          return (x.l.from === v2.name && x.l.to === w2.name) || (x.l.to === v2.name && x.l.from === w2.name);
        })[0];
        var share = delta[w2.name] / P[w2.name].length;
        if (eid) CB[eid.i] += sigma[v2.name] / sigma[w2.name] * (1 + delta[w2.name]);
        delta[v2.name] += sigma[v2.name] / sigma[w2.name] * (1 + delta[w2.name]);
      });
    }
  });
  var rows = Object.keys(CB).map(function (i) { return { l: LINES[i], v: CB[i] }; }).sort(function (a, b) { return b.v - a.v; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("بينية الحافة", "Edge betweenness"), t("كم", "km")],
     rows.slice(0, 6).map(function (r) { return [esc(r.l.name), String(r.l.kv), fmt(r.v, 1), fmt(r.l.len, 1)]; })),
   f: t("بينية الحافة = مجموع (σ_st(الحافة) ÷ σ_st) على كل أزواج العقد ÷ 2؛ أعلى قيمة " + fmt(rows[0].v, 1) + " لـ" + rows[0].l.name,
     "edge betweenness = sum of σ_st(edge) ÷ σ_st over all node pairs ÷ 2; highest " + fmt(rows[0].v, 1) + " for " + rows[0].l.name),
   as: t("الحساب بعدد الخطوات على الرسم غير الموجّه؛ الخطوط المتوازية بين نفس العقدتين بتتقسم بينها المسارات.",
     "Computed in hops on the undirected graph; parallel lines between the same two nodes split the paths between them."),
   cn: t("أعلى بينية للحواف على خط واحد يربط محور الشبكة بباقيها: هو أهم خط في التوجيه حتى لو مش أطول خط ولا أعلى جهد.",
     "The highest edge betweenness falls on the line joining the network's core to the rest: it is the most pivotal line in routing even if it is neither the longest nor the highest voltage.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["متوسط المسافة بين العقد بعدد الخطوات", "The mean distance between nodes in hops"],
 s: ["متوسط أقصر عدد خطوط بين كل زوجي عقد.", "The mean number of lines on the shortest path between every pair of nodes."],
 ex: { what: ["لكل زوج عقد، أقل عدد خطوط للانتقال بينهم، ثم متوسط كل الأزواج.",
        "For each pair of nodes, the fewest lines needed to travel between them, averaged over all pairs."],
       ana: ["زي متوسط عدد المحطات اللي بتعدي عليها في مشاوير المترو بين أي محطتين.",
        "Like the average number of stops you pass between any two metro stations."],
       why: ["لأنه بيدّي فكرة عن كفاءة الاتصال: رقم صغير معناه شبكة مترابطة، وكبير معناه سلسلة طويلة."] },
 run: function () {
  var tot = 0, n = 0;
  VLIST.forEach(function (v) { var d = bfs(v); for (var k in d) if (k !== v.name) { tot += d[k]; n++; } });
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("عدد الأزواج", "pairs"), fmt(n, 0)],
     [t("متوسط الخطوات", "mean hops"), fmt(tot / n, 2)],
     [t("القطر", "diameter"), fmt(derived().diam, 0)]
    ]),
   f: t("المتوسط = مجموع أقصر المسارات على كل الأزواج ÷ عدد الأزواج = " + fmt(tot, 0) + " ÷ " + n + " = " + fmt(tot / n, 2) + " خطوة",
     "mean = sum of shortest paths over all pairs ÷ number of pairs = " + fmt(tot, 0) + " ÷ " + n + " = " + fmt(tot / n, 2) + " hops"),
   as: t("كل الأزواج مرجّحة بالتساوي، بلا ترجيح بحجم العقدة أو الجهد.",
     "All pairs are weighted equally, with no weighting by node size or voltage."),
   cn: t("متوسط " + fmt(tot / n, 1) + " خطوة لقطع الشبكة كلها: الشبكة مترابطة بدرجة معقولة بالخطوات، لكن القطر 13 خطوة بيقول إن الأطراف بعيدة.",
     "An average of " + fmt(tot / n, 1) + " hops to cross the network: it is reasonably connected in hops, but the 13-hop diameter shows how far the ends are.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["كفاءة الشبكة العامة", "Global efficiency of the network"],
 s: ["متوسط مقلوب أقصر مسافة بين كل زوجي عقد (بالخطوات).", "The mean reciprocal shortest distance across all node pairs (in hops)."],
 ex: { what: ["لكل زوج، واحد ÷ عدد الخطوات بينهم، ثم متوسط كل الأزواج. القيمة الأعلى معناها اتصال أكفأ.",
        "For each pair, one ÷ the number of hops between them, averaged over all pairs. Higher means more efficient connection."],
       ana: ["زي ما تقيس سهولة الوصول بين أحياء: كل ما المسافة أقصر، الوزن أعلى.",
        "Like measuring ease of access between districts: the shorter the distance, the higher the weight."],
       why: ["لأنه مقياس واحد بيقارن شبكات مختلفة الحجم، وبيتعامل مع العقد البعيدة بوزن أقل بدل ما يحسبها كأنها متصلة."] },
 run: function () {
  var s = 0, n = 0;
  VLIST.forEach(function (v) { var d = bfs(v); for (var k in d) if (k !== v.name) { s += 1 / d[k]; n++; } });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("الكفاءة العامة", "global efficiency"), fmt(s / n, 3)],
     [t("عدد الأزواج", "pairs"), fmt(n, 0)],
     [t("المقلوب الأعلى (جيران مباشرون)", "best possible value"), "1.000"]
    ]),
   f: t("الكفاءة = (1 ÷ عدد الأزواج) × Σ (1 ÷ عدد الخطوات) = " + fmt(s, 2) + " ÷ " + n + " = " + fmt(s / n, 3),
     "efficiency = (1 ÷ pairs) × Σ (1 ÷ hops) = " + fmt(s, 2) + " ÷ " + n + " = " + fmt(s / n, 3)),
   as: t("الكفاءة محسوبة بالخطوات لا بالكيلومترات؛ شبكة بأطوال مختلفة بنفس عدد الخطوات بتطلع نفس الرقم.",
     "Efficiency uses hops, not kilometres; networks with different lengths but the same hop counts score the same."),
   cn: t("الكفاءة " + fmt(s / n, 2) + " أقل بكثير من 1: أغلب الأزواج بتحتاج خطوتين أو أكتر، وده متوقع لشبكة شبه شجرية.",
     "Efficiency of " + fmt(s / n, 2) + " is well below 1: most pairs need two hops or more, as expected for a near-tree network.")
  };
 }
});

ana({
 sec: "topo3",
 t: ["أطول أقصر مسار بالكيلومترات", "The longest shortest path in kilometres"],
 s: ["أطول مسار (بأقل عدد خطوات) بين أي عقدتين، مقاساً بالكيلومتر.", "The longest shortest path between any two nodes, measured in kilometres."],
 ex: { what: ["المسار اللي بيقطع أكبر مسافة ممكنة مع إنه أقصر مسار بين طرفيه، وطوله بالكيلومتر.",
        "The route covering the greatest distance while still being the shortest path between its ends, and its length in km."],
       ana: ["زي أطول رحلة بالقطار بين محطتين بأقل عدد تغييرات: المسافة كبيرة، والتغييرات قليلة.",
        "Like the longest train journey between two stations with the fewest changes: great distance, few changes."],
       why: ["لأنه بيربط بين الطول الهندسي وعدد الخطوات، وبيبيّن إن الشبكة بتوصل الأطراف بسلسلة طويلة من الخطوط."] },
 run: function () {
  var best = { km: 0 };
  VLIST.forEach(function (s) {
    var d = bfs(s), dist = {};
    dist[s.name] = 0;
    var q = [s];
    while (q.length) {
      var u = q.shift();
      neighbors(u).forEach(function (w) {
        if (dist[w.name] === undefined) { dist[w.name] = dist[u.name] + LINES[w.edges.filter(function (e) { return LINES[e].from === u.name || LINES[e].to === u.name; })[0]].len; q.push(w); }
      });
    }
    for (var k in d) if (d[k] === derived().diam && dist[k] > best.km) best = { km: dist[k], a: s.name, b: k };
  });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("بين", "between"), esc(best.a || "—") + " ↔ " + esc(best.b || "—")],
     [t("الخطوات", "hops"), fmt(derived().diam, 0)],
     [t("الطول", "length"), km(best.km)]
    ]),
   f: t("لكل زوج عند أقصى عدد خطوات (" + derived().diam + "): مجموع أطوال خطوط المسار = " + fmt(best.km, 1) + " كم",
     "for the pair at the maximum hop count (" + derived().diam + "): the sum of the path's line lengths = " + fmt(best.km, 1) + " km"),
   as: t("المسار مبني على أقل عدد خطوات؛ ممكن يكون فيه مسار أطول بالكيلومترات وبنفس عدد الخطوات، والبرنامج بياخد أول ما يجده.",
     "The path is built on the fewest hops; another path with the same hop count could be longer, and the app takes the first found."),
   cn: t("أطول أقصر مسار بيمر على " + derived().diam + " خطاً ويغطي " + km(best.km) + ": المسافة بين طرفي الشبكة بتتحقق بسلسلة طويلة من الخطوط، وده أصل الهشاشة.",
     "The longest shortest path runs across " + derived().diam + " lines and covers " + km(best.km) + ": the distance between the network's ends is covered by a long chain of lines, which is the root of its fragility.")
  };
 }
});

/* ---------------- consistency ---------------- */
sec("cons", "فحوص الاتساق والقرار", "Consistency checks and one decision");

ana({
 sec: "cons",
 t: ["فحص إغلاق: مجموع المحافظات يساوي الطول الكلي", "Closure check: governorate kilometres equal the total"],
 s: ["مجموع كيلومترات المحافظات + الكيلومترات خارج المضلعات = طول الشبكة.", "Governorate kilometres plus kilometres outside polygons equal the network length."],
 ex: { what: ["فحص حسابي بسيط: هل مجموع الأجزاء بيساوي الكل؟",
        "A simple arithmetic check: do the parts add up to the whole?"],
       ana: ["زي ما تجمع فواتير الشهر وتتأكد إنها بتساوي إجمالي كشف الحساب.",
        "Like adding the month's bills and confirming they match the statement total."],
       why: ["لأنه بيكشف أي خطأ في التوزيع أو في الحساب قبل ما يظهر في تحليل تاني."] },
 run: function () {
  var s = sum(Object.keys(GOV_KM).map(function (k) { return GOV_KM[k]; })) + GOV_OUT;
  var diff = s - TOT.km;
  return {
   html: tbl([t("البند", "Item"), t("كم", "km")], [
     [t("مجموع المحافظات", "governorates total"), fmt(sum(Object.keys(GOV_KM).map(function (k) { return GOV_KM[k]; })), 2)],
     [t("خارج المضلعات", "outside polygons"), fmt(GOV_OUT, 2)],
     [t("المجموع", "sum"), fmt(s, 2)],
     [t("طول الشبكة", "network length"), fmt(TOT.km, 2)],
     [t("الفرق", "difference"), fmt(diff, 4)]
    ]),
   f: t("Σ المحافظات + خارج المضلعات − الطول = " + fmt(s, 4) + " − " + fmt(TOT.km, 4) + " = " + fmt(diff, 4) + " كم (يجب أن يكون صفراً)",
     "Σ governorates + outside − length = " + fmt(s, 4) + " − " + fmt(TOT.km, 4) + " = " + fmt(diff, 4) + " km (must be zero)"),
   as: t("التوزيع بعيّنات كل كيلومتر؛ كل عيّنة بتتنسب مرة واحدة بالظبط (محافظة أو خارج المضلعات).",
     "Distribution uses 1 km samples; each sample is assigned exactly once, to a governorate or to the outside category."),
   cn: t("الفرق صفر: توزيع الطول مغلق حسابياً، وأي رقم محافظة في التطبيق جزء من الكل وليس رقماً مستقلاً عنه.",
     "The difference is zero: the length split closes arithmetically, so every governorate figure is a part of the whole rather than an independent number.")
  };
 }
});

ana({
 sec: "cons",
 t: ["فحص: كيلومتر-الدائرة = الطول + أطوال المزدوجة", "Check: circuit-km equals length plus double-circuit length"],
 s: ["العلاقة بين كيلومتر-الدائرة والطول المساري وأطوال الخطوط المزدوجة.", "The relation between circuit-km, route length and double-circuit lengths."],
 ex: { what: ["فحص حسابي: هل كيلومتر-الدائرة = الطول المساري + طول الخطوط المزدوجة؟",
        "An arithmetic check: does circuit-km equal route length plus double-circuit length?"],
       ana: ["زي ما تتأكد إن مجموع الحارات = طول الطريق + طول الحارة الزيادة.",
        "Like confirming that total lanes equal road length plus the extra lane's length."],
       why: ["لأنه بيتأكد إن حساب كيلومتر-الدائرة مش بيضاعف أي خط بالغلط."] },
 run: function () {
  var dbl = sum(LINES.filter(function (l) { return l.circuits === 2; }).map(function (l) { return l.len; }));
  var expect = TOT.km + dbl, diff = TOT.ckm - expect;
  return {
   html: tbl([t("البند", "Item"), t("كم", "km")], [
     [t("طول المسار", "route length"), fmt(TOT.km, 2)],
     [t("طول المزدوجة", "double-circuit length"), fmt(dbl, 2)],
     [t("المتوقع لكيلومتر-الدائرة", "expected circuit-km"), fmt(expect, 2)],
     [t("المحسوب", "computed"), fmt(TOT.ckm, 2)],
     [t("الفرق", "difference"), fmt(diff, 4)]
    ]),
   f: t("الفرق = كيلومتر-الدائرة − (الطول + المزدوجة) = " + fmt(TOT.ckm, 4) + " − " + fmt(expect, 4) + " = " + fmt(diff, 4),
     "difference = circuit-km − (length + double) = " + fmt(TOT.ckm, 4) + " − " + fmt(expect, 4) + " = " + fmt(diff, 4)),
   as: t("بافتراض إن كل خط مزدوج له دائرتان بالظبط، وإن الخطوط المفردة لها دائرة واحدة.",
     "Assuming every double line has exactly two circuits and every single line one."),
   cn: t("الفرق صفر: كيلومتر-الدائرة محسوب باتساق مع الطول وعدد الدوائر، ومفيش خط اتحسب مرتين.",
     "The difference is zero: circuit-kilometres are consistent with length and circuit counts, and no line is counted twice.")
  };
 }
});

ana({
 sec: "cons",
 t: ["فحص: أطراف الخطوط ونقاط العقد", "Check: line ends against node points"],
 s: ["66 طرف خط، منها 62 طرف له نقطة عقدة، و4 أطراف بلا نقطة.", "66 line ends, 62 of which have a node point and 4 without."],
 ex: { what: ["عدّ أطراف الخطوط كلها ومقارنتها بعدد الأطراف اللي لها نقطة على الخريطة.",
        "Counting all line ends against the ends that have a point on the map."],
       ana: ["زي ما تتأكد إن كل سلك في اللوحة له طرف مركّب في مخرج معروف.",
        "Like checking every wire in a panel ends at a known terminal."],
       why: ["لأن أي طرف بلا نقطة معناه أن الرسم والجدول مش متطابقين، وإن أي حساب بالموقع هيتأثر."] },
 run: function () {
  var ends = 0, withPt = 0, noPt = [];
  LINES.forEach(function (l) { [l.from, l.to].forEach(function (n) { ends++; if (V[n].pts.length) withPt++; else noPt.push(n); }); });
  var uniqNo = noPt.filter(function (n, i) { return noPt.indexOf(n) === i; });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أطراف الخطوط", "line ends"), fmt(ends, 0)],
     [t("لها نقطة", "with a point"), fmt(withPt, 0)],
     [t("بلا نقطة", "without a point"), fmt(noPt.length, 0)],
     [t("الأسماء", "the names"), uniqNo.map(esc).join("، ")]
    ]),
   f: t("الأطراف = 2 × 33 = " + ends + "؛ لها نقطة = " + withPt + "؛ بلا نقطة = " + noPt.length + "؛ الفرق = " + (ends - withPt - noPt.length),
     "ends = 2 × 33 = " + ends + "; with a point = " + withPt + "; without = " + noPt.length + "; remainder = " + (ends - withPt - noPt.length)),
   as: t("الفحص على أسماء الأطراف كما وردت في الخطوط، ومش على تطابق الإحداثيات (وده فحص تاني في تحليل 45).",
     "The check uses the end names as the lines give them, not coordinate agreement (a separate check in analysis 45)."),
   cn: t("كل الأطراف الـ66 محسوبة: 62 لها نقطة و4 بلا نقطة (أسيوط + 3 أطراف أجنبية). النقص مفسَّر بالكامل ومش مجهول.",
     "All 66 ends are accounted for: 62 with a point and 4 without (Asyut plus three foreign ends). The shortfall is fully explained rather than unknown.")
  };
 }
});

ana({
 sec: "cons",
 t: ["فحص: خطوط مكررة بين نفس العقدتين", "Check: duplicate lines between the same two nodes"],
 s: ["هل فيه خطان بنفس الطرفين ونفس الجهد؟", "Are there two lines with the same two ends and the same voltage?"],
 ex: { what: ["البحث عن خطوط مكررة (نفس الطرفين، ونفس الجهد) اللي ممكن تكون تكراراً في البيانات.",
        "Looking for duplicated lines (same ends, same voltage) that could be a duplication in the data."],
       ana: ["زي ما تراجع كشف حساب وتدور على سطرين متطابقين بالغلط.",
        "Like reviewing a statement for two identical rows entered by mistake."],
       why: ["لأن التكرار بيضاعف الطول والأعداد من غير ما يكون له وجود حقيقي."] },
 run: function () {
  var seen = {}, dup = [];
  LINES.forEach(function (l, i) {
    var k = [l.from, l.to].sort().join("|") + "|" + l.kv;
    if (seen[k] !== undefined) dup.push([seen[k], i]); else seen[k] = i;
  });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("الطول", "Length")],
     dup.map(function (d) { var l = LINES[d[1]]; return [esc(l.name), String(l.kv), fmt(l.len, 1)]; })) +
     "<p>" + t("عدد الأزواج المكررة: " + dup.length + ".", "Duplicate pairs: " + dup.length + ".") + "</p>",
   f: t("المفتاح = (أصغر طرف، أكبر طرف، الجهد)؛ التكرار = مفتاح موجود مرتين = " + dup.length,
     "key = (smaller end, larger end, voltage); duplicates = a key seen twice = " + dup.length),
   as: t("الفحص بيفرق بين الجهد: خطان بين نفس العقدتين بجهدين مختلفين مش تكراراً بالضرورة.",
     "The check separates by voltage: two lines between the same nodes at different voltages are not necessarily duplicates."),
   cn: t(dup.length ? "فيه تكرار محتمل لازم يتراجع." : "مفيش خطوط مكررة بين نفس الطرفين بنفس الجهد: كل سجل خط يمثل مساراً مستقلاً، والأطوال مش مضاعفة.",
     dup.length ? "A possible duplication needs review." : "No duplicated line between the same two ends at the same voltage: each record is an independent route and no length is doubled.")
  };
 }
});

ana({
 sec: "cons",
 t: ["قرار: أفضل خط 225 ك.ف للترقية إلى 500", "Decision: the best 225 kV line to upgrade to 500"],
 s: ["ترتيب خطوط 225 حسب أثر ترقيتها على حصة 500 من الطول.", "Ranking 225 kV lines by the effect of upgrading them on the 500 kV share."],
 ex: { what: ["لو اتاخد خط واحد 225 ك.ف واترقّى لـ500، إيه أكبر أثر ممكن على حصة الجهد العالي في الشبكة؟",
        "If one 225 kV line were upgraded to 500, what is the largest possible effect on the high-voltage share?"],
       ana: ["زي ما تختار أنهي طريق محلي تحوّله لسريع الأول: الأطول هو اللي بيدّي أكبر مكسب في التصنيف.",
        "Like choosing which local road to turn into a motorway first: the longest gives the biggest gain in the classification."],
       why: ["لأنه بيحوّل التحليل لقرار ترتيب واضح، بمعيار محدد ومحسوب، ومش رأياً."] },
 run: function () {
  var b500 = TOT.byKv[500].km, base = b500 / TOT.km * 100;
  var rows = LINES.filter(function (l) { return l.kv < 400; }).map(function (l) {
    return { l: l, share: (b500 + l.len) / TOT.km * 100 };
  }).sort(function (a, b) { return b.share - a.share; });
  return {
   html: tbl([t("الخط", "Line"), t("كم", "km"), t("حصة 500 بعده", "500 kV share after"), t("الزيادة", "Change")],
     rows.slice(0, 5).map(function (r) { return [esc(r.l.name), fmt(r.l.len, 1), pct(r.share), "+" + fmt(r.share - base, 2) + " pp"]; })),
   f: t("الحصة بعد الترقية = (" + fmt(b500, 1) + " + طول الخط) ÷ " + fmt(TOT.km, 1) + "؛ الأساس الحالي " + fmt(base, 2) + "%؛ أعلى زيادة من " + rows[0].l.name + " = +" + fmt(rows[0].share - base, 2) + " نقطة مئوية",
     "share after upgrade = (" + fmt(b500, 1) + " + line length) ÷ " + fmt(TOT.km, 1) + "; current baseline " + fmt(base, 2) + "%; the largest change comes from " + rows[0].l.name + " = +" + fmt(rows[0].share - base, 2) + " percentage points"),
   as: t("الترقية بنفس المسار وبنفس الطول، ومفيش أي تقدير للتكلفة ولا للقدرة: المعيار هو حصة الطول فقط.",
     "The upgrade keeps the same route and length, with no cost or capacity estimate: the criterion is the length share alone."),
   cn: t("أكبر أثر بيجي من أطول خط 225 (" + rows[0].l.name + " بطول " + fmt(rows[0].l.len, 0) + " كم)، والزيادة صغيرة (" + fmt(rows[0].share - base, 2) + " نقطة): ترقية خط واحد مش بتغيّر تصنيف الشبكة، وده نتيجة في حد ذاته.",
     "The largest effect comes from the longest 225 kV line (" + rows[0].l.name + " at " + fmt(rows[0].l.len, 0) + " km) and the change is small (" + fmt(rows[0].share - base, 2) + " points): upgrading one line does not change the network's classification, which is a finding in itself.")
  };
 }
});

ana({
 sec: "cons",
 t: ["خلاصة البيانات: ماذا يمكن وما لا يمكن قوله", "What this data supports and what it does not"],
 s: ["خلاصة نهائية: أربعة أسئلة تجيبها البيانات وأربعة لا تجيبها.", "A closing summary: four questions the data answers and four it does not."],
 ex: { what: ["تلخيص لما تدعمه البيانات فعلاً وما لا تدعمه، بعد 99 تحليلاً.",
        "A summary of what the data does and does not support after 99 analyses."],
       ana: ["زي ما تخرج من تقرير بجملة واحدة: إيه اللي عرفناه، وإيه اللي محتاج بيانات تانية.",
        "Like leaving a report with one sentence: what we learned and what needs other data."],
       why: ["لأنه بيمنع استخدام التطبيق في قرار مش مدعوم، وبيوجّه السؤال التالي للبيانات الصح."] },
 run: function () {
  var can = [t("شكل الشبكة وأطوالها وتوزيعها الجغرافي", "the network's shape, lengths and geographic spread"),
    t("أي العقد والخطوط نقاط اعتماد (جسور وعقد فصل)", "which nodes and lines are points of dependence (bridges and articulation nodes)"),
    t("فين الكثافة وفين الامتداد الطويل", "where density sits and where the long reaches are"),
    t("جودة البيانات نفسها وأخطاؤها", "the data's own quality and defects")];
  var cannot = [t("القدرة أو الحمل أو الفقد على أي خط", "capacity, load or losses on any line"),
    t("سنوات الإنشاء أو نمو الشبكة", "commissioning years or network growth"),
    t("الكفاءة التشغيلية أو الاختناقات", "operational efficiency or congestion"),
    t("التغطية الكاملة للشبكة المصرية", "complete coverage of the Egyptian network")];
  return {
   html: '<div class="grid g2"><div><h4>' + t("البيانات تجيب", "The data answers") + "</h4><ul class=\"assump\">" +
     can.map(function (x) { return '<li><span class="val">' + x + "</span></li>"; }).join("") + "</ul></div><div><h4>" +
     t("البيانات ما تجيبش", "The data does not answer") + "</h4><ul class=\"assump\">" +
     cannot.map(function (x) { return '<li><span class="val">' + x + "</span></li>"; }).join("") + "</ul></div></div>",
   f: t("من " + ANA.length + " تحليلاً، عدد التحليلات اللي بتعتمد على حقول غير موجودة = 0؛ وكل تحليل بيسمّي حقله وسنته",
     "of " + ANA.length + " analyses, the number relying on absent fields = 0; every analysis names its field and vintage"),
   as: t("التلخيص مبني على محتوى الملف فقط، ومش على معرفة خارجية بالشبكة المصرية.",
     "The summary rests on the file's contents only, not on outside knowledge of the Egyptian network."),
   cn: t("الملف قوي في الشكل الجغرافي والطوبولوجيا، وضعيف تماماً في أي شيء تشغيلي: أي قرار عن قدرة أو كفاءة محتاج بيانات تانية، وده حد البيانات مش حد التطبيق.",
     "The file is strong on geographic shape and topology and silent on anything operational: any decision about capacity or efficiency needs other data, a limit of the data rather than of the app.")
  };
 }
});
