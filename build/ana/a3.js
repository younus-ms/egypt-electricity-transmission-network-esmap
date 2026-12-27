/* ============================================================================
   Analyses 28–37: network topology
   ========================================================================== */
sec("topo", "الطوبولوجيا: الشبكة كرسم بياني", "Topology: the network as a graph");

ana({
 sec: "topo",
 t: ["توزيع درجات العقد", "The distribution of node degrees"],
 s: ["أعلى درجة 5 (Cairo وObour)، وأغلب العقد درجتها 1 أو 2.", "The highest degree is 5 (Cairo and Obour), and most nodes have degree 1 or 2."],
 ex: { what: ["درجة العقدة = عدد الخطوط المتصلة بها. التوزيع بيقول هل الشبكة فيها محاور كبيرة ولا كلها وصلات صغيرة.",
        "A node's degree is how many lines connect to it. The distribution says whether the network has big hubs or only small connections."],
       ana: ["زي مطار فيه 5 خطوط جوية مقابل مطار صغير فيه خط واحد: الدرجة بتقول حجم الدور.",
        "Like an airport with five routes against a small one with a single route: degree says how big the role is."],
       why: ["لأن العقدة عالية الدرجة هي اللي لو اتأثرت بتأثر على خطوط كتير في نفس الوقت.",
        "Because a high-degree node, if affected, affects many lines at once."] },
 run: function () {
  var dist = {};
  VLIST.forEach(function (v) { dist[v.deg] = (dist[v.deg] || 0) + 1; });
  var rows = Object.keys(dist).sort(function (a, b) { return a - b; }).map(function (k) { return [String(k), fmt(dist[k], 0), pct(dist[k] / VLIST.length * 100)]; });
  var top = VLIST.slice().sort(function (a, b) { return b.deg - a.deg; }).slice(0, 5);
  return {
   html: tbl([t("الدرجة", "Degree"), t("عدد العقد", "nodes"), t("الحصة", "share")], rows) +
     "<p>" + t("أعلى خمس عقد: " + top.map(function (v) { return esc(v.name) + " (" + v.deg + ")"; }).join("، ") + ".",
       "Top five nodes: " + top.map(function (v) { return esc(v.name) + " (" + v.deg + ")"; }).join(", ") + ".") + "</p>",
   f: t("الدرجة = عدد الخطوط المتصلة؛ متوسط الدرجة = 2 × 33 ÷ " + VLIST.length + " = " + fmt(2 * 33 / VLIST.length, 2),
     "degree = number of attached lines; mean degree = 2 × 33 ÷ " + VLIST.length + " = " + fmt(2 * 33 / VLIST.length, 2)),
   as: t("الدرجة محسوبة بالأسماء: خطان بين نفس الاسمين يُحسبان خطين. مفيش هنا أي ترجيح بالجهد أو بالقدرة.",
     "Degree is counted by name: two lines between the same pair count as two. Nothing is weighted by voltage or capacity."),
   cn: t("الشبكة عندها محوران واضحان (القاهرة والع بور) وذيل طويل من عقد بدرجة 1: شكل شجرة أكتر منه شبكة متشابكة.",
     "The network has two clear hubs (Cairo and Obour) and a long tail of degree-1 nodes: it looks more like a tree than a meshed grid.")
  };
 }
});

ana({
 sec: "topo",
 t: ["كثافة الشبكة", "Network density"],
 s: ["عدد الخطوط الموجود فعلاً مقسوماً على أقصى عدد ممكن بين نفس العقد.", "The number of lines present divided by the maximum possible among the same nodes."],
 ex: { what: ["لو كل عقدة كانت متصلة بكل عقدة تانية، كام خط كان هيبقى فيه؟ والشبكة الحالية فيها كام من الاحتمال ده؟",
        "If every node were connected to every other, how many lines would exist? And how many of those does the network actually have?"],
       ana: ["زي حفلة فيها 30 واحد: لو كل واحد سلّم على كل واحد، يبقى فيه 435 سلام؛ لو حصل 33 سلام بس، الحفلة مش متشابكة.",
        "Like a party of 30 people: if everyone greeted everyone there would be 435 greetings; with only 33, the party is not well connected."],
       why: ["لأن الكثافة المنخفضة معناها أن أي خط واحد مهم أكتر، وأن مسارات بديلة قليلة.",
        "Because low density means each single line matters more and alternative paths are few."] },
 run: function () {
  var n = VLIST.length, e = TOT.lines, dens = 2 * e / (n * (n - 1));
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("العقد (أسماء)", "nodes (names)"), fmt(n, 0)],
     [t("الخطوط", "lines"), fmt(e, 0)],
     [t("أقصى عدد خطوط ممكن", "maximum possible lines"), fmt(n * (n - 1) / 2, 0)],
     [t("الكثافة", "density"), fmt(dens, 3)]
    ]),
   f: t("الكثافة = 2 × " + e + " ÷ (" + n + " × " + (n - 1) + ") = " + fmt(dens, 4),
     "density = 2 × " + e + " ÷ (" + n + " × " + (n - 1) + ") = " + fmt(dens, 4)),
   as: t("الحساب على 30 اسماً، منها 3 عقد خارج مصر (طبرق، تبوك، العقبة) وعقدة بلا نقطة (أسيوط).",
     "Computed over the 30 names, including 3 nodes outside Egypt (Tobruk, Tabuk, Aqaba) and one without a point (Asyut)."),
   cn: t("الكثافة منخفضة جداً، وده طبيعي لشبكة نقل: خطوط النقل بتُبنى كمسارات محددة مش كشبكة كاملة بين كل العقد.",
     "Density is very low, which is normal for a transmission network: lines are built as specific corridors, not as a complete graph between all nodes.")
  };
 }
});

ana({
 sec: "topo",
 t: ["هل الشبكة متصلة؟ عدد المكونات", "Is the network connected? The component count"],
 s: ["كل الأسماء الـ30 في مكوّن واحد: مفيش عقدة معزولة في الملف.", "All 30 names sit in one component: no isolated node in the file."],
 ex: { what: ["المكوّن = مجموعة عقد بيوصل بينها خطوط، ومفيش خط بينها وبين أي عقدة برّاها.",
        "A component is a set of nodes joined by lines with no line leaving the set."],
       ana: ["زي جزر: لو فيه كوبري بين جزيرتين يبقوا جزيرة واحدة في الحساب.",
        "Like islands: a bridge between two makes them one island for counting."],
       why: ["لأن الاتصال الكامل معناه أن أي عقدة تقدر توصل لأي عقدة تانية عبر خطوط، وده أساس أي تحليل اعتماد.",
        "Because full connectivity means any node can reach any other through lines, the basis of any dependency analysis."] },
 run: function () {
  var comps = derived().comps;
  return {
   html: tbl([t("المكوّن", "Component"), t("عدد العقد", "nodes"), t("أمثلة", "examples")],
     comps.map(function (c, i) { return [String(i + 1), fmt(c.length, 0), c.slice(0, 5).map(function (v) { return esc(v.name); }).join("، ")]; })),
   f: t("عدد المكونات = " + comps.length + "؛ وأكبر مكوّن فيه " + comps[0].length + " من " + VLIST.length + " اسماً",
     "components = " + comps.length + "; the largest holds " + comps[0].length + " of " + VLIST.length + " names"),
   as: t("الاتصال هنا بالاسم كما ورد في الخطوط، بلا أي اعتبار للجهد أو للاتجاه.",
     "Connectivity is by the names the lines use, with no regard for voltage or direction."),
   cn: t("الشبكة في الملف متصلة بالكامل، فمفيش هنا عقدة معزولة — وده مختلف عن الشبكة الحقيقية اللي ممكن يكون فيها أجزاء منفصلة تشغيلياً.",
     "The network in the file is fully connected, so there is no isolated node — unlike the real network, which can have operationally separate parts.")
  };
 }
});

ana({
 sec: "topo",
 t: ["عدد الحلقات المستقلة في الشبكة", "The number of independent loops"],
 s: ["E − V + C = 33 − 30 + 1 = 4 حلقات مستقلة.", "E − V + C = 33 − 30 + 1 = 4 independent loops."],
 ex: { what: ["عدد الحلقات المستقلة = عدد المسارات البديلة الحقيقية في الشبكة، محسوباً بالعلاقة بين عدد الخطوط والعقد والمكونات.",
        "The number of independent loops equals the number of real alternative paths, computed from lines, nodes and components."],
       ana: ["زي ما تعرف إن عندك 4 طرق بديلة في حي: لو طريق اتقفل، فيه لفة تانية توصلك.",
        "Like knowing you have four alternative routes in a district: if one closes, another loop gets you there."],
       why: ["لأنه الرقم اللي بيقول هل الشبكة عندها مرونة حقيقية ولا هي مسار واحد طويل بحلقات قليلة.",
        "Because it says whether the network has real flexibility or is one long path with few loops."] },
 run: function () {
  var C = derived().comps.length, Vn = VLIST.length, E = TOT.lines;
  var cyc = E - Vn + C;
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("خطوط E", "edges E"), fmt(E, 0)], [t("عقد V", "nodes V"), fmt(Vn, 0)],
     [t("مكونات C", "components C"), fmt(C, 0)], [t("حلقات مستقلة", "independent loops"), fmt(cyc, 0)]
    ]),
   f: t("E − V + C = " + E + " − " + Vn + " + " + C + " = " + cyc,
     "E − V + C = " + E + " − " + Vn + " + " + C + " = " + cyc),
   as: t("الحساب على الرسم البياني بالأسماء؛ الخطوط المتوازية بين نفس العقدتين تُحسب حلقة واحدة.",
     "Computed on the name-based graph; parallel lines between the same two nodes count as one loop."),
   cn: t("أربع حلقات فقط في 33 خطاً: الشبكة شبه شجرية، فأي خط جسر بيقطع الاتصال فعلاً.",
     "Only four loops across 33 lines: the network is nearly tree-like, so any bridge line genuinely cuts connectivity.")
  };
 }
});

ana({
 sec: "topo",
 t: ["الجسور: خطوط لو اتقفلت يفصل جزء من الشبكة", "Bridges: lines whose loss disconnects part of the network"],
 s: ["20 خطاً من 33 جسر — أي 60.6% من الشبكة.", "20 of the 33 lines are bridges — 60.6% of the network."],
 ex: { what: ["الجسر = خط لو اتشال، عدد المكونات المتصلة يزيد، أي جزء من الشبكة يبقى منفصل.",
        "A bridge is a line whose removal increases the number of components, i.e. part of the network separates."],
       ana: ["زي كوبري وحيد على نهر: لو اتقفل، الضفة التانية معزولة تماماً مهما كان فيها طرق.",
        "Like a single bridge over a river: close it and the far bank is cut off however many roads it has."],
       why: ["لأن نسبة الجسور العالية معناها أن الاعتماد على خط واحد عالي، وإن «متصلة» مش معناها «مأمّنة».",
        "Because a high bridge share means high dependence on single lines, and 'connected' does not mean 'secure'."] },
 run: function () {
  var br = derived().bridges;
  var rows = br.map(function (i) { var l = LINES[i]; return [esc(l.name), String(l.kv), fmt(l.len, 1), l.inter ? t("نعم", "yes") : t("لا", "no")]; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("كم", "km"), t("دولي", "international")], rows),
   f: t("عدد الجسور = " + br.length + " من 33 = " + fmt(br.length / 33 * 100, 1) + "%. الجسر يُكتشف بخوارزمية تارجان: خط (u,v) جسر إذا low[v] > tin[u]",
     "bridges = " + br.length + " of 33 = " + fmt(br.length / 33 * 100, 1) + "%. A bridge is found by Tarjan's algorithm: edge (u,v) is a bridge when low[v] > tin[u]"),
   as: t("التحليل طوبولوجي بحت: بيفترض إن الخط إما شغال أو مقفول، وإن مفيش تحويل مسار عبر شبكة التوزيع أو عبر جهد أقل.",
     "A purely topological analysis: it assumes a line is either in service or out, with no rerouting through the distribution network or a lower voltage."),
   cn: t("أغلب الشبكة جسور، فأي خط طويل في الصحراء أو على الحدود هو نقطة اعتماد وحيدة للجزء اللي بعده.",
     "Most of the network is bridges, so any long desert or border line is the single point of dependence for what lies beyond it.")
  };
 }
});

ana({
 sec: "topo",
 t: ["عقد الفصل: عقد لو اتشالت تفصل الشبكة", "Articulation nodes: nodes whose removal disconnects the network"],
 s: ["العقد اللي كل الخطوط بتمر منها للجزء اللي بعدها.", "The nodes through which every line to the next part passes."],
 ex: { what: ["عقدة الفصل = عقدة لو اتشالت (مع كل خطوطها)، الشبكة بتتقسم لأجزاء مش متصلة.",
        "An articulation node is one whose removal, with all its lines, splits the network into disconnected parts."],
       ana: ["زي محول واحد في مبنى: لو اتقفل، الأدوار اللي بعده مالهاش كهرباء مهما كان فيها مقابس.",
        "Like one transformer in a building: switch it off and the floors beyond have no power whatever sockets they have."],
       why: ["لأنها بتحدد العقد اللي صيانتها أو خروجها من الخدمة بيأثر على أكتر من منطقة، وبتوريك هيكل الاعتماد."] },
 run: function () {
  var art = derived().art.slice().sort();
  var rows = art.map(function (n) {
    var v = V[n];
    var comps = (function () {
      var seen = {}, c = 0, adj = {};
      VLIST.forEach(function (x) { if (x.name !== n) adj[x.name] = []; });
      LINES.forEach(function (l) { if (l.from === n || l.to === n) return; adj[l.from].push(l.to); adj[l.to].push(l.from); });
      VLIST.forEach(function (x) {
        if (x.name === n || seen[x.name]) return;
        c++; var st = [x.name]; seen[x.name] = 1;
        while (st.length) { var u = st.pop(); (adj[u] || []).forEach(function (w) { if (!seen[w]) { seen[w] = 1; st.push(w); } }); }
      });
      return c;
    })();
    return [esc(n), fmt(v.deg, 0), fmt(comps, 0), esc(v.gov ? govName(v.gov) : "—")];
  });
  return {
   html: tbl([t("العقدة", "Node"), t("خطوط", "Lines"), t("أجزاء بعد إزالتها", "parts after removal"), t("المحافظة", "Governorate")], rows),
   f: t("عدد عقد الفصل = " + art.length + " من " + VLIST.length + " اسماً = " + fmt(art.length / VLIST.length * 100, 1) + "%",
     "articulation nodes = " + art.length + " of " + VLIST.length + " names = " + fmt(art.length / VLIST.length * 100, 1) + "%"),
   as: t("الإزالة بتشيل العقدة وكل خطوطها، وبلا أي اعتبار للجهد أو لإمكانية التحويل من مسار تاني.",
     "Removal takes the node and all its lines, with no regard for voltage or rerouting."),
   cn: t("عقد الفصل هي نفسها العقد عالية الدرجة في الغالب: القاهرة والع بور والمنصورة وسمالوط ونجع حمادي. أي انقطاع فيها بيأثر على أكتر من اتجاه.",
     "Articulation nodes are mostly the high-degree ones: Cairo, Obour, Mansoura, Talla and others. Any outage there affects more than one direction.")
  };
 }
});

ana({
 sec: "topo",
 t: ["قطر الشبكة بعدد الخطوات", "The network's diameter in hops"],
 s: ["أطول أقصر مسار بين عقدتين = 13 خطوة.", "The longest shortest path between two nodes is 13 hops."],
 ex: { what: ["لو سافرنا من عقدة لأبعد عقدة بأقل عدد خطوط ممكن، كام خط هنعدّي عليه؟ الرقم الأكبر بين كل الأزواج هو القطر.",
        "Travelling from one node to the furthest by the fewest lines, how many lines do we cross? The largest such number over all pairs is the diameter."],
       ana: ["زي عدد المحطات بين أطراف خط مترو: بيقول الشبكة طويلة ولا مضغوطة.",
        "Like the number of stops between the ends of a metro line: it says whether the network is long or compact."],
       why: ["لأنه بيقيس المسافة «بالخطوات» مش بالكيلومترات، وده اللي بيهم في تحويل المسار وقت الأعطال.",
        "Because it measures distance in hops, not kilometres, which is what matters when rerouting during outages."] },
 run: function () {
  var d = derived();
  var path = [];
  var s = V[d.dpair[0]], tgt = d.dpair[1];
  var prev = {}, seen = {}; seen[s.name] = 1;
  var q = [s];
  while (q.length) {
    var u = q.shift();
    if (u.name === tgt) break;
    neighbors(u).forEach(function (w) { if (!seen[w.name]) { seen[w.name] = 1; prev[w.name] = u.name; q.push(w); } });
  }
  var cur = tgt;
  while (cur) { path.unshift(cur); cur = prev[cur]; }
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("القطر", "diameter"), fmt(d.diam, 0) + t(" خطوة", " hops")],
     [t("بين", "between"), esc(d.dpair[0]) + " و" + esc(d.dpair[1])],
     [t("المسار", "the path"), path.map(esc).join(" ← ")]
    ]),
   f: t("القطر = أقصى قيمة لـ BFS(عقدة) على كل العقد = " + d.diam + " خطوة؛ المسار: " + path.join(" - "),
     "diameter = max over all nodes of BFS(node) = " + d.diam + " hops; path: " + path.join(" - ")),
   as: t("الخطوة = خط واحد بين عقدتين، بلا اعتبار للطول بالكيلومتر أو للجهد.",
     "A hop is one line between two nodes, with no regard for kilometres or voltage."),
   cn: t("الشبكة طويلة بالخطوات (13) لأنها سلسلة شبه خطية من أسوان إلى طبرق؛ مفيش مسارات بديلة كتير تقصّر المسافة.",
     "The network is long in hops (13) because it is a near-linear chain from Aswan to the western border; there are few alternative paths to shorten the distance.")
  };
 }
});

ana({
 sec: "topo",
 t: ["العقد الطرفية: درجة 1", "Leaf nodes: degree 1"],
 s: ["العقد اللي ليها خط واحد فقط — أطراف الشبكة.", "The nodes with a single line — the edges of the network."],
 ex: { what: ["العقد اللي متوصلة بخط واحد بس، فلو الخط ده اتقفل تبقى معزولة تماماً.",
        "Nodes attached by one line only, so if that line goes out they are fully isolated."],
       ana: ["زي بيت في آخر الشارع: طريق واحد بس هو اللي بيوصله.",
        "Like a house at the end of a street: one road is all that reaches it."],
       why: ["لأنها العقد الأكتر هشاشة في أي تحليل اعتماد، وممكن تكون محطات مهمة (سد أسوان مثلاً) مش أطرافاً غير مهمة.",
        "Because they are the most fragile in any dependency analysis, and some are important stations (Aswan Dam) rather than unimportant ends."] },
 run: function () {
  var leaves = VLIST.filter(function (v) { return v.deg === 1; });
  var rows = leaves.map(function (v) { return [esc(v.name), esc(v.type), esc(v.gov ? govName(v.gov) : "—"), v.lon !== null ? fmt(v.lat, 2) + ", " + fmt(v.lon, 2) : "—"]; });
  return {
   html: tbl([t("العقدة", "Node"), t("النوع", "Type"), t("المحافظة", "Governorate"), t("الإحداثيات", "Coordinates")], rows),
   f: t("عدد عقد الدرجة 1 = " + leaves.length + " من " + VLIST.length + " = " + fmt(leaves.length / VLIST.length * 100, 1) + "%",
     "degree-1 nodes = " + leaves.length + " of " + VLIST.length + " = " + fmt(leaves.length / VLIST.length * 100, 1) + "%"),
   as: t("الدرجة محسوبة بالأسماء؛ العقدة اللي ليها خطان لنفس الجارة تُحسب درجتها 2.",
     "Degree is counted by name; a node with two lines to the same neighbour counts as degree 2."),
   cn: t("حوالي ثلث العقد أطراف بخط واحد، ومنها سد أسوان وأسوان وطبرق والعقبة: الاعتماد فيها على خط واحد لا بديل له.",
     "About a third of the nodes are single-line ends, including Aswan Dam, Aswan, Tobruk and Aqaba: they depend on one line with no alternative.")
  };
 }
});

ana({
 sec: "topo",
 t: ["البينية: العقد اللي بيمر منها أكتر المسارات", "Betweenness: the nodes most paths pass through"],
 s: ["ترتيب العقد حسب عدد أقصر المسارات اللي بتمر منها.", "Nodes ranked by how many shortest paths pass through them."],
 ex: { what: ["البينية = نسبة أقصر المسارات بين كل زوجي عقد اللي بتمر بالعقدة دي. الرقم العالي معناه إن العقدة جسر مرور للشبكة.",
        "Betweenness is the share of shortest paths between all node pairs that pass through the node. A high value means the node is a thoroughfare."],
       ana: ["زي محطة قطار مركزية بيمر منها أي حد مسافر من الشرق للغرب، حتى لو مش هو مقصده.",
        "Like a central railway station everyone passes through going east to west, even if it is not their destination."],
       why: ["لأن العقدة عالية البينية بتتأثر بأي تغيير في أي جزء من الشبكة، ومش بس في خطوطها المباشرة.",
        "Because a high-betweenness node is affected by changes anywhere in the network, not only on its own lines."] },
 run: function () {
  var cb = derived().cb;
  var top = VLIST.slice().sort(function (a, b) { return cb[b.name] - cb[a.name]; }).slice(0, 8);
  var max = cb[top[0].name] || 1;
  return {
   html: tbl([t("العقدة", "Node"), t("البينية", "Betweenness"), t("نسبة من الأعلى", "share of the top"), t("خطوط", "Lines")],
     top.map(function (v) { return [esc(v.name), fmt(cb[v.name], 1), pct(cb[v.name] / max * 100), fmt(v.deg, 0)]; })),
   f: t("بينية براندس على 30 عقدة: لكل عقدة مجموع (σ_st(v) ÷ σ_st) على كل الأزواج، مقسوماً على 2 = أعلى قيمة " + fmt(cb[top[0].name], 1) + " لـ" + top[0].name,
     "Brandes betweenness over 30 nodes: for each node the sum of σ_st(v) ÷ σ_st over all pairs, halved = highest " + fmt(cb[top[0].name], 1) + " at " + top[0].name),
   as: t("البينية محسوبة على الرسم البياني غير الموجّه وبعدد الخطوات، مش بالكيلومتر ولا بالجهد.",
     "Betweenness is computed on the undirected hop graph, not by kilometres or voltage."),
   cn: t("القاهرة والع بور هما أعلى بينية بفارق كبير، وده معناه إنهما مركز توزيع المسارات في هذا الملف.",
     "Cairo and Obour have by far the highest betweenness, meaning they are the routing centres in this file.")
  };
 }
});

ana({
 sec: "topo",
 t: ["أثر إزالة العقدة الأعلى بينية", "The effect of removing the highest-betweenness node"],
 s: ["لو اتشالت القاهرة من الشبكة، كام جزء يتكوّن وكام عقدة تفصل؟", "If Cairo were removed, how many parts form and how many nodes separate?"],
 ex: { what: ["محاكاة إزالة العقدة اللي بيمر منها أكتر المسارات، وعدّ الأجزاء والعقد المنفصلة.",
        "A simulation removing the node most paths pass through, counting the parts and the separated nodes."],
       ana: ["زي ما تقفل أكبر محطة تحويل في المدينة وتشوف أنهي أحياء بتفضل شغالة وأنهي بتفصل.",
        "Like closing the city's largest interchange and seeing which districts stay connected and which separate."],
       why: ["لأنه بيحوّل رقم البينية إلى نتيجة ملموسة: مين هيتأثر بالظبط لو العقدة دي خرجت.",
        "Because it turns the betweenness figure into a concrete result: who exactly is affected if that node leaves."] },
 run: function () {
  var cb = derived().cb;
  var top = VLIST.slice().sort(function (a, b) { return cb[b.name] - cb[a.name]; })[0];
  var adj = {}, seen = {}, comps = [];
  VLIST.forEach(function (v) { if (v.name !== top.name) adj[v.name] = []; });
  LINES.forEach(function (l) { if (l.from === top.name || l.to === top.name) return; adj[l.from].push(l.to); adj[l.to].push(l.from); });
  VLIST.forEach(function (v) {
    if (v.name === top.name || seen[v.name]) return;
    var st = [v.name], c = []; seen[v.name] = 1;
    while (st.length) { var u = st.pop(); c.push(u); (adj[u] || []).forEach(function (w) { if (!seen[w]) { seen[w] = 1; st.push(w); } }); }
    comps.push(c);
  });
  comps.sort(function (a, b) { return b.length - a.length; });
  var main = comps[0] || [], cut = [];
  VLIST.forEach(function (v) { if (v.name !== top.name && main.indexOf(v.name) < 0) cut.push(v.name); });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("العقدة المحذوفة", "removed node"), esc(top.name)],
     [t("خطوطها", "its lines"), fmt(top.deg, 0)],
     [t("أجزاء بعد الإزالة", "parts after removal"), fmt(comps.length, 0)],
     [t("أكبر جزء", "largest part"), fmt(main.length, 0) + t(" عقدة", " nodes")],
     [t("عقد تفصل", "nodes separated"), fmt(cut.length, 0)],
     [t("العقد المنفصلة", "the separated nodes"), cut.map(esc).join("، ") || "—"]
    ]),
   f: t("إزالة " + top.name + " وخطوطها الـ" + top.deg + " → " + comps.length + " مكوّن، أكبرهم " + main.length + " عقدة، و" + cut.length + " عقدة منفصلة",
     "removing " + top.name + " and its " + top.deg + " lines gives " + comps.length + " components, the largest " + main.length + " nodes, and " + cut.length + " separated nodes"),
   as: t("الإزالة كاملة: العقدة وكل خطوطها، بلا تحويل مسار عبر جهد أقل أو عبر شبكة التوزيع.",
     "Removal is total: the node and all its lines, with no rerouting via a lower voltage or the distribution network."),
   cn: t("إزالة العقدة الأعلى بينية بتفصل عدداً من العقد عن الشبكة، وده بيوضح إن الشبكة معتمدة على مركز واحد أكتر من اللازم.",
     "Removing the top-betweenness node separates several nodes from the network, showing the network leans on a single centre more than it should.")
  };
 }
});
