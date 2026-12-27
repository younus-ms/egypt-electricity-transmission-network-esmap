/* ============================================================================
   Analyses 53–64: distances and bearings
   ========================================================================== */
sec("dist", "المسافات والاتجاهات", "Distances and bearings");

function nnDist() {
  return cached("nn", function () {
    var out = [];
    VLIST.forEach(function (v) {
      if (v.lon === null) return;
      var best = null, bn = null;
      VLIST.forEach(function (w) {
        if (w.name === v.name || w.lon === null) return;
        var d = hav([v.lon, v.lat], [w.lon, w.lat]);
        if (best === null || d < best) { best = d; bn = w.name; }
      });
      out.push({ v: v, d: best, near: bn });
    });
    return out;
  });
}
function bearing(a, b) {
  var p1 = rad(a[1]), p2 = rad(b[1]), dl = rad(b[0] - a[0]);
  var y = Math.sin(dl) * Math.cos(p2);
  var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

ana({
 sec: "dist",
 t: ["المسافة من كل عقدة لأقرب عقدة تانية", "Each node's distance to its nearest neighbour"],
 s: ["متوسط ووسيط المسافة لأقرب جارة: مقياس لكثافة العقد في المكان.", "The mean and median distance to the nearest neighbour: a measure of how densely the nodes sit."],
 ex: { what: ["لكل عقدة، المسافة بخط مستقيم لأقرب عقدة تانية، ثم متوسط ووسيط المسافات دي.",
        "For each node, the straight-line distance to the nearest other node, then the mean and median of those distances."],
       ana: ["زي ما تقيس المسافة من كل بيت لأقرب بيت: لو كلها قصيرة يبقى التجمع كثيف.",
        "Like measuring the distance from every house to the nearest house: if they are all short, the settlement is dense."],
       why: ["لأنه بيقول إن الشبكة فيها تجمعات كثيفة (الدلتا) وعقد منفردة في الصحراء، وده بيفسّر متوسطات الطول.",
        "Because it shows the network has dense clusters (the Delta) and lonely desert nodes, which explains the length averages."] },
 run: function () {
  var nn = nnDist(), ds = nn.map(function (x) { return x.d; });
  var closest = nn.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("متوسط المسافة لأقرب جارة", "mean nearest-neighbour distance"), km(mean(ds))],
     [t("الوسيط", "median"), km(median(ds))],
     [t("أصغر مسافة", "smallest"), km(Math.min.apply(null, ds))],
     [t("أكبر مسافة", "largest"), km(Math.max.apply(null, ds))]
    ]) + "<p>" + t("أقرب ثلاثة أزواج: " + closest.map(function (x) { return esc(x.v.name) + " ↔ " + esc(x.near) + " (" + fmt(x.d, 1) + " كم)"; }).join("، ") + ".",
      "The three closest pairs: " + closest.map(function (x) { return esc(x.v.name) + " ↔ " + esc(x.near) + " (" + fmt(x.d, 1) + " km)"; }).join(", ") + ".") + "</p>",
   f: t("لكل عقدة i: d_i = min(مسافة(i, j)) لكل j ≠ i؛ المتوسط = Σ d_i ÷ عدد العقد = " + fmt(mean(ds), 2) + " كم",
     "for each node i: d_i = min(distance(i, j)) over j ≠ i; mean = Σ d_i ÷ node count = " + fmt(mean(ds), 2) + " km"),
   as: t("المسافة بخط مستقيم بين العقد، بلا أي اعتبار للخطوط اللي بينهم؛ والعقدة ذات الإحداثيين المكررين (Ras Gharib) بتُحسب بإحداثيها الأول.",
     "Straight-line distance between nodes, ignoring the lines between them; the node with two coordinates (Ras Gharib) is taken at its first coordinate."),
   cn: t("الوسيط " + km(median(ds)) + " أصغر بكثير من أكبر مسافة (" + km(Math.max.apply(null, ds)) + "): نصف العقد تقريباً عنده جارة على بعد أقل من " + fmt(median(ds), 0) + " كم، وقلة منعزلة في الصحراء. الشبكة متجمعة مش موزعة بالتساوي.",
     "The median of " + km(median(ds)) + " is far below the largest (" + km(Math.max.apply(null, ds)) + "): about half the nodes have a neighbour within " + fmt(median(ds), 0) + " km, while a few sit alone in the desert. The network is clustered, not evenly spread.")
  };
 }
});

ana({
 sec: "dist",
 t: ["أكثر عقدة معزولة", "The most isolated node"],
 s: ["العقدة اللي المسافة بينها وبين أقرب جارة هي الأكبر.", "The node whose nearest neighbour is furthest away."],
 ex: { what: ["العقدة اللي مالهاش جارة قريبة، وبُعدها عن أقرب عقدة، ومحافظتها.",
        "The node with no close neighbour: its distance to the nearest one and its governorate."],
       ana: ["زي بيت في آخر الصحراء: أقرب جار على بعد عشرات الكيلومترات، فأي خدمة توصله بتكلّف أكتر.",
        "Like a house far out in the desert: the nearest neighbour is tens of kilometres away, so any service reaching it costs more."],
       why: ["لأن العقدة دي هي أول مكان يظهر فيه أثر أي خط واحد يتأثر، ومفيش حولها شبكة تعوّض.",
        "Because such a node is the first place to feel the loss of a single line, with no surrounding network to compensate."] },
 run: function () {
  var far = nnDist().slice().sort(function (a, b) { return b.d - a.d; })[0];
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("العقدة", "node"), esc(far.v.name)],
     [t("المحافظة", "governorate"), esc(far.v.gov ? govName(far.v.gov) : "—")],
     [t("أقرب جارة", "nearest neighbour"), esc(far.near)],
     [t("المسافة", "distance"), km(far.d)],
     [t("عدد خطوطها", "its lines"), fmt(far.v.deg, 0)]
    ]),
   f: t("أكبر d_i بين كل العقد = " + fmt(far.d, 2) + " كم لـ" + far.v.name + " وأقرب جارة له " + far.near,
     "max d_i over all nodes = " + fmt(far.d, 2) + " km for " + far.v.name + ", nearest neighbour " + far.near),
   as: t("القياس بالمسافة المستقيمة بين النقاط، مش بطول الخطوط.",
     "Measured as straight-line distance between points, not along the lines."),
   cn: t("العقدة الأكثر عزلة هي " + esc(far.v.name) + " على بعد " + km(far.d) + " من أقرب جارة، ودرجتها " + far.v.deg + " فقط: عقدة طرفية في منطقة مفتوحة، وأي انقطاع فيها مش هيتعوّض من جارة قريبة.",
     "The most isolated node is " + esc(far.v.name) + ", " + km(far.d) + " from its nearest neighbour with degree " + far.v.deg + ": a terminal node in open country whose loss cannot be covered by a nearby neighbour.")
  };
 }
});

ana({
 sec: "dist",
 t: ["طول الخط مقابل المسافة المستقيمة بين طرفيه", "Line length against the straight-line distance between its ends"],
 s: ["نسبة الطول إلى المسافة المباشرة: 1.00 يعني خط مستقيم تماماً.", "The ratio of length to direct distance: 1.00 means a perfectly straight line."],
 ex: { what: ["لكل خط، طول مساره مقسوماً على المسافة المباشرة بين طرفيه. النسبة أكبر من 1 لما المسار يلف.",
        "For each line, its path length divided by the direct distance between its ends. The ratio exceeds 1 when the path bends."],
       ana: ["زي مشوار بالعربية: لو الطريق مستقيم، المسافة المقطوعة = المسافة بين البداية والنهاية؛ ولو فيه لفات، المقطوع أكتر.",
        "Like a car trip: on a straight road the distance driven equals the distance between the ends; with detours you drive more."],
       why: ["لأنه بيقول هل الخطوط في الملف منحنية فعلاً ولا مستقيمة، وإن الأطوال المحسوبة قريبة من الحد الأدنى.",
        "Because it shows whether the lines in the file really bend or are straight, and whether the computed lengths sit near the lower bound."] },
 run: function () {
  var rows = LINES.map(function (l) {
    var a = l.coords[0], b = l.coords[l.coords.length - 1];
    var straight = hav(a, b);
    return { l: l, straight: straight, ratio: l.len / straight };
  }).sort(function (x, y) { return y.ratio - x.ratio; });
  var multi = rows.filter(function (r) { return r.l.coords.length > 2; });
  return {
   html: tbl([t("الخط", "Line"), t("نقاط", "Vertices"), t("طول", "Length"), t("مستقيم", "Direct"), t("النسبة", "Ratio")],
     rows.slice(0, 8).map(function (r) { return [esc(r.l.name), String(r.l.coords.length), fmt(r.l.len, 1), fmt(r.straight, 1), fmt(r.ratio, 3)]; })) +
     "<p>" + t("خطوط بأكثر من نقطتين: " + multi.length + " من 33، ونسبة طولها إلى المسافة المباشرة من " + fmt(Math.min.apply(null, multi.map(function (r) { return r.ratio; })), 3) + " إلى " + fmt(Math.max.apply(null, multi.map(function (r) { return r.ratio; })), 3) + ".",
       "Lines with more than two vertices: " + multi.length + " of 33, with length-to-direct ratios from " + fmt(Math.min.apply(null, multi.map(function (r) { return r.ratio; })), 3) + " to " + fmt(Math.max.apply(null, multi.map(function (r) { return r.ratio; })), 3) + ".") + "</p>",
   f: t("النسبة = طول المسار ÷ المسافة الكبرى بين الطرفين؛ أعلى نسبة " + fmt(rows[0].ratio, 3) + " لـ" + rows[0].l.name,
     "ratio = path length ÷ great-circle distance between the ends; highest ratio " + fmt(rows[0].ratio, 3) + " for " + rows[0].l.name),
   as: t("النسبة بتقيس الانحناء في البيانات فقط؛ الخط الحقيقي بيلف حول الجبال والعمران، وانحناءه أكبر من ده.",
     "The ratio measures the bend in the data only; a real line bends around mountains and settlements and is more sinuous than this."),
   cn: t("أغلب الخطوط مستقيمة (نسبة 1.000) والقليل فيه انحناء بسيط؛ يعني الأطوال المحسوبة هي الحد الأدنى للمسار الحقيقي، ومش تقديراً مبالغاً فيه.",
     "Most lines are straight (ratio 1.000) and a few bend slightly, so the computed lengths are a lower bound on the real route rather than an overestimate.")
  };
 }
});

ana({
 sec: "dist",
 t: ["كيلومترات لكل نقطة هندسة", "Kilometres per geometry vertex"],
 s: ["متوسط طول القطعة الواحدة بين نقطتين متتاليتين في هندسة الخطوط.", "The mean length of one segment between consecutive vertices in the line geometries."],
 ex: { what: ["كل خط مبني من نقاط متتالية؛ المسافة بين كل نقطتين هي قطعة. المتوسط بيقول درجة تفصيل الرسم.",
        "Each line is built from consecutive points; the distance between two is a segment. The mean says how detailed the drawing is."],
       ana: ["زي رسم طريق بخط مستقيم من نقطتين مقابل رسمه بنقطة كل كيلومتر: نفس الطريق، تفصيل مختلف.",
        "Like drawing a road as one straight line from two points versus one point per kilometre: same road, different detail."],
       why: ["لأن التفصيل المنخفض معناه أن أي حساب للمسافة أو للمحافظات العابرة تقريبي بدرجة أكبر.",
        "Because low detail means any distance or governorate-crossing calculation is more approximate."] },
 run: function () {
  var segs = 0, tot = 0, long = 0;
  LINES.forEach(function (l) { segs += l.coords.length - 1; tot += l.len; });
  LINES.forEach(function (l) { for (var i = 0; i < l.coords.length - 1; i++) { var d = hav(l.coords[i], l.coords[i + 1]); if (d > 100) long++; } });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("عدد القطع", "segments"), fmt(segs, 0)],
     [t("إجمالي الطول", "total length"), km(tot)],
     [t("متوسط القطعة", "mean segment"), km(tot / segs)],
     [t("قطع أطول من 100 كم", "segments longer than 100 km"), fmt(long, 0) + " / " + fmt(segs, 0)]
    ]),
   f: t("متوسط القطعة = " + fmt(tot, 1) + " ÷ " + segs + " = " + fmt(tot / segs, 1) + " كم",
     "mean segment = " + fmt(tot, 1) + " ÷ " + segs + " = " + fmt(tot / segs, 1) + " km"),
   as: t("القطعة الطويلة تعني خطاً مستقيماً بين نقطتين متباعدتين، فالمسار الحقيقي بينهما غير ممثَّل.",
     "A long segment means a straight line between two distant points, so the real route between them is not represented."),
   cn: t("متوسط القطعة " + fmt(tot / segs, 0) + " كم و" + fmt(long, 0) + " قطعة أطول من 100 كم: الرسم خشن، والأطوال أقرب لقيد أدنى، والتصنيف على المحافظات أقل دقة عند الحدود.",
     "The mean segment is " + fmt(tot / segs, 0) + " km and " + fmt(long, 0) + " segments exceed 100 km: the drawing is coarse, the lengths are close to a lower bound, and the governorate assignment is least precise at borders.")
  };
 }
});

ana({
 sec: "dist",
 t: ["عدد العقد داخل نطاق من القاهرة", "How many nodes sit within a radius of Cairo"],
 s: ["كم عقدة في نطاق 50 و100 و200 و300 كم من القاهرة.", "How many nodes fall within 50, 100, 200 and 300 km of Cairo."],
 ex: { what: ["عدد العقد اللي بتقع جوه دايرة حول القاهرة بنصف قطر متزايد.",
        "The number of nodes inside circles of increasing radius around Cairo."],
       ana: ["زي ما تعد المحلات في دايرة حول بيتك: كل ما وسّعت الدايرة، العدد بيزيد بسرعة في الأول وبعدين يقل.",
        "Like counting shops within a circle around your home: as you widen it the count rises fast at first and then slows."],
       why: ["لأنه بيقيس تركز الشبكة حول العاصمة، وده بيفسّر ليه متوسط المسافات قصير مع وجود امتدادات طويلة.",
        "Because it measures how much the network concentrates around the capital, explaining short mean distances alongside long reaches."] },
 run: function () {
  var c = V["Cairo"], out = [50, 100, 200, 300, 400].map(function (r) {
    var n = 0;
    VLIST.forEach(function (v) { if (v.lon !== null && hav([c.lon, c.lat], [v.lon, v.lat]) <= r) n++; });
    return [fmt(r, 0) + " km", fmt(n, 0), pct(n / VLIST.filter(function (v) { return v.lon !== null; }).length * 100)];
  });
  return {
   html: tbl([t("النطاق", "Radius"), t("عقد", "Nodes"), t("من عقد الخريطة", "of mapped nodes")], out),
   f: t("لكل نصف قطر r: عدد العقد اللي مسافتها من القاهرة ≤ r، من إجمالي " + VLIST.filter(function (v) { return v.lon !== null; }).length + " عقدة لها إحداثيات",
     "for each radius r: nodes whose distance from Cairo is ≤ r, out of the " + VLIST.filter(function (v) { return v.lon !== null; }).length + " nodes with coordinates"),
   as: t("القاهرة مأخوذة كنقطة مرجع لأنها أعلى عقدة في الدرجة والبينية، ومفيش هنا أي ترجيح بالسكان.",
     "Cairo is used as the reference point because it has the highest degree and betweenness; nothing here is weighted by population."),
   cn: t("أغلب العقد في نطاق 200 كم من القاهرة، والباقي موزع على امتداد الصعيد وسيناء والساحل: تركز واضح حول العاصمة مع ذيل طويل.",
     "Most nodes lie within 200 km of Cairo, with the rest spread along Upper Egypt, Sinai and the coast: a clear concentration around the capital with a long tail.")
  };
 }
});

ana({
 sec: "dist",
 t: ["المسافة من كل عقدة إلى مركز ثقل الشبكة", "Each node's distance from the network's centre of gravity"],
 s: ["توزيع المسافات من العقد إلى مركز الشبكة المرجّح بالطول.", "The spread of node distances from the length-weighted network centre."],
 ex: { what: ["لكل عقدة، المسافة من مركز ثقل الشبكة، والتوزيع الناتج (وسيط وأقصى).",
        "For each node, the distance from the network's centre of gravity, and the resulting spread (median and maximum)."],
       ana: ["زي ما تقيس بُعد كل حي عن وسط المدينة: بيقول شكل الانتشار حول المركز.",
        "Like measuring how far each district sits from the city centre: it shows the shape of the spread."],
       why: ["لأنه بيفرّق بين شبكة متمددة في اتجاه واحد وشبكة موزعة في كل الاتجاهات.",
        "Because it distinguishes a network stretched in one direction from one spread in all directions."] },
 run: function () {
  var c = derived().centroid, ds = [];
  VLIST.forEach(function (v) { if (v.lon !== null) ds.push(hav(c, [v.lon, v.lat])); });
  var far = VLIST.filter(function (v) { return v.lon !== null; }).map(function (v) { return { v: v, d: hav(c, [v.lon, v.lat]) }; })
    .sort(function (a, b) { return b.d - a.d; }).slice(0, 3);
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("وسيط المسافة", "median distance"), km(median(ds))],
     [t("متوسط المسافة", "mean distance"), km(mean(ds))],
     [t("أقصى مسافة", "maximum"), km(Math.max.apply(null, ds))]
    ]) + "<p>" + t("أبعد ثلاث عقد: " + far.map(function (x) { return esc(x.v.name) + " (" + fmt(x.d, 0) + " كم)"; }).join("، ") + ".",
      "The three furthest nodes: " + far.map(function (x) { return esc(x.v.name) + " (" + fmt(x.d, 0) + " km)"; }).join(", ") + ".") + "</p>",
   f: t("مركز الشبكة = (" + fmt(c[0], 3) + "E, " + fmt(c[1], 3) + "N)؛ المسافة لكل عقدة = مسافة كبرى من المركز؛ الوسيط = " + fmt(median(ds), 1) + " كم",
     "network centre = (" + fmt(c[0], 3) + "E, " + fmt(c[1], 3) + "N); each node's distance = great-circle distance from the centre; median = " + fmt(median(ds), 1) + " km"),
   as: t("المركز مرجّح بالطول (بيتبع الخطوط مش العقد)، فالمسافات دي مش حول مركز العقد.",
     "The centre is length-weighted (it follows the lines, not the nodes), so these distances are not around the nodes' own centroid."),
   cn: t("المسافات من المركز طويلة نسبياً في اتجاهين متعاكسين (أسوان جنوباً وطبرق غرباً): الشبكة متمددة على محور واحد أكتر من كونها دائرية حول مركز.",
     "Distances from the centre are long in two opposite directions (Aswan to the south, Tobruk to the west): the network stretches along one axis rather than sitting in a circle around a centre.")
  };
 }
});

ana({
 sec: "dist",
 t: ["اتجاهات الخطوط: نسبة الكيلومترات قريبة من الشمال–الجنوب", "Line bearings: the share of kilometres near north–south"],
 s: ["لكل خط اتجاه محسوب من طرفيه، ونسبة الكيلومترات اللي في نطاق ±30° من محور الشمال–الجنوب.", "Each line's bearing from its ends, and the share of kilometres within ±30° of the north–south axis."],
 ex: { what: ["اتجاه كل خط بالدرجات، وتصنيفه: شمال–جنوب، شرق–غرب، أو مائل.",
        "Each line's bearing in degrees, classified as north–south, east–west or diagonal."],
       ana: ["زي ما تبص على خريطة طرق وتلاحظ إن أغلبها بيمشي مع وادي النيل (شمال–جنوب) ولا عبره.",
        "Like looking at a road map and noticing whether most roads follow the Nile valley (north–south) or cross it."],
       why: ["لأن اتجاه الشبكة بيقول حاجة عن شكل الطلب والجغرافيا: وادي النيل بيفرض محوراً واحداً طويلاً.",
        "Because the network's orientation reflects geography: the Nile valley imposes one long axis."] },
 run: function () {
  var ns = 0, ew = 0, diag = 0, tot = 0;
  var rows = LINES.map(function (l) {
    var b = bearing(l.coords[0], l.coords[l.coords.length - 1]);
    var off = Math.min(Math.abs(b - 0), Math.abs(b - 180), Math.abs(b - 360));
    var offE = Math.min(Math.abs(b - 90), Math.abs(b - 270));
    tot += l.len;
    if (off <= 30) ns += l.len; else if (offE <= 30) ew += l.len; else diag += l.len;
    return { l: l, b: b, off: Math.min(off, offE) };
  });
  return {
   html: tbl([t("التصنيف", "Class"), t("كم", "km"), t("الحصة", "Share")], [
     [t("شمال–جنوب (±30°)", "north–south (±30°)"), fmt(ns, 1), pct(ns / tot * 100)],
     [t("شرق–غرب (±30°)", "east–west (±30°)"), fmt(ew, 1), pct(ew / tot * 100)],
     [t("مائل", "diagonal"), fmt(diag, 1), pct(diag / tot * 100)]
    ]) + "<p>" + t("أمثلة: " + rows.slice(0, 3).map(function (r) { return esc(r.l.name) + " (" + fmt(r.b, 0) + "°)"; }).join("، ") + ".",
      "Examples: " + rows.slice(0, 3).map(function (r) { return esc(r.l.name) + " (" + fmt(r.b, 0) + "°)"; }).join(", ") + ".") + "</p>",
   f: t("الاتجاه = atan2(sin Δλ · cos φ₂, cos φ₁ sin φ₂ − sin φ₁ cos φ₂ cos Δλ)؛ والتصنيف بأقرب محور؛ شمال–جنوب = " + fmt(ns, 1) + " كم من " + fmt(tot, 1),
     "bearing = atan2(sin Δλ · cos φ₂, cos φ₁ sin φ₂ − sin φ₁ cos φ₂ cos Δλ); classified to the nearest axis; north–south = " + fmt(ns, 1) + " km of " + fmt(tot, 1)),
   as: t("الاتجاه محسوب من نقطة البداية لنقطة النهاية، فالخط المنحني بيتوصف باتجاه وتره.",
     "The bearing uses the first and last vertex, so a bending line is described by its chord's direction."),
   cn: t("أغلب الكيلومترات على محور الشمال–الجنوب (" + pct(ns / tot * 100) + ")، وده انعكاس مباشر لوادي النيل: الشبكة بتمشي مع النهر مش عبره.",
     "Most kilometres run north–south (" + pct(ns / tot * 100) + "), a direct reflection of the Nile valley: the network follows the river rather than crossing it.")
  };
 }
});

ana({
 sec: "dist",
 t: ["خطوط شرق–غرب: اللي بتقطع الوادي", "East–west lines: the ones crossing the valley"],
 s: ["الخطوط اللي اتجاهها أقرب لشرق–غرب، وأطوالها وحصتها.", "The lines whose bearing is closest to east–west, their lengths and share."],
 ex: { what: ["الخطوط اللي بتقطع الوادي من الشرق للغرب (أو العكس)، مقابل الخطوط اللي بتمشي معاه.",
        "The lines crossing the valley from east to west (or back), against the ones running along it."],
       ana: ["زي الجسور على نهر: قليلة العدد، لكنها اللي بتوصل الضفتين.",
        "Like bridges over a river: few in number, but they are what joins the two banks."],
       why: ["لأن الخطوط دي هي اللي بتربط شبكة الدلتا بشبكة الصعيد وسيناء، وأي انقطاع فيها بيفصل مناطق مش خط واحد.",
        "Because these lines join the Delta network to Upper Egypt and Sinai, so losing one separates regions rather than a single line."] },
 run: function () {
  var rows = LINES.map(function (l) {
    var b = bearing(l.coords[0], l.coords[l.coords.length - 1]);
    var offE = Math.min(Math.abs(b - 90), Math.abs(b - 270));
    return { l: l, b: b, offE: offE };
  }).filter(function (r) { return r.offE <= 30; }).sort(function (a, b) { return b.l.len - a.l.len; });
  var kmSum = sum(rows.map(function (r) { return r.l.len; }));
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("الاتجاه", "Bearing"), t("كم", "km")],
     rows.map(function (r) { return [esc(r.l.name), String(r.l.kv), fmt(r.b, 0) + "°", fmt(r.l.len, 1)]; })) +
     "<p>" + t("الإجمالي: " + rows.length + " خطاً بطول " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + " من الشبكة).",
       "Total: " + rows.length + " lines covering " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + " of the network).") + "</p>",
   f: t("عدد خطوط شرق–غرب = " + rows.length + "؛ مجموع أطوالها = " + fmt(kmSum, 1) + " كم من " + fmt(TOT.km, 1) + " = " + fmt(kmSum / TOT.km * 100, 1) + "%",
     "east–west lines = " + rows.length + "; their length = " + fmt(kmSum, 1) + " km of " + fmt(TOT.km, 1) + " = " + fmt(kmSum / TOT.km * 100, 1) + "%"),
   as: t("التصنيف بزاوية الوتر بين الطرفين بهامش ±30°، والخطوط المائلة قرب 45° بتتوزع حسب أقرب محور.",
     "Classified by the chord's bearing with a ±30° band; lines near 45° fall to the nearer axis."),
   cn: t("خطوط شرق–غرب قليلة (" + rows.length + " خطاً) لكنها طويلة: هي الجسور بين الدلتا والصعيد وسيناء، وغيابها بيقطع الشبكة مش خط واحد بس.",
     "East–west lines are few (" + rows.length + ") but long: they are the bridges between the Delta, Upper Egypt and Sinai, and their absence would cut the network rather than one line.")
  };
 }
});

ana({
 sec: "dist",
 t: ["أطول مسافة مباشرة بين أي عقدتين", "The longest direct distance between any two nodes"],
 s: ["أقصى مسافة كبرى بين زوجي عقد في الملف، ومقارنتها بأطول خط.", "The greatest great-circle distance between any pair of nodes, against the longest line."],
 ex: { what: ["أبعد نقطتين في الشبكة عن بعض، بالمسافة المباشرة لا بالخطوط.",
        "The two furthest points in the network, by direct distance rather than by lines."],
       ana: ["زي ما تحدد أقصى امتداد لبلد من طرف لطرف بمسطرة على الخريطة.",
        "Like fixing a country's full extent from edge to edge with a ruler on the map."],
       why: ["لأن الفرق بين أطول خط وأطول مسافة بيقول إن الشبكة بتوصل الأطراف بخطوط مباشرة ولا بمسارات ملتوية.",
        "Because the gap between the longest line and the longest distance shows whether the ends are joined directly or through a winding path."] },
 run: function () {
  var best = { d: 0 }, pts = VLIST.filter(function (v) { return v.lon !== null; });
  pts.forEach(function (a) { pts.forEach(function (b) { if (a.name !== b.name) { var d = hav([a.lon, a.lat], [b.lon, b.lat]); if (d > best.d) best = { d: d, a: a.name, b: b.name }; } }); });
  var longest = LINES.slice().sort(function (x, y) { return y.len - x.len; })[0];
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أبعد عقدتين", "furthest pair"), esc(best.a) + " ↔ " + esc(best.b)],
     [t("المسافة المباشرة", "direct distance"), km(best.d)],
     [t("أطول خط في الملف", "longest line"), esc(longest.name) + " (" + km(longest.len) + ")"],
     [t("نسبة أطول خط للمسافة", "longest line ÷ distance"), fmt(longest.len / best.d, 3)]
    ]),
   f: t("أقصى مسافة = max مسافة(i, j) على كل الأزواج = " + fmt(best.d, 1) + " كم؛ ونسبة أطول خط = " + fmt(longest.len, 1) + " ÷ " + fmt(best.d, 1) + " = " + fmt(longest.len / best.d, 3),
     "max distance = max distance(i, j) over all pairs = " + fmt(best.d, 1) + " km; longest line ratio = " + fmt(longest.len, 1) + " ÷ " + fmt(best.d, 1) + " = " + fmt(longest.len / best.d, 3)),
   as: t("الأزواج المأخوذة بين العقد اللي لها إحداثيات فقط (26 اسماً).",
     "Pairs are taken among nodes with coordinates only (26 names)."),
   cn: t("أطول خط (" + km(longest.len) + ") أطول من أبعد مسافة مباشرة (" + km(best.d) + ")، لأن الخط بيربط طرفاً مصرياً بطرف أجنبي وبيعبر مسافة أكبر من أبعد مسافة داخل الشبكة.",
     "The longest line (" + km(longest.len) + ") exceeds the furthest direct distance (" + km(best.d) + ") because it links an Egyptian end to a foreign one and spans more than any internal distance.")
  };
 }
});

ana({
 sec: "dist",
 t: ["المسافة بين عقد في محافظات مختلفة", "Distance between nodes in different governorates"],
 s: ["أقرب زوج عقد في محافظتين مختلفتين: مؤشر على تلاصق الشبكات الإقليمية.", "The closest pair of nodes in different governorates: a sign of adjacent regional networks."],
 ex: { what: ["أقرب عقدتين كل واحدة في محافظة مختلفة، والمسافة بينهما، والزوج اللي على مسافة كبيرة.",
        "The closest two nodes that sit in different governorates, the distance between them, and the pair that is furthest apart."],
       ana: ["زي ما تلاحظ إن فرعين في محافظتين متجاورتين بيبعدوا عن بعض كيلومترات قليلة، فالشبكة بينهم شبه متصلة.",
        "Like noticing two branches in neighbouring governorates only a few kilometres apart, so their networks are nearly joined."],
       why: ["لأن التقارب بين المحافظات بيقول إن الحدود الإدارية مش حدوداً كهربائية.",
        "Because proximity across governorates shows that administrative borders are not electrical borders."] },
 run: function () {
  var rows = [];
  var pts = VLIST.filter(function (v) { return v.lon !== null && v.gov; });
  pts.forEach(function (a) {
    pts.forEach(function (b) {
      if (a.name >= b.name || !a.gov || !b.gov || a.gov.id === b.gov.id) return;
      rows.push({ a: a, b: b, d: hav([a.lon, a.lat], [b.lon, b.lat]) });
    });
  });
  rows.sort(function (x, y) { return x.d - y.d; });
  return {
   html: tbl([t("العقدة", "Node"), t("المحافظة", "Governorate"), t("العقدة", "Node"), t("المحافظة", "Governorate"), t("كم", "km")],
     rows.slice(0, 5).map(function (r) { return [esc(r.a.name), esc(govName(r.a.gov)), esc(r.b.name), esc(r.b.gov), fmt(r.d, 1)]; })),
   f: t("لكل زوج في محافظتين مختلفتين: المسافة الكبرى؛ أصغر قيمة = " + fmt(rows[0].d, 1) + " كم بين " + rows[0].a.name + " و" + rows[0].b.name,
     "for each pair in different governorates: great-circle distance; the minimum is " + fmt(rows[0].d, 1) + " km between " + rows[0].a.name + " and " + rows[0].b.name),
   as: t("المحافظة لكل عقدة محسوبة على مضلعات Natural Earth، والقاعدة: المضلع الأصغر عند التداخل.",
     "Each node's governorate is computed on the Natural Earth polygons with the smallest-polygon rule on overlap."),
   cn: t("أقرب عقدتين في محافظتين مختلفتين على بعد " + km(rows[0].d) + " فقط: الحدود الإدارية بين المحافظات مش حدوداً للشبكة، والعقد بتتوزع حسب العمران مش حسب التقسيم.",
     "The closest nodes in different governorates are only " + km(rows[0].d) + " apart: administrative borders are not network borders, and nodes follow settlement rather than the administrative map.")
  };
 }
});

ana({
 sec: "dist",
 t: ["طول الخطوط اللي بتقع داخل محافظة واحدة", "Length of lines that stay inside one governorate"],
 s: ["الخطوط اللي مسارها كله في محافظة واحدة: عددها وطولها وحصتها.", "Lines whose whole path stays in one governorate: count, length and share."],
 ex: { what: ["الخطوط اللي مابتعبرش أي حدود إدارية، ووزنها في الشبكة.",
        "Lines that cross no administrative boundary, and their weight in the network."],
       ana: ["زي شارع فرعي داخل حي واحد مقابل طريق سريع بين محافظات: الأول محلي والتاني إقليمي.",
        "Like a side street inside one district against a motorway between governorates: one is local, the other regional."],
       why: ["لأن نسبة الخطوط المحلية بتقول إن كان الملف بيغطي شبكة توزيع إقليمية ولا نقل طويل فقط.",
        "Because the share of local lines shows whether the file covers regional distribution or long-distance transfer only."] },
 run: function () {
  var one = LINES.filter(function (l) { return l.govCross.length <= 1; });
  var kmSum = sum(one.map(function (l) { return l.len; }));
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("المحافظة", "Governorate"), t("كم", "km")],
     one.sort(function (a, b) { return b.len - a.len; }).map(function (l) {
       var g = GOVS.filter(function (x) { return x.id === l.govCross[0]; })[0];
       return [esc(l.name), String(l.kv), g ? esc(govName(g)) : t("خارج المضلعات", "outside polygons"), fmt(l.len, 1)];
     })) +
     "<p>" + t("الإجمالي: " + one.length + " خطاً بطول " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + ").",
       "Total: " + one.length + " lines covering " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + ").") + "</p>",
   f: t("خط محلي = خط بيعبر محافظة واحدة أو أقل؛ " + one.length + " من 33 = " + fmt(one.length / 33 * 100, 1) + "%، وبطول " + fmt(kmSum, 1) + " كم",
     "local line = one crossing at most one governorate; " + one.length + " of 33 = " + fmt(one.length / 33 * 100, 1) + "%, covering " + fmt(kmSum, 1) + " km"),
   as: t("التصنيف بالعيّنات على مضلعات مبسطة؛ خط على حدود محافظة ممكن يتحسب محلياً أو عابراً حسب موضع العيّنة.",
     "Classified by sampling on simplified polygons; a line along a governorate border can count as local or crossing depending on sample position."),
   cn: t("الخطوط المحلية " + pct(kmSum / TOT.km * 100) + " فقط من الطول: الملف بيوصف شبكة نقل بين المناطق، مش شبكة توزيع داخل المحافظات.",
     "Local lines hold only " + pct(kmSum / TOT.km * 100) + " of the length: the file describes inter-regional transmission, not distribution inside governorates.")
  };
 }
});
