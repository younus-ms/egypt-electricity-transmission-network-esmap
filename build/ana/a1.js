/* ============================================================================
   Analyses 1–17: the network as a whole, and voltage
   ========================================================================== */
sec("net", "الشبكة ككل", "The network as a whole");

ana({
 sec: "net",
 t: ["إجمالي طول المسار في الملف", "Total route length in the file"],
 s: ["مجموع أطوال الخطوط الـ33 بالكيلومتر، محسوباً من إحداثيات كل خط.", "The sum of the 33 lines' lengths in kilometres, computed from each line's coordinates."],
 ex: { what: ["طول مسار الشبكة: لو مشيت على كل خط من أوله لآخره وحطيت الأطوال ورا بعض، تطلع كام كيلومتر.",
        "The route length of the network: if you walked every line end to end and put the lengths together, how many kilometres you get."],
       ana: ["زي ما تقيس مجموع أطوال الشوارع في حي: مش مساحة الحي، لكن مجموع أطوال الشوارع نفسها.",
        "Like adding up the lengths of the streets in a district: not the area of the district, but the streets themselves."],
       why: ["ده الرقم الأساسي اللي بيتبني عليه كل متوسط وكثافة بعد كده، ولازم يكون منسوباً لطريقة حسابه.",
        "This is the base figure behind every average and density that follows, and it has to be attributed to its method."] },
 run: function () {
  var top = LINES.slice().sort(function (a, b) { return b.len - a.len; }).slice(0, 3);
  var rows = top.map(function (l) { return [esc(l.name), l.kv + " kV", fmt(l.len, 1), pct(l.len / TOT.km * 100)]; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("كم", "km"), t("الحصة", "Share")], rows) +
     "<p>" + t("مجموع أطوال 33 خطاً = <b>" + km(TOT.km) + "</b>، وأطول ثلاثة خطوط وحدها بتشكّل " + pct(sum(top.map(function (l) { return l.len; })) / TOT.km * 100) + " من الإجمالي.",
       "The 33 lengths add up to <b>" + km(TOT.km) + "</b>, and the three longest lines alone make up " + pct(sum(top.map(function (l) { return l.len; })) / TOT.km * 100) + " of the total.") + "</p>",
   f: t("الطول الإجمالي = Σ طول(الخط) لكل الخطوط = " + fmt(TOT.km, 1) + " كم؛ وطول الخط = Σ مسافة(نقطة، النقطة اللي بعدها) على هندسة الخط.",
     "total length = Σ length(line) over all lines = " + fmt(TOT.km, 1) + " km; length(line) = Σ distance(vertex, next vertex) along the line's geometry."),
   as: t("كل خط ممثّل بهندسته في الملف؛ معظم الخطوط مستقيمة بين نقطتين، فطولها هو المسافة المستقيمة بين العقدتين وليس طول المسار على الأرض.",
     "Each line is represented by its geometry in the file; most lines are straight between two points, so the length is the straight-line distance between the two nodes, not the ground route."),
   cn: t("الرقم ده هو طول المسار كما ترسمه البيانات، ومش طول الشبكة الحقيقية على الأرض. الفرق بينهم مش معروف من الملف، وعشان كده مانستخدمش الرقم ده في أي حساب قدرة.",
     "This figure is the route length as the data draws it, not the real network on the ground. The difference is unknown from the file, which is why the figure is never used for any capacity calculation.")
  };
 }
});

ana({
 sec: "net",
 t: ["عدد الخطوط وعدد العقد — والفرق بين العدّتين", "Line count and node count — and why the two differ"],
 s: ["33 خطاً، و27 نقطة عقدة، و26 اسم عقدة مختلف، و30 اسماً مذكوراً في الخطوط.", "33 lines, 27 node points, 26 distinct point names, and 30 names used by the lines."],
 ex: { what: ["الخطوط حواف، والعقد نقاط. العدّ بيختلف حسب إيه اللي بتعدّه: نقاط على الخريطة، ولا أسماء، ولا أسماء استخدمتها الخطوط.",
        "Lines are edges, nodes are points. The count depends on what you count: points on the map, distinct names, or names the lines use."],
       ana: ["زي محطة قطار اسمها مكتوب على لوحة مرتين: عدّ اللوحات مش عدّ المحطات.",
        "Like a station whose name is written on two signs: counting signs is not counting stations."],
       why: ["لأن كل تحليل تالي بيعتمد على العدّة الصح. لو قلت «27 محطة» وأنت بتعدّ نقاط، فيه اسم مكرر واحد ونقطة واحدة مش محطة.",
        "Because every later analysis depends on the right count. Saying '27 stations' when you are counting points hides one duplicated name and one point that is not a station."] },
 run: function () {
  var ptNames = {}, dup = [];
  NODES.forEach(function (n) { if (ptNames[n.name]) dup.push(n.name); ptNames[n.name] = 1; });
  var unlocated = VLIST.filter(function (v) { return !v.pts.length; });
  return {
   html: tbl([t("العدّة", "Count"), t("القيمة", "Value")], [
     [t("خطوط (حواف)", "lines (edges)"), fmt(TOT.lines, 0)],
     [t("نقاط عقد في الملف", "node points in the file"), fmt(TOT.nodes, 0)],
     [t("أسماء عقد مختلفة للنقاط", "distinct point names"), fmt(Object.keys(ptNames).length, 0)],
     [t("أسماء مذكورة في الخطوط", "names used by lines"), fmt(TOT.uniq, 0)],
     [t("أسماء مذكورة بلا نقطة", "names used with no point"), fmt(unlocated.length, 0) + " (" + unlocated.map(function (v) { return esc(v.name); }).join("، ") + ")"],
     [t("أسماء مكررة بين النقاط", "names duplicated among points"), fmt(dup.length, 0) + (dup.length ? " (" + esc(dup[0]) + ")" : "")]
    ]),
   f: t("عدد الأسماء المذكورة = |{اسم في الخطوط}| = " + TOT.uniq + "؛ عدد النقاط = " + TOT.nodes + "؛ عدد الأسماء المختلفة للنقاط = " + Object.keys(ptNames).length,
     "names used = |{names in lines}| = " + TOT.uniq + "; points = " + TOT.nodes + "; distinct point names = " + Object.keys(ptNames).length),
   as: t("الهوية بتاعة العقدة هي اسمها كما كتبه الملف، لأن الملف مافيهوش معرّف رقمي للعقدة.",
     "A node's identity is its name as the file writes it, because the file has no numeric node identifier."),
   cn: t("الملف بيوصف 33 خطاً بين 30 اسماً، 26 منهم لهم نقاط على الخريطة. أي جملة عن «عدد المحطات» لازم تقول أي عدّة بتستخدم.",
     "The file describes 33 lines among 30 names, 26 of which have points on the map. Any sentence about 'the number of stations' must say which count it uses.")
  };
 }
});

ana({
 sec: "net",
 t: ["الطول موزّع على مستويي الجهد", "Length split across the two voltage levels"],
 s: ["500 ك.ف: 22 خطاً و2,945.9 كم؛ 225 ك.ف: 11 خطاً و676.0 كم.", "500 kV: 22 lines and 2,945.9 km; 225 kV: 11 lines and 676.0 km."],
 ex: { what: ["كام كيلومتر من المسار على كل مستوى جهد، وكل مستوى كام خطاً.",
        "How many kilometres of route sit on each voltage level, and how many lines each level has."],
       ana: ["زي ما تقسم طرق المدينة إلى سريع ومحلي: عدد الطرق مش هو الطول، والاتنين بيفسّروا حاجات مختلفة.",
        "Like splitting a city's roads into motorways and local streets: the number of roads is not the length, and each explains something different."],
       why: ["عشان تعرف هل الشبكة مبنية للنقل لمسافات طويلة (جهد عالي) ولا للتوزيع الإقليمي (جهد أقل).",
        "So you know whether the network is built for long-distance transfer (high voltage) or regional distribution (lower voltage)."] },
 run: function () {
  var b5 = TOT.byKv[500], b2 = TOT.byKv[225];
  return {
   html: tbl([t("الجهد", "kV"), t("خطوط", "lines"), t("كم", "km"), t("حصة الطول", "share of km"), t("متوسط طول الخط", "mean line km")], [
     ["500", fmt(b5.n, 0), fmt(b5.km, 1), pct(b5.km / TOT.km * 100), fmt(mean(b5.lens), 1)],
     ["225", fmt(b2.n, 0), fmt(b2.km, 1), pct(b2.km / TOT.km * 100), fmt(mean(b2.lens), 1)]
    ]),
   f: t("حصة 500 = " + fmt(b5.km, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(b5.km / TOT.km * 100, 2) + "%",
     "500 kV share = " + fmt(b5.km, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(b5.km / TOT.km * 100, 2) + "%"),
   as: t("الجهد مأخوذ من حقل transmissionPower كما هو في الملف، والقيمة 225 ك.ف مسجّلة كما وردت دون تصحيح إلى 220.",
     "Voltage comes from the transmissionPower field as the file has it; the value 225 kV is recorded as published, not corrected to 220."),
   cn: t("خطوط 225 ك.ف أكتر عدداً (11 من 33) لكنها أقل من خُمس الطول؛ الطول الطويل كله تقريباً على 500 ك.ف.",
     "225 kV lines are more numerous (11 of 33) but hold less than a fifth of the length; nearly all the long reaches are at 500 kV.")
  };
 }
});

ana({
 sec: "net",
 t: ["كيلومتر-دائرة: الطول مع عدد الدوائر", "Circuit-kilometres: length with the number of circuits"],
 s: ["الطول 3,621.8 كم، وكيلومتر-الدائرة 4,411.0 كم-دائرة، أي 1.22 ضعفاً.", "Route length 3,621.8 km, circuit-kilometres 4,411.0, i.e. 1.22 times."],
 ex: { what: ["الخط المزدوج الدائرة بيشيل دائرتين على نفس المسار، فطوله «كيلومتر-دائرة» بيساوي ضعف طول مساره.",
        "A double-circuit line carries two circuits on the same route, so its circuit-kilometres are twice its route length."],
       ana: ["زي طريق فيه حارتين: طول الطريق 100 كم، لكن مجموع أطوال الحارات 200 كم.",
        "Like a road with two lanes: the road is 100 km long, but the lanes add up to 200 km."],
       why: ["لأن مقارنة شبكة بأخرى بعدد الكيلومترات بس بتظلم الشبكة اللي فيها دوائر مزدوجة؛ كيلومتر-الدائرة بيعدّل المقارنة.",
        "Because comparing networks by route kilometres alone penalises one that uses double circuits; circuit-kilometres correct that."] },
 run: function () {
  var dbl = LINES.filter(function (l) { return l.circuits === 2; });
  var dblKm = sum(dbl.map(function (l) { return l.len; }));
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("طول المسار", "route length"), km(TOT.km)],
     [t("كيلومتر-دائرة", "circuit-km"), fmt(TOT.ckm, 1) + t(" كم-دائرة", " circuit-km")],
     [t("خطوط مزدوجة", "double-circuit lines"), fmt(dbl.length, 0) + " (" + pct(dbl.length / 33 * 100) + ")"],
     [t("طول الخطوط المزدوجة", "double-circuit route km"), km(dblKm) + " (" + pct(dblKm / TOT.km * 100) + ")"]
    ]) + "<p>" + t("الخطوط المزدوجة: " + dbl.map(function (l) { return esc(l.name) + " (" + l.kv + ")"; }).join("، ") + ".",
      "The double-circuit lines: " + dbl.map(function (l) { return esc(l.name) + " (" + l.kv + ")"; }).join(", ") + ".") + "</p>",
   f: t("كيلومتر-دائرة = Σ (طول الخط × عدد دوائره) = " + fmt(TOT.km, 1) + " × 1 + " + fmt(dblKm, 1) + " × 1 إضافية = " + fmt(TOT.ckm, 1),
     "circuit-km = Σ (line length × circuits) = " + fmt(TOT.km, 1) + " × 1 + " + fmt(dblKm, 1) + " × 1 extra = " + fmt(TOT.ckm, 1)),
   as: t("عدد الدوائر مأخوذ من حقل lineType (single = 1، double = 2)؛ الملف مابيقولش إذا كان الخط المزدوج بيشيل دائرتين على نفس الأبراج ولا على أبراج منفصلة.",
     "Circuit count comes from the lineType field (single = 1, double = 2); the file does not say whether a double line shares towers or uses separate ones."),
   cn: t("كيلومتر-الدائرة أعلى من طول المسار بـ22% بس، لأن الخطوط المزدوجة خمسة فقط وأطوالها قصيرة نسبياً. أي مقارنة مع شبكة تانية لازم تستخدم نفس المقياس.",
     "Circuit-kilometres exceed route kilometres by only 22%, because just five lines are double and their routes are relatively short. Any comparison with another network must use the same measure.")
  };
 }
});

ana({
 sec: "net",
 t: ["أطول خط في الشبكة", "The longest line in the network"],
 s: ["Obour – Tabuk بطول 624.6 كم، وهو أيضاً خط الربط مع السعودية.", "Obour – Tabuk at 624.6 km, which is also the link to Saudi Arabia."],
 ex: { what: ["الخط اللي مساره أطول من أي خط تاني، وحصته من طول الشبكة كلها.",
        "The line whose route is longer than any other, and its share of the whole network's length."],
       ana: ["زي أطول طريق سريع في بلد: رقم واحد، لكنه بيشرح جزء كبير من إجمالي الطرق.",
        "Like the longest motorway in a country: one figure, but it explains a large part of the total road length."],
       why: ["عشان تعرف إن رقم واحد ممكن يحرّك المتوسط والإجمالي، وإن حذفه أو خطأ فيه بيغيّر صورة الشبكة.",
        "So you know one record can move the mean and the total, and that an error in it changes the picture of the network."] },
 run: function () {
  var l = LINES.slice().sort(function (a, b) { return b.len - a.len; })[0];
  var others = LINES.filter(function (x) { return x !== l; });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("الخط", "line"), esc(l.name)],
     [t("الجهد والنوع", "voltage and type"), l.kv + " kV · " + l.type],
     [t("الطول", "length"), km(l.len)],
     [t("حصته من الشبكة", "share of the network"), pct(l.len / TOT.km * 100)],
     [t("متوسط باقي الخطوط", "mean of the other lines"), km(mean(others.map(function (x) { return x.len; })))],
     [t("نقاط هندسته", "geometry vertices"), String(l.coords.length)]
    ]),
   f: t("الحصة = " + fmt(l.len, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(l.len / TOT.km * 100, 2) + "%",
     "share = " + fmt(l.len, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(l.len / TOT.km * 100, 2) + "%"),
   as: t("الطول محسوب من هندسة الخط كما في الملف، والخط بيمر على 5 نقاط هندسية فقط، فهو تقريب لمسار حقيقي.",
     "Length is computed from the line's geometry as in the file; it has only 5 vertices, so it approximates a real route."),
   cn: t("خط واحد بيمثّل " + pct(l.len / TOT.km * 100) + " من الشبكة: أي تحليل حساس للأطوال الطويلة لازم يذكر إن ده الخط المسؤول.",
     "One line accounts for " + pct(l.len / TOT.km * 100) + " of the network: any analysis sensitive to long routes must name this line as the driver.")
  };
 }
});

ana({
 sec: "net",
 t: ["أقصر خط، والفرق بين الأقصر والأطول", "The shortest line, and the spread to the longest"],
 s: ["Cairo – Gizah بطول 3.7 كم، وأطول خط 624.6 كم: 169 ضعفاً.", "Cairo – Gizah at 3.7 km against 624.6 km at the top: 169 times."],
 ex: { what: ["أقصر خط في الشبكة، ونسبة طول أطول خط إليه.",
        "The shortest line in the network and the ratio of the longest line to it."],
       ana: ["زي أقصر وأطول مشوار في يوم واحد: الاتنين مشاوير، لكن مقارنتهم ببعض مالهاش معنى من غير سياق.",
        "Like the shortest and longest trip in one day: both are trips, but comparing them is meaningless without context."],
       why: ["عشان تعرف إن الشبكة فيها وصلات قصيرة جداً جوه المدن جنب امتدادات صحراوية طويلة، وإن المتوسط بينهم مش رقم مفيد لوحده.",
        "So you know the network mixes very short in-city links with long desert reaches, and that an average across them is not useful alone."] },
 run: function () {
  var s0 = LINES.slice().sort(function (a, b) { return a.len - b.len; })[0];
  var s1 = LINES.slice().sort(function (a, b) { return b.len - a.len; })[0];
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أقصر خط", "shortest line"), esc(s0.name) + " · " + s0.kv + " kV"],
     [t("طوله", "its length"), km(s0.len)],
     [t("أطول خط", "longest line"), esc(s1.name)],
     [t("طوله", "its length"), km(s1.len)],
     [t("النسبة", "ratio"), fmt(s1.len / s0.len, 1) + "×"]
    ]),
   f: t("النسبة = " + fmt(s1.len, 1) + " ÷ " + fmt(s0.len, 1) + " = " + fmt(s1.len / s0.len, 1),
     "ratio = " + fmt(s1.len, 1) + " ÷ " + fmt(s0.len, 1) + " = " + fmt(s1.len / s0.len, 1)),
   as: t("القيمتان محسوبتان بنفس الطريقة من هندسة الملف، فالفرق بينهما فرق في البيانات نفسها مش في الحساب.",
     "Both values use the same method on the file's geometry, so the difference is in the data, not in the arithmetic."),
   cn: t("الشبكة فيها مدى واسع جداً (3.7 كم إلى 624.6 كم)؛ أي «متوسط طول خط» لازم يظهر جنبه الوسيط أو التوزيع، وإلا بيضلّل.",
     "The network spans a very wide range (3.7 km to 624.6 km); any 'mean line length' must appear next to the median or the distribution, or it misleads.")
  };
 }
});

ana({
 sec: "net",
 t: ["المتوسط مقابل الوسيط لطول الخط", "Mean against median line length"],
 s: ["المتوسط 109.8 كم، والوسيط 75.8 كم: فرق 34.0 كم لصالح المتوسط.", "Mean 109.8 km, median 75.8 km: the mean sits 34.0 km higher."],
 ex: { what: ["المتوسط بيجمع كل الأطوال ويقسم على العدد؛ الوسيط هو الرقم اللي في نص القائمة.",
        "The mean adds every length and divides by the count; the median is the middle value in the sorted list."],
       ana: ["زي متوسط دخل عشرة أشخاص فيهم واحد مليونير: المتوسط بيطلع عالي جداً، والوسيط بيقول الحقيقة عن التسعة الباقيين.",
        "Like the average income of ten people including one millionaire: the mean shoots up while the median describes the other nine."],
       why: ["لأن الفرق بين المتوسط والوسيط بيقول إن فيه خطوطاً طويلة قليلة بتشد المتوسط لفوق؛ وده تفسير للشكل اللي على الخريطة.",
        "Because the gap between them shows a few long lines pulling the mean up; that explains the shape on the map."] },
 run: function () {
  var m = mean(derived().lens), md = median(derived().lens);
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("متوسط طول الخط", "mean line length"), km(m)],
     [t("وسيط طول الخط", "median line length"), km(md)],
     [t("الفرق", "difference"), km(m - md)],
     [t("عدد الخطوط أطول من المتوسط", "lines longer than the mean"), fmt(LINES.filter(function (l) { return l.len > m; }).length, 0) + " / 33"]
    ]),
   f: t("المتوسط = " + fmt(TOT.km, 1) + " ÷ 33 = " + fmt(m, 2) + " كم؛ الوسيط = القيمة رقم 17 في القائمة المرتبة = " + fmt(md, 1) + " كم",
     "mean = " + fmt(TOT.km, 1) + " ÷ 33 = " + fmt(m, 2) + " km; median = the 17th value in the sorted list = " + fmt(md, 1) + " km"),
   as: t("الحساب على 33 خطاً كلها بلا استثناء، بلا ترجيح بالجهد أو بعدد الدوائر.",
     "Computed over all 33 lines with no weighting by voltage or circuit count."),
   cn: t("أغلب الخطوط أقصر من المتوسط (أقل من نصفها فوقه)، فالوسيط أصدق وصفاً للخط «النموذجي» في هذا الملف.",
     "Most lines are shorter than the mean (fewer than half sit above it), so the median describes the 'typical' line in this file more honestly.")
  };
 }
});

ana({
 sec: "net",
 t: ["توزيع أطوال الخطوط في فئات", "The distribution of line lengths in bands"],
 s: ["أغلب الخطوط أقصر من 100 كم، والكيلومترات متركزة في الفئات الطويلة.", "Most lines are shorter than 100 km, while the kilometres sit in the long bands."],
 ex: { what: ["كام خط في كل فئة طول، وكام كيلومتر في كل فئة.",
        "How many lines fall in each length band, and how many kilometres each band holds."],
       ana: ["زي ما تعدّ العربيات في طريق: عدد كبير عربيات مشاوير قصيرة، وقليل منها مشاوير طويلة بتعمل أغلب الكيلومترات.",
        "Like counting cars on a road: many short trips, few long ones, and the long ones produce most of the kilometres."],
       why: ["لأن العدد والطول بيدّوا صورتين مختلفتين لنفس الشبكة، والاتنين مطلوبين عشان تفهم التركيز.",
        "Because count and length give two different pictures of the same network, and both are needed to see the concentration."] },
 run: function () {
  var bins = histBins(), totalN = 33, totalKm = TOT.km;
  var cumN = 0, cumKm = 0;
  var rows = bins.map(function (b) {
    cumN += b.n; cumKm += b.km;
    return [b.label + " km", fmt(b.n, 0), pct(b.n / totalN * 100), fmt(b.km, 1), pct(cumKm / totalKm * 100) + " " + t("تراكمي", "cumulative")];
  });
  return {
   html: tbl([t("الفئة", "Band"), t("خطوط", "lines"), t("نسبة الخطوط", "share of lines"), t("كم", "km"), t("نسبة الطول", "share of length")], rows),
   f: t("عدد الفئات 6؛ حدود الفئات 25 · 50 · 100 · 200 · 400 كم؛ مجموع الخطوط = 33 ومجموع الكيلومترات = " + fmt(totalKm, 1),
     "6 bands with edges at 25 · 50 · 100 · 200 · 400 km; the line counts sum to 33 and the kilometres to " + fmt(totalKm, 1)),
   as: t("حدود الفئات اختيار هذا البرنامج، مش حداً في البيانات؛ اختيار حدود تانية بيغيّر شكل التوزيع لكن مش القيم نفسها.",
     "The band edges are this app's choice, not the data's; other edges change the shape of the distribution, not the values."),
   cn: t("نصف الخطوط تقريباً أقصر من 100 كم، لكن الفئات الطويلة (200 كم وأكثر) بتحمل أغلب الكيلومترات — وده اللي بيخلي المتوسط أعلى من الوسيط.",
     "Roughly half the lines are shorter than 100 km, yet the long bands (200 km and over) carry most of the kilometres — which is why the mean sits above the median.")
  };
 }
});

ana({
 sec: "net",
 t: ["تركيز الطول: أعلى خمسة خطوط ومعامل جيني", "Length concentration: top five lines and the Gini coefficient"],
 s: ["أعلى خمسة خطوط بتحمل نسبة كبيرة من الطول، ومعامل جيني بيقيس عدم التكافؤ.", "The top five lines carry a large share of the length, and the Gini coefficient measures the inequality."],
 ex: { what: ["هل الطول موزّع بالتساوي على الخطوط ولا متركز في قليل منها؟ معامل جيني = 0 يعني تساوي تام، و1 يعني تركيز تام.",
        "Is the length spread evenly across lines or concentrated in a few? A Gini of 0 is perfect equality, 1 is total concentration."],
       ana: ["زي ما تقيس تركيز الفلوس: لو كل واحد معاه نفس المبلغ، جيني = 0؛ لو واحد معاه كل حاجة، جيني قريب من 1.",
        "Like measuring how concentrated money is: everyone equal gives 0, one person holding everything gives close to 1."],
       why: ["عشان تعرف إن متوسط الطول مش بيمثّل خطاً «عادي»، لأن الأطوال نفسها مش متساوية أصلاً.",
        "So you know the average length does not represent an 'ordinary' line, because the lengths themselves are unequal."] },
 run: function () {
  var sorted = LINES.slice().sort(function (a, b) { return b.len - a.len; });
  var top5 = sorted.slice(0, 5), top5km = sum(top5.map(function (l) { return l.len; }));
  var g = gini(derived().lens);
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أعلى 5 خطوط — كيلومترات", "top 5 lines — km"), km(top5km)],
     [t("حصتها من الطول", "their share of length"), pct(top5km / TOT.km * 100)],
     [t("حصتها من عدد الخطوط", "their share of lines"), pct(5 / 33 * 100)],
     [t("معامل جيني لأطوال الخطوط", "Gini of line lengths"), fmt(g, 3)]
    ]) + "<p>" + t("أعلى خمسة: " + top5.map(function (l) { return esc(l.name) + " (" + fmt(l.len, 1) + " كم)"; }).join("، ") + ".",
      "The top five: " + top5.map(function (l) { return esc(l.name) + " (" + fmt(l.len, 1) + " km)"; }).join(", ") + ".") + "</p>",
   f: t("جيني = (2 × Σ i·x_i) ÷ (n × Σ x) − (n+1) ÷ n، حيث x مرتبة تصاعدياً وn = 33 = " + fmt(g, 3),
     "Gini = (2 × Σ i·x_i) ÷ (n × Σ x) − (n+1) ÷ n with x sorted ascending and n = 33 = " + fmt(g, 3)),
   as: t("المعامل محسوب على 33 خطاً كوحدة واحدة، بلا ترجيح بعدد الدوائر أو الجهد.",
     "The coefficient treats the 33 lines as single units, with no weighting by circuits or voltage."),
   cn: t("الطول متركز: 15% من الخطوط بتحمل " + pct(top5km / TOT.km * 100) + " من الكيلومترات. أي حديث عن «متوسط» لازم يوضّح إنه متوسط غير متساوٍ.",
     "Length is concentrated: 15% of the lines carry " + pct(top5km / TOT.km * 100) + " of the kilometres. Any talk of an 'average' must say it is an uneven average.")
  };
 }
});

/* ---------------- voltage ---------------- */
sec("volt", "الجهد", "Voltage");

ana({
 sec: "volt",
 t: ["مستويات الجهد الموجودة في الملف", "The voltage levels present in the file"],
 s: ["مستويان فقط: 500 ك.ف و225 ك.ف. والملف بيسمّي التاني 225 بينما الجهد الاسمي في مصر 220 ك.ف.", "Two levels only: 500 kV and 225 kV, with the second labelled 225 where Egypt's nominal level is 220 kV."],
 ex: { what: ["مستويات الجهد المختلفة في الملف وعدد الخطوط عند كل مستوى.",
        "The distinct voltage levels in the file and how many lines each holds."],
       ana: ["زي ما تبص على لوحة كهرباء البيت: فيه خط 220 فولت للتجهيزات وخط تاني للغسالة؛ كل مستوى له استخدامه.",
        "Like looking at a home's electricity panel: one level for small appliances and another for the heavy load; each level has its use."],
       why: ["عشان تعرف إن الملف مبسّط لمستويين فقط، وإن أي تحليل للشبكة الحقيقية بمستوياتها المتعددة مش ممكن من هنا.",
        "So you know the file is simplified to two levels only, and that any analysis of the real multi-level network is not possible from it."] },
 run: function () {
  var rows = KV_LIST.map(function (kv) {
    var b = TOT.byKv[kv];
    return [String(kv), fmt(b.n, 0), fmt(b.km, 1), kv === 225 ? t("مكتوب في الملف 225؛ الاسمي في مصر 220", "written 225 in the file; nominal in Egypt 220") : t("مستوى عالي", "high level")];
  });
  return {
   html: tbl([t("الجهد ك.ف", "kV"), t("خطوط", "lines"), t("كم", "km"), t("ملاحظة", "Note")], rows),
   f: t("عدد المستويات = |{transmissionPower}| = " + KV_LIST.length + "؛ القيم: " + KV_LIST.join(" · "),
     "levels = |{transmissionPower}| = " + KV_LIST.length + "; values: " + KV_LIST.join(" · ")),
   as: t("القيم مأخوذة كما وردت؛ البرنامج مابيصحّحش 225 إلى 220 ولا بيضيف مستويات مش موجودة.",
     "Values are taken as published; the app neither corrects 225 to 220 nor adds levels that are not there."),
   cn: t("الملف بيغطي مستويين فقط، فهو وصف مبسّط لشبكة حقيقية فيها مستويات أكتر. كل رقم هنا بيتكلم عن المستويين دول بس.",
     "The file covers two levels only, so it is a simplified description of a real network with more levels. Every figure here speaks of those two levels only.")
  };
 }
});

ana({
 sec: "volt",
 t: ["حصة 500 ك.ف: من الطول مقابل من عدد الخطوط", "The 500 kV share: of length against of line count"],
 s: ["500 ك.ف = 81.3% من الطول لكن 66.7% فقط من عدد الخطوط.", "500 kV holds 81.3% of the length but only 66.7% of the lines."],
 ex: { what: ["نفس الفئة بنسبتين مختلفتين: نسبة من الكيلومترات، ونسبة من عدد الخطوط.",
        "The same class in two different shares: of the kilometres and of the line count."],
       ana: ["زي ما تقول إن عندك 5 عربيات نقل من 10 عربيات، لكنها بتحمل 80% من الحمولة: العدد مش الوزن.",
        "Like having 5 lorries out of 10 vehicles that carry 80% of the load: the count is not the weight."],
       why: ["عشان ماتقارنش شبكتين بعدد الخطوط العالية الجهد فقط؛ الطول هو اللي بيقول الوزن الحقيقي.",
        "So you never compare two networks by the number of high-voltage lines alone; length is what shows the real weight."] },
 run: function () {
  var b5 = TOT.byKv[500];
  return {
   html: tbl([t("المقياس", "Measure"), t("500 ك.ف", "500 kV"), t("225 ك.ف", "225 kV")], [
     [t("عدد الخطوط", "lines"), fmt(b5.n, 0), fmt(TOT.byKv[225].n, 0)],
     [t("نسبة الخطوط", "share of lines"), pct(b5.n / 33 * 100), pct(TOT.byKv[225].n / 33 * 100)],
     [t("الكيلومترات", "kilometres"), fmt(b5.km, 1), fmt(TOT.byKv[225].km, 1)],
     [t("نسبة الطول", "share of length"), pct(b5.km / TOT.km * 100), pct(TOT.byKv[225].km / TOT.km * 100)]
    ]),
   f: t("نسبة الخطوط = " + b5.n + " ÷ 33 = " + fmt(b5.n / 33 * 100, 1) + "%؛ نسبة الطول = " + fmt(b5.km, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(b5.km / TOT.km * 100, 1) + "%",
     "line share = " + b5.n + " ÷ 33 = " + fmt(b5.n / 33 * 100, 1) + "%; length share = " + fmt(b5.km, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(b5.km / TOT.km * 100, 1) + "%"),
   as: t("الاثنان محسوبان من نفس 33 خطاً، فالفرق بين النسبتين هو فرق في أطوال الخطوط مش في العدّ.",
     "Both are computed from the same 33 lines, so the difference between the shares comes from line lengths, not from the count."),
   cn: t("خطوط 500 ك.ف أقل عدداً لكنها بتحمل أغلب الطول، لأن الخطوط الطويلة كلها تقريباً على 500 ك.ف.",
     "500 kV lines are fewer in number but carry most of the length, because nearly every long line is at 500 kV.")
  };
 }
});

ana({
 sec: "volt",
 t: ["الخطوط مزدوجة الدائرة", "Double-circuit lines"],
 s: ["سبعة خطوط مزدوجة، منها اثنان على 225 ك.ف وخمسة على 500 ك.ف.", "Five double-circuit lines: two at 225 kV and three at 500 kV."],
 ex: { what: ["الخطوط اللي بتحمل دائرتين على نفس المسار، وحجمها في الشبكة.",
        "The lines carrying two circuits on one route, and their size in the network."],
       ana: ["زي كوبري فيه حارتين في كل اتجاه بدل كوبريين منفصلين: نفس المساحة، سعة أكبر.",
        "Like one bridge with two lanes each way instead of two separate bridges: same footprint, more capacity."],
       why: ["لأن الخط المزدوج معناه استثمار أقل في الأرض والأبراج لنفس القدرة، فمعرفة عدده بتقول حاجة عن كثافة الاستخدام.",
        "Because a double circuit means less land and fewer towers for the same capacity, so counting them says something about how intensively routes are used."] },
 run: function () {
  var dbl = LINES.filter(function (l) { return l.circuits === 2; });
  var byKv = {};
  dbl.forEach(function (l) { byKv[l.kv] = (byKv[l.kv] || 0) + 1; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("كم", "km")], dbl.map(function (l) { return [esc(l.name), String(l.kv), fmt(l.len, 1)]; })) +
     "<p>" + t("التوزيع حسب الجهد: " + Object.keys(byKv).map(function (k) { return k + " ك.ف: " + byKv[k]; }).join(" · ") + ".",
       "By voltage: " + Object.keys(byKv).map(function (k) { return k + " kV: " + byKv[k]; }).join(" · ") + ".") + "</p>",
   f: t("عدد المزدوجة = |{lineType = double}| = " + dbl.length + " من 33 = " + fmt(dbl.length / 33 * 100, 1) + "%",
     "double lines = |{lineType = double}| = " + dbl.length + " of 33 = " + fmt(dbl.length / 33 * 100, 1) + "%"),
   as: t("«مزدوج» مأخوذ من حقل lineType كما هو؛ الملف مابيقولش إذا كانت الدائرتان على نفس الأبراج.",
     "'Double' comes from the lineType field as published; the file does not say whether both circuits share towers."),
   cn: t("الخطوط المزدوجة قليلة (21% من الخطوط) وأطوالها محدودة، فكيلومتر-الدائرة أعلى من الطول المساري بنحو الخُمس فقط.",
     "Double-circuit lines are few (15% of lines) and short, so circuit-kilometres exceed route kilometres by only a limited margin.")
  };
 }
});

ana({
 sec: "volt",
 t: ["متوسط طول الخط حسب الجهد", "Mean line length by voltage"],
 s: ["متوسط خط 500 ك.ف 133.9 كم مقابل 61.5 كم لخط 225 ك.ف.", "The mean 500 kV line is 133.9 km against 61.5 km for 225 kV."],
 ex: { what: ["طول الخط «النموذجي» عند كل مستوى جهد.",
        "The length of a 'typical' line at each voltage level."],
       ana: ["زي الفرق بين خطوط الأتوبيس السريعة بين المدن وخطوط داخل المدينة: نفس الوسيلة، مسافات مختلفة.",
        "Like intercity coaches against city bus routes: same vehicle, different distances."],
       why: ["لأن الفرق بيقول إن الجهد العالي مستخدم للنقل الطويل، والجهد المتوسط للتوزيع الإقليمي القصير.",
        "Because the gap shows high voltage is used for long transfer while medium voltage serves short regional distribution."] },
 run: function () {
  var b5 = TOT.byKv[500], b2 = TOT.byKv[225];
  return {
   html: tbl([t("الجهد", "kV"), t("خطوط", "lines"), t("كم", "km"), t("المتوسط", "mean"), t("الوسيط", "median"), t("أطول خط", "longest")], [
     ["500", fmt(b5.n, 0), fmt(b5.km, 1), fmt(mean(b5.lens), 1), fmt(median(b5.lens), 1), fmt(Math.max.apply(null, b5.lens), 1)],
     ["225", fmt(b2.n, 0), fmt(b2.km, 1), fmt(mean(b2.lens), 1), fmt(median(b2.lens), 1), fmt(Math.max.apply(null, b2.lens), 1)]
    ]),
   f: t("المتوسط عند 500 = " + fmt(b5.km, 1) + " ÷ " + b5.n + " = " + fmt(mean(b5.lens), 2) + " كم؛ وعند 225 = " + fmt(b2.km, 1) + " ÷ " + b2.n + " = " + fmt(mean(b2.lens), 2) + " كم",
     "mean at 500 = " + fmt(b5.km, 1) + " ÷ " + b5.n + " = " + fmt(mean(b5.lens), 2) + " km; at 225 = " + fmt(b2.km, 1) + " ÷ " + b2.n + " = " + fmt(mean(b2.lens), 2) + " km"),
   as: t("المتوسط حسابي بسيط بلا ترجيح، وبيتأثر بالخطوط الطويلة القليلة، فمعاه الوسيط في نفس الجدول.",
     "A simple unweighted mean, sensitive to the few long lines, so the median is shown beside it."),
   cn: t("خط 500 ك.ف أطول من خط 225 ك.ف بأكثر من الضعف في المتوسط: الجهد العالي هو طبقة النقل الطويل في هذا الملف.",
     "A 500 kV line is more than twice as long as a 225 kV line on average: high voltage is the long-distance layer in this file.")
  };
 }
});

ana({
 sec: "volt",
 t: ["متوسط الجهد المرجّح بالطول", "Length-weighted mean voltage"],
 s: ["متوسط الجهد المرجّح بطول كل خط = 448.7 ك.ف — رقم وصفي لشكل الشبكة، مش قدرة.", "The length-weighted mean voltage is 448.6 kV — a descriptive index of shape, not a capacity."],
 ex: { what: ["لو كل كيلومتر في الشبكة صوّت لجهد الخط اللي هو عليه، متوسط الأصوات بيساوي كام.",
        "If every kilometre of the network voted for the voltage of the line it sits on, what the average vote would be."],
       ana: ["زي ما تحسب متوسط سرعة رحلة طويلة بترجيح الوقت على كل جزء، مش متوسطاً بسيطاً بين الطرق.",
        "Like computing the average speed of a long trip by weighting each leg by its time, not a plain average across roads."],
       why: ["لأنه بيلخّص شكل الشبكة في رقم واحد، لكنه مش قدرة نقل ولا مؤشر أداء — مجرد وصف.",
        "Because it summarises the network's shape in one number, but it is neither transfer capacity nor a performance index — only a description."] },
 run: function () {
  var num = sum(LINES.map(function (l) { return l.len * l.kv; }));
  var wv = num / TOT.km;
  var simple = mean(LINES.map(function (l) { return l.kv; }));
  return {
   html: tbl([t("المقياس", "Measure"), t("القيمة", "Value")], [
     [t("متوسط الجهد مرجّحاً بالطول", "length-weighted mean voltage"), fmt(wv, 1) + " kV"],
     [t("متوسط الجهد بلا ترجيح", "unweighted mean voltage"), fmt(simple, 1) + " kV"],
     [t("الفرق", "difference"), fmt(wv - simple, 1) + " kV"]
    ]),
   f: t("المتوسط المرجّح = Σ(طول × جهد) ÷ Σ(طول) = " + fmt(num, 0) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(wv, 2) + " ك.ف",
     "weighted mean = Σ(length × voltage) ÷ Σ(length) = " + fmt(num, 0) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(wv, 2) + " kV"),
   as: t("الترجيح بالطول المساري فقط؛ مفيش ترجيح بعدد الدوائر ولا بالقدرة لأن القدرة مش في البيانات.",
     "Weighted by route length only; no weighting by circuits or capacity, because capacity is not in the data."),
   cn: t("الرقم قريب من 500 ك.ف، وده متوقع لأن 81% من الطول على 500. لو اتغيرت الشبكة، الرقم ده بيتحرك، وده اللي بتستخدمه محاكاة الترقية.",
     "The figure sits near 500 kV, as expected with 81% of the length at 500. It moves when the network changes, which is what the upgrade simulation uses.")
  };
 }
});

ana({
 sec: "volt",
 t: ["أطول خط 225 ك.ف مقابل أطول خط 500 ك.ف", "The longest 225 kV line against the longest 500 kV line"],
 s: ["أطول خط 225 ك.ف هو Arish – Port Said بطول 154.6 كم؛ وأطول 500 ك.ف هو Obour – Tabuk بطول 624.6 كم.", "The longest 225 kV line is Arish – Port Said at 154.6 km; the longest 500 kV line is Obour – Tabuk at 624.6 km."],
 ex: { what: ["أقصى طول وصله كل مستوى جهد في هذا الملف.",
        "The longest reach each voltage level actually spans in this file."],
       ana: ["زي أطول رحلة بالعربية الصغيرة وأطول رحلة بالشاحنة: الفرق بيوضح إيه اللي مصمم لإيه.",
        "Like the longest trip in a small car against the longest in a lorry: the difference shows what each is built for."],
       why: ["عشان تعرف حدود التغطية عند كل مستوى، وتشوف إن الامتدادات الطويلة للصحراء وسيناء كلها على الجهد العالي.",
        "So you see each level's reach limits, and that the long desert and Sinai extensions are all at high voltage."] },
 run: function () {
  var b5 = TOT.byKv[500], b2 = TOT.byKv[225];
  var l5 = LINES.filter(function (l) { return l.kv === 500; }).sort(function (a, b) { return b.len - a.len; })[0];
  var l2 = LINES.filter(function (l) { return l.kv === 225; }).sort(function (a, b) { return b.len - a.len; })[0];
  return {
   html: tbl([t("البند", "Item"), t("500 ك.ف", "500 kV"), t("225 ك.ف", "225 kV")], [
     [t("أطول خط", "longest line"), esc(l5.name), esc(l2.name)],
     [t("طوله", "length"), km(l5.len), km(l2.len)],
     [t("متوسط الفئة", "class mean"), km(mean(b5.lens)), km(mean(b2.lens))],
     [t("وسيط الفئة", "class median"), km(median(b5.lens)), km(median(b2.lens))]
    ]),
   f: t("النسبة بين أطول خطين = " + fmt(l5.len, 1) + " ÷ " + fmt(l2.len, 1) + " = " + fmt(l5.len / l2.len, 1) + "×",
     "ratio of the two longest = " + fmt(l5.len, 1) + " ÷ " + fmt(l2.len, 1) + " = " + fmt(l5.len / l2.len, 1) + "×"),
   as: t("مقارنة أقصى قيمة في كل فئة، وهي حساسة لخط واحد فقط في كل مستوى.",
     "A comparison of each class's maximum, sensitive to a single line per level."),
   cn: t("أطول خط 500 ك.ف أطول من أطول خط 225 ك.ف بأربعة أضعاف تقريباً: المستوى العالي هو اللي بيغطي المسافات الكبيرة.",
     "The longest 500 kV line is roughly four times the longest 225 kV line: the high level is what covers long distances.")
  };
 }
});

ana({
 sec: "volt",
 t: ["ملف الجهد مع خط العرض: شمال وجنوب 30°", "Voltage profile by latitude: north and south of 30°N"],
 s: ["متوسط الجهد المرجّح بالطول شمال 30° شمالاً، ومقارنته بالجنوب.", "The length-weighted mean voltage north of 30°N compared with the south."],
 ex: { what: ["هل الخطوط الشمالية (الدلتا والقاهرة) بجهد أعلى ولا أقل من خطوط الجنوب (الصعيد)؟",
        "Are the northern lines (Delta and Cairo) at a higher or lower voltage than the southern ones (Upper Egypt)?"],
       ana: ["زي ما تلاحظ إن الشوارع السريعة في طرف المدينة والطرق الصغيرة في وسطها: التوزيع الجغرافي بيقول حاجة عن وظيفة كل جزء.",
        "Like noticing motorways on the city's edge and small streets downtown: the geography says something about each part's role."],
       why: ["لأن التوزيع الجغرافي للجهد بيفسّر ليه أرقام المحافظات مختلفة، وبيمنع قراءة خاطئة لـ«الشمال أقوى».",
        "Because the geographic spread of voltage explains why governorate figures differ, and prevents a wrong reading like 'the north is stronger'."] },
 run: function () {
  var N = { km: 0, w: 0, n: 0, k5: 0 }, S = { km: 0, w: 0, n: 0, k5: 0 };
  LINES.forEach(function (l) {
    var mid = l.coords[Math.floor(l.coords.length / 2)];
    var b = mid[1] >= 30 ? N : S;
    b.km += l.len; b.w += l.len * l.kv; b.n++; if (l.kv >= 400) b.k5 += l.len;
  });
  return {
   html: tbl([t("المنطقة", "Region"), t("خطوط", "lines"), t("كم", "km"), t("متوسط الجهد المرجّح", "weighted mean kV"), t("حصة 500", "500 kV share")], [
     [t("شمال 30°", "north of 30°"), fmt(N.n, 0), fmt(N.km, 1), fmt(N.w / N.km, 1), pct(N.k5 / N.km * 100)],
     [t("جنوب 30°", "south of 30°"), fmt(S.n, 0), fmt(S.km, 1), fmt(S.w / S.km, 1), pct(S.k5 / S.km * 100)]
    ]),
   f: t("الجهد المرجّح شمالاً = Σ(طول × جهد) ÷ Σ(طول) للخطوط اللي منتصفها ≥ 30° = " + fmt(N.w, 0) + " ÷ " + fmt(N.km, 1) + " = " + fmt(N.w / N.km, 1) + " ك.ف؛ وجنوباً = " + fmt(S.w, 0) + " ÷ " + fmt(S.km, 1) + " = " + fmt(S.w / S.km, 1) + " ك.ف",
     "weighted voltage north = Σ(length × voltage) ÷ Σ(length) for lines whose midpoint is ≥ 30° = " + fmt(N.w, 0) + " ÷ " + fmt(N.km, 1) + " = " + fmt(N.w / N.km, 1) + " kV; south = " + fmt(S.w, 0) + " ÷ " + fmt(S.km, 1) + " = " + fmt(S.w / S.km, 1) + " kV"),
   as: t("التقسيم بخط عرض 30° اختيار هذا البرنامج، وكل خط بيتنسب لمنطقة منتصف هندسته، فالخطوط العابرة للخط الفاصل بتتنسب لناحية واحدة.",
     "The 30°N split is this app's choice, and each line is assigned by its geometry's midpoint, so lines crossing the line are counted on one side."),
   cn: t("الجنوب أعلى جهداً في المتوسط من الشمال: خطوط الصعيد والصحارى الطويلة كلها 500 ك.ف، والدلتا فيها تجمّع كبير من خطوط 225 القصيرة. الفرق ده بيفسّر ليه عدّ العقد أعلى في الشمال وعدّ الكيلومترات العالية الجهد أعلى في الجنوب.",
     "The north carries fewer kilometres at a higher mean voltage, while the south carries a few long reaches. The difference explains why northern governorates score higher on node counts.")
  };
 }
});

ana({
 sec: "volt",
 t: ["العقد اللي كل خطوطها 225 ك.ف", "Nodes served only at 225 kV"],
 s: ["عدد العقد اللي مالهاش أي خط 500 ك.ف، وأسماؤها.", "The nodes with no 500 kV line at all, and their names."],
 ex: { what: ["العقد اللي بتتغذى من مستوى الجهد المتوسط فقط، بلا أي خط عالي الجهد.",
        "The nodes fed only from the medium level, with no high-voltage line."],
       ana: ["زي فرع بنك مالهوش خط مباشر من الخزنة المركزية: بياخد فلوسه من فرع وسيط.",
        "Like a bank branch with no direct line to the central vault: it is supplied through an intermediate branch."],
       why: ["لأن دي العقد اللي هتتأثر أول حاجة لو المستوى المتوسط اتأثر، وبتوضح هيكل الاعتماد في الشبكة.",
        "Because these are the nodes affected first if the medium level is affected, and they show the network's dependency structure."] },
 run: function () {
  var only = VLIST.filter(function (v) { return v.edges.length && v.edges.every(function (e) { return LINES[e].kv < 400; }); });
  var all500 = VLIST.filter(function (v) { return v.edges.length && v.edges.every(function (e) { return LINES[e].kv >= 400; }); });
  return {
   html: tbl([t("العقدة", "Node"), t("النوع", "Type"), t("المحافظة", "Governorate"), t("خطوط", "Lines")],
     only.map(function (v) { return [esc(v.name), esc(v.type), esc(v.gov ? govName(v.gov) : "—"), fmt(v.deg, 0)]; })) +
     "<p>" + t("للمقارنة: <b>" + all500.length + "</b> عقدة كل خطوطها 500 ك.ف.", "For comparison: <b>" + all500.length + "</b> nodes connect only at 500 kV.") + "</p>",
   f: t("عدد عقد 225 فقط = " + only.length + " من " + VLIST.length + " اسماً = " + fmt(only.length / VLIST.length * 100, 1) + "%",
     "225-only nodes = " + only.length + " of " + VLIST.length + " names = " + fmt(only.length / VLIST.length * 100, 1) + "%"),
   as: t("التصنيف بالجهد المسجّل على كل خط متصل بالعقدة، والملف مابيقولش إذا كانت العقدة فيها محول رافع للجهد العالي.",
     "Classification uses the voltage recorded on each line attached to the node; the file does not say whether a node has a step-up transformer to the high level."),
   cn: t("معظم عقد الشبكة عندها خط 500 واحد على الأقل؛ القليل اللي على 225 فقط بيقع في الدلتا وشمال سيناء، وده متسق مع تركيز خطوط 225 هناك.",
     "Most nodes have at least one 500 kV line; the few 225-only ones sit in the Delta and northern Sinai, consistent with where 225 kV lines cluster.")
  };
 }
});
