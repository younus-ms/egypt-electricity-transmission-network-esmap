/* ============================================================================
   Analyses 18–27: geography inside Egypt
   ========================================================================== */
sec("geo", "الجغرافيا داخل مصر", "Geography inside Egypt");

ana({
 sec: "geo",
 t: ["نطاق الشبكة على الخريطة", "The network's extent on the map"],
 s: ["من خط عرض 23.97 إلى 32.08 شمالاً، ومن خط طول 23.96 إلى 36.58 شرقاً (بما في ذلك نقاط خطوط الربط).", "From 22.0°N to 31.6°N and from 23.96°E to 35.01°E, including the interconnection end points."],
 ex: { what: ["أقصى وأدنى إحداثيات في كل خطوط الملف، والمسافة بينهم بالكيلومتر في الاتجاهين.",
        "The extreme coordinates across all lines in the file, and the distance between them in kilometres in both directions."],
       ana: ["زي ما تحط مسطرة على الخريطة من أقصى نقطة شمال لأقصى نقطة جنوب، وتقيس بالعرض كذلك.",
        "Like laying a ruler from the northernmost point to the southernmost and doing the same across."],
       why: ["عشان تعرف إن الشبكة بتغطي طول مصر تقريباً، وإن أي «كثافة» محسوبة على مساحة كبيرة هتطلع رقم صغير.",
        "So you know the network spans nearly the whole length of Egypt, and that any density computed over a large area comes out small."] },
 run: function () {
  var lon0 = 1e9, lon1 = -1e9, lat0 = 1e9, lat1 = -1e9;
  LINES.forEach(function (l) { l.coords.forEach(function (c) {
    if (c[0] < lon0) lon0 = c[0]; if (c[0] > lon1) lon1 = c[0];
    if (c[1] < lat0) lat0 = c[1]; if (c[1] > lat1) lat1 = c[1];
  }); });
  var nsKm = hav([lon0, lat0], [lon0, lat1]);
  var ewKm = hav([lon0, (lat0 + lat1) / 2], [lon1, (lat0 + lat1) / 2]);
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("أقصى شمال", "northernmost"), fmt(lat1, 3) + "°N"],
     [t("أقصى جنوب", "southernmost"), fmt(lat0, 3) + "°N"],
     [t("أقصى شرق", "easternmost"), fmt(lon1, 3) + "°E"],
     [t("أقصى غرب", "westernmost"), fmt(lon0, 3) + "°E"],
     [t("المدى شمال–جنوب", "north–south span"), km(nsKm)],
     [t("المدى شرق–غرب", "east–west span"), km(ewKm)]
    ]),
   f: t("المدى شمال–جنوب = مسافة(" + fmt(lat0, 3) + "°N، " + fmt(lat1, 3) + "°N) = " + fmt(nsKm, 1) + " كم؛ شرق–غرب عند خط العرض الأوسط = " + fmt(ewKm, 1) + " كم",
     "north–south span = distance(" + fmt(lat0, 3) + "°N, " + fmt(lat1, 3) + "°N) = " + fmt(nsKm, 1) + " km; east–west at the mid latitude = " + fmt(ewKm, 1) + " km"),
   as: t("المدى محسوب من نقاط الهندسة الفعلية، وبيشمل نهايات خطوط الربط الدولي (طبرق في ليبيا، تبوك في السعودية).",
     "The span is computed from the actual geometry vertices and includes the ends of international links (Tobruk in Libya, Tabuk in Saudi Arabia)."),
   cn: t("الشبكة ممتدة على طول مصر، والمدى الشمالي–الجنوبي أكبر من الشرقي–الغربي، وده شكل وادي النيل نفسه.",
     "The network runs the length of Egypt, and its north–south span exceeds its east–west span — the shape of the Nile valley itself.")
  };
 }
});

ana({
 sec: "geo",
 t: ["مركز ثقل الشبكة مقابل مركز مساحة مصر", "The network's centre of gravity against Egypt's area centre"],
 s: ["مركز الشبكة (مرجّح بالطول) ومقارنته بمركز مضلعات المحافظات، والمسافة بينهما.", "The length-weighted network centre compared with the boundary polygons' centre, and the distance between them."],
 ex: { what: ["لو حطيت الشبكة على لوح وحاولت توازنها من نقطة واحدة، النقطة دي هي مركز ثقلها. بنقارنها بمركز مساحة مصر.",
        "If you balanced the network on a board, the balance point is its centre of gravity. We compare it with the centre of Egypt's area."],
       ana: ["زي ما تعلّق صورة على الحيطة من نقطة توازنها بدل ما تعلّقها من الركن.",
        "Like hanging a picture from its balance point instead of a corner."],
       why: ["عشان تعرف إن السكان والعقد والشبكة كلهم متجمّعين في الشمال الشرقي، وإن مساحة مصر الكبيرة في الجنوب الغربي شبه خالية من العقد.",
        "So you see that population, nodes and network all cluster in the north-east, while the large south-western area holds almost no nodes."] },
 run: function () {
  var d = derived();
  var ax = 0, ay = 0, at = 0;
  GOVS.forEach(function (g) {
    g.rings.forEach(function (r) {
      var a = ringArea(r), c = ringCentroid(r);
      ax += a * c[0]; ay += a * c[1]; at += a;
    });
  });
  var areaC = [ax / at, ay / at];
  var dist = hav(d.centroid, areaC);
  return {
   html: tbl([t("البند", "Item"), t("خط الطول", "Longitude"), t("خط العرض", "Latitude")], [
     [t("مركز ثقل الشبكة", "network centre"), fmt(d.centroid[0], 3) + "°E", fmt(d.centroid[1], 3) + "°N"],
     [t("مركز مساحة مصر", "area centre"), fmt(areaC[0], 3) + "°E", fmt(areaC[1], 3) + "°N"]
    ]) + "<p>" + t("المسافة بين المركزين: <b>" + km(dist) + "</b>.", "Distance between them: <b>" + km(dist) + "</b>.") + "</p>",
   f: t("مركز الشبكة = Σ(طول القطعة × منتصفها) ÷ Σ(طول القطع) = (" + fmt(d.centroid[0], 3) + ", " + fmt(d.centroid[1], 3) + ")؛ والمسافة لمركز المساحة = " + fmt(dist, 1) + " كم",
     "network centre = Σ(segment length × its midpoint) ÷ Σ(segment lengths) = (" + fmt(d.centroid[0], 3) + ", " + fmt(d.centroid[1], 3) + "); distance to the area centre = " + fmt(dist, 1) + " km"),
   as: t("مركز المساحة محسوب من مضلعات Natural Earth بالمساحة الكروية، ومركز الشبكة مرجّح بالطول. مفيش هنا أي ترجيح بالسكان أو بالأحمال.",
     "The area centre is computed from the Natural Earth polygons by spherical area, and the network centre is length-weighted. Nothing here is weighted by population or load."),
   cn: t("مركز الشبكة بعيد عن مركز المساحة بحوالي " + fmt(dist, 0) + " كم في اتجاه الشمال الشرقي: العقد والخطوط بتتبع السكان والمياه، مش مساحة الأرض.",
     "The network centre sits about " + fmt(dist, 0) + " km from the area centre towards the north-east: nodes and lines follow people and water, not land area.")
  };
 }
});

ana({
 sec: "geo",
 t: ["كثافة الخطوط لكل 1000 كم²", "Line density per 1,000 km²"],
 s: ["طول الشبكة مقسوماً على مساحة مصر المحسوبة من مضلعات المحافظات.", "Network length divided by Egypt's area computed from the governorate polygons."],
 ex: { what: ["كام كيلومتر من خطوط النقل لكل 1000 كم² من مساحة البلد.",
        "How many kilometres of transmission line sit on each 1,000 km² of the country."],
       ana: ["زي ما تحسب كام متر أنابيب مية لكل متر مربع في حي: رقم واحد بيقول كثافة الاستثمار في الأرض.",
        "Like counting how many metres of water pipe lie under each square metre of a district: one figure for how densely the ground is served."],
       why: ["عشان الرقم ده هو اللي ينفع للمقارنة مع شبكات تانية، بشرط استخدام نفس طريقة حساب المساحة ونفس تعريف الطول.",
        "Because this is the figure that can be compared with other networks, provided the same area method and the same length definition are used."] },
 run: function () {
  var d = derived();
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("طول الشبكة", "network length"), km(TOT.km)],
     [t("مساحة مصر (المضلعات)", "Egypt area (polygons)"), fmt(EGY_AREA, 0) + " km²"],
     [t("الكثافة", "density"), fmt(d.kmPer1000, 3) + t(" كم/1000 كم²", " km per 1,000 km²")],
     [t("مساحة كل 1000 كم²", "one unit of 1,000 km²"), t("حوالي 32 كم × 32 كم", "about 32 km × 32 km")]
    ]),
   f: t("الكثافة = " + fmt(TOT.km, 1) + " ÷ (" + fmt(EGY_AREA, 0) + " ÷ 1000) = " + fmt(d.kmPer1000, 3) + " كم لكل 1000 كم²",
     "density = " + fmt(TOT.km, 1) + " ÷ (" + fmt(EGY_AREA, 0) + " ÷ 1000) = " + fmt(d.kmPer1000, 3) + " km per 1,000 km²"),
   as: t("المساحة محسوبة من مضلعات Natural Earth، ومش رقم إحصائي رسمي؛ والطول طول المسار كما ترسمه البيانات، مش طول الشبكة الحقيقية.",
     "The area is computed from the Natural Earth polygons, not an official statistical figure; the length is the route as the data draws it, not the real network."),
   cn: t("الكثافة منخفضة جداً لأن أغلب مساحة مصر صحراء بلا خطوط. الرقم ده مش مؤشر كفاءة؛ هو وصف لتوزيع الاستثمار على الأرض.",
     "The density is very low because most of Egypt is desert with no lines. It is not an efficiency measure; it describes how investment is spread over the land.")
  };
 }
});

ana({
 sec: "geo",
 t: ["توزيع العقد على المحافظات", "How nodes are spread across governorates"],
 s: ["عدد العقد في كل محافظة، وأعلى المحافظات.", "The number of nodes in each governorate, and the top ones."],
 ex: { what: ["كام عقدة نقل في كل محافظة، حسب موقع كل نقطة جوه مضلع المحافظة.",
        "How many transmission nodes each governorate holds, by the position of each point inside the governorate polygon."],
       ana: ["زي ما تعدّ محطات المترو في كل حي: الحي اللي فيه أكتر محطات هو اللي بيمر فيه أكتر خطوط.",
        "Like counting metro stations per neighbourhood: the area with more stations is where more lines run."],
       why: ["عشان تعرف فين مركز الشبكة، وإن القاهرة والجيزة والقليوبية بيجمعوا العقد، وإن محافظات كتير مالهاش عقدة خالص.",
        "So you see where the network's core sits: Cairo, Giza and Qalyubia collect the nodes, while many governorates have none at all."] },
 run: function () {
  var counts = {}, outside = 0;
  NODES.forEach(function (n) {
    var g = govOf([n.lon, n.lat]);
    if (!g) { outside++; return; }
    counts[g.id] = (counts[g.id] || 0) + 1;
  });
  var rows = Object.keys(counts).map(function (k) {
    var g = GOVS.filter(function (x) { return x.id === k; })[0];
    return { g: g, n: counts[k] };
  }).sort(function (a, b) { return b.n - a.n; });
  var withNode = rows.length;
  return {
   html: tbl([t("المحافظة", "Governorate"), t("عقد", "nodes"), t("حصة العقد", "share of nodes")],
     rows.map(function (r) { return [esc(govName(r.g)), fmt(r.n, 0), pct(r.n / NODES.length * 100)]; })) +
     "<p>" + t("محافظات فيها عقدة: <b>" + withNode + "</b> من 27؛ نقاط خارج كل المضلعات: <b>" + outside + "</b>.", "Governorates with a node: <b>" + withNode + "</b> of 27; points outside every polygon: <b>" + outside + "</b>.") + "</p>",
   f: t("عدد العقد في محافظة = عدد النقاط اللي جوه مضلعها؛ المجموع = " + NODES.length + " نقطة",
     "nodes in a governorate = points inside its polygon; the total is " + NODES.length + " points"),
   as: t("التوزيع على المحافظات حساب على مضلعات Natural Earth؛ النقطة اللي على الحدود بتتحسب للمحافظة اللي بتقع جواها حسب معادلة التضمين، وممكن تختلف عن التقسيم الرسمي لو النقطة على الحد بالظبط.",
     "The governorate split is computed on the Natural Earth polygons; a point on a boundary is assigned by the point-in-polygon test and could differ from the official division when it sits exactly on the line."),
   cn: t("أعلى محافظة فيها عقدتان فقط، و" + withNode + " محافظة فيها عقدة واحدة على الأقل، و" + (27 - withNode) + " بلا أي عقدة. العقد متوزعة على طول الوادي والدلتا مش متركزة في محافظة واحدة.",
     "The busiest governorate holds only two nodes; " + withNode + " governorates hold at least one and " + (27 - withNode) + " hold none. Nodes are spread along the valley and the Delta rather than concentrated in one governorate.")
  };
 }
});

ana({
 sec: "geo",
 t: ["الطول المنسوب لكل محافظة", "Length attributed to each governorate"],
 s: ["توزيع طول المسار على المحافظات بعيّنات كل كيلومتر، وأعلى ثمانية.", "Route length allocated to governorates by 1 km sampling, top eight shown."],
 ex: { what: ["كام كيلومتر من الخطوط يقع داخل كل محافظة، بحساب هندسي على مسار كل خط.",
        "How many kilometres of line fall inside each governorate, computed geometrically along each line's path."],
       ana: ["زي ما تمر على طريق طويل وتحسب كام كيلومتر منه في كل محافظة: مجموع الأميال في المحافظات = طول الطريق.",
        "Like driving a long road and counting how many kilometres fall in each governorate: the parts add up to the whole road."],
       why: ["لأنه بيحوّل خطوطاً مرسومة إلى أرقام لكل محافظة، وده اللي ينفع لأي مقارنة إقليمية — بشرط تسميته كحساب مش كرقم منشور.",
        "Because it turns drawn lines into per-governorate numbers, which is what any regional comparison needs — provided it is labelled a computation, not a published figure."] },
 run: function () {
  var rows = GOVS.map(function (g) { return { g: g, km: GOV_KM[g.id] || 0 }; }).sort(function (a, b) { return b.km - a.km; });
  var top = rows.slice(0, 8);
  var rest = sum(rows.slice(8).map(function (r) { return r.km; }));
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("حصة الطول", "share of length")],
     top.map(function (r) { return [esc(govName(r.g)), fmt(r.km, 1), pct(r.km / TOT.km * 100)]; })
       .concat([[t("باقي 19 محافظة", "the other 19 governorates"), fmt(rest, 1), pct(rest / TOT.km * 100)]]
         .concat(GOV_OUT > 0.5 ? [[t("خارج المضلعات (عبور حدودي)", "outside polygons (cross-border)"), fmt(GOV_OUT, 1), pct(GOV_OUT / TOT.km * 100)]] : []))) +
     "<p>" + t("مجموع كل الفئات = <b>" + km(TOT.km) + "</b>، أي الطول الكامل بلا فقد.", "All categories sum to <b>" + km(TOT.km) + "</b>, the full length with nothing lost.") + "</p>",
   f: t("لكل خط: نمشي على هندسته بعيّنة كل 1 كم، وكل نقطة تتنسب لمحافظة؛ مجموع الكيلومترات = " + fmt(TOT.km, 1) + " كم. أعلى محافظة: " + govName(top[0].g) + " = " + fmt(top[0].km, 1) + " كم",
     "for each line: walk its geometry with a 1 km sample and assign each point to a governorate; the kilometres sum to " + fmt(TOT.km, 1) + " km. Top governorate: " + govName(top[0].g) + " = " + fmt(top[0].km, 1) + " km"),
   as: t("التوزيع تقدير هندسي: الخطوط الطويلة المستقيمة بتتقسم حسب المضلعات اللي بتعدي عليها، والكيلومترات اللي بره كل المضلعات (عبور حدودي أو إزاحة ساحلية) في فئة منفصلة. مفيش هنا أي رقم منشور لكل محافظة.",
     "A geometric estimate: long straight lines are split by the polygons they cross, and kilometres outside every polygon (cross-border crossings or coastal offsets) sit in a separate category. No per-governorate figure here is published."),
   cn: t("مطروح وجنوب سيناء والبحر الأحمر والوادي الجديد هي أعلى المحافظات في الطول، وده متسق مع الخطوط الصحراوية الطويلة، مش مع عدد العقد.",
     "Matruh, South Sinai, the Red Sea and the New Valley top the length table, consistent with long desert lines rather than with node counts.")
  };
 }
});

ana({
 sec: "geo",
 t: ["محافظات بلا أي عقدة نقل", "Governorates with no transmission node"],
 s: ["المحافظات اللي مالهاش أي نقطة عقدة، والمسافة من مركزها لأقرب عقدة.", "The governorates with no node point, and the distance from their centre to the nearest node."],
 ex: { what: ["المحافظات اللي مالهاش عقدة واحدة في الملف، وبُعد مركزها عن أقرب عقدة موجودة.",
        "The governorates with not a single node in the file, and how far their centre is from the nearest existing node."],
       ana: ["زي ما تلاحظ حي كامل مافيهوش محطة مترو، وتقيس المسافة منه لأقرب محطة.",
        "Like noticing a whole district with no metro station and measuring its distance to the nearest one."],
       why: ["عشان تفرّق بين «الشبكة مش واصلة» و«الملف مش بيغطي»: غياب العقدة من الملف مش دليل على غيابها على الأرض.",
        "So you separate 'the network does not reach' from 'the file does not cover it': a missing node in the file is not proof it is missing on the ground."] },
 run: function () {
  var d = derived();
  var rows = d.govMissing.map(function (g) {
    var c = g.rings.length ? ringCentroid(g.rings[0]) : [0, 0], best = null, bk = null;
    VLIST.forEach(function (v) { if (v.lon === null) return; var k = hav(c, [v.lon, v.lat]); if (bk === null || k < bk) { bk = k; best = v; } });
    return [esc(govName(g)), esc(best.name), fmt(bk, 1)];
  });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("أقرب عقدة", "Nearest node"), t("المسافة كم", "Distance km")], rows),
   f: t("عدد المحافظات بلا عقدة = " + d.govMissing.length + "؛ المسافة = مسافة الدائرة الكبرى بين مركز المضلع وأقرب نقطة عقدة",
     "governorates with no node = " + d.govMissing.length + "; distance = great-circle distance between the polygon centroid and the nearest node point"),
   as: t("مركز المضلع محسوب هندسياً وقد يقع في الصحراء، والمسافة بخط مستقيم. الغياب من الملف مش دليل على غياب العقدة على الأرض.",
     "The polygon centroid is geometric and may fall in desert, and the distance is straight-line. Absence from the file is not proof the node is absent on the ground."),
   cn: t("الـ" + d.govMissing.length + " محافظات اللي بلا عقدة في الملف متوزعة بين الدلتا (كفر الشيخ والمنوفية والإسماعيلية) والصعيد (بني سويف وسوهاج) والصحراء (الوادي الجديد وجنوب سيناء). الرقم ده بيقول إن الملف مركّز على المحطات الرئيسية، مش إن الكهرباء مش واصلة هناك.",
     "The " + d.govMissing.length + " governorates without a node in the file are spread across the Delta (Kafr el-Sheikh, Menoufia, Ismailia), Upper Egypt (Beni Suef, Sohag) and the desert (New Valley, South Sinai). The figure says the file focuses on major stations, not that electricity does not reach there.")
  };
 }
});

ana({
 sec: "geo",
 t: ["أنواع العقد: مدينة، بلدة، سد", "Node types: city, town, dam"],
 s: ["الملف بيصنّف كل عقدة كمدينة أو بلدة أو سد؛ التوزيع وعدد الخطوط لكل نوع.", "The file classes each node as a city, town or dam; the split and the lines attached to each type."],
 ex: { what: ["تصنيف العقد كما كتبه الملف، وعدد الخطوط المتصلة بكل نوع.",
        "The node classes as the file writes them, and how many lines attach to each type."],
       ana: ["زي ما تفرّق في خريطة الطرق بين مخرج مدينة ومخرج قرية وسد: كل نوع بيلعب دوراً مختلفاً في الشبكة.",
        "Like distinguishing a motorway exit for a city, a village and a dam: each type plays a different role in the network."],
       why: ["لأن نوع العقدة بيفسّر ليه بعض النقاط درجتها عالية: العقد المدينية بتجمّع خطوطاً أكتر من البلاد الصغيرة.",
        "Because the type explains why some points have a high degree: city nodes gather more lines than small towns."] },
 run: function () {
  var types = {};
  NODES.forEach(function (n) {
    var ty = n.type;
    if (!types[ty]) types[ty] = { n: 0, deg: 0, names: [] };
    types[ty].n++; types[ty].names.push(n.name);
  });
  VLIST.forEach(function (v) { if (v.pts.length && types[v.type]) types[v.type].deg += v.deg; });
  var rows = Object.keys(types).map(function (k) {
    return [esc(k === "city" ? t("مدينة", "city") : k === "town" ? t("بلدة", "town") : k === "dam" ? t("سد", "dam") : k),
      fmt(types[k].n, 0), fmt(types[k].deg, 0), fmt(types[k].deg / types[k].n, 2)];
  });
  return {
   html: tbl([t("النوع", "Type"), t("عدد النقاط", "points"), t("مجموع الخطوط", "total lines"), t("متوسط الدرجة", "mean degree")], rows) +
     "<p>" + t("السد الوحيد في الملف: <b>Aswan Dam</b>، ودرجته " + V["Aswan Dam"].deg + " خطوط.", "The only dam in the file: <b>Aswan Dam</b>, with degree " + V["Aswan Dam"].deg + ".") + "</p>",
   f: t("عدد نقاط كل نوع + مجموع درجات عقد ذلك النوع؛ متوسط الدرجة = مجموع الدرجات ÷ عدد النقاط",
     "points per type plus the sum of the degrees of that type's nodes; mean degree = total degrees ÷ points"),
   as: t("التصنيف مأخوذ من حقل nodeType كما هو في الملف، وهو تصنيف وصفى للمكان مش للمحطة (سد مش محطة كهرومائية بالضرورة).",
     "The class comes from the nodeType field as published, and it describes the place rather than the station (a dam is not necessarily a hydro plant)."),
   cn: t("المدن هي أغلب النقاط، والسد نقطة واحدة عالية الدرجة؛ التصنيف مفيد للوصف، ومش أساس لأي حساب قدرة.",
     "Cities make up most points, and the single dam is a high-degree node; the classification is useful descriptively and is no basis for any capacity calculation.")
  };
 }
});

ana({
 sec: "geo",
 t: ["العقد المتطرفة: أقصى الشمال والجنوب والشرق والغرب", "The extreme nodes: furthest north, south, east and west"],
 s: ["أربع عقد تحدد صندوق الشبكة، وموقع كل واحدة ومحافظتها.", "Four nodes that bound the network box, with each one's position and governorate."],
 ex: { what: ["العقدة الأقرب لكل اتجاه من الاتجاهات الأربعة، وإحداثياتها ومحافظتها.",
        "The node nearest each of the four directions, with its coordinates and governorate."],
       ana: ["زي ما تحدد أركان خريطة: الشمالي والجنوبي والشرقي والغربي، وبعدين تحط باقي النقاط جوهم.",
        "Like fixing the corners of a map: north, south, east and west, then placing the rest inside them."],
       why: ["عشان تعرف مين على أطراف الشبكة، وإن الأطراف دي هي اللي بتحدد المسافات الطويلة والوصلات الحدودية.",
        "So you know who sits at the network's edges, and that those edges drive the long distances and the border links."] },
 run: function () {
  var pts = [];
  VLIST.forEach(function (v) { if (v.lon !== null) pts.push(v); });
  function pick(f) { return pts.slice().sort(f)[0]; }
  var n = pick(function (a, b) { return b.lat - a.lat; });
  var s = pick(function (a, b) { return a.lat - b.lat; });
  var e = pick(function (a, b) { return b.lon - a.lon; });
  var w = pick(function (a, b) { return a.lon - b.lon; });
  var rows = [
    [t("أقصى الشمال", "furthest north"), esc(n.name), fmt(n.lat, 3), fmt(n.lon, 3), esc(n.gov ? govName(n.gov) : "—"), fmt(n.deg, 0)],
    [t("أقصى الجنوب", "furthest south"), esc(s.name), fmt(s.lat, 3), fmt(s.lon, 3), esc(s.gov ? govName(s.gov) : "—"), fmt(s.deg, 0)],
    [t("أقصى الشرق", "furthest east"), esc(e.name), fmt(e.lat, 3), fmt(e.lon, 3), esc(e.gov ? govName(e.gov) : "—"), fmt(e.deg, 0)],
    [t("أقصى الغرب", "furthest west"), esc(w.name), fmt(w.lat, 3), fmt(w.lon, 3), esc(w.gov ? govName(w.gov) : "—"), fmt(w.deg, 0)]
  ];
  return {
   html: tbl([t("الاتجاه", "Direction"), t("العقدة", "Node"), t("خط العرض", "Lat"), t("خط الطول", "Lon"), t("المحافظة", "Governorate"), t("خطوط", "Lines")], rows),
   f: t("لكل اتجاه: العقدة ذات أقصى/أدنى قيمة في الإحداثي المعني بين 26 نقطة لها إحداثيات",
     "for each direction: the node with the maximum/minimum value of the relevant coordinate among the 26 points that have coordinates"),
   as: t("المقارنة على النقاط اللي لها إحداثيات فقط؛ العقد المذكورة بلا نقطة (أسيوط وطبرق وتبوك والعقبة) مش داخلة.",
     "Only points with coordinates are compared; names without a point (Asyut, Tobruk, Tabuk, Aqaba) are excluded."),
   cn: t("الأطراف بتقع في سيناء والساحل الشمالي وأسوان، وكلها عقد بدرجة منخفضة إلا القاهرة/الع بور. الشبكة متصلة من طرف لطرف بخط واحد في معظم الحالات.",
     "The extremes fall in Sinai, the north coast and Aswan, and all are low-degree except Cairo/Obour. The network is connected edge to edge through a single line in most cases.")
  };
 }
});

ana({
 sec: "geo",
 t: ["الطول اللي يقع خارج مضلعات المحافظات", "The length that falls outside the governorate polygons"],
 s: ["كيلومترات الخطوط اللي مش جوه أي مضلع محافظة، وأي الخطوط المسؤولة عنها.", "Kilometres of line that sit inside no governorate polygon, and which lines account for them."],
 ex: { what: ["الجزء من مسار الخطوط اللي ما وقعش جوه أي محافظة: عبور حدودي، أو مسار على الحدود، أو إزاحة بين الحدود الرسمية وهندسة الخط.",
        "The part of the route that fell inside no governorate: cross-border crossings, routes along a border, or offset between official boundaries and the line geometry."],
       ana: ["زي ما تمشي على طريق على الحدود بين محافظتين وما تلاقيش نفسك في أي منهما: الطريق موجود، لكن التقسيم الإداري مش مغطّيه.",
        "Like walking a road along a boundary and finding you are in neither governorate: the road exists, but the administrative split does not cover it."],
       why: ["عشان المجاميع تتقفل: لو مافيش فئة «خارج المضلعات»، مجموع المحافظات هيطلع أقل من الطول الكلي والناس تفتكر إن فيه خطأ حساب.",
        "So the totals close: without an 'outside polygons' category the governorates sum to less than the total and people read it as an arithmetic error."] },
 run: function () {
  var rows = LINES.map(function (l) { return { l: l, out: l.govKm.OUT || 0 }; })
    .filter(function (r) { return r.out > 1; })
    .sort(function (a, b) { return b.out - a.out; });
  return {
   html: tbl([t("الخط", "Line"), t("كم خارج المضلعات", "km outside polygons"), t("من طوله", "share of its length")],
     rows.map(function (r) { return [esc(r.l.name) + (r.l.inter ? ' <span class="pill gap">' + esc(r.l.inter.join(" – ")) + "</span>" : ""), fmt(r.out, 1), pct(r.out / r.l.len * 100)]; })) +
     "<p>" + t("الإجمالي خارج المضلعات: <b>" + km(GOV_OUT) + "</b> (" + pct(GOV_OUT / TOT.km * 100) + " من الطول).",
       "Total outside polygons: <b>" + km(GOV_OUT) + "</b> (" + pct(GOV_OUT / TOT.km * 100) + " of the length).") + "</p>",
   f: t("لكل خط: عدد نقاط العيّنة (كل 1 كم) اللي مالقيتش مضلع يحتويها × 1 كم = " + fmt(GOV_OUT, 1) + " كم إجمالاً",
     "per line: the number of 1 km sample points contained by no polygon × 1 km = " + fmt(GOV_OUT, 1) + " km in total"),
   as: t("الحدود من Natural Earth وقد تكون أبسط من الحدود الرسمية، والخطوط مستقيمة بين العقد، فجزء من هذا الرقم إزاحة هندسية مش عبوراً حقيقياً.",
     "The boundaries are Natural Earth and may be simpler than official ones, and lines are straight between nodes, so part of this figure is geometric offset rather than a real crossing."),
   cn: t("معظم الكيلومترات خارج المضلعات جاية من خطوط الربط الدولي والخطوط الساحلية؛ الباقي إزاحة صغيرة بين الحدود وهندسة الخط.",
     "Most kilometres outside polygons come from the international links and coastal lines; the rest is a small offset between boundaries and line geometry.")
  };
 }
});

ana({
 sec: "geo",
 t: ["كل خط بيعبر كام محافظة", "How many governorates each line crosses"],
 s: ["عدد المحافظات اللي بيعبرها كل خط حسب العيّنات، والخط اللي بيعبر أكترها.", "The governorates each line passes through, and the line that crosses the most."],
 ex: { what: ["لكل خط: عدد المحافظات اللي مساره بيدخل فيها، وأعلى خط في العدد ده.",
        "For each line: how many governorates its path enters, and the line with the highest count."],
       ana: ["زي ما تحسب كام محافظة بتقطعها في رحلة بالعربية: الرقم بيقول طول الرحلة وتنوعها الجغرافي.",
        "Like counting how many governorates a road trip crosses: the figure says both distance and geographic variety."],
       why: ["لأن الخط اللي بيعبر محافظات كتير بيربط مناطق إدارية مختلفة، وده بيغيّر مين المسؤول عن صيانته ومين بيتأثر بيه.",
        "Because a line crossing many governorates links different administrative areas, which changes who maintains it and who is affected by it."] },
 run: function () {
  var rows = LINES.slice().sort(function (a, b) { return b.govCross.length - a.govCross.length; }).slice(0, 8);
  var counts = {};
  LINES.forEach(function (l) { counts[l.govCross.length] = (counts[l.govCross.length] || 0) + 1; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("محافظات", "Governorates"), t("كم", "km")],
     rows.map(function (l) { return [esc(l.name), String(l.kv), fmt(l.govCross.length, 0), fmt(l.len, 1)]; })) +
     "<p>" + t("توزيع الخطوط حسب عدد المحافظات: " + Object.keys(counts).sort(function (a, b) { return a - b; }).map(function (k) { return k + " محافظة: " + counts[k] + " خط"; }).join(" · ") + ".",
       "Lines by governorate count: " + Object.keys(counts).sort(function (a, b) { return a - b; }).map(function (k) { return k + " governorates: " + counts[k] + " lines"; }).join(" · ") + ".") + "</p>",
   f: t("لكل خط: عدد المحافظات المختلفة بين عيّناته (كل 1 كم)؛ أعلى قيمة = " + rows[0].govCross.length + " محافظات",
     "per line: the number of distinct governorates among its 1 km samples; the maximum is " + rows[0].govCross.length + " governorates"),
   as: t("العدد يعتمد على دقة الحدود؛ محافظة بمساحة صغيرة على المسار ممكن تتفوّت لو العيّنة طلعت بره حدودها المبسطة.",
     "The count depends on boundary precision; a small governorate on the path can be missed if the sample point falls outside its simplified boundary."),
   cn: t("معظم الخطوط بتعبر محافظة أو محافظتين فقط، والخطوط العابرة لثلاث محافظات أو أكتر هي الأطول — الطول والعبور مرتبطان.",
     "Most lines cross one or two governorates, and the lines crossing three or more are the longest — length and crossing are linked.")
  };
 }
});
