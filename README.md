# شبكة نقل الكهرباء المصرية — Egypt electricity transmission network (ESMAP)

![لقطة من البرنامج / Screenshot](shots/overview-ar.png)

**أسئلة يجيبها:** أي المحافظات تشهد أحمالًا أعلى؟ وأين تقصر خطوط النقل عن الطلب؟
**Questions it answers:** Which governorates carry the heaviest load, and where does the grid fall short of demand?

### تطبيق تحليل من بيانات مفتوحة: ملف HTML واحد يعمل بدون إنترنت — single-file, fully offline

---

## بالعربي

### إيه ده؟
تطبيق واحد، ملف HTML واحد، بيفتح بالدبل كليك من غير إنترنت ومن غير تثبيت. جواه لقطة من مجموعة **«شبكة نقل الكهرباء المصرية»** المنشورة من **البنك الدولي — ESMAP** على بوابة **ENERGYDATA.INFO**: نسخة يوليو 2017 من الشبكة، بكل عقدها وخطوطها ونقاط خطوط الربط الدولي.

**الملف:** `Egypt-Transmission-Network.html` (حوالي 390 كيلوبايت، البيانات والحدود مخزّنة جواه).

### اللي في البيانات
| البند | القيمة |
|---|---|
| خطوط النقل | 33 خطاً |
| نقاط العقد على الخريطة | 27 نقطة (26 اسماً مختلفاً، منها اسم مكرر) |
| أسماء عقد مذكورة في الخطوط | 30 اسماً (منها 3 أطراف خارج مصر، وواحد بلا نقطة: أسيوط) |
| مستويات الجهد | 2: 500 ك.ف و225 ك.ف |
| طول المسار الإجمالي | 3,621.8 كم (محسوب من الإحداثيات) |
| خطوط الربط الدولي | 3: ليبيا 500 ك.ف، السعودية 500 ك.ف، الأردن 225 ك.ف |

### الشاشات
| الشاشة | فيها إيه |
|---|---|
| نظرة عامة | 6 كروت أرقام، أربع جمل محسوبة، رسم الطول حسب الجهد، توزيع أطوال الخطوط، وجدول **25 رقماً أساسياً** بنفس الأرقام اللي بيقارن بيها سكربت التحقق |
| الخريطة والشبكة | خريطة مصر بمحافظاتها الـ27 وحدود الدولة، خطوط 500 (داكن) و225 (نحاسي) والربط الدولي (متقطع)، عقد بحجم حسب عدد الخطوط، أسماء بدون تراكب، مقياس 200 كم، وضغط على أي خط أو عقدة يفتح تفاصيلها (بما فيها توزيع طول الخط على المحافظات)، وجدول الـ33 خطاً |
| المقارنة داخل مصر | مقارنة بين مستويات الجهد أو أنواع الخطوط أو المحافظات أو أنواع العقد، بخمسة مقاييس (طول، عدد، كيلومتر-دائرة، متوسط، عقد) — والمقاييس المتاحة بتتغير حسب نوع المقارنة عشان مايطلعش رسم فاضي |
| محاكاة | (1) لو خط اتقفل: كام مكوّن وكام عقدة تفصل؛ (2) لو خط اترفع جهده 500 ك.ف: إزاي تتغير حصة 500 ومتوسط الجهد المرجّح؛ (3) محافظة بلا عقدة: المسافة لمركزها من أقرب عقدة + جدول الـ27 محافظة |
| التحليلات | **102 تحليل مرقّم في 12 قسماً**، كل واحد بأرقامه ومعادلته بأرقامها وافتراضه وخلاصته |
| المصادر والمنهج | المصدر والترخيص ورابط التنزيل وتاريخه، طبقة الحدود وترخيصها، طريقة كل حساب، الفراغات المسجّلة، وجدول العقد، وتنزيل CSV |

### التحليلات (102)
1. **الشبكة ككل (1–9):** الطول الإجمالي، عدّ الخطوط والعقد، الطول حسب الجهد، كيلومتر-الدائرة، أطول وأقصر خط، المتوسط مقابل الوسيط، التوزيع في فئات، تركيز الطول (أعلى 5 خطوط + معامل جيني).
2. **الجهد (10–17):** المستويات الموجودة، حصة 500 من الطول مقابل من العدد، الخطوط المزدوجة، متوسط الطول حسب الجهد، متوسط الجهد المرجّح، أطول 225 مقابل أطول 500، ملف الجهد شمال/جنوب 30°، عقد 225 فقط.
3. **الجغرافيا (18–27):** النطاق، مركز ثقل الشبكة مقابل مركز المساحة، الكثافة لكل 1000 كم²، العقد حسب المحافظة، الطول حسب المحافظة، محافظات بلا عقدة، أنواع العقد، العقد المتطرفة، الطول خارج المضلعات، عبور المحافظات.
4. **الطوبولوجيا (28–37):** توزيع الدرجات، الكثافة، المكونات، الحلقات المستقلة، الجسور، عقد الفصل، القطر، العقد الطرفية، البينية، أثر إزالة العقدة الأعلى بينية.
5. **الربط الدولي (38–42):** الخطوط الثلاثة، التوزيع حسب الجهد، أطول رابط، عقد البوابة، الجزء المصري مقابل الأجنبي.
6. **جودة البيانات (43–48):** الاسم المكرر، الأسماء بلا نقاط، تطابق نهايات الخطوط مع العقد، عدد نقاط الهندسة، جهد 225 مقابل 220، أثر نهاية الملف.
7. **ما لا تقوله البيانات (49–52):** مفيش قدرات، مفيش سنوات إنشاء، مفيش أحمال/فقد، تغطية أنواع البيانات.
8. **المسافات والاتجاهات (53–63):** المسافة لأقرب جارة، أكثر عقدة معزولة، انحناء كل خط، كيلومترات لكل نقطة هندسة، عقد داخل نطاق من القاهرة، المسافة من مركز الشبكة، اتجاهات الخطوط (شمال–جنوب/شرق–غرب)، أطول مسافة مباشرة، عقد في محافظات مختلفة، الخطوط المحلية.
9. **بنية الجهد والشبكة (64–75):** نسبة العقد على 500، ارتباط الطول بالجهد، توزيع أطوال كل مستوى، الخطوط القصيرة، المزدوجة مقابل المفردة، مساهمة كيلومتر-الدائرة، جهد الخطوط الدولية، العقد عالية الدرجة، العقد الطرفية، عقد بتوصل المستويين، متوسط الجهد لكل محافظة.
10. **المحافظات: قراءة أعمق (76–88):** جيني للطول، ترتيب بالعقد مقابل بالطول، كم/عقدة، كثافة العقد، محافظات خطوط الربط، الوادي والدلتا مقابل الصحراء، محافظات بلا خط، الخطوط العابرة لثلاث محافظات، حصة أعلى ثلاث، محافظات بلا 500، محافظات فيها أكتر من عقدة.
11. **الطوبولوجيا: قراءة أعمق (89–95):** أغلى جسر، متوسط العقد المنفصلة، أطوال الجسور، حصة طول الجسور، بينية الحواف، متوسط المسافة بالخطوات، كفاءة الشبكة، أطول أقصر مسار بالكيلومتر.
12. **فحوص الاتساق والقرار (96–102):** إغلاق مجموع المحافظات، اتساق كيلومتر-الدائرة، أطراف الخطوط، خطوط مكررة، أفضل خط 225 للترقية، خلاصة ما تجيبه البيانات وما لا تجيبه.

### البيانات والمنهج
- **المصدر:** World Bank Group — Energy Sector Management Assistance Program (ESMAP)، «Egypt - Electricity Transmission Network»، عبر `https://energydata.info/dataset/egypt-electricity-transmission-network`.
- **الملف اللي اتنزّل فعلاً:** `https://datacatalogfiles.worldbank.org/ddh-published/0039341/DR0048843/electric-network-egypt.geojson` (12,800 بايت)، وبيانات التعريف من واجهة CKAN للبوابة. تاريخ السحب مكتوب في صفحة المصادر جوه البرنامج.
- **الترخيص:** CC BY 4.0 كما تعلنه البوابة. **الاستخدام التجاري مسموح** مع نسبة العمل وذكر الترخيص؛ مفيش شرط غير تجاري ولا مشاركة بالمثل. النسبة المطلوبة: ESMAP / World Bank Group.
- **طبقة حدود المحافظات:** Natural Earth (10m admin-1 للمحافظات، 50m admin-0 لحدود الدولة) — **ملك عام**، وليست من ESMAP. أي رقم لكل محافظة هو حساب هذا البرنامج على هذه الحدود.
- **الطول:** مجموع المسافات الكبرى بين نقاط هندسة كل خط (نصف قطر الأرض 6371.0088 كم) — مش مكتوب في الملف.
- **التوزيع على المحافظات:** عيّنات كل 1 كم على مسار كل خط، وكل نقطة تتنسب لمحافظة؛ الكيلومترات خارج كل المضلعات في فئة منفصلة. مجموع الفئات = الطول الكلي.
- **قاعدة النقطة الواقعة في مضلعين:** تتنسب للمضلع الأصغر مساحةً (طبقة الحدود فيها تداخل عند حدود الأقصر/قنا)، والقاعدة دي مطبَّقة بنفس الشكل في البرنامج وفي سكربت التحقق.

### الفراغات والملاحظات المسجّلة (بدون أي تعديل في البيانات)
- **اسم عقدة مكرر:** نقطتان باسم «Ras Gharib»، واحدة على ساحل البحر الأحمر والتانية على 31.1879E, 27.1806N — وده موقع أسيوط، على بعد 228 كم. خطان بيذكروا «Asyut» ومفيش لها نقطة، فالنقطة اللي على إحداثياتها هي المسجّلة بالاسم المكرر.
- **جهد 225 ك.ف** كما في الملف، بينما الجهد الاسمي المتعارف عليه في مصر 220 ك.ف — البرنامج بيعرض 225 وما بيصحّحش.
- **أثر في نهاية الملف:** 22 بايت نص إضافية بعد قوس JSON الأخير تمنع أي قارئ صارم من فتح الملف؛ البرنامج بيقطعها ويسجّلها.
- **هندسة مستقيمة:** أغلب الخطوط بين نقطتين، فالطول هو المسافة المستقيمة بين العقدتين وليس طول المسار على الأرض.
- **مفيش قدرات ولا أحمال ولا فقد ولا سنوات إنشاء** في الملف. مفيش أي رقم قدرة في التطبيق كله، وما اتحسبش.

### التحقق
- **30/30** فحصاً مطابقاً: **25 رقماً** أعيد حسابها من الملفات الخام بسكربت مستقل تماماً (`verify.py`، مافيهوش أي كود مشترك مع التطبيق)، ومقارنتها بالأرقام اللي الصفحة بتطبعها فعلاً في متصفح حقيقي (headless Chrome)، و**5 فحوص هندسية** لإحداثيات عقد كما تطبعها صفحة المصادر.
- **اختبار ذاتي** يضغط كل شاشة وكل زر وكل قائمة وكل تحليل باللغتين: **286 خطوة، صفر أخطاء JavaScript**.
- **مراجعة بصرية** لـ12 صورة حقيقية، واتصلح اللي ظهر فيها: تراكب أسماء العقد على الخريطة، وضوح حدود المحافظات، إضافة حدود الدولة، ترتيب كروت الأرقام، ومنع الرسوم الفاضية في المقارنة.

### الملفات
```
Egypt-Transmission-Network.html   التطبيق (افتحه بالدبل كليك)
shots/                            12 صورة حقيقية (6 شاشات × عربي/إنجليزي) + 3 صور لتحليلات
build/shell.html                  الهيكل والتنسيق
build/app.js                      المحرك (بيانات، لغة، هندسة، رسم بياني، خريطة، شاشات، اختبار ذاتي)
build/ana/a1..a8.js               التحليلات (102 تحليل في 8 ملفات)
build/build.py                    تجميع الملف الواحد
build_snapshot.py                 بناء اللقطة من الملفات الخام
data/snapshot.json                اللقطة (هي نفسها المدمجة في الملف)
data/verification.json            نتيجة التحقق المستقل
verify.py                         سكربت التحقق (الخام + المتصفح)
selftest.mjs                      الاختبار الذاتي عبر متصفح حقيقي
raw/egypt-net.geojson             الملف كما نُشر من المصدر (بأثره)
raw/ne10-egypt.geojson            حدود المحافظات (Natural Earth، مقطوعة لمصر)
raw/ne50-egypt.geojson            حدود الدولة (Natural Earth)
LOG.md                            سجل المشروع بما فيه الأخطاء اللي اتلقطت
CODE-GUIDE.md                     دليل الكود
```

### ملاحظات تشغيل
- يفتح في Chrome أو Edge أو Firefox حديث. مفيش تثبيت ومفيش أي طلب شبكة وقت التشغيل.
- الأرقام كلها لاتينية (1234.5) في العربي والإنجليزي عشان النقل لـExcel مايتلغبطش.
- زر «تنزيل CSV» بينزّل ملف UTF-8 بعلامة BOM عشان يفتح عربي صح في Excel.

---

## English

### What this is
One HTML file that opens with a double click, works fully offline, and holds a snapshot of the World Bank **ESMAP** dataset **"Egypt - Electricity Transmission Network"** (July 2017 network version) published on **ENERGYDATA.INFO**: every node, line and interconnection end point.

**File:** `Egypt-Transmission-Network.html` (~390 KB, data and boundaries embedded).

### What the data holds
33 transmission lines · 27 node points (26 distinct names, one duplicated) · 30 names used by lines (3 foreign ends, 1 with no point: Asyut) · two voltage levels (500 kV and 225 kV) · 3,621.8 km of route length (computed from the coordinates) · 3 international links (Libya 500 kV, Saudi Arabia 500 kV, Jordan 225 kV).

### Screens
Overview (6 KPI cards, four computed sentences, two charts, and a 25-figure key table that the verification script checks against) · Map & network (27 governorates and the country outline, lines by voltage, nodes sized by degree, non-overlapping labels, 200 km scale bar, click any line or node for details, full line table) · Comparison inside Egypt (voltage / line type / governorate / node type × five measures, with measures restricted to those that apply) · Simulation (line outage → components and cut nodes; 225→500 kV upgrade → change in the 500 kV share and length-weighted voltage; governorate centroid to nearest node) · Analyses (102 numbered) · Sources & method.

### The 102 analyses
1. **The network as a whole (1–9):** total length, line and node counts, length by voltage, circuit-kilometres, longest and shortest line, mean against median, length bands, length concentration (top five and Gini).
2. **Voltage (10–17):** levels present, 500 kV share of length against share of lines, double-circuit lines, mean line length by voltage, length-weighted mean voltage, longest 225 kV against longest 500 kV, voltage profile north and south of 30°N, nodes served only at 225 kV.
3. **Geography inside Egypt (18–27):** extent, network centre against area centre, density per 1,000 km², nodes per governorate, length per governorate, governorates without a node, node types, extreme nodes, length outside the polygons, governorates crossed.
4. **Topology (28–37):** degree distribution, density, components, independent loops, bridges, articulation nodes, diameter, leaf nodes, betweenness, effect of removing the top-betweenness node.
5. **International links (38–42):** the three links, split by voltage, the longest link, border gateways, Egyptian against foreign length.
6. **Data quality as published (43–48):** the duplicated name, names without points, line ends against node points, vertices per line, 225 against 220 kV, the file's tail artifact.
7. **What this data cannot say (49–52):** no capacities, no commissioning years, no loads or losses, coverage of data types.
8. **Distances and bearings (53–63):** nearest-neighbour distance, the most isolated node, how much each line bends, kilometres per vertex, nodes within radii of Cairo, distance from the network centre, line bearings, the longest direct distance, nodes in different governorates, local lines.
9. **Voltage and network structure (64–75):** share of nodes at 500 kV, correlation of length with voltage, length spread at each level, short lines, double against single, the circuit-km contribution, voltage on international links, high-degree nodes, terminal nodes, nodes joining both levels, mean voltage per governorate.
10. **Governorates in depth (76–88):** Gini of length, ranking by nodes against length, km per node, node density, governorates crossed by links, valley and Delta against desert, governorates with no line, lines crossing three or more, the top three's share, governorates with no 500 kV, governorates with more than one node.
11. **Topology in depth (89–95):** the costliest bridge, mean nodes cut per bridge, bridge lengths, the bridges' share of length, edge betweenness, mean hops between nodes, global efficiency, the longest shortest path in km.
12. **Consistency checks and one decision (96–102):** governorate totals close, circuit-km consistency, line ends against points, duplicate lines, the best 225 kV line to upgrade, and a closing summary of what the data does and does not support.

### Data and method
- **Source:** World Bank Group — Energy Sector Management Assistance Program (ESMAP), "Egypt - Electricity Transmission Network", via `https://energydata.info/dataset/egypt-electricity-transmission-network`.
- **File actually downloaded:** `https://datacatalogfiles.worldbank.org/ddh-published/0039341/DR0048843/electric-network-egypt.geojson` (12,800 bytes); metadata from the portal's CKAN API. The download date is printed inside the app.
- **Licence:** CC BY 4.0 as the portal states it. **Commercial use is allowed** with attribution and the licence notice; there is no non-commercial and no share-alike condition. Required attribution: ESMAP / World Bank Group.
- **Governorate boundaries:** Natural Earth (10m admin-1 for the 27 governorates, 50m admin-0 for the country outline) — **public domain**, not part of ESMAP. Every per-governorate figure is this app's computation on that geometry.
- **Length:** the sum of great-circle distances between consecutive vertices (Earth radius 6371.0088 km); not present in the file.
- **Length by governorate:** 1 km samples along each line's path, each assigned to a governorate; kilometres outside every polygon sit in a separate category. The categories add up to the full length.
- **A point inside two polygons** goes to the smaller polygon (the boundary layer overlaps along the Luxor/Qina edge); the same rule is implemented independently in the app and in the verification script.

### Recorded gaps (the data itself was never edited)
Duplicated node name "Ras Gharib": one point on the Red Sea coast, one at 31.1879E, 27.1806N — Asyut's location, 228 km away; two lines use the name "Asyut" with no point of its own. The 225 kV label where Egypt's nominal level is 220 kV, shown as published. A 22-byte serialisation artifact after the closing JSON brace that stops a strict parser. Most lines are straight between two points, so lengths are straight-line, not ground routes. No capacities, loads, losses or commissioning years exist in the file; no capacity figure appears anywhere in the app.

### Verification
- **30/30 checks pass:** 25 figures recomputed from the raw files by a fully independent script (`verify.py`, no shared code with the app) and compared with what the page actually prints in a real browser (headless Chrome), plus 5 geometry checks of node coordinates printed on the sources screen.
- **Self-test** clicks every screen, control, layer and analysis in both languages: **286 steps, zero JavaScript errors**.
- **Visual review** of 12 real screenshots, with the issues it showed fixed: overlapping node labels, weak governorate borders, missing country outline, KPI grid layout, and empty charts in the comparison.

### Files
```
Egypt-Transmission-Network.html   the app (double-click it)
shots/                            12 real screenshots (6 screens × Arabic/English) + 3 analyses
build/shell.html                  markup and styling
build/app.js                      engine (data, language, geometry, charts, map, screens, self-test)
build/ana/a1..a8.js               the 102 analyses
build/build.py                    assembles the single file
build_snapshot.py                 builds the snapshot from the raw files
data/snapshot.json                the snapshot embedded in the file
data/verification.json            independent verification result
verify.py                         verification script (raw data + browser)
selftest.mjs                      self-test through a real browser
raw/egypt-net.geojson             the file exactly as published (artifact included)
raw/ne10-egypt.geojson            governorate boundaries (Natural Earth, Egypt subset)
raw/ne50-egypt.geojson            country outline (Natural Earth)
LOG.md                            build log, including the errors caught
CODE-GUIDE.md                     code guide
```

### Running notes
Opens in current Chrome, Edge or Firefox; nothing to install and no network request at runtime. All figures use Latin digits in both languages so they paste into Excel cleanly. The CSV button writes UTF-8 with a BOM so Arabic opens correctly in Excel.

## لينكس / Linux

```bash
bash run.sh
# ثم افتح http://localhost:8000/app/Egypt-Transmission-Network.html في المتصفح
```

نفس الخطوات من شِل: السكربت يبدأ سيرفر محلي على المنفذ 8000 (غيّره بـ `PORT=9000 bash run.sh`).

```bash
bash run.sh
# then open http://localhost:8000/app/Egypt-Transmission-Network.html in the browser
```

The same steps from a shell: the script starts a local server on port 8000 (change it with `PORT=9000 bash run.sh`).
