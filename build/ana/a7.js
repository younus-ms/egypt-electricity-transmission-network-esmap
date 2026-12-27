/* ============================================================================
   Analyses 76–88: governorates in depth
   ========================================================================== */
sec("gov2", "المحافظات: قراءة أعمق", "Governorates in depth");

var DELTA = ["Al Buhayrah", "Al Gharbiyah", "Al Minufiyah", "Al Qalyubiyah", "Ad Daqahliyah", "Dumyat", "Kafr ash Shaykh", "Al Iskandariyah", "Al Qahirah", "Al Jizah", "Ash Sharqiyah", "Al Isma`iliyah", "Bani Suwayf", "Al Fayyum"];

ana({
 sec: "gov2",
 t: ["تركيز الطول على المحافظات: معامل جيني", "Length concentration across governorates: Gini"],
 s: ["هل الطول موزّع بالتساوي على الـ27 محافظة ولا متركز؟", "Is the length spread evenly across the 27 governorates or concentrated?"],
 ex: { what: ["معامل جيني لتوزيع كيلومترات الخطوط على المحافظات: صفر تساوٍ تام، وواحد تركيز تام.",
        "A Gini coefficient for how the line kilometres spread across governorates: 0 is perfect equality, 1 total concentration."],
       ana: ["زي توزيع مصاريف البيت على الشهور: لو شهر واحد خد أغلب المصاريف، التركيز عالي.",
        "Like a household's spending across months: if one month takes most of it, concentration is high."],
       why: ["لأنه بيقول إن أي متوسط لكل محافظة مش بيمثل محافظة عادية، والاستثمار في الشبكة غير متساوٍ بطبيعته."] },
 run: function () {
  var vals = GOVS.map(function (g) { return GOV_KM[g.id] || 0; });
  var g = gini(vals);
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("محافظات بطول > 0", "governorates with length"), fmt(vals.filter(function (v) { return v > 0.5; }).length, 0) + " / 27"],
     [t("معامل جيني", "Gini"), fmt(g, 3)],
     [t("أعلى محافظة", "top governorate"), km(Math.max.apply(null, vals))],
     [t("الوسيط", "median"), km(median(vals))]
    ]),
   f: t("جيني = (2 Σ i·x_i) ÷ (n Σ x) − (n+1) ÷ n على 27 قيمة مرتبة = " + fmt(g, 3),
     "Gini = (2 Σ i·x_i) ÷ (n Σ x) − (n+1) ÷ n over 27 sorted values = " + fmt(g, 3)),
   as: t("الكيلومترات المنسوبة لكل محافظة حساب على مضلعات مبسطة، والكيلومترات خارج المضلعات (10.6% من الطول) مش داخلة في التوزيع.",
     "Per-governorate kilometres are computed on simplified polygons, and kilometres outside every polygon (10.6% of length) are excluded from this distribution."),
   cn: t("التركيز عالي (جيني " + fmt(g, 2) + "): الطول متركز في محافظات الصحراء الطويلة، وأغلب المحافظات عندها حصة صغيرة. أي «متوسط لكل محافظة» مضلّل.",
     "Concentration is high (Gini " + fmt(g, 2) + "): length clusters in the long desert governorates while most hold a small share, so a per-governorate average misleads.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["ترتيب المحافظات بالعقد مقابل ترتيبها بالطول", "Governorate ranking by nodes against ranking by length"],
 s: ["المحافظات اللي بتتصدر قائمة العقد مش هي نفسها اللي بتتصدر قائمة الطول.", "The governorates topping the node list are not the ones topping the length list."],
 ex: { what: ["مقارنة ترتيب كل محافظة بعدد العقد بترتيبها بكيلومترات الخطوط.",
        "Comparing each governorate's rank by node count with its rank by line kilometres."],
       ana: ["زي ما تلاحظ إن الحي اللي فيه أكتر محلات مش هو اللي فيه أطول شوارع.",
        "Like noticing the district with the most shops is not the one with the longest streets."],
       why: ["لأنه بيمنع الخلط بين «مهم في الشبكة» و«فيه خطوط كتير»؛ الاتنين معنيان مختلفان."] },
 run: function () {
  var byNodes = {}, byKm = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  GOVS.forEach(function (g) { byKm[g.id] = GOV_KM[g.id] || 0; });
  var rows = GOVS.map(function (g) { return { g: g, n: byNodes[g.id] || 0, km: byKm[g.id] }; })
    .filter(function (r) { return r.n > 0 || r.km > 0.5; });
  var topN = rows.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
  var topK = rows.slice().sort(function (a, b) { return b.km - a.km; }).slice(0, 5);
  return {
   html: tbl([t("بالعقد", "By nodes"), t("عقد", "nodes"), t("بالطول", "By length"), t("كم", "km")],
     [0, 1, 2, 3, 4].map(function (i) {
       return [topN[i] ? esc(govName(topN[i].g)) : "—", topN[i] ? fmt(topN[i].n, 0) : "—",
         topK[i] ? esc(govName(topK[i].g)) : "—", topK[i] ? fmt(topK[i].km, 1) : "—"];
     })),
   f: t("ترتيبان مستقلان: عدد العقد لكل محافظة، وكيلومترات الخطوط لكل محافظة؛ التقاطع بين القائمتين = " + topN.filter(function (r) { return topK.indexOf(r) >= 0; }).length + " من 5",
     "two independent rankings: nodes per governorate and line kilometres per governorate; the overlap between the two lists = " + topN.filter(function (r) { return topK.indexOf(r) >= 0; }).length + " of 5"),
   as: t("العقد بالموقع النقطي، والطول بالعيّنات على المسارات؛ التعريفان مختلفان بطبيعتهما.",
     "Nodes are counted by point location and length by sampling along paths; the two definitions differ by nature."),
   cn: t("القائمتان مختلفتان: محافظات الصحراء (مطروح وجنوب سيناء والبحر الأحمر) تتصدر الطول وبها عقدة أو عقدتان فقط، ومحافظات الدلتا تتصدر العقد بأطوال أقل.",
     "The lists differ: desert governorates (Matruh, South Sinai, the Red Sea) top the length with one or two nodes, while Delta governorates top the node count on shorter lengths.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["متوسط الطول لكل عقدة في المحافظة", "Mean length per node in each governorate"],
 s: ["كيلومترات الخطوط مقسومة على عدد العقد: مؤشر على مدى انتشار الشبكة بين المحطات.", "Line kilometres divided by node count: how far the network stretches between stations."],
 ex: { what: ["لكل محافظة، الطول الكلي مقسوماً على عدد عقدها: كام كيلومتر خط لكل عقدة.",
        "For each governorate, total length divided by its node count: how many kilometres of line per node."],
       ana: ["زي ما تحسب كام كيلومتر طريق لكل محطة بنزين في منطقة: رقم بيوصف الانتشار.",
        "Like counting kilometres of road per petrol station in an area: a figure that describes how spread out things are."],
       why: ["لأنه بيفرّق بين محافظة فيها عقد كتير متقاربة ومحافظة فيها عقدة واحدة بتخدم مساحة كبيرة."] },
 run: function () {
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  var rows = GOVS.map(function (g) { return { g: g, n: byNodes[g.id] || 0, km: GOV_KM[g.id] || 0 }; })
    .filter(function (r) { return r.n > 0 && r.km > 0.5; })
    .map(function (r) { r.per = r.km / r.n; return r; })
    .sort(function (a, b) { return b.per - a.per; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("عقد", "Nodes"), t("كم", "km"), t("كم/عقدة", "km per node")],
     rows.slice(0, 8).map(function (r) { return [esc(govName(r.g)), fmt(r.n, 0), fmt(r.km, 1), fmt(r.per, 1)]; })),
   f: t("كم لكل عقدة = كيلومترات المحافظة ÷ عدد عقدها؛ أعلى قيمة " + fmt(rows[0].per, 1) + " في " + govName(rows[0].g),
     "km per node = the governorate's kilometres ÷ its node count; highest " + fmt(rows[0].per, 1) + " in " + govName(rows[0].g)),
   as: t("القسمة على عدد العقد في المحافظة فقط؛ عقدة واحدة على الحدود ممكن تخدم محافظتين ومش بتتحسب للاتنين.",
     "Divided by nodes inside the governorate only; a border node serving two governorates is counted once."),
   cn: t("محافظات الصحراء بتوصل 100 كم وأكتر لكل عقدة، والدلتا أقل من 30: نفس الشبكة بتعمل شغل مختلف تماماً في المكانين.",
     "Desert governorates run 100 km or more per node while the Delta stays under 30: the same network does very different work in the two settings.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["كثافة العقد لكل 1000 كم² من مساحة المحافظة", "Node density per 1,000 km² of each governorate"],
 s: ["عدد العقد مقسوماً على مساحة المحافظة.", "Node count divided by the governorate's area."],
 ex: { what: ["كام عقدة في كل 1000 كم² من مساحة المحافظة.",
        "How many nodes sit in each 1,000 km² of the governorate."],
       ana: ["زي ما تحسب كام محطة في كل كيلومتر مربع من الحي: بيفرّق بين حي كثيف وضواحي.",
        "Like counting stations per square kilometre in a district: it separates a dense district from the outskirts."],
       why: ["لأنه بيمنع مقارنة محافظة صغيرة كثيفة بمحافظة صحراوية كبيرة على نفس الرقم المطلق."] },
 run: function () {
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  var rows = GOVS.map(function (g) { return { g: g, n: byNodes[g.id] || 0, a: govArea(g) }; })
    .filter(function (r) { return r.n > 0; })
    .map(function (r) { r.d = r.n / (r.a / 1000); return r; })
    .sort(function (a, b) { return b.d - a.d; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("عقد", "Nodes"), t("مساحة كم²", "Area km²"), t("عقدة/1000 كم²", "nodes per 1,000 km²")],
     rows.slice(0, 8).map(function (r) { return [esc(govName(r.g)), fmt(r.n, 0), fmt(r.a, 0), fmt(r.d, 3)]; })),
   f: t("الكثافة = عدد العقد ÷ (مساحة المحافظة ÷ 1000)؛ أعلى قيمة " + fmt(rows[0].d, 3) + " في " + govName(rows[0].g),
     "density = node count ÷ (governorate area ÷ 1000); highest " + fmt(rows[0].d, 3) + " in " + govName(rows[0].g)),
   as: t("المساحة محسوبة من مضلعات Natural Earth بالمساحة الكروية، وقد تختلف قليلاً عن المساحات الرسمية.",
     "Areas are computed from the Natural Earth polygons by spherical area and may differ slightly from official figures."),
   cn: t("كثافة العقد في القاهرة والجيزة والقليوبية أعلى بمرات من الصحراء: الشبكة بتتكدس حيث السكان، والتغطية المكانية مش موزعة على المساحة.",
     "Node density in Cairo, Giza and Qalyubia is many times the desert figure: the network packs where people are, not where the land is.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["المحافظات اللي بيعدي فيها خط ربط دولي", "Governorates crossed by an international link"],
 s: ["مسار كل خط دولي داخل مصر: أي محافظات بيمر فيها.", "Each international link's path inside Egypt: which governorates it crosses."],
 ex: { what: ["المحافظات اللي بيعدي فيها كل خط من خطوط الربط الثلاثة، وطول الجزء الداخلي.",
        "The governorates each of the three links crosses, and the length of the internal part."],
       ana: ["زي طريق دولي بيدخل البلد من منفذ ويمر في محافظتين قبل ما يوصل للعاصمة.",
        "Like an international road entering at a border post and passing two governorates before reaching the capital."],
       why: ["لأنه بيقول أي محافظات بتستضيف البنية المرتبطة بالربط الدولي، ومين بيتأثر لو ده اتغير."] },
 run: function () {
  var rows = [];
  TOT.intl.forEach(function (l) {
    var inside = Object.keys(l.govKm).filter(function (k) { return k !== "OUT" && l.govKm[k] > 1; })
      .sort(function (a, b) { return l.govKm[b] - l.govKm[a]; });
    rows.push([esc(l.name), String(l.kv), fmt(inside.length, 0), inside.map(function (k) { var g = GOVS.filter(function (x) { return x.id === k; })[0]; return esc(govName(g)) + " (" + fmt(l.govKm[k], 0) + " كم)"; }).join("، ") || "—"]);
  });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("محافظات", "Governorates"), t("التوزيع", "Distribution")], rows),
   f: t("لكل خط دولي: عدد المحافظات اللي فيها أكثر من 1 كم من مساره = " + TOT.intl.map(function (l) { return Object.keys(l.govKm).filter(function (k) { return k !== "OUT" && l.govKm[k] > 1; }).length; }).join(" · "),
     "per international link: governorates holding more than 1 km of its path = " + TOT.intl.map(function (l) { return Object.keys(l.govKm).filter(function (k) { return k !== "OUT" && l.govKm[k] > 1; }).length; }).join(" · ")),
   as: t("التوزيع بعيّنات كل كيلومتر على مضلعات مبسطة؛ الجزء الخارجي عن كل المضلعات بيظهر كـ«خارج المضلعات» ومش محسوب هنا.",
     "Distribution by 1 km samples on simplified polygons; the part outside every polygon appears as 'outside polygons' and is not counted here."),
   cn: t("خطوط الربط بتمر في محافظات قليلة: خط السعودية بيمر في القاهرة والقليوبية والإسماعيلية وجنوب سيناء، وخط ليبيا في مطروح فقط — البنية الدولية متركزة في نقاط قليلة.",
     "The links cross few governorates: the Saudi line passes Cairo, Qalyubia, Ismailia and South Sinai while the Libyan one crosses Matruh only — the international infrastructure concentrates at a few points.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["الوادي والدلتا مقابل الصحراء", "The valley and Delta against the desert"],
 s: ["نسبة الطول والعقد في محافظات الوادي والدلتا مقابل محافظات الصحراء.", "The share of length and nodes in valley and Delta governorates against desert ones."],
 ex: { what: ["تقسيم الـ27 محافظة إلى مجموعتين معرّفتين (وادي ودلتا، وصحراء وسواحل)، ومقارنة الطول والعقد.",
        "Splitting the 27 governorates into two defined groups (valley and Delta, desert and coast) and comparing length and nodes."],
       ana: ["زي ما تقسم البلد لحي سكني وصحراء: نفس المساحة تقريباً في بعض الأحيان، والنشاط مختلف تماماً.",
        "Like dividing a country into a residential belt and a desert: sometimes similar area, completely different activity."],
       why: ["لأنه بيخلي المقارنة صريحة بتعريف مكتوب، بدل ما تبقى انطباعاً عن «الشمال» و«الجنوب»."] },
 run: function () {
  var d = { km: 0, n: 0, area: 0, govs: 0 }, s = { km: 0, n: 0, area: 0, govs: 0 };
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  GOVS.forEach(function (g) {
    var b = DELTA.indexOf(g.en) >= 0 ? d : s;
    b.govs++; b.km += GOV_KM[g.id] || 0; b.n += byNodes[g.id] || 0; b.area += govArea(g);
  });
  return {
   html: tbl([t("المجموعة", "Group"), t("محافظات", "Governorates"), t("كم", "km"), t("عقد", "Nodes"), t("كم/1000 كم²", "km per 1,000 km²")], [
     [t("وادي ودلتا", "valley and Delta"), fmt(d.govs, 0), fmt(d.km, 1), fmt(d.n, 0), fmt(d.km / (d.area / 1000), 2)],
     [t("صحراء وسواحل", "desert and coast"), fmt(s.govs, 0), fmt(s.km, 1), fmt(s.n, 0), fmt(s.km / (s.area / 1000), 2)]
    ]),
   f: t("التعريف: " + DELTA.length + " محافظة وادي ودلتا (" + DELTA.slice(0, 4).join(", ") + " …) والباقي صحراء وسواحل؛ كثافة كل مجموعة = كيلومتراتها ÷ مساحتها × 1000",
     "Definition: " + DELTA.length + " valley and Delta governorates (" + DELTA.slice(0, 4).join(", ") + " …) and the rest desert and coast; each group's density = its kilometres ÷ its area × 1000"),
   as: t("التصنيف بتعريف هذا البرنامج، مش تصنيفاً رسمياً؛ محافظات مثل الجيزة والشرقية وفيها أجزاء صحراوية كبيرة محسوبة ضمن الوادي والدلتا.",
     "The grouping is this app's own definition, not an official one; governorates such as Giza and Sharqiyah with large desert parts are counted in the valley group."),
   cn: t("مجموعة الوادي والدلتا فيها أغلب العقد وكثافة أعلى بمرات، ومجموعة الصحراء فيها أغلب الطول بكثافة منخفضة: الشبكة بتتوزع على السكان مش على المساحة.",
     "The valley and Delta group holds most nodes at several times the density, while the desert group holds most of the length at low density: the network follows people, not land area.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["محافظات بلا خط ولا عقدة", "Governorates with no line and no node"],
 s: ["المحافظات اللي مالهاش أي كيلومتر من الخطوط ولا عقدة.", "Governorates with no line kilometres and no node at all."],
 ex: { what: ["المحافظات اللي الشبكة في هذا الملف مابتدخلهاش خالص.",
        "The governorates the network in this file does not enter at all."],
       ana: ["زي حي مش موصول بشبكة الطرق السريعة في الخريطة اللي في إيدك، مع إنه موجود على الأرض.",
        "Like a district not connected to the motorway map in your hand, though it exists on the ground."],
       why: ["لأنه بيمنع قراءة «مفيش خطوط» على إنها «مفيش كهرباء»؛ الملف بيغطي الخطوط الرئيسية فقط."] },
 run: function () {
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  var none = GOVS.filter(function (g) { return !(GOV_KM[g.id] > 0.5) && !byNodes[g.id]; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("عقد", "Nodes")],
     none.map(function (g) { return [esc(govName(g)), "0.0", "0"]; })) +
     "<p>" + t("العدد: " + none.length + " من 27.", "Count: " + none.length + " of 27.") + "</p>",
   f: t("محافظة بلا خط ولا عقدة = محافظة كيلومتراتها ≤ 0.5 ولا تحتوي أي نقطة عقدة = " + none.length,
     "a governorate with neither line nor node = kilometres ≤ 0.5 and no node point = " + none.length),
   as: t("الحساب على المسارات كما ترسمها البيانات؛ غياب الخط من الملف مش دليل على غيابه على الأرض.",
     "Computed on the paths as the data draws them; a line's absence from the file is not proof it is absent on the ground."),
   cn: t("عدد قليل من المحافظات خارج الشبكة المرسومة، وده متسق مع وصف الناشر «المحطات الرئيسية والخطوط الرئيسية»: الملف مش تغطية كاملة للبلد.",
     "A few governorates lie outside the drawn network, consistent with the publisher's 'main nodes and major lines': the file is not full national coverage.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["الخطوط العابرة لثلاث محافظات أو أكثر", "Lines crossing three or more governorates"],
 s: ["عددها وطولها وحصتها من الشبكة.", "How many, how long, and their share of the network."],
 ex: { what: ["الخطوط اللي مسارها بيدخل ثلاث محافظات أو أكتر، ومجموع أطوالها.",
        "Lines whose path enters three or more governorates, and their total length."],
       ana: ["زي طريق سريع بيقطع ثلاث محافظات: قليل العدد، لكنه العمود الفقري للحركة بينها.",
        "Like a motorway crossing three governorates: few in number, but the backbone between them."],
       why: ["لأن الخطوط دي هي اللي بتربط مناطق إدارية مختلفة، وأي انقطاع فيها بيأثر على أكتر من جهة."] },
 run: function () {
  var multi = LINES.filter(function (l) { return l.govCross.length >= 3; });
  var kmSum = sum(multi.map(function (l) { return l.len; }));
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("محافظات", "Governorates"), t("كم", "km")],
     multi.sort(function (a, b) { return b.len - a.len; }).map(function (l) { return [esc(l.name), String(l.kv), fmt(l.govCross.length, 0), fmt(l.len, 1)]; })) +
     "<p>" + t("الإجمالي: " + multi.length + " خطاً، " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + " من الطول).",
       "Total: " + multi.length + " lines, " + km(kmSum) + " (" + pct(kmSum / TOT.km * 100) + " of length).") + "</p>",
   f: t("خطوط ≥ 3 محافظات = " + multi.length + " من 33 = " + fmt(multi.length / 33 * 100, 1) + "%؛ وطولها " + fmt(kmSum, 1) + " كم = " + fmt(kmSum / TOT.km * 100, 1) + "%",
     "lines across ≥ 3 governorates = " + multi.length + " of 33 = " + fmt(multi.length / 33 * 100, 1) + "%; their length " + fmt(kmSum, 1) + " km = " + fmt(kmSum / TOT.km * 100, 1) + "%"),
   as: t("عدد المحافظات بالعيّنات على مضلعات مبسطة، ومحافظة صغيرة على المسار ممكن تتفوّت.",
     "Governorate counts come from samples on simplified polygons; a small governorate on the path can be missed."),
   cn: t("خطوط قليلة عابرة لثلاث محافظات أو أكثر لكنها تحمل ثلث الطول تقريباً: الشبكة مبنية على محاور قليلة طويلة، مش على وصلات محلية كثيرة.",
     "Few lines cross three or more governorates yet they carry about a third of the length: the network rests on a few long corridors rather than many local links.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["أعلى طول لكل عقدة على مستوى المحافظات", "The highest kilometres per node across governorates"],
 s: ["المحافظات اللي فيها أكبر امتداد خطوط لكل عقدة موجودة.", "The governorates with the largest line extent per existing node."],
 ex: { what: ["ترتيب المحافظات حسب كيلومترات الخطوط لكل عقدة، وأعلى ثلاث.",
        "Governorates ranked by kilometres of line per node, top three."],
       ana: ["زي منطقة فيها محطة واحدة بتخدم مساحة كبيرة: كل محطة بتشيل عبء امتداد كبير.",
        "Like an area with one station serving a wide space: each station carries a large extent."],
       why: ["لأن المحافظات دي هي اللي فيها أقل تغطية نسبية، وأي عقدة جديدة فيها بتخدم مسافة أكبر."] },
 run: function () {
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  var rows = GOVS.map(function (g) { return { g: g, n: byNodes[g.id] || 0, km: GOV_KM[g.id] || 0 }; })
    .filter(function (r) { return r.n > 0; }).map(function (r) { r.per = r.km / r.n; return r; })
    .sort(function (a, b) { return b.per - a.per; });
  var top = rows.slice(0, 3);
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("عقد", "Nodes"), t("كم/عقدة", "km per node")],
     top.map(function (r) { return [esc(govName(r.g)), fmt(r.km, 1), fmt(r.n, 0), fmt(r.per, 1)]; })),
   f: t("أعلى ثلاث قيم لـ(كيلومترات المحافظة ÷ عدد عقدها): " + top.map(function (r) { return fmt(r.per, 1); }).join(" · ") + " كم لكل عقدة",
     "the top three values of (governorate kilometres ÷ its nodes): " + top.map(function (r) { return fmt(r.per, 1); }).join(" · ") + " km per node"),
   as: t("القسمة على عدد العقد داخل المحافظة فقط؛ العقدة على الحدود بتُحسب مرة واحدة.",
     "Divided by nodes inside the governorate only; a border node is counted once."),
   cn: t("أعلى ثلاث محافظات في الطول لكل عقدة هي الأقل تغطية نسبياً: عقدة واحدة فيها بتخدم عشرات الكيلومترات، فإضافة عقدة هناك بتغيّر النسبة أكتر من أي مكان تاني.",
     "The top three governorates by kilometres per node are the least covered relatively: one node there serves tens of kilometres, so adding a node there changes the ratio more than anywhere else.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["حصة أعلى ثلاث محافظات من الطول", "The top three governorates' share of length"],
 s: ["تركيز الطول في أعلى ثلاث محافظات مقابل باقي الـ24.", "Length concentration in the top three governorates against the other 24."],
 ex: { what: ["نسبة الطول الكلي اللي بيقع في أعلى ثلاث محافظات.",
        "The share of total length falling in the top three governorates."],
       ana: ["زي ما تلاقي تلت الطرق في ثلاث محافظات: رقم بيقول إن الاستثمار متوزع بشكل غير متساوٍ.",
        "Like finding a third of the roads in three governorates: a figure showing investment is unevenly spread."],
       why: ["لأنه بيوضح إن أي قراءة لمتوسط الطول لكل محافظة مش هتوصف الواقع."] },
 run: function () {
  var rows = GOVS.map(function (g) { return { g: g, km: GOV_KM[g.id] || 0 }; }).sort(function (a, b) { return b.km - a.km; });
  var top3 = sum(rows.slice(0, 3).map(function (r) { return r.km; }));
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("الحصة", "Share")],
     rows.slice(0, 3).map(function (r) { return [esc(govName(r.g)), fmt(r.km, 1), pct(r.km / TOT.km * 100)]; })
       .concat([[t("باقي 24", "the other 24"), fmt(TOT.km - top3 - GOV_OUT, 1), pct((TOT.km - top3 - GOV_OUT) / TOT.km * 100)]])),
   f: t("حصة أعلى ثلاث = " + fmt(top3, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(top3 / TOT.km * 100, 1) + "%",
     "top-three share = " + fmt(top3, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(top3 / TOT.km * 100, 1) + "%"),
   as: t("المقام هو الطول الكلي بما فيه الكيلومترات خارج المضلعات؛ والباقي محسوب بطرحها.",
     "The denominator is the full length including kilometres outside polygons, and the remainder is derived by subtraction."),
   cn: t("ثلاث محافظات بتحمل " + pct(top3 / TOT.km * 100) + " من الطول: تركيز عالٍ يعني أن أي حديث عن «الشبكة في المحافظات» لازم يبدأ من الثلاث دول.",
     "Three governorates carry " + pct(top3 / TOT.km * 100) + " of the length: that concentration means any discussion of 'the network across governorates' must start with those three.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["محافظات بلا خط 500 ك.ف", "Governorates with no 500 kV line"],
 s: ["المحافظات اللي فيها خطوط 225 فقط ولا يوجد فيها أي كيلومتر 500.", "Governorates with only 225 kV lines and no 500 kV kilometres."],
 ex: { what: ["المحافظات اللي الجهد العالي مابيعديش فيها، وطول الخطوط المتوسطة فيها.",
        "Governorates the high voltage does not cross, and their medium-voltage length."],
       ana: ["زي حي بياخد كهرباء من محول فرعي ومش متوصل بالشبكة الرئيسية مباشرة.",
        "Like a district fed from a sub-transformer without a direct connection to the main grid."],
       why: ["لأنها المحافظات اللي بتتغذى من مستوى واحد، فأي مشكلة في المستوى ده بتأثر عليها مباشرة."] },
 run: function () {
  var rows = GOVS.map(function (g) {
    var k5 = 0, k2 = 0;
    LINES.forEach(function (l) { var part = l.govKm[g.id] || 0; if (l.kv >= 400) k5 += part; else k2 += part; });
    return { g: g, k5: k5, k2: k2 };
  }).filter(function (r) { return r.k2 > 1 && r.k5 < 1; }).sort(function (a, b) { return b.k2 - a.k2; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم 225", "225 kV km"), t("كم 500", "500 kV km")],
     rows.map(function (r) { return [esc(govName(r.g)), fmt(r.k2, 1), fmt(r.k5, 1)]; })) +
     "<p>" + t("العدد: " + rows.length + " محافظة.", "Count: " + rows.length + " governorates.") + "</p>",
   f: t("محافظة بلا 500 = كيلومترات 500 فيها < 1 كم وكيلومترات 225 > 1 كم = " + rows.length + " محافظة",
     "a governorate without 500 kV = under 1 km at 500 and over 1 km at 225 = " + rows.length + " governorates"),
   as: t("العتبة 1 كم اختيار هذا البرنامج لتفادي بقايا العيّنات عند الحدود.",
     "The 1 km threshold is this app's choice to avoid sampling remnants at borders."),
   cn: t("المحافظات دي بتتغذى من مستوى واحد فقط، وهي في الدلتا والقناة: أي انقطاع في مستوى 225 بيأثر عليها بدون بديل عالي الجهد في نفس المحافظة.",
     "These governorates are fed at one level only, all in the Delta and canal zone: a 225 kV outage hits them with no high-voltage alternative inside the governorate.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["المحافظات اللي بيعدي فيها كل خط دولي: العدد والطول", "Governorates per international link: count and length"],
 s: ["مقارنة عدد المحافظات اللي بيعبرها كل خط دولي وطول الجزء الداخلي.", "Comparing the governorate count each link crosses and its internal length."],
 ex: { what: ["لكل خط دولي: كام محافظة بيعبرها وطول الجزء اللي جوه مصر.",
        "For each link: how many governorates it crosses and the length inside Egypt."],
       ana: ["زي ما تقارن مسارين دوليين: واحد بيدخل من منفذ ويمشي في محافظة واحدة، والتاني بيعبر أربع محافظات.",
        "Like comparing two international routes: one enters at a border post and stays in one governorate, the other crosses four."],
       why: ["لأن عدد المحافظات بيفسّر حجم التنسيق المطلوب لأي عمل على الخط ده."] },
 run: function () {
  var rows = TOT.intl.map(function (l) {
    var inside = sum(Object.keys(l.govKm).filter(function (k) { return k !== "OUT"; }).map(function (k) { return l.govKm[k]; }));
    var n = Object.keys(l.govKm).filter(function (k) { return k !== "OUT" && l.govKm[k] > 1; }).length;
    return [esc(l.name), fmt(n, 0), fmt(inside, 1), fmt(l.len - inside, 1)];
  });
  return {
   html: tbl([t("الخط", "Line"), t("محافظات", "Governorates"), t("داخل المضلعات", "Inside polygons"), t("خارجها", "Outside")], rows),
   f: t("لكل خط: عدد المحافظات اللي فيها > 1 كم، والطول داخل المضلعات مقابل خارجها؛ المجموع = طول الخط",
     "per link: governorates holding > 1 km, and the length inside polygons against outside; the two add up to the line length"),
   as: t("الطول داخل المضلعات بيشمل أجزاء قريبة من الساحل، فقد تكون إزاحة هندسية لا أرضاً مصرية بالمعنى الدقيق.",
     "The inside-polygon length includes coastal offsets, so some of it may be a geometric shift rather than Egyptian soil in the strict sense."),
   cn: t("خط السعودية هو الأطول والأكثر عبوراً للمحافظات، وخط الأردن قصير وبيمر في محافظة واحدة تقريباً: نفس النوع من البنية بتكلفة تنسيق مختلفة تماماً.",
     "The Saudi link is the longest and crosses the most governorates while the Jordanian one is short and stays in about one: the same kind of asset with very different coordination loads.")
  };
 }
});

ana({
 sec: "gov2",
 t: ["محافظات فيها أكتر من عقدة واحدة", "Governorates holding more than one node"],
 s: ["المحافظات اللي فيها عقدتان، ومقارنة ذلك بمتوسط العقد لكل محافظة.", "The governorates with two nodes, against the mean nodes per governorate."],
 ex: { what: ["عدد المحافظات اللي فيها أكتر من عقدة، وأسماؤها، ومتوسط العقد لكل محافظة فيها عقد.",
        "How many governorates hold more than one node, which they are, and the mean nodes per governorate that has any."],
       ana: ["زي ما تعد الأحياء اللي فيها أكتر من محطة: قليلة، والباقي محطة واحدة.",
        "Like counting districts with more than one station: few, with the rest having one."],
       why: ["لأنه بيقول إن التغطية في الملف عقدة لكل محافظة تقريباً، وإن الكثافة العالية استثناء."] },
 run: function () {
  var byNodes = {};
  NODES.forEach(function (n) { var g = govOf([n.lon, n.lat]); if (g) byNodes[g.id] = (byNodes[g.id] || 0) + 1; });
  var rows = GOVS.filter(function (g) { return (byNodes[g.id] || 0) > 1; });
  var withAny = GOVS.filter(function (g) { return (byNodes[g.id] || 0) > 0; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("عقد", "Nodes")],
     rows.map(function (g) { return [esc(govName(g)), fmt(byNodes[g.id], 0)]; })) +
     "<p>" + t("متوسط العقد لكل محافظة فيها عقد = " + fmt(NODES.length / withAny.length, 2) + ".",
       "Mean nodes per governorate that has any = " + fmt(NODES.length / withAny.length, 2) + ".") + "</p>",
   f: t("محافظات فيها > 1 عقدة = " + rows.length + " من " + withAny.length + " محافظة فيها عقد؛ والمتوسط = " + NODES.length + " ÷ " + withAny.length + " = " + fmt(NODES.length / withAny.length, 2),
     "governorates with > 1 node = " + rows.length + " of " + withAny.length + " that have any; mean = " + NODES.length + " ÷ " + withAny.length + " = " + fmt(NODES.length / withAny.length, 2)),
   as: t("العدّ بالنقاط مش بالأسماء؛ النقطة المسجّلة بالاسم المكرر (Ras Gharib في موقع أسيوط) بتُحسب نقطة في محافظة أسيوط.",
     "Counted by points, not names; the point labelled with the duplicated name (Ras Gharib at Asyut's position) counts as a point in Asyut."),
   cn: t("متوسط العقد لكل محافظة فيها عقد أقل من 1.5: الملف بيحط عقدة أو اتنين في المحافظة، فالشبكة موصوفة على مستوى المحطات الرئيسية فقط.",
     "The mean sits below 1.5 nodes per governorate that has any: the file places one or two nodes per governorate, describing the network at the level of major stations only.")
  };
 }
});
