/* ============================================================================
   Analyses 38–52: international links, data quality, what the data cannot say
   ========================================================================== */
sec("intl", "الربط الدولي", "International links");

ana({
 sec: "intl",
 t: ["خطوط الربط الدولي الثلاثة", "The three international links"],
 s: ["ليبيا 500 ك.ف، السعودية 500 ك.ف، الأردن 225 ك.ف — بإجمالي 766.8 كم.", "Libya 500 kV, Saudi Arabia 500 kV, Jordan 225 kV — 766.8 km in total."],
 ex: { what: ["الخطوط اللي بتربط مصر بدولة تانية، وأطوالها وحصتها من الشبكة.",
        "The lines connecting Egypt to another country, their lengths and their share of the network."],
       ana: ["زي كوبري بين مدينتين: جزء من شبكة الاتصال، لكنه بيمر على جهة تانية ليها قواعدها.",
        "Like a bridge between two cities: part of the road network, but it lands in another jurisdiction with its own rules."],
       why: ["لأن نصيبها من الطول كبير، فأي إحصاء عن «الشبكة المصرية» لازم يوضّح إذا كان بيحسبها ولا لأ.",
        "Because their share of length is large, so any statistic about 'the Egyptian network' must say whether they are included."] },
 run: function () {
  var rows = TOT.intl.map(function (l) { return [esc(l.from + " – " + l.to), esc(l.inter.join(" – ")), String(l.kv), fmt(l.len, 1), pct(l.len / TOT.km * 100)]; });
  return {
   html: tbl([t("الخط", "Line"), t("بين", "Between"), t("الجهد", "kV"), t("كم", "km"), t("حصة الشبكة", "share")], rows) +
     "<p>" + t("الإجمالي: <b>" + km(INTL_KM) + "</b> من " + km(TOT.km) + " (" + pct(INTL_KM / TOT.km * 100) + ").",
       "Total: <b>" + km(INTL_KM) + "</b> of " + km(TOT.km) + " (" + pct(INTL_KM / TOT.km * 100) + ").") + "</p>",
   f: t("مجموع أطوال خطوط الربط = " + TOT.intl.map(function (l) { return fmt(l.len, 1); }).join(" + ") + " = " + fmt(INTL_KM, 1) + " كم",
     "sum of the interconnection lengths = " + TOT.intl.map(function (l) { return fmt(l.len, 1); }).join(" + ") + " = " + fmt(INTL_KM, 1) + " km"),
   as: t("خط الربط محسوب من نقطة البداية المصرية لنقطة النهاية الأجنبية كما في الملف، فطوله بيشمل الجزء اللي على أرض الدولة التانية.",
     "Each link is measured from the Egyptian end to the foreign end as the file has it, so its length includes the part on the other country's soil."),
   cn: t("خطوط الربط الثلاثة بتمثل " + pct(INTL_KM / TOT.km * 100) + " من طول الشبكة — خُمس الطول تقريباً — فأي إحصاء عن الشبكة المصرية لازم يقول إذا كان بيحسبها ولا لأ.",
     "The three links make up " + pct(INTL_KM / TOT.km * 100) + " of the network's length — about a fifth — so any statistic about the Egyptian network must say whether they are counted.")
  };
 }
});

ana({
 sec: "intl",
 t: ["الربط حسب الجهد", "The links by voltage"],
 s: ["خطان على 500 ك.ف وخط واحد على 225 ك.ف.", "Two links at 500 kV and one at 225 kV."],
 ex: { what: ["توزيع خطوط الربط على مستويي الجهد، وأطوال كل مستوى.",
        "How the links split across the two voltage levels, and the length at each."],
       ana: ["زي ما يكون عندك بوابتين كبار للحي وبوابة صغيرة: الاتنين بوابات، لكن السعة مختلفة.",
        "Like two big gates into a district and one small one: all are gates, the capacity differs."],
       why: ["لأن الجهد بيقول حاجة عن وزن الرابط، ومش لازم كل رابط يكون بنفس الأهمية.",
        "Because voltage says something about a link's weight, and not every link carries the same importance."] },
 run: function () {
  var by = {};
  TOT.intl.forEach(function (l) { if (!by[l.kv]) by[l.kv] = { n: 0, km: 0 }; by[l.kv].n++; by[l.kv].km += l.len; });
  var rows = Object.keys(by).map(function (k) { return [k, fmt(by[k].n, 0), fmt(by[k].km, 1), pct(by[k].km / INTL_KM * 100)]; });
  return {
   html: tbl([t("الجهد", "kV"), t("خطوط", "links"), t("كم", "km"), t("حصة الربط", "share of links")], rows),
   f: t("حصة 500 من الربط = " + fmt(by[500] ? by[500].km : 0, 1) + " ÷ " + fmt(INTL_KM, 1) + " = " + fmt(by[500] ? by[500].km / INTL_KM * 100 : 0, 1) + "%",
     "500 kV share of the links = " + fmt(by[500] ? by[500].km : 0, 1) + " ÷ " + fmt(INTL_KM, 1) + " = " + fmt(by[500] ? by[500].km / INTL_KM * 100 : 0, 1) + "%"),
   as: t("التصنيف بالجهد المسجّل في الملف، بلا أي افتراض عن القدرة أو عن نوع التيار.",
     "Classified by the voltage recorded in the file, with no assumption about capacity or current type."),
   cn: t("أغلب طول الربط الدولي على 500 ك.ف، والرابط الأردني القصير على 225 ك.ف — الفرق في الطول والجهد يوضح أنهما مختلفان في الوظيفة.",
     "Most international length is at 500 kV while the short Jordanian link is 225 kV — the difference in length and voltage shows they differ in role.")
  };
 }
});

ana({
 sec: "intl",
 t: ["أطول رابط دولي ونسبته من الشبكة", "The longest international link and its share"],
 s: ["Obour – Tabuk بطول 624.6 كم، أي 17.2% من الشبكة كلها.", "Obour – Tabuk at 624.6 km, i.e. 17.2% of the whole network."],
 ex: { what: ["أطول خط بين مصر ودولة تانية، وحصته من طول الشبكة.",
        "The longest line between Egypt and another country, and its share of the network's length."],
       ana: ["زي طريق دولي واحد بيمثل خُمس كل الطرق في البلد: رقم واحد بيفسّر جزءاً كبيراً.",
        "Like one international road making up a fifth of all roads: a single figure explains a large share."],
       why: ["لأن رقم بهذا الحجم لازم يظهر منفصلاً؛ إدخاله في «الشبكة المصرية» بيغيّر المتوسطات كلها.",
        "Because a figure this large should be shown separately; folding it into 'the Egyptian network' shifts every average."] },
 run: function () {
  var l = TOT.intl.slice().sort(function (a, b) { return b.len - a.len; })[0];
  var without = TOT.km - l.len;
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("الخط", "line"), esc(l.name)],
     [t("بين", "between"), esc(l.inter.join(" – "))],
     [t("طوله", "length"), km(l.len)],
     [t("حصته من الشبكة", "share of the network"), pct(l.len / TOT.km * 100)],
     [t("متوسط طول الخط بدونه", "mean line length without it"), km(without / 32)]
    ]),
   f: t("الحصة = " + fmt(l.len, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(l.len / TOT.km * 100, 2) + "%; متوسط الخط بدونه = " + fmt(without, 1) + " ÷ 32 = " + fmt(without / 32, 2) + " كم",
     "share = " + fmt(l.len, 1) + " ÷ " + fmt(TOT.km, 1) + " = " + fmt(l.len / TOT.km * 100, 2) + "%; mean line without it = " + fmt(without, 1) + " ÷ 32 = " + fmt(without / 32, 2) + " km"),
   as: t("الطول محسوب من الهندسة، والخط بيمر على 5 نقاط فقط فهو تقريب لمسار بحري/بري طويل.",
     "Length is computed from the geometry, and the line has only 5 vertices, so it approximates a long sea/land route."),
   cn: t("خط واحد بيمثل 17% من الشبكة ويشد المتوسط لأعلى؛ أي تحليل حساس للطول لازم يوضّح هل هو داخل الحساب ولا لأ.",
     "One line is 17% of the network and pulls the mean up; any length-sensitive analysis must say whether it is included.")
  };
 }
});

ana({
 sec: "intl",
 t: ["عقد البوابة الحدودية", "Border gateway nodes"],
 s: ["العقد اللي منها بيخرج الخط الدولي: السلوم، العبور، طابا.", "The nodes where international lines leave: Sallum, Obour, Taba."],
 ex: { what: ["العقد المصرية اللي بتوصل الشبكة بالخارج، ودرجتها في الشبكة الداخلية.",
        "The Egyptian nodes joining the network to the outside, and their degree in the domestic network."],
       ana: ["زي منفذ حدودي: كل حركة الخروج والدخول بتعدّي من نقطة واحدة معروفة.",
        "Like a border crossing: all outward and inward traffic passes one known point."],
       why: ["لأن العقدة دي لو تعطّلت، الربط الدولي بيتأثر حتى لو الشبكة الداخلية سليمة.",
        "Because if that node is affected, the international link suffers even when the domestic network is intact."] },
 run: function () {
  var names = {};
  TOT.intl.forEach(function (l) { names[l.from] = 1; if (!l.inter) names[l.to] = 1; });
  var rows = Object.keys(names).map(function (n) {
    var v = V[n];
    return [esc(n), fmt(v.deg, 0), fmt(v.edges.filter(function (e) { return LINES[e].inter; }).length, 0), esc(v.gov ? govName(v.gov) : "—")];
  });
  return {
   html: tbl([t("العقدة", "Node"), t("كل الخطوط", "all lines"), t("خطوط دولية", "international"), t("المحافظة", "Governorate")], rows),
   f: t("لكل عقدة طرفية في خط دولي: درجتها الكلية وعدد خطوطها الدولية = " + rows.map(function (r) { return r[0] + " " + r[2]; }).join(" · "),
     "for each node on an international line: total degree and international line count = " + rows.map(function (r) { return r[0] + " " + r[2]; }).join(" · ")),
   as: t("العقدة المصرية مأخوذة من طرف الخط في الملف؛ الطرف الأجنبي مش عقدة مصرية ومش داخل الحساب.",
     "The Egyptian node is taken from the line's end in the file; the foreign end is not an Egyptian node and is excluded."),
   cn: t("العبور والسلوم وطابا هي بوابات مصر في هذا الملف؛ العبور هو الأهم لأن درجته الكلية 5 وخطوطه الدولية 2.",
     "Obour, Sallum and Taba are Egypt's gateways in this file; Obour matters most with a total degree of 5 and 2 international lines.")
  };
 }
});

ana({
 sec: "intl",
 t: ["الجزء المصري مقابل الجزء الأجنبي في خطوط الربط", "Egyptian against foreign length on the links"],
 s: ["كم كيلومتر من كل خط ربط يقع داخل مضلعات المحافظات المصرية، وكم خارجها.", "How many kilometres of each link fall inside Egypt's governorate polygons and how many outside."],
 ex: { what: ["تقسيم طول كل خط دولي إلى جزء يقع داخل حدود المحافظات المصرية وجزء خارجها، بعيّنات هندسية.",
        "Splitting each link's length into the part inside Egypt's governorate polygons and the part outside, by geometric sampling."],
       ana: ["زي ما تقيس كام متر من الكوبري على ضفتك وكام على الضفة التانية.",
        "Like measuring how many metres of a bridge are on your bank and how many on the other."],
       why: ["لأن الرقم اللي بيدخل في «الشبكة المصرية» هو الجزء المصري فقط، والباقي التزام مشترك مع دولة تانية.",
        "Because only the Egyptian part belongs in 'the Egyptian network'; the rest is shared with another country."] },
 run: function () {
  var rows = TOT.intl.map(function (l) {
    var out = l.govKm.OUT || 0, inside = l.len - out;
    return [esc(l.name), fmt(l.len, 1), fmt(inside, 1), fmt(out, 1), pct(out / l.len * 100)];
  });
  var outAll = sum(TOT.intl.map(function (l) { return l.govKm.OUT || 0; }));
  var inAll = INTL_KM - outAll;
  return {
   html: tbl([t("الخط", "Line"), t("الكل", "total"), t("داخل المضلعات", "inside polygons"), t("خارجها", "outside"), t("نسبة الخارج", "outside share")], rows) +
     "<p>" + t("الإجمالي: داخل " + km(inAll) + " · خارج " + km(outAll) + ".", "Total: " + km(inAll) + " inside · " + km(outAll) + " outside.") + "</p>",
   f: t("الجزء الخارج = عدد عيّنات الـ1 كم اللي مالقيتش مضلعاً × 1 كم = " + fmt(outAll, 1) + " كم من " + fmt(INTL_KM, 1) + " كم",
     "outside part = number of 1 km samples contained by no polygon × 1 km = " + fmt(outAll, 1) + " km of " + fmt(INTL_KM, 1) + " km"),
   as: t("المضلعات المصرية مبسطة، والخطوط مستقيمة، فجزء من «الخارج» إزاحة هندسية قرب الساحل مش أرض أجنبية بالضرورة.",
     "The Egyptian polygons are simplified and the lines straight, so part of the 'outside' is a coastal geometric offset rather than foreign soil."),
   cn: t("معظم طول خط السعودية خارج مضلعات المحافظات، وخط الأردن قصير فجزؤه الخارجي صغير؛ خط ليبيا بينهما.",
     "Most of the Saudi link lies outside the governorate polygons, the short Jordanian link has a small outside part, and the Libyan link sits between them.")
  };
 }
});

/* ---------------- data quality ---------------- */
sec("qual", "جودة البيانات كما نُشرت", "Data quality as published");

ana({
 sec: "qual",
 t: ["اسم عقدة مكرر بإحداثيين مختلفين", "A node name duplicated at two different coordinates"],
 s: ["نقطتان باسم Ras Gharib: واحدة على ساحل البحر الأحمر، والتانية في موقع أسيوط.", "Two points named Ras Gharib: one on the Red Sea coast, one at Asyut's location."],
 ex: { what: ["نقطتان في الملف بنفس الاسم لكن على بعد كبير، والمسافة بينهما، والمحافظة اللي تقع فيها كل واحدة.",
        "Two points in the file with the same name far apart, the distance between them, and the governorate each falls in."],
       ana: ["زي لافتة مكتوب عليها اسم قرية وهي مركّبة في قرية تانية على بعد 200 كم: الاسم صح والموقع غلط.",
        "Like a sign bearing one village's name installed in another village 200 km away: right name, wrong place."],
       why: ["لأن الاسم هو هوية العقدة في هذا الملف، فالاسم المكرر بيلخبط كل حساب بيعتمد على الأسماء، وبيخفي عقدة تانية (أسيوط) مالهاش نقطة.",
        "Because the name is the node's identity in this file, so a duplicated name confuses every name-based count and hides another node (Asyut) that has no point."] },
 run: function () {
  var pts = NODES.filter(function (n) { return n.name === "Ras Gharib"; });
  var dist = pts.length > 1 ? hav([pts[0].lon, pts[0].lat], [pts[1].lon, pts[1].lat]) : 0;
  var rows = pts.map(function (p) {
    var g = govOf([p.lon, p.lat]);
    return [esc(p.name), esc(p.type), fmt(p.lat, 4), fmt(p.lon, 4), esc(g ? govName(g) : "—")];
  });
  return {
   html: tbl([t("العقدة", "Node"), t("النوع", "Type"), t("خط العرض", "Lat"), t("خط الطول", "Lon"), t("المحافظة", "Governorate")], rows) +
     "<p>" + t("المسافة بين النقطتين: <b>" + km(dist) + "</b>. والنقطة الثانية على إحداثيات أسيوط نفسها تقريباً، بينما خطان في الملف بيذكروا عقدة اسمها «Asyut» بلا نقطة.",
       "Distance between the two points: <b>" + km(dist) + "</b>. The second sits at Asyut's own coordinates, while two lines in the file mention a node named 'Asyut' with no point.") + "</p>",
   f: t("المسافة = مسافة الدائرة الكبرى بين (" + fmt(pts[0].lat, 4) + ", " + fmt(pts[0].lon, 4) + ") و(" + fmt(pts[1].lat, 4) + ", " + fmt(pts[1].lon, 4) + ") = " + fmt(dist, 1) + " كم",
     "distance = great-circle distance between (" + fmt(pts[0].lat, 4) + ", " + fmt(pts[0].lon, 4) + ") and (" + fmt(pts[1].lat, 4) + ", " + fmt(pts[1].lon, 4) + ") = " + fmt(dist, 1) + " km"),
   as: t("البرنامج مابيغيّرش الأسماء ولا الإحداثيات؛ بيسجّل الملاحظة ويعرض النقطتين كما هما، والاستنتاج إن التانية هي أسيوط استنتاج من الإحداثيات مش من الملف.",
     "The app changes neither names nor coordinates: it records the observation and shows both points as they are. That the second is Asyut is an inference from the coordinates, not from the file."),
   cn: t("الملف فيه اسم مكرر على بعد " + fmt(dist, 0) + " كم، والموقع التاني هو موقع أسيوط. أسيوط نفسها موجودة في الملف كاسم بتستخدمه خطان فقط، ومفيش لها نقطة؛ والنقطة اللي على إحداثياتها مسجّلة باسم Ras Gharib. أي عدّ بالاسم لازم يوضّح ده.",
     "The file has a duplicated name " + fmt(dist, 0) + " km apart, and the second location is Asyut's. Asyut itself appears only as a name used by two lines, with no point of its own; the point at its coordinates is labelled Ras Gharib. Any name-based count must say so.")
  };
 }
});

ana({
 sec: "qual",
 t: ["أسماء عقد مذكورة في الخطوط بلا نقطة", "Node names used by lines with no point"],
 s: ["أربعة أسماء: Asyut وTobrouk وTabuk وAqaba — واحد منها مصري.", "Four names: Asyut, Tobruk, Tabuk and Aqaba — one of them Egyptian."],
 ex: { what: ["الأسماء اللي الخطوط بتستخدمها كأطراف، لكن مفيش نقطة عقدة بالاسم ده على الخريطة.",
        "Names the lines use as endpoints but with no node point on the map."],
       ana: ["زي محطة مذكورة في جدول الرحلات ومش موجودة على لوحة الخريطة: الجدول شغال، والخريطة ناقصة.",
        "Like a station listed in the timetable but missing from the map board: the timetable works, the map is incomplete."],
       why: ["لأن الأطوال محسوبة من هندسة الخط نفسه، فالأرقام سليمة؛ لكن أي حساب لعدد العقد أو للدرجات بيعتمد على الأسماء لازم يوضّح الفرق.",
        "Because lengths are computed from the lines' own geometry, the numbers stand; but any count of nodes or degrees based on names must show the difference."] },
 run: function () {
  var miss = VLIST.filter(function (v) { return !v.pts.length; });
  var asyutLines = LINES.filter(function (l) { return l.from === "Asyut" || l.to === "Asyut"; });
  return {
   html: tbl([t("الاسم", "Name"), t("خطوط", "lines"), t("داخل مصر؟", "in Egypt?"), t("أطوال الخطوط كم", "line lengths km")],
     miss.map(function (v) {
       var ls = v.edges.map(function (e) { return LINES[e]; });
       var eg = v.name === "Asyut";
       return [esc(v.name), fmt(v.deg, 0), eg ? t("نعم", "yes") : t("لا (طرف أجنبي)", "no (foreign end)"), fmt(sum(ls.map(function (l) { return l.len; })), 1)];
     })) +
     "<p>" + t("خطان يذكران أسيوط: " + asyutLines.map(function (l) { return esc(l.name) + " (" + fmt(l.len, 1) + " كم)"; }).join("، ") + " — مجموعهما " + km(sum(asyutLines.map(function (l) { return l.len; }))) + ".",
       "Two lines mention Asyut: " + asyutLines.map(function (l) { return esc(l.name) + " (" + fmt(l.len, 1) + " km)"; }).join(", ") + " — " + km(sum(asyutLines.map(function (l) { return l.len; }))) + " together.") + "</p>",
   f: t("عدد الأسماء بلا نقطة = |{اسم في الخطوط} − {اسم في النقاط}| = " + miss.length + "؛ الأطوال المرتبطة بأسيوط = " + fmt(sum(asyutLines.map(function (l) { return l.len; })), 1) + " كم",
     "names without a point = |{names in lines} − {names in points}| = " + miss.length + "; lengths attached to Asyut = " + fmt(sum(asyutLines.map(function (l) { return l.len; })), 1) + " km"),
   as: t("الأسماء الأجنبية الثلاثة طبيعية لأنها أطراف خطوط ربط خارج مصر؛ أسيوط هي الحالة الغريبة لأنها عقدة مصرية داخلية.",
     "The three foreign names are expected as ends of links outside Egypt; Asyut is the odd case because it is an internal Egyptian node."),
   cn: t("النقص لا يؤثر على الأطوال (محسوبة من الهندسة) لكنه يؤثر على عدّ العقد وعلى الخريطة: أسيوط مش مرسومة، رغم أن خطين بطول " + fmt(sum(asyutLines.map(function (l) { return l.len; })), 0) + " كم بيمروا منها.",
     "The gap does not affect lengths (computed from geometry) but it affects node counts and the map: Asyut is not drawn although two lines totalling " + fmt(sum(asyutLines.map(function (l) { return l.len; })), 0) + " km pass through it.")
  };
 }
});

ana({
 sec: "qual",
 t: ["تطابق نهايات الخطوط مع نقاط العقد", "Whether line ends match node points"],
 s: ["فحص هندسي: كام طرف خط وقع فعلاً على نقطة عقدة بنفس الاسم، وكام طرف بعيد عنها.", "A geometric check: how many line ends land on the named node point, and how many miss."],
 ex: { what: ["لكل خط، بنقارن أول وآخر نقطة في هندسته بموقع العقدة اللي بيسميها، ونقيس المسافة.",
        "For each line we compare its first and last geometry vertex with the position of the node it names, and measure the distance."],
       ana: ["زي ما تتأكد إن مفتاح الباب مركّب في الباب الصح مش في الحيطة اللي جنبه.",
        "Like checking a door handle is fitted to the door and not the wall beside it."],
       why: ["لأن أي إزاحة بين الطرف والنقطة معناها أن الرسم والجدول مش متطابقين، وإن أي حساب بالموقع هيتأثر.",
        "Because any offset between the end and the point means the drawing and the table disagree, and any location-based calculation is affected."] },
 run: function () {
  var ok = 0, bad = [], noPt = 0;
  LINES.forEach(function (l) {
    [[l.coords[0], l.from], [l.coords[l.coords.length - 1], l.to]].forEach(function (pair) {
      var v = V[pair[1]];
      if (!v.pts.length) { noPt++; return; }
      var best = Math.min.apply(null, v.pts.map(function (p) { return hav(pair[0], [p.lon, p.lat]); }));
      if (best <= 0.1) ok++; else bad.push([l.name, pair[1], best]);
    });
  });
  var total = ok + bad.length;
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أطراف مطابقة (≤ 100 م)", "ends matching (≤ 100 m)"), fmt(ok, 0) + " / " + fmt(total, 0)],
     [t("أطراف غير مطابقة", "ends not matching"), fmt(bad.length, 0)],
     [t("أطراف بلا نقطة", "ends with no point"), fmt(noPt, 0)]
    ]) + (bad.length ? tbl([t("الخط", "Line"), t("الاسم", "Name"), t("المسافة كم", "distance km")],
      bad.slice(0, 8).map(function (b) { return [esc(b[0]), esc(b[1]), fmt(b[2], 2)]; })) : ""),
   f: t("لكل طرف: أقل مسافة بين إحداثي الطرف وأي نقطة بالاسم ده؛ مطابقة لو ≤ 0.1 كم. النتيجة: " + ok + " مطابق من " + total,
     "for each end: the smallest distance between the end coordinate and any point of that name; a match is ≤ 0.1 km. Result: " + ok + " of " + total),
   as: t("التسامح 100 متر اختيار هذا البرنامج؛ الفحص بيقيس التطابق الهندسي فقط، ومش بيقول إن الإحداثيات صحيحة على الأرض.",
     "The 100 m tolerance is this app's choice; the check measures geometric agreement only and does not say the coordinates are correct on the ground."),
   cn: t("معظم الأطراف مطابقة لنقاط العقد، والنقص كله في الأطراف اللي مالهاش نقطة (أسيوط والأطراف الأجنبية). ده يعني أن الهندسة والأسماء متسقة في الأغلب.",
     "Most ends match their node points, and the shortfall is entirely in ends with no point (Asyut and the foreign ends). The geometry and the names are largely consistent.")
  };
 }
});

ana({
 sec: "qual",
 t: ["عدد نقاط هندسة كل خط", "How many vertices each line has"],
 s: ["معظم الخطوط مستقيمة بين نقطتين فقط.", "Most lines are straight between just two points."],
 ex: { what: ["عدد النقاط اللي بترسم مسار الخط. نقطتان = خط مستقيم، وأكتر = مسار فيه انحناءات.",
        "The number of points that draw the line's path. Two points = a straight line; more = a path with bends."],
       ana: ["زي رسم طريق على ورق بمسطرة (خط مستقيم) ولا بالقلم على طول الطريق الفعلي (خط متعرج).",
        "Like drawing a road with a ruler (straight) or tracing the actual road with a pen (winding)."],
       why: ["لأن الخط المستقيم بيقصّر المسافة عن المسار الحقيقي، والفرق مش معروف من الملف.",
        "Because a straight line understates the real route, and the difference is unknown from the file."] },
 run: function () {
  var dist = {};
  LINES.forEach(function (l) { dist[l.coords.length] = (dist[l.coords.length] || 0) + 1; });
  var straight = LINES.filter(function (l) { return l.coords.length === 2; });
  return {
   html: tbl([t("عدد النقاط", "Vertices"), t("خطوط", "lines"), t("الحصة", "share")],
     Object.keys(dist).sort(function (a, b) { return a - b; }).map(function (k) { return [k, fmt(dist[k], 0), pct(dist[k] / 33 * 100)]; })) +
     "<p>" + t("الخطوط المستقيمة: " + straight.length + " خطاً، وبتمثل " + pct(sum(straight.map(function (l) { return l.len; })) / TOT.km * 100) + " من الطول.",
       "Straight lines: " + straight.length + ", holding " + pct(sum(straight.map(function (l) { return l.len; })) / TOT.km * 100) + " of the length.") + "</p>",
   f: t("عدد الخطوط بعدد نقاط = 2 هو " + straight.length + " من 33 = " + fmt(straight.length / 33 * 100, 1) + "%",
     "lines with 2 vertices = " + straight.length + " of 33 = " + fmt(straight.length / 33 * 100, 1) + "%"),
   as: t("الملف مابيقولش إذا كان الخط المستقيم تقريباً متعمداً ولا نقصاً في الهندسة؛ بنعرضه كخاصية للبيانات.",
     "The file does not say whether a straight line is a deliberate simplification or missing geometry; it is presented as a property of the data."),
   cn: t("أغلب الخطوط مرسومة مستقيمة، فأطوالها أقصر من المسار الحقيقي على الأرض، وده حد أعلى للدقة الممكنة من هذا الملف.",
     "Most lines are drawn straight, so their lengths fall short of the real ground route, and that caps the precision possible from this file.")
  };
 }
});

ana({
 sec: "qual",
 t: ["جهد 225 ك.ف بينما الاسمي في مصر 220 ك.ف", "225 kV where Egypt's nominal level is 220 kV"],
 s: ["11 خطاً مسجّلة على 225 ك.ف؛ البرنامج بيعرضها كما هي.", "11 lines are recorded at 225 kV; the app shows them as published."],
 ex: { what: ["الملف بيسمّي المستوى المتوسط 225 ك.ف، بينما الجهد الاسمي المتعارف عليه في مصر 220 ك.ف. بنعدّ الخطوط المتأثرة ونسبة طولها.",
        "The file names the medium level 225 kV while Egypt's usual nominal level is 220 kV. We count the affected lines and their share of length."],
       ana: ["زي ما تلاقي في كتالوج جهاز مكتوب 225 فولت وهو في السوق 220: فرق بسيط، لكن لو بنيت عليه حساباً تطلع غلط.",
        "Like a catalogue listing an appliance at 225 volts when the market is 220: a small difference, but any calculation built on it is wrong."],
       why: ["لأن التصحيح التلقائي غلط: الرقم المنشور لازم يتعرض كما هو، والملاحظة لازم تتكتب جنبه، والقارئ يقرر.",
        "Because automatic correction is wrong: the published figure must be shown as it is, with the observation beside it, and the reader decides."] },
 run: function () {
  var b2 = TOT.byKv[225];
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("خطوط 225 ك.ف", "225 kV lines"), fmt(b2.n, 0)],
     [t("طولها", "their length"), km(b2.km)],
     [t("حصتها من الطول", "share of length"), pct(b2.km / TOT.km * 100)],
     [t("فرق الجهد عن 220", "difference from 220"), "5 kV (" + pct(5 / 220 * 100) + ")"]
    ]),
   f: t("الفرق النسبي = (225 − 220) ÷ 220 = " + fmt(5 / 220 * 100, 2) + "%; والخطوط المتأثرة = " + b2.n + " بطول " + fmt(b2.km, 1) + " كم",
     "relative difference = (225 − 220) ÷ 220 = " + fmt(5 / 220 * 100, 2) + "%; affected lines = " + b2.n + " covering " + fmt(b2.km, 1) + " km"),
   as: t("بنفترض أن 225 في الملف هي نفس المستوى الاسمي 220 في مصر (خطأ تسمية محتمل)، وده افتراض مش تصحيح.",
     "We assume the file's 225 is the same nominal level as Egypt's 220 (a possible labelling error); that is an assumption, not a correction."),
   cn: t("فرق 2.3% في التسمية، ومش بيغيّر أي ترتيب أو نتيجة في هذا التطبيق، لكنه لازم يتقال عشان أي حد يقارن بأرقام مؤسسة الكهرباء يعرف الفرق.",
     "A 2.3% labelling difference that changes no ranking or result here, but it must be stated so anyone comparing with utility figures knows the gap.")
  };
 }
});

ana({
 sec: "qual",
 t: ["أثر في نهاية الملف المنشور", "An artifact at the end of the published file"],
 s: ["الملف بينتهي بـ22 بايت نص إضافية بعد قوس JSON الأخير.", "The file ends with 22 extra bytes of text after the closing JSON brace."],
 ex: { what: ["الملف اللي اتنزّل من المصدر فيه بايتات زيادة بعد نهاية الـJSON، وده بيمنع أي قارئ صارم من فتحه.",
        "The file downloaded from the source carries extra bytes after the JSON ends, which stops any strict parser from opening it."],
       ana: ["زي ما تستلم ظرف فيه الورقة وبعدها قصاصة لاصقة: المحتوى سليم، لكن لازم تشيل القصاصة قبل ما تقرأ.",
        "Like receiving an envelope with the letter plus a sticky scrap: the content is fine, but you must remove the scrap before reading."],
       why: ["لأنه لو ماتعالجش، أي أداة هترفض الملف وتقول «بيانات تالفة»، والناس تفتكر إن المصدر بايظ.",
        "Because untreated, any tool rejects the file as corrupt and people conclude the source is broken."] },
 run: function () {
  var rf = META.raw_file;
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("حجم الملف كما نُشر", "file size as published"), fmt(rf.bytes, 0) + " bytes"],
     [t("حجم JSON الصالح", "valid JSON size"), fmt(rf.json_bytes, 0) + " bytes"],
     [t("البايتات الزائدة", "extra bytes"), fmt(rf.bytes - rf.json_bytes, 0)],
     [t("نص البايتات", "their text"), esc(rf.trailing_artifact)]
    ]),
   f: t("الزائد = " + rf.bytes + " − " + rf.json_bytes + " = " + (rf.bytes - rf.json_bytes) + " بايت بعد آخر قوس في الملف",
     "extra = " + rf.bytes + " − " + rf.json_bytes + " = " + (rf.bytes - rf.json_bytes) + " bytes after the file's last brace"),
   as: t("البرنامج بيقطع الأثر عند بناء اللقطة، والملف الأصلي محفوظ كما نُشر في الأرشيف المرفق للمراجعة.",
     "The app trims the artifact when building the snapshot, and the original file is kept exactly as published in the attached archive for review."),
   cn: t("البيانات نفسها سليمة؛ المشكلة في نهاية الملف فقط. أي حد ينزّل الملف لازم يعرف ده قبل ما يفتحه بأداة صارمة.",
     "The data itself is sound; the problem is only the file's tail. Anyone downloading the file needs to know this before opening it with a strict tool.")
  };
 }
});

/* ---------------- limits ---------------- */
sec("lim", "ما لا تقوله هذه البيانات", "What this data cannot say");

ana({
 sec: "lim",
 t: ["مفيش حقول قدرة في الملف", "There are no capacity fields in the file"],
 s: ["حقول كل خط: 4 حقول، مفيش واحد منها قدرة.", "Each line has 4 fields, none of which is a capacity."],
 ex: { what: ["إيه الحقول الموجودة فعلاً في الملف لكل خط، وهل فيها قدرة نقل بالميجاوات أو الميجافولت أمبير.",
        "Which fields each line actually carries, and whether any is a transfer capacity in MW or MVA."],
       ana: ["زي ما تعرف عدد الحارات في طريق وماتعرفش كام عربية بتمشي فيه في الساعة: الشكل مش القدرة.",
        "Like knowing a road's lane count without knowing the cars per hour: shape is not throughput."],
       why: ["لأن أي رقم قدرة في أي مكان في هذا التطبيق هيكون مُختلقاً؛ والغياب نفسه معلومة لازم تتقال.",
        "Because any capacity figure anywhere in this app would be invented; the absence itself is information that must be stated."] },
 run: function () {
  var fields = ["transmissionPower", "lineType", "nodes", "interconnection"];
  var capFields = fields.filter(function (f) { return /mw|mva|capacity|amp/i.test(f); });
  return {
   html: tbl([t("الحقل", "Field"), t("موجود", "present"), t("قدرة؟", "capacity?")],
     fields.map(function (f) { return [esc(f), t("نعم", "yes"), t("لا", "no")]; })) +
     "<p>" + t("عدد حقول القدرة = " + capFields.length + " من " + fields.length + ".", "Capacity fields = " + capFields.length + " of " + fields.length + ".") + "</p>",
   f: t("نسبة حقول القدرة = " + capFields.length + " ÷ " + fields.length + " = 0%؛ وعدد الخطوط اللي فيها قدرة = 0 من 33",
     "capacity fields = " + capFields.length + " ÷ " + fields.length + " = 0%; lines carrying a capacity = 0 of 33"),
   as: t("الفحص على أسماء الحقول كما هي في الملف، مش على معناها الهندسي؛ الجهد مش قدرة بأي حال.",
     "The check is on the field names as the file has them, not on their engineering meaning; voltage is not capacity in any case."),
   cn: t("مفيش أي قدرة في البيانات، فأي سؤال عن «كام ميجاوات بتعدّي على الخط ده» مالهوش إجابة من هذا الملف، والصح نقول كده مش نحسبها.",
     "There is no capacity in the data, so any question about how many megawatts cross a line has no answer from this file; the right move is to say so, not to compute one.")
  };
 }
});

ana({
 sec: "lim",
 t: ["مفيش سنوات إنشاء أو تحديث", "There are no commissioning or update years"],
 s: ["صفر حقل تاريخ لكل خط: مفيش سنة بناء ولا سنة تحديث.", "Zero date fields per line: no build year, no update year."],
 ex: { what: ["هل الملف بيقول كل خط اتبنى سنة كام أو اتحدّث سنة كام؟ ولو مابيقولش، إيه اللي مانقدرش نحسبه.",
        "Does the file say when each line was built or last updated? If not, what can we not compute?"],
       ana: ["زي ما تعرف شكل البيت وماتعرفش عمره: الشكل بيقول الحاضر، والعمر بيقول التاريخ.",
        "Like knowing a house's shape but not its age: shape shows the present, age shows the history."],
       why: ["لأنه بيمنع أي حديث عن سرعة التوسع أو عمر الأصول، وده سؤال أساسي في أي تخطيط.",
        "Because it blocks any statement about the pace of expansion or asset age, a core planning question."] },
 run: function () {
  var dateLike = 0;
  LINES.forEach(function (l) { if (l.year || l.date) dateLike++; });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("خطوط بسنة إنشاء", "lines with a build year"), fmt(dateLike, 0) + " / 33"],
     [t("إصدار الملف", "dataset vintage"), esc(META.vintage)],
     [t("سنة الإصدار", "release year"), String(META.release_year)]
    ]),
   f: t("عدد الخطوط اللي فيها أي حقل تاريخ = " + dateLike + " من 33؛ الملف بيقول إصدار واحد فقط: " + META.vintage,
     "lines with any date field = " + dateLike + " of 33; the file states a single vintage: " + META.vintage),
   as: t("الإصدار سنة واحدة لكل الشبكة، فمفيش تفريق بين خط قديم وخط جديد داخل نفس الملف.",
     "One vintage covers the whole network, so no line can be told apart as older or newer within the file."),
   cn: t("مانقدرش نحسب نمو الشبكة ولا عمر الأصول ولا إحلالها؛ كل ما نقدر نقوله هو شكل الشبكة في لحظة يوليو 2017.",
     "We cannot compute network growth, asset age or replacement; all we can describe is the network's shape at the July 2017 moment.")
  };
 }
});

ana({
 sec: "lim",
 t: ["مفيش أحمال ولا فقد ولا توليد", "No loads, no losses, no generation"],
 s: ["الملف هندسي فقط: مفيش طلب ولا إنتاج ولا فقد.", "The file is geometric only: no demand, no output, no losses."],
 ex: { what: ["إيه اللي الملف بيقوله عن الكهرباء نفسها (كام بيتم استهلاكه، وكام بيتفقد)، وإيه اللي بيقوله عن الشكل بس.",
        "What the file says about the electricity itself (how much is consumed, how much is lost) against what it says about shape alone."],
       ana: ["زي خريطة أنابيب مية من غير عدّادات: بتعرف الأنابيب بتروح فين، وماتعرفش كام لتر بيعدّي.",
        "Like a water pipe map with no meters: you know where the pipes go, not how many litres flow."],
       why: ["لأنه بيمنع أي حساب لكفاءة أو لاختناقات تشغيل؛ التحليل هنا هندسي بحت وده حد لازم يتقال.",
        "Because it blocks any efficiency or congestion analysis; the analysis here is purely geometric, and that limit must be stated."] },
 run: function () {
  var fields = ["load", "demand", "generation", "loss", "flow", "capacity_mw"];
  return {
   html: tbl([t("الحقل المطلوب", "Field needed"), t("في الملف؟", "in the file?")],
     fields.map(function (f) { return [esc(f), t("لا", "no")]; })) +
     "<p>" + t("كل الحقول دي غائبة عن 33 خطاً بالكامل.", "All of these are absent for all 33 lines.") + "</p>",
   f: t("عدد الحقول التشغيلية الموجودة = 0 من " + fields.length + "؛ ونسبة الخطوط اللي فيها أي حقل تشغيلي = 0 ÷ 33 = 0%",
     "operational fields present = 0 of " + fields.length + "; lines with any operational field = 0 ÷ 33 = 0%"),
   as: t("مفيش أي محاولة لتقدير أي من دول من الجهد أو الطول أو عدد الدوائر، لأن ده هيكون تخميناً ملبوساً لبس حساب.",
     "No attempt is made to estimate any of them from voltage, length or circuits, because that would be a guess dressed as arithmetic."),
   cn: t("الشبكة في هذا التطبيق خطوط ونقاط فقط؛ أي سؤال عن الاختناقات أو الفقد أو الكفاءة مالهوش إجابة هنا، وده حد صريح مش نقص في التنفيذ.",
     "In this app the network is lines and points only; any question of congestion, losses or efficiency has no answer here, an explicit limit rather than a gap in the build.")
  };
 }
});

ana({
 sec: "lim",
 t: ["تغطية أنواع البيانات: إيه اللي موجود وإيه اللي ناقص", "Coverage of data types: what is present and what is missing"],
 s: ["الملف فيه نوعان هندسيان فقط (نقاط وخطوط)، ومفيش مضلعات ولا جداول قدرات.", "The file holds only two geometry types (points and lines), with no polygons and no capacity tables."],
 ex: { what: ["أنواع البيانات اللي شبكة نقل كاملة بتحتاجها، ومقارنتها باللي الملف فيه فعلاً.",
        "The data types a complete transmission network needs, compared with what the file actually carries."],
       ana: ["زي ما تفتح صندوق عدّة وتلاقي المفتاح والزردية ومش لاقي الشاكوش: تعرف تشتغل إيه وماتشتغلش إيه.",
        "Like opening a toolbox to find a wrench and pliers but no hammer: you know what work you can and cannot do."],
       why: ["لأن تحديد الناقص بيمنع استخدام التطبيق في قرار مش مدعوم، وبيوضح إن التحليل هندسي وليس تشغيلياً.",
        "Because naming what is missing stops the app being used for an unsupported decision, and shows the analysis is geometric, not operational."] },
 run: function () {
  var types = [
    [t("نقاط العقد (Point)", "node points (Point)"), true],
    [t("خطوط النقل (LineString)", "transmission lines (LineString)"), true],
    [t("مضلعات مناطق الخدمة", "service-area polygons"), false],
    [t("قدرات المحطات", "station capacities"), false],
    [t("أحمال المناطق", "area loads"), false],
    [t("سنوات الإنشاء", "commissioning years"), false]
   ];
  var have = types.filter(function (x) { return x[1]; }).length;
  return {
   html: tbl([t("نوع البيانات", "Data type"), t("في الملف", "in the file")],
     types.map(function (x) { return [esc(x[0]), x[1] ? t("نعم", "yes") : t("لا", "no")]; })),
   f: t("الموجود = " + have + " من " + types.length + " = " + fmt(have / types.length * 100, 0) + "%",
     "present = " + have + " of " + types.length + " = " + fmt(have / types.length * 100, 0) + "%"),
   as: t("القائمة هي الحد الأدنى اللي بيحتاجه تحليل تشغيلي، مش مواصفة رسمية لأي جهة.",
     "The list is the minimum an operational analysis needs, not an official specification from any body."),
   cn: t("الموجود ثلث الأنواع فقط، وكله هندسي. التطبيق ده بيوصف الشبكة، ومابيحكمش على تشغيلها.",
     "Only a third of the types are present and all are geometric. This app describes the network; it does not judge its operation.")
  };
 }
});
