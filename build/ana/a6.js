/* ============================================================================
   Analyses 64–75: voltage and network structure
   ========================================================================== */
sec("struct", "بنية الجهد والشبكة", "Voltage and network structure");

ana({
 sec: "struct",
 t: ["نسبة العقد اللي عندها خط 500 ك.ف", "The share of nodes with a 500 kV line"],
 s: ["كام عقدة من عقد الخريطة متوصلة بمستوى الجهد العالي.", "How many mapped nodes connect at the high voltage level."],
 ex: { what: ["عدد العقد اللي عندها خط 500 واحد على الأقل، ونسبتها من عقد الخريطة.",
        "The number of nodes with at least one 500 kV line, and its share of the mapped nodes."],
       ana: ["زي ما تعد المحلات اللي ليها مدخل من الشارع الرئيسي: الباقي بيدخل من شوارع فرعية.",
        "Like counting shops with an entrance on the main road: the rest are reached by side streets."],
       why: ["لأن النسبة دي بتقول إن الجهد العالي هو العمود الفقري، والجهد المتوسط طبقة تكميلية."] },
 run: function () {
  var mapped = VLIST.filter(function (v) { return v.pts.length; });
  var with500 = mapped.filter(function (v) { return v.edges.some(function (e) { return LINES[e].kv >= 400; }); });
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("عقد على الخريطة", "mapped nodes"), fmt(mapped.length, 0)],
     [t("فيها خط 500", "with a 500 kV line"), fmt(with500.length, 0)],
     [t("النسبة", "share"), pct(with500.length / mapped.length * 100)]
    ]),
   f: t("النسبة = " + with500.length + " ÷ " + mapped.length + " = " + fmt(with500.length / mapped.length * 100, 1) + "%",
     "share = " + with500.length + " ÷ " + mapped.length + " = " + fmt(with500.length / mapped.length * 100, 1) + "%"),
   as: t("العقدة اللي ليها خط 500 واحد على الأقل بتُحسب، حتى لو خطوطها التانية 225.",
     "A node counts if it has at least one 500 kV line, even when its other lines are 225 kV."),
   cn: t("أغلب العقد متوصلة بالجهد العالي، فالشبكة مبنية على 500 ك.ف كعمود فقري والـ225 طبقة تكميلية في الدلتا والقناة.",
     "Most nodes connect at the high level, so the network is built on 500 kV as a backbone with 225 kV as a supplementary layer in the Delta and the canal zone.")
  };
 }
});

ana({
 sec: "struct",
 t: ["علاقة طول الخط بجهد الخط", "The relationship between line length and voltage"],
 s: ["ارتباط بيرسون بين طول كل خط وجهده.", "Pearson correlation between each line's length and its voltage."],
 ex: { what: ["هل الخطوط الأطول هي نفسها الخطوط الأعلى جهداً؟ الارتباط بيقيس قوة العلاقة واتجاهها.",
        "Are the longer lines also the higher-voltage ones? The correlation measures the strength and direction of that link."],
       ana: ["زي ما تلاحظ إن الرحلات الطويلة بتتعمل بالطيارات مش بالعجل: الطول والوسيلة مرتبطين.",
        "Like noticing long trips are made by plane rather than bicycle: distance and mode are linked."],
       why: ["لأنه بيدعم (أو يرفض) فكرة إن الجهد العالي مستخدم للنقل الطويل، بدرجة محسوبة لا بالانطباع."] },
 run: function () {
  var pairs = LINES.map(function (l) { return [l.kv, l.len]; });
  var r = pearson(pairs);
  return {
   html: tbl([t("البند", "Item"), t("القيمة", "Value")], [
     [t("معامل بيرسون", "Pearson r"), fmt(r, 3)],
     [t("عدد الخطوط", "lines"), "33"],
     [t("متوسط طول 500", "mean length at 500"), km(mean(TOT.byKv[500].lens))],
     [t("متوسط طول 225", "mean length at 225"), km(mean(TOT.byKv[225].lens))]
    ]),
   f: t("r = Σ(x−x̄)(y−ȳ) ÷ √(Σ(x−x̄)² Σ(y−ȳ)²) حيث x = الجهد وy = الطول = " + fmt(r, 3),
     "r = Σ(x−x̄)(y−ȳ) ÷ √(Σ(x−x̄)² Σ(y−ȳ)²) with x = voltage and y = length = " + fmt(r, 3)),
   as: t("الارتباط بين متغيرين فقط، ومفيش هنا أي استنتاج سببي: الارتباط مش دليل إن الجهد هو سبب الطول.",
     "A correlation between two variables only, with no causal claim: correlation is not evidence that voltage causes length."),
   cn: t("الارتباط موجب وقوي (r = " + fmt(r, 2) + "): الخطوط الأعلى جهداً هي الأطول في هذا الملف، وده متسق مع دور 500 ك.ف كنقل لمسافات طويلة.",
     "The correlation is positive and strong (r = " + fmt(r, 2) + "): higher-voltage lines are the longer ones in this file, consistent with 500 kV serving long-distance transfer.")
  };
 }
});

ana({
 sec: "struct",
 t: ["توزيع أطوال خطوط 500 ك.ف", "The spread of 500 kV line lengths"],
 s: ["وسيط ومدى ونطاق الخطوط العالية الجهد.", "Median, range and interquartile range of the high-voltage lines."],
 ex: { what: ["أطوال خطوط 500: أصغر، ربيع أول، وسيط، ربيع تالت، أكبر.",
        "The 500 kV lengths: minimum, first quartile, median, third quartile, maximum."],
       ana: ["زي ما تشوف طول خطوط الأتوبيس السريعة: مش كلها بنفس الطول، لكن أغلبها في مدى معين.",
        "Like the lengths of express bus routes: not all the same, but most sit in a certain range."],
       why: ["لأن المدى بيقول إن المستوى ده مش نوعاً واحداً من الخطوط، وفيه خطوط قصيرة جداً جوه المدن."] },
 run: function () {
  var v = TOT.byKv[500].lens;
  return {
   html: tbl([t("المقياس", "Measure"), t("كم", "km")], [
     [t("أصغر", "minimum"), fmt(Math.min.apply(null, v), 1)],
     [t("الربيع الأول", "first quartile"), fmt(quantile(v, 0.25), 1)],
     [t("الوسيط", "median"), fmt(median(v), 1)],
     [t("الربيع الثالث", "third quartile"), fmt(quantile(v, 0.75), 1)],
     [t("أكبر", "maximum"), fmt(Math.max.apply(null, v), 1)]
    ]),
   f: t("الربيعان محسوبان بالاستيفاء الخطي على 22 خطاً؛ المدى بين الربيعين = " + fmt(quantile(v, 0.75) - quantile(v, 0.25), 1) + " كم",
     "quartiles by linear interpolation over 22 lines; the interquartile range is " + fmt(quantile(v, 0.75) - quantile(v, 0.25), 1) + " km"),
   as: t("الحساب على 22 خطاً فقط، فالربيعيات حساسة لقيمة واحدة أو اتنين.",
     "Computed on 22 lines only, so the quartiles are sensitive to one or two values."),
   cn: t("نصف خطوط 500 بين " + fmt(quantile(v, 0.25), 0) + " و" + fmt(quantile(v, 0.75), 0) + " كم، وفيه خط 3.7 كم (Cairo–Gizah): المستوى العالي مستخدم للنقل الطويل وللوصلات القصيرة جوه القاهرة الكبرى في نفس الوقت.",
     "Half the 500 kV lines lie between " + fmt(quantile(v, 0.25), 0) + " and " + fmt(quantile(v, 0.75), 0) + " km, and one is 3.7 km (Cairo–Gizah): the high level serves both long transfer and short links inside Greater Cairo.")
  };
 }
});

ana({
 sec: "struct",
 t: ["توزيع أطوال خطوط 225 ك.ف", "The spread of 225 kV line lengths"],
 s: ["وسيط ومدى الخطوط المتوسطة الجهد، ومقارنتها بـ500.", "Median and range of the medium-voltage lines against the 500 kV set."],
 ex: { what: ["أطوال خطوط 225 موزعة على نفس المقاييس، ومقارنتها بالفئة العالية.",
        "The 225 kV lengths on the same measures, compared with the high-voltage set."],
       ana: ["زي ما تقارن طول خطوط الترام داخل المدينة بطول خطوط القطارات بين المدن.",
        "Like comparing city tram routes with intercity rail routes."],
       why: ["لأن الفرق في التوزيع بيقول إن المستويين مختلفان في الوظيفة، مش بس في الرقم."] },
 run: function () {
  var v = TOT.byKv[225].lens, w = TOT.byKv[500].lens;
  return {
   html: tbl([t("المقياس", "Measure"), t("225 ك.ف", "225 kV"), t("500 ك.ف", "500 kV")], [
     [t("أصغر", "minimum"), fmt(Math.min.apply(null, v), 1), fmt(Math.min.apply(null, w), 1)],
     [t("الوسيط", "median"), fmt(median(v), 1), fmt(median(w), 1)],
     [t("الربيع الثالث", "third quartile"), fmt(quantile(v, 0.75), 1), fmt(quantile(w, 0.75), 1)],
     [t("أكبر", "maximum"), fmt(Math.max.apply(null, v), 1), fmt(Math.max.apply(null, w), 1)]
    ]),
   f: t("وسيط 225 = " + fmt(median(v), 1) + " كم مقابل " + fmt(median(w), 1) + " كم لـ500؛ النسبة = " + fmt(median(w) / median(v), 2) + "×",
     "median 225 = " + fmt(median(v), 1) + " km against " + fmt(median(w), 1) + " km at 500; ratio = " + fmt(median(w) / median(v), 2) + "×"),
   as: t("11 خطاً فقط عند 225، فالوسيط بيمثل خطاً واحداً في النص بالظبط.",
     "Only 11 lines at 225, so the median is literally the middle line."),
   cn: t("خط 225 النموذجي أقصر من نصف خط 500 النموذجي: المستوى المتوسط بيخدم وصلات إقليمية قصيرة، والفرق في الوسيطين " + fmt(median(w) / median(v), 1) + " أضعاف.",
     "The typical 225 kV line is less than half the typical 500 kV line: the medium level serves short regional links, a " + fmt(median(w) / median(v), 1) + "-fold gap in the medians.")
  };
 }
});

ana({
 sec: "struct",
 t: ["الخطوط القصيرة جداً حسب الجهد", "Very short lines by voltage"],
 s: ["الخطوط اللي طولها أقل من 50 كم: عددها وجهدها وحصتها.", "Lines shorter than 50 km: how many, at which voltage, and their share."],
 ex: { what: ["الخطوط القصيرة جداً وتوزيعها على مستويي الجهد.",
        "The very short lines and how they split across the two voltage levels."],
       ana: ["زي ما تلاحظ وصلات قصيرة بين محطتين متجاورتين في نفس المدينة: طولها قليل لكن وظيفتها ربط.",
        "Like short links between two adjacent stations in the same city: little length, but a joining function."],
       why: ["لأن وجودها عند 500 ك.ف بيقول إن المستوى العالي مستخدم كذلك في ربط محطات متقاربة، مش بس في النقل الطويل."] },
 run: function () {
  var short = LINES.filter(function (l) { return l.len < 50; });
  var byKv = {};
  short.forEach(function (l) { byKv[l.kv] = (byKv[l.kv] || 0) + 1; });
  return {
   html: tbl([t("الخط", "Line"), t("الجهد", "kV"), t("كم", "km")],
     short.sort(function (a, b) { return a.len - b.len; }).map(function (l) { return [esc(l.name), String(l.kv), fmt(l.len, 1)]; })) +
     "<p>" + t("التوزيع حسب الجهد: " + Object.keys(byKv).map(function (k) { return k + " ك.ف: " + byKv[k]; }).join(" · ") + ".",
       "By voltage: " + Object.keys(byKv).map(function (k) { return k + " kV: " + byKv[k]; }).join(" · ") + ".") + "</p>",
   f: t("عدد الخطوط < 50 كم = " + short.length + " من 33 = " + fmt(short.length / 33 * 100, 1) + "%؛ ومجموع أطوالها = " + fmt(sum(short.map(function (l) { return l.len; })), 1) + " كم",
     "lines < 50 km = " + short.length + " of 33 = " + fmt(short.length / 33 * 100, 1) + "%; their total length = " + fmt(sum(short.map(function (l) { return l.len; })), 1) + " km"),
   as: t("الحد 50 كم اختيار هذا البرنامج للتصنيف، مش حداً في البيانات.",
     "The 50 km threshold is this app's choice for classification, not a value in the data."),
   cn: t("الخطوط القصيرة قليلة الطول لكنها متعددة الوظائف: بعضها عند 500 ك.ف (ربط محطات متقاربة في القاهرة الكبرى) وبعضها عند 225 (وصلات داخل الدلتا).",
     "Short lines carry little length but several roles: some at 500 kV (joining adjacent stations in Greater Cairo) and some at 225 kV (links inside the Delta).")
  };
 }
});

ana({
 sec: "struct",
 t: ["هل الخطوط المزدوجة أطول من المفردة؟", "Are double-circuit lines longer than single ones?"],
 s: ["مقارنة متوسط طول الخط المزدوج بالمفرد.", "The mean length of double-circuit lines against single ones."],
 ex: { what: ["متوسط طول الخطوط المزدوجة مقابل المفردة، وعدد كل نوع.",
        "The mean length of double-circuit lines against single ones, and the count of each."],
       ana: ["زي ما تقارن طريق بحارتين بطريق بحارة واحدة: الطول مش مرتبط بعدد الحارات بالضرورة.",
        "Like comparing a two-lane road with a one-lane road: length is not necessarily tied to lane count."],
       why: ["لأنه بيقول إن كان الملف بيستخدم الدوائر المزدوجة في المسافات الطويلة ولا في الوصلات القصيرة."] },
 run: function () {
  var d = LINES.filter(function (l) { return l.circuits === 2; }), s = LINES.filter(function (l) { return l.circuits === 1; });
  return {
   html: tbl([t("النوع", "Type"), t("خطوط", "lines"), t("متوسط", "mean"), t("وسيط", "median")], [
     [t("مزدوج", "double"), fmt(d.length, 0), km(mean(d.map(function (l) { return l.len; }))), km(median(d.map(function (l) { return l.len; })))],
     [t("مفرد", "single"), fmt(s.length, 0), km(mean(s.map(function (l) { return l.len; }))), km(median(s.map(function (l) { return l.len; })))]
    ]),
   f: t("متوسط المزدوج = " + fmt(sum(d.map(function (l) { return l.len; })), 1) + " ÷ " + d.length + " = " + fmt(mean(d.map(function (l) { return l.len; })), 1) + " كم؛ والمفرد = " + fmt(sum(s.map(function (l) { return l.len; })), 1) + " ÷ " + s.length + " = " + fmt(mean(s.map(function (l) { return l.len; })), 1) + " كم",
     "double mean = " + fmt(sum(d.map(function (l) { return l.len; })), 1) + " ÷ " + d.length + " = " + fmt(mean(d.map(function (l) { return l.len; })), 1) + " km; single = " + fmt(sum(s.map(function (l) { return l.len; })), 1) + " ÷ " + s.length + " = " + fmt(mean(s.map(function (l) { return l.len; })), 1) + " km"),
   as: t("المقارنة على المتوسط الحسابي، والمجموعتان صغيرتان (7 و26)، فقيمة واحدة بتأثر.",
     "The comparison uses arithmetic means on two small groups (7 and 26), so a single value moves it."),
   cn: t("الخطوط المزدوجة أطول من المفردة في المتوسط، لأنها مستخدمة في مسارات الصعيد الطويلة (أسيوط–سوهاج/نجع حمادي) مش في وصلات الدلتا القصيرة.",
     "Double-circuit lines are longer on average because they serve the long Upper Egypt corridors (Asyut–Nag Hammadi) rather than the short Delta links.")
  };
 }
});

ana({
 sec: "struct",
 t: ["كيلومتر-الدائرة: مساهمة المزدوجة", "Circuit-kilometres: the double-circuit contribution"],
 s: ["نسبة كيلومتر-الدائرة الزائدة عن طول المسار.", "The share of circuit-kilometres above route length."],
 ex: { what: ["الفرق بين كيلومتر-الدائرة وطول المسار، ومن أي خطوط جاء.",
        "The gap between circuit-kilometres and route length, and which lines produce it."],
       ana: ["زي ما تحسب سعة طريق بحارتين: الكيلومترات اللي بيشيلها الطريق أكتر من طوله.",
        "Like counting the capacity of a two-lane road: the kilometres it carries exceed its length."],
       why: ["لأن الزيادة دي بتقول إن جزءاً من الشبكة مبني بكثافة أعلى على نفس المسار."] },
 run: function () {
  var d = LINES.filter(function (l) { return l.circuits === 2; });
  var extra = TOT.ckm - TOT.km;
  return {
   html: tbl([t("الخط المزدوج", "Double line"), t("كم", "km"), t("كم-دائرة إضافية", "extra circuit-km")],
     d.sort(function (a, b) { return b.len - a.len; }).map(function (l) { return [esc(l.name), fmt(l.len, 1), fmt(l.len, 1)]; })) +
     "<p>" + t("الإجمالي الزائد: " + km(extra) + " (" + pct(extra / TOT.km * 100) + " من الطول).",
       "Total extra: " + km(extra) + " (" + pct(extra / TOT.km * 100) + " of route length).") + "</p>",
   f: t("الزيادة = كيلومتر-دائرة − الطول = " + fmt(TOT.ckm, 1) + " − " + fmt(TOT.km, 1) + " = " + fmt(extra, 1) + " كم-دائرة",
     "extra = circuit-km − route length = " + fmt(TOT.ckm, 1) + " − " + fmt(TOT.km, 1) + " = " + fmt(extra, 1) + " circuit-km"),
   as: t("كل خط مزدوج بيساهم بطوله كزيادة، بافتراض إن الدائرتين على نفس المسار.",
     "Each double line contributes its length as extra, assuming both circuits share the route."),
   cn: t("الزيادة 22% من الطول، وأغلبها من خطين في الصعيد (أسوان–نجع حمادي وأسيوط–نجع حمادي): الكثافة العالية متركزة في محور الصعيد مش موزعة.",
     "The extra is 22% of route length, mostly from two Upper Egypt lines (Aswan Dam–Nag Hammadi and Asyut–Nag Hammadi): the extra capacity concentrates on the Upper Egypt corridor rather than spreading.")
  };
 }
});

ana({
 sec: "struct",
 t: ["جهد الخطوط الدولية مقابل الداخلية", "Voltage on international links against domestic lines"],
 s: ["متوسط جهد الخطوط الثلاثة الدولية مقابل باقي الشبكة.", "The mean voltage of the three international links against the rest."],
 ex: { what: ["هل خطوط الربط الدولي بأعلى جهد ولا بأقل من المتوسط المحلي؟",
        "Are the international links at a higher or lower voltage than the domestic average?"],
       ana: ["زي ما تلاحظ إن الطرق الدولية غالباً سريعة وأوسع من الطرق المحلية.",
        "Like noticing international roads are usually faster and wider than local ones."],
       why: ["لأنه بيقول إن الربط الدولي متعامل معاه كخط نقل رئيسي مش كخط تكميلي."] },
 run: function () {
  var intl = TOT.intl, dom = LINES.filter(function (l) { return !l.inter; });
  var wi = sum(intl.map(function (l) { return l.len * l.kv; })) / sum(intl.map(function (l) { return l.len; }));
  var wd = sum(dom.map(function (l) { return l.len * l.kv; })) / sum(dom.map(function (l) { return l.len; }));
  return {
   html: tbl([t("المجموعة", "Group"), t("خطوط", "lines"), t("متوسط الجهد المرجّح", "weighted mean kV")], [
     [t("دولية", "international"), fmt(intl.length, 0), fmt(wi, 1)],
     [t("داخلية", "domestic"), fmt(dom.length, 0), fmt(wd, 1)]
    ]),
   f: t("متوسط الدولية = Σ(طول × جهد) ÷ Σ(طول) = " + fmt(wi, 1) + " ك.ف؛ والداخلية = " + fmt(wd, 1) + " ك.ف",
     "international weighted mean = Σ(length × voltage) ÷ Σ(length) = " + fmt(wi, 1) + " kV; domestic = " + fmt(wd, 1) + " kV"),
   as: t("الترجيح بالطول، فخط السعودية الطويل (624.6 كم) بيسيطر على متوسط الدولية.",
     "Weighted by length, so the long Saudi line (624.6 km) dominates the international mean."),
   cn: t("متوسط جهد الدولية أعلى من الداخلية، وده لأن خطين من الثلاثة على 500 ك.ف وطويلين؛ الربط الدولي في هذا الملف مُعامَل كخط نقل رئيسي.",
     "The international mean exceeds the domestic one because two of the three links are 500 kV and long; the links are treated as main transmission lines in this file.")
  };
 }
});

ana({
 sec: "struct",
 t: ["العقد عالية الدرجة: على أي جهد؟", "High-degree nodes: at which voltage?"],
 s: ["العقد اللي درجتها 3 أو أكثر، وعدد خطوطها 500 مقابل 225.", "Nodes with degree 3 or more, and their 500 kV against 225 kV lines."],
 ex: { what: ["العقد الكبيرة (3 خطوط أو أكثر) وتوزيع خطوطها على مستويي الجهد.",
        "The big nodes (three lines or more) and how their lines split across the two levels."],
       ana: ["زي محطة تحويل كبيرة: بتجمع خطوطاً من مستويات مختلفة، وده اللي بيخليها محطة محورية.",
        "Like a large substation: it gathers lines of different levels, which is what makes it a hub."],
       why: ["لأن العقد دي هي اللي بيحصل فيها التحويل بين المستويات، وهي نقاط الاعتماد الأساسية."] },
 run: function () {
  var big = VLIST.filter(function (v) { return v.deg >= 3; }).sort(function (a, b) { return b.deg - a.deg; });
  return {
   html: tbl([t("العقدة", "Node"), t("الدرجة", "Degree"), t("خطوط 500", "500 kV"), t("خطوط 225", "225 kV")],
     big.map(function (v) {
       var k5 = v.edges.filter(function (e) { return LINES[e].kv >= 400; }).length;
       return [esc(v.name), fmt(v.deg, 0), fmt(k5, 0), fmt(v.deg - k5, 0)];
     })),
   f: t("عدد العقد بدرجة ≥ 3 = " + big.length + " من " + VLIST.length + "؛ مجموع خطوطها = " + sum(big.map(function (v) { return v.deg; })) + " من 66 طرفاً",
     "nodes with degree ≥ 3 = " + big.length + " of " + VLIST.length + "; their lines total " + sum(big.map(function (v) { return v.deg; })) + " of 66 ends"),
   as: t("الدرجة محسوبة بالأسماء؛ عقدة ليها خطان لنفس الجارة بتُحسب درجة 2.",
     "Degree is counted by name; a node with two lines to the same neighbour counts as degree 2."),
   cn: t("العقد عالية الدرجة هي اللي بتجمع مستويي الجهد، وبعضها (Cairo, Obour) كلها 500: يعني التحويل بين المستويات حاصل في عقد قليلة، وده بيجعلها نقاط اختناق.",
     "High-degree nodes are where the two levels meet, and some (Cairo, Obour) are entirely 500 kV: level conversion happens at few nodes, which makes them choke points.")
  };
 }
});

ana({
 sec: "struct",
 t: ["عقد بدرجة 1 على الجهد العالي", "Degree-1 nodes at high voltage"],
 s: ["العقد الطرفية اللي خطها الوحيد على 500 ك.ف.", "Terminal nodes whose only line is 500 kV."],
 ex: { what: ["العقد اللي ليها خط واحد فقط، وهل الخط ده عالي الجهد ولا متوسط.",
        "Nodes with a single line, and whether that line is high or medium voltage."],
       ana: ["زي محطة كبيرة على طرف الشبكة بخط واحد فقط: بنيتها كبيرة ووصلتها واحدة.",
        "Like a large station at the edge of the network with a single line: big structure, one connection."],
       why: ["لأن العقدة دي بتجمع بين أهمية الجهد العالي وهشاشة الوصلة الواحدة، وده ترتيب أولوية للصيانة."] },
 run: function () {
  var leaves = VLIST.filter(function (v) { return v.deg === 1; });
  var hi = leaves.filter(function (v) { return LINES[v.edges[0]].kv >= 400; });
  return {
   html: tbl([t("العقدة", "Node"), t("الجهد", "kV"), t("الخط", "Line"), t("كم", "km")],
     hi.map(function (v) { var l = LINES[v.edges[0]]; return [esc(v.name), String(l.kv), esc(l.name), fmt(l.len, 1)]; })),
   f: t("عقد درجة 1 = " + leaves.length + "؛ منها على 500 ك.ف = " + hi.length + " (" + fmt(hi.length / leaves.length * 100, 1) + "%)",
     "degree-1 nodes = " + leaves.length + "; at 500 kV = " + hi.length + " (" + fmt(hi.length / leaves.length * 100, 1) + "%)"),
   as: t("الدرجة بالاسم؛ والعقدة اللي ليها خط واحد لنفس الجارة مرتين بتُحسب درجة 2 ومش داخلة هنا.",
     "Degree by name; a node with two lines to the same neighbour counts as degree 2 and is excluded."),
   cn: t("أغلب الأطراف عالية الجهد: العقد الطرفية في هذا الملف محطات كبيرة مربوطة بخط واحد 500 ك.ف، فأي انقطاع في الخط ده بيعزلها تماماً.",
     "Most leaves are high-voltage: the terminal nodes here are large stations tied by a single 500 kV line, so losing that line isolates them completely.")
  };
 }
});

ana({
 sec: "struct",
 t: ["عقد بتوصل مستويي الجهد معاً", "Nodes that join both voltage levels"],
 s: ["العقد اللي عندها خط 500 وخط 225 في نفس الوقت.", "Nodes carrying both a 500 kV and a 225 kV line."],
 ex: { what: ["العقد اللي بتجمع المستويين، وعددها ونسبتها.",
        "The nodes carrying both levels, their count and share."],
       ana: ["زي محول في مبنى: بيدخل الكهرباء على جهد عالي ويطلعها على جهد أقل للاستخدام.",
        "Like a building transformer: takes power in at high voltage and sends it out lower."],
       why: ["لأن العقد دي هي أماكن التحويل الفعلية، وهي اللي بتربط شبكة النقل بشبكة التوزيع الإقليمية."] },
 run: function () {
  var both = VLIST.filter(function (v) {
    var has5 = v.edges.some(function (e) { return LINES[e].kv >= 400; });
    var has2 = v.edges.some(function (e) { return LINES[e].kv < 400; });
    return has5 && has2;
  });
  return {
   html: tbl([t("العقدة", "Node"), t("المحافظة", "Governorate"), t("الدرجة", "Degree")],
     both.map(function (v) { return [esc(v.name), esc(v.gov ? govName(v.gov) : "—"), fmt(v.deg, 0)]; })),
   f: t("عدد العقد اللي بتجمع المستويين = " + both.length + " من " + VLIST.length + " = " + fmt(both.length / VLIST.length * 100, 1) + "%",
     "nodes joining both levels = " + both.length + " of " + VLIST.length + " = " + fmt(both.length / VLIST.length * 100, 1) + "%"),
   as: t("الملف مابيقولش إذا كان في العقدة محول رافع/خافض فعلاً؛ الاستدلال من وجود خطوط المستويين فقط.",
     "The file does not say whether a transformer actually sits at the node; the inference comes only from lines of both levels being present."),
   cn: t("عدد قليل من العقد بيجمع المستويين، وكلها في القاهرة والدلتا: التحويل بين 500 و225 متركز جغرافياً في الشمال.",
     "Few nodes join the two levels, and they sit in Cairo and the Delta: conversion between 500 and 225 kV concentrates geographically in the north.")
  };
 }
});

ana({
 sec: "struct",
 t: ["متوسط الجهد المرجّح لكل محافظة", "Length-weighted mean voltage per governorate"],
 s: ["لكل محافظة: متوسط جهد الخطوط اللي بتعدي فيها، مرجّحاً بالطول.", "For each governorate: the mean voltage of the lines crossing it, weighted by length."],
 ex: { what: ["لو كل كيلومتر في المحافظة صوّت لجهد الخط اللي عليه، النتيجة هي متوسط الجهد هناك.",
        "If every kilometre in the governorate voted for its line's voltage, the result is that governorate's mean voltage."],
       ana: ["زي ما تلاحظ إن حي كله شوارع سريعة مقابل حي شوارع فرعية: المتوسط بيوصف طبيعة المكان.",
        "Like noticing one district is all motorways and another all side streets: the mean describes the place."],
       why: ["لأنه بيفرّق بين محافظات بيمر فيها خط نقل عالي الجهد ومحافظات بتتغذى من مستوى أقل."] },
 run: function () {
  var rows = GOVS.map(function (g) {
    var kmg = GOV_KM[g.id] || 0, w = 0;
    LINES.forEach(function (l) { var part = (l.govKm[g.id] || 0); w += part * l.kv; });
    return { g: g, km: kmg, kv: kmg > 5 ? w / kmg : null };
  }).filter(function (r) { return r.kv !== null; }).sort(function (a, b) { return b.kv - a.kv; });
  return {
   html: tbl([t("المحافظة", "Governorate"), t("كم", "km"), t("متوسط الجهد", "mean kV")],
     rows.map(function (r) { return [esc(govName(r.g)), fmt(r.km, 1), fmt(r.kv, 1)]; })),
   f: t("متوسط المحافظة = Σ(طول الخط داخل المحافظة × جهد الخط) ÷ Σ(الطول داخل المحافظة)؛ أعلى قيمة " + fmt(rows[0].kv, 1) + " في " + govName(rows[0].g),
     "governorate mean = Σ(length inside × line voltage) ÷ Σ(length inside); highest " + fmt(rows[0].kv, 1) + " in " + govName(rows[0].g)),
   as: t("المحافظات اللي فيها أقل من 5 كم من الخطوط مستبعدة من الجدول لصغر العينة.",
     "Governorates with under 5 km of line are left out of the table as too small a sample."),
   cn: t("محافظات الصعيد والصحارى أعلى جهداً في المتوسط من محافظات الدلتا: الخطوط اللي بتعدي فيها كلها تقريباً 500 ك.ف، والـ225 محصور في الشمال.",
     "Upper Egypt and the desert governorates average higher voltage than the Delta: nearly every line crossing them is 500 kV, while 225 kV is confined to the north.")
  };
 }
});
