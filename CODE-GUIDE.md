# دليل الكود — CODE GUIDE

تطبيق واحد بيتبني من أجزاء صغيرة. كل الملفات نصية، ومفيش أي مكتبة خارجية في التطبيق نفسه.

## الخريطة
```
build_snapshot.py      الملفات الخام → data/snapshot.json
build/shell.html        الهيكل + CSS (+ مكانين للبيانات والسكربت)
build/app.js            المحرك
build/ana/a1..a4.js     التحليلات (52) — بتتحقن مكان /*__ANALYSES__*/
build/build.py          التجميع → app/Egypt-Transmission-Network.html
verify.py               التحقق المستقل (خام + متصفح)
selftest.mjs            الاختبار الذاتي عبر Puppeteer + Chrome
shots.mjs / shot2.mjs   الصور
```

## 1) بناء اللقطة — `build_snapshot.py`
- بيقرأ `raw/egypt-net.geojson`، ويقطع أثر `System.IO.MemoryStream` لو موجود (وبيسجّل طوله).
- بيطلع `nodes` (name/type/lon/lat)، `lines` (from/to/kv/type/circuits/inter/coords)، `govs` (27 محافظة: id/en/ar/rings مبسطة 0.001°)، `outline` (حدود الدولة 0.004°)، و`meta` (الناشر، الروابط، الترخيص، تاريخ السحب، وصف طبقة الحدود).
- **مفيش أي رقم محسوب هنا** غير التبسيط الهندسي؛ الأطوال وكل الإحصاءات بتتحسب جوه التطبيق ومرة تانية في `verify.py`.

## 2) المحرك — `build/app.js`
أقسام الملف بالترتيب:
1. **البيانات والحالة:** `DATA` من `<script id="egt-data">`، ثم `META/NODES/LINES/GOVS/OUTLINE`، واللغة `LANG/DEFLANG` محفوظة في `localStorage` بمفاتيح `egt.*`.
2. **الجيوديسيا:** `hav(a,b)` مسافة كبرى (R = 6371.0088)، `pathLen(coords)`.
3. **الإحصاء:** `sum/mean/median/quantile/pearson/gini/hhi`.
4. **الهندسة:** `inRing` (ray casting)، `govOf` (**المضلع الأصغر يفوز** عند التداخل)، `ringArea` (مساحة كروية)، `ringCentroid`.
5. **الخطوط المشتقة:** كل خط بياخد `len`, `circuitKm`, `govKm` (توزيع على المحافظات بعيّنات 1 كم)، `govCross`.
6. **الرسم البياني:** `V/VLIST` بالاسم، `components()`, `bfs()`, `bridges()` (تارجان), `articulation()`, `betweenness()` (براندس)، و`derived()` بيجمعهم في `cached()` مرة واحدة.
7. **الإجماليات:** `TOT` (طول، كيلومتر-دائرة، لكل جهد، خطوط دولية).
8. **الرسوم:** `svgBarsH` (أعمدة أفقية، بتتجاهل القيم غير الرقمية)، `svgBarsV` (توزيع)، `svgMap` (خريطة SVG: مضلعات المحافظات، خط الدولة، خطوط حسب الجهد، عقد، تسميات بتفادي التراكب، مقياس، شمال).
9. **الشروح:** `EX` قاموس «شرح مبسط» لكل شاشة/رسم/جدول/تحكم (what / ana / where / why بالعربي والإنجليزي)، و`explainHtml` بيرسمها `<details>` مطوية.
10. **الشاشات:** `viewOverview`, `viewSpatial`, `viewCompare`, `viewSimulate`, `viewAnalyses`, `viewSources`، وكل واحدة بترجع HTML نصي.
11. **التحليلات:** `sec(id,ar,en)` و`ana({sec,t,s,ex,run})`، و`run()` بترجع `{html, f, as, cn}` = أرقام + معادلة بأرقامها + افتراض + خلاصة.
12. **التوجيه والأحداث:** `#screen` و`#a/<n>` في الهاش، وdelegation على `[data-tab] [data-lang] [data-layer] [data-line] [data-node] [data-csv] [data-goto] [data-copy]`.
13. **الاختبار الذاتي:** `?selftest=1` بيشغّل `selfTest()` ويكتب `window.__SELFTEST__` و`<pre id="selftest">`.

## 3) إضافة تحليل جديد
```js
ana({
  sec: "topo",
  t: ["العنوان بالعربي", "Title in English"],
  s: ["سطر تحت العنوان", "Sub-line"],
  ex: { what: ["...", "..."], ana: ["...", "..."], why: ["...", "..."] },
  run: function () {
    return {
      html: tbl([...], [...]),          // الأرقام
      f: t("المعادلة بالأرقام", "formula with numbers"),
      as: t("الافتراض", "assumption"),
      cn: t("الخلاصة", "conclusion")
    };
  }
});
```
الترقيم تلقائي بترتيب الملفات (`a1..a4` مقطوعة أبجدياً)، والتحقق الذاتي بيرفض أي تحليل من غير معادلة أو خلاصة أو أقل من 160 حرفاً.

## 4) إعادة البناء والتحقق
```bash
python3 build_snapshot.py     # من raw/ إلى data/snapshot.json
python3 build/build.py        # → app/Egypt-Transmission-Network.html
python3 verify.py             # 25 رقماً + 5 هندسات ضد المتصفح
node selftest.mjs             # 186 خطوة، لازم صفر أخطاء
node shots.mjs                # 12 صورة
```
`verify.py` بيستخدم `google-chrome --headless=new --dump-dom` وبيلقط الأرقام من `data-k` في جدول «الأرقام الأساسية»، فمفيش أي اعتماد على كود التطبيق.

## 5) قواعد ثابتة في الكود
- **مفيش رقم مخترع:** أي حقل مش موجود في البيانات بيظهر كفراغ مسمّى، ومفيش تقدير مكانه.
- **كل رقم بيسمّي وحدته وسنته:** «كم»، «كيلومتر-دائرة»، «نسخة يوليو 2017».
- **الحساب مشترك الحساب مش مشترك الكود:** نفس التعريفات (طول، محافظات، جسر) بتتنفذ مرتين: مرة في التطبيق ومرة في `verify.py` بكود مستقل.
- **الاتجاه:** كل الأرقام LTR معزولة بـ`<bdi>`/`direction:ltr` جوه واجهة RTL.
