// التقرير المالي المنسّق: صفحة A4 مستقلة بخط Alexandria وألوان عزم، تُفتح في نافذة جديدة وتُحفظ PDF من الطباعة.
// يعتمد على محرّك المالية (AZM_FINANCE): الإيراد بتاريخ استلامه، والمصروف في الشهر الذي يخصّه، والصندوق بتاريخ الدفع.
(function () {
  'use strict';

  const F = () => window.AZM_FINANCE;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dayFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const shortDay = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const day = value => value ? dayFmt.format(new Date(value + 'T00:00Z')) : '—';
  // مبلغ بالهللات → نص مع إشارة
  const money = (cents, { sign = false, plus = false } = {}) => {
    const v = Math.round(cents) / 100;
    const abs = Math.abs(v);
    const text = Number.isInteger(abs) ? nf.format(abs) : nf2.format(abs);
    return '<bdi dir="ltr" class="n">' + (v < 0 && sign ? '−' : v > 0 && plus ? '+' : '') + text + '</bdi>';
  };
  const sar = (cents, opts) => money(cents, opts) + ' <span class="cur">ر.س.</span>';
  const pct = (part, whole) => whole ? Math.round(part / whole * 100) : 0;
  const catColors = { equipment: '#3b82f6', uniforms: '#c8962c', communications: '#8b5cf6', meetings: '#16a34a',
    compensation: '#f97316', marketing: '#ec4899', rent: '#d4a017', other: '#64748b' };
  const catColor = key => catColors[key] || catColors.other;

  function change(cur, prev, goodWhenUp = true) {
    if (prev == null) return '';
    if (!prev && !cur) return '';
    if (!prev) return '<span class="chg new">جديد</span>';
    const p = Math.round((cur - prev) / Math.abs(prev) * 100);
    if (!p) return '<span class="chg flat">بدون تغيير</span>';
    const good = goodWhenUp ? p > 0 : p < 0;
    return '<span class="chg ' + (good ? 'good' : 'bad') + '">' + (p > 0 ? '▲' : '▼') + ' <bdi dir="ltr">' + Math.abs(p) + '%</bdi> عن الفترة السابقة</span>';
  }
  function bars(items, total) {
    if (!total) return '<p class="muted">لا توجد بيانات في الفترة.</p>';
    return '<ul class="bars">' + items.filter(item => item[1]).map(([label, value, color]) =>
      '<li><div class="bar-head"><span><i style="background:' + color + '"></i>' + esc(label) + '</span><b>' + sar(value) + ' <small>' + pct(value, total) + '%</small></b></div>' +
      '<div class="bar-track"><span style="width:' + Math.max(2, pct(value, total)) + '%;background:' + color + '"></span></div></li>').join('') + '</ul>';
  }

  function build(input) {
    const fin = F();
    const { model, list, prevList, label, prevLabel, partial, today, actorName, logo } = input;
    const set = new Set(list);
    const cur = fin.combine(model, list);
    const prev = prevList && prevList.length ? fin.combine(model, prevList) : null;
    const periodName = label + (partial ? ' (حتى ' + day(today) + ')' : '');
    const ref = 'AZM-FIN-' + list[0].replace('-', '') + (list.length > 1 ? '-' + list[list.length - 1].replace('-', '') : '');
    const margin = cur.revenue ? Math.round(cur.net / cur.revenue * 100) : null;
    // الحكم على الصافي بعد الفواتير غير المدفوعة (نظرة المحاسب المتحفّظة)
    const safeMargin = cur.revenue ? Math.round(cur.expected / cur.revenue * 100) : null;
    const health = cur.expected < 0 ? ['bad', 'يحتاج انتباهًا', cur.net >= 0 && cur.due ? 'رابحة الآن، لكن الفواتير غير المدفوعة ستجعل الفترة خاسرة.' : 'المصروفات أكبر من الإيرادات في هذه الفترة.']
      : safeMargin >= 30 ? ['good', 'ممتاز', 'هامش ربح صحي يسمح بالتوسّع والادخار.']
      : safeMargin >= 10 ? ['ok', 'جيد', 'الأكاديمية رابحة، ويمكن تحسين الهامش بزيادة الاشتراكات أو ضبط المصروفات.']
      : ['warn', 'متوازن', 'الربح محدود؛ راقب المصروفات المتغيّرة.'];

    // الخلاصة المكتوبة
    let story = 'خلال <b>' + esc(periodName) + '</b> حقّقت الأكاديمية إيرادات تشغيل بقيمة <b>' + sar(cur.revenue) + '</b> من ' + cur.subscriptionCount + ' اشتراكًا' +
      (cur.uniformCount ? ' و' + cur.uniformCount + ' قطعة زي' : '') + '، وبلغت مصروفات الفترة المدفوعة <b>' + sar(cur.expenses) + '</b>، ';
    story += cur.net >= 0 ? 'ليكون صافي الربح <b class="pos">' + sar(cur.net) + '</b>' + (margin != null ? ' بهامش ربح ' + margin + '%' : '') + '.'
      : 'ليكون هناك عجز قدره <b class="neg">' + sar(-cur.net) + '</b>.';
    if (prev) story += ' ومقارنةً بـ' + esc(prevLabel) + ' ' + (cur.net >= prev.net ? 'تحسّن' : 'تراجع') + ' صافي الربح بمقدار <b>' + sar(Math.abs(cur.net - prev.net)) + '</b>.';
    if (cur.due) story += ' وتوجد فواتير تخص الفترة لم تُدفع بعد بقيمة <b>' + sar(cur.due) + '</b>، يصبح الصافي بعد سدادها <b>' + sar(cur.expected, { sign: true }) + '</b>.';
    story += ' ورصيد الصندوق بنهاية الفترة <b>' + sar(cur.closing, { sign: true }) + '</b>.';

    // أين ذهب المال
    const fixed = cur.fixedExpenses || 0, variable = cur.expenses - fixed;
    const flowParts = [[fixed ? 'مصروفات ثابتة' : '', fixed, '#d4a017'], [fixed ? 'مصروفات متغيّرة' : 'المصروفات', variable, '#f97316'],
      [cur.net >= 0 ? 'صافي الربح' : 'العجز', Math.abs(cur.net), cur.net >= 0 ? '#16a34a' : '#dc2626']].filter(p => p[0] && p[1] > 0);
    const flowTotal = flowParts.reduce((t, p) => t + p[1], 0) || 1;
    const flow = '<div class="flow">' + flowParts.map(([l, v, c]) => '<span style="flex:' + v + ';background:' + c + '">' + (pct(v, flowTotal) >= 9 ? pct(v, flowTotal) + '%' : '') + '</span>').join('') + '</div>' +
      '<div class="legend">' + flowParts.map(([l, v, c]) => '<span><i style="background:' + c + '"></i>' + l + ' <b>' + sar(v) + '</b></span>').join('') + '</div>';

    const sources = [['اشتراكات', cur.subscriptions, '#16a34a'], ['مبيعات الزي', cur.uniforms, '#c8962c'], ['إيرادات أخرى', cur.other, '#8b5cf6']];
    const cats = [...cur.expenseByCategory.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => [fin.categoryName(k), v, catColor(k)]);

    // بنود الفترة (مدفوع + لم يُدفع)
    const periodRows = model.expenseRows.filter(row => set.has(fin.monthOf(row.report_month)) && (row.status === 'due' || (row.paid_on && row.paid_on <= today)))
      .sort((a, b) => (b.recurring_id ? 1 : 0) - (a.recurring_id ? 1 : 0) || Number(b.amount) - Number(a.amount));
    const expenseTable = periodRows.length ? '<table class="tbl"><thead><tr><th>البيان</th><th>الفئة</th><th>النوع</th><th>الحالة</th><th class="num">المبلغ (ر.س.)</th></tr></thead><tbody>' +
      periodRows.map(row => '<tr><td><b>' + esc(row.description) + '</b>' + (list.length > 1 ? '<small>' + esc(fin.monthName(row.report_month.slice(0, 7))) + '</small>' : '') + '</td>' +
        '<td><span class="cat" style="--c:' + catColor(row.category) + '">' + esc(fin.categoryName(row.category)) + '</span></td><td>' + (row.recurring_id ? '<span class="tag fixed">ثابت</span>' : '<span class="tag var">متغيّر</span>') + '</td>' +
        '<td>' + (row.status === 'due' ? '<span class="tag due">لم يُدفع</span>' : '<span class="tag paid">مدفوع</span><small>' + esc(shortDay.format(new Date(row.paid_on + 'T00:00Z'))) + '</small>') + '</td>' +
        '<td class="num">' + money(fin.cents(row.amount)) + '</td></tr>').join('') +
      '</tbody><tfoot><tr><td colspan="4">الإجمالي (المدفوع ' + nf.format(cur.expenses / 100) + ' + لم يُدفع ' + nf.format(cur.due / 100) + ')</td><td class="num">' + money(cur.expenses + cur.due) + '</td></tr></tfoot></table>'
      : '<p class="muted">لا توجد مصروفات تخص الفترة.</p>';

    // الصندوق
    const cashTable = '<table class="tbl recon"><tbody>' +
      '<tr><td>رصيد أول الفترة</td><td class="num">' + money(cur.opening, { sign: true }) + '</td></tr>' +
      '<tr class="in"><td>+ الإيرادات المحصّلة</td><td class="num">' + money(cur.revenue) + '</td></tr>' +
      (cur.funding ? '<tr class="fund"><td>+ التمويل والدعم <small>(لا يُحسب ربحًا)</small></td><td class="num">' + money(cur.funding) + '</td></tr>' : '') +
      '<tr class="out"><td>− المدفوعات الفعلية خلال الفترة <small>(بتاريخ الدفع)</small></td><td class="num">' + money(cur.cashOut) + '</td></tr>' +
      '<tr class="total"><td>رصيد الصندوق بنهاية الفترة</td><td class="num">' + money(cur.closing, { sign: true }) + '</td></tr>' +
      (model.unpaid.length ? '<tr class="muted"><td>فواتير مستحقة لم تُدفع حتى اليوم</td><td class="num">' + money(model.unpaid.reduce((t, r) => t + fin.cents(r.amount), 0)) + '</td></tr>' : '') +
      '</tbody></table>';

    // العهدة
    const boxes = [...model.custody.values()];
    const custody = boxes.length ? '<table class="tbl"><thead><tr><th>المدرب</th><th class="num">المستلم</th><th class="num">المصروف</th><th class="num">المُعاد</th><th class="num">الرصيد معه</th></tr></thead><tbody>' +
      boxes.map(box => '<tr><td><b>' + esc(actorName(box.coachId)) + '</b>' + (box.pending ? '<small>' + box.pending + ' حركة بانتظار التأكيد</small>' : '') + '</td><td class="num">' + money(box.received) + '</td><td class="num">' + money(box.spent) +
        '</td><td class="num">' + money(box.returned) + '</td><td class="num"><b>' + money(box.balance, { sign: true }) + '</b></td></tr>').join('') + '</tbody></table>' : '';

    // تطوّر الشهور
    const months = model.months.map(m => model.byMonth.get(m)).filter(Boolean);
    const trendPeak = Math.max(1, ...months.map(s => Math.max(s.revenue, s.expenses)));
    const trend = '<table class="tbl trend"><thead><tr><th>الشهر</th><th class="num">الإيرادات</th><th class="num">المصروفات</th><th class="num">صافي الربح</th><th class="num">رصيد الصندوق</th><th class="viz"></th></tr></thead><tbody>' +
      months.map(s => '<tr' + (set.has(s.month) ? ' class="on"' : '') + '><td><b>' + esc(s.label) + '</b></td><td class="num">' + money(s.revenue) + '</td><td class="num">' + money(s.expenses) +
        '</td><td class="num ' + (s.net < 0 ? 'neg' : 'pos') + '"><b>' + money(s.net, { sign: true }) + '</b></td><td class="num">' + money(s.closing, { sign: true }) + '</td>' +
        '<td class="viz"><span class="mini in" style="width:' + pct(s.revenue, trendPeak) + '%"></span><span class="mini out" style="width:' + pct(s.expenses, trendPeak) + '%"></span></td></tr>').join('') + '</tbody></table>';

    // نقطة التعادل
    const p = fin.profit(model, list);
    const fixedNow = fin.fixedFor(model, list[list.length - 1]);
    let breakEven = '';
    if (p && p.avgSub) {
      const need = fixedNow.total ? Math.ceil(fixedNow.total / p.avgSub) : p.breakEven;
      breakEven = '<div class="be ' + (p.subs >= need ? 'ok' : 'no') + '"><div><span>نقطة التعادل</span><b>' + need + ' اشتراك</b><small>' +
        (fixedNow.total ? 'لتغطية المصروفات الثابتة الشهرية (' + nf.format(fixedNow.total / 100) + ' ر.س.)' : 'لتغطية تكاليف الفترة') + ' بمتوسط اشتراك ' + nf.format(Math.round(p.avgSub / 100)) + ' ر.س.</small></div>' +
        '<div class="be-track"><span style="width:' + Math.min(100, need ? p.subs / need * 100 : 100) + '%"></span></div><p>' +
        (p.subs >= need ? 'لدى الأكاديمية ' + p.subs + ' اشتراكًا في الفترة، فالتكاليف مغطّاة ✓' : 'لدى الأكاديمية ' + p.subs + ' اشتراكًا، وتحتاج ' + (need - p.subs) + ' اشتراكًا إضافيًا.') + '</p></div>';
    }

    // سجل الحركات (ملحق)
    const typeName = { subscription: 'اشتراك', uniform: 'زي', other: 'إيراد آخر', funding: 'تمويل', expense: 'مصروف' };
    const moves = model.entries.filter(e => set.has(e.month)).slice().sort((a, b) => a.day.localeCompare(b.day));
    const moveRows = moves.map(e => {
      const out = e.type === 'expense';
      const title = e.type === 'subscription' || e.type === 'uniform' ? e.who : e.ref;
      const detail = e.type === 'subscription' ? (e.source === 'manual' ? 'قبل المنصة' : (e.kind === 'renewal' ? 'تجديد' : 'جديد') + (e.ref ? ' · ' + e.ref : ''))
        : e.type === 'uniform' ? (e.ref ? 'طلب ' + e.ref + ' · ' : 'بيع مباشر · ') + 'مقاس ' + e.kind
        : out ? fin.categoryName(e.category) + (e.cashMonth !== e.month ? ' · يخص ' + fin.monthName(e.month) : '') : (e.who && e.who !== '—' ? e.who : '');
      return '<tr class="' + (out ? 'out' : e.type === 'funding' ? 'fund' : 'in') + '"><td>' + esc(shortDay.format(new Date(e.day + 'T00:00Z'))) + '</td><td><b>' + esc(title) + '</b>' +
        (detail ? '<small>' + esc(detail) + '</small>' : '') + '</td><td><span class="tag t-' + e.type + '">' + typeName[e.type] + '</span></td><td class="num">' + money(out ? -e.amount : e.amount, { sign: true, plus: true }) + '</td></tr>';
    }).join('');

    const kpi = (cls, title, value, sub, chg) => '<div class="kpi ' + cls + '"><span class="k-title">' + title + '</span><span class="k-val">' + value + '</span>' +
      (sub ? '<span class="k-sub">' + sub + '</span>' : '') + (chg || '') + '</div>';

    const body =
      '<header class="cover"><div class="cover-in"><img src="' + esc(logo) + '" alt=""><div class="cover-t"><span class="eyebrow">أكاديمية عزم لكرة القدم</span>' +
      '<h1>التقرير المالي' + (list.length === 1 ? ' الشهري' : '') + '</h1><p class="period">' + esc(periodName) + '</p></div>' +
      '<dl class="meta"><div><dt>تاريخ الإصدار</dt><dd>' + esc(day(today)) + '</dd></div><div><dt>الرقم المرجعي</dt><dd><bdi dir="ltr">' + ref + '</bdi></dd></div>' +
      '<div><dt>العملة</dt><dd>ريال سعودي</dd></div></dl></div></header>' +

      '<section class="sec"><h2><span>1</span>الملخص التنفيذي</h2>' +
      '<div class="kpis">' +
      kpi('in', 'الإيرادات', sar(cur.revenue), cur.subscriptionCount + ' اشتراك · ' + cur.uniformCount + ' زي', prev ? change(cur.revenue, prev.revenue, true) : '') +
      kpi('out', 'المصروفات', sar(cur.expenses), (cur.expenseCount) + ' بند مدفوع' + (cur.due ? ' · ' + nf.format(cur.due / 100) + ' لم يُدفع' : ''), prev ? change(cur.expenses, prev.expenses, false) : '') +
      kpi(cur.net >= 0 ? 'net' : 'loss', 'صافي الربح', sar(cur.net, { sign: true }), margin != null ? 'هامش الربح ' + margin + '%' : '', prev ? change(cur.net, prev.net, true) : '') +
      kpi('cash', 'رصيد الصندوق', sar(cur.closing, { sign: true }), 'بنهاية الفترة', prev ? change(cur.closing, prev.closing, true) : '') +
      '</div>' +
      '<div class="summary"><div class="health ' + health[0] + '"><span>الوضع المالي</span><b>' + health[1] + '</b><small>' + health[2] + '</small></div><p>' + story + '</p></div>' +
      '<h3>أين ذهب المال؟</h3>' + flow +
      '<div class="two"><div class="panel"><h3>مصادر الإيراد</h3>' + bars(sources, cur.revenue) + '</div><div class="panel"><h3>المصروفات حسب الفئة</h3>' + bars(cats, cur.expenses) + '</div></div>' +
      '</section>' +

      '<section class="sec break"><h2><span>2</span>المصروفات بالتفصيل</h2>' +
      '<div class="mini-kpis"><div><span>مصروفات ثابتة</span><b>' + sar(fixed) + '</b></div><div><span>مصروفات متغيّرة</span><b>' + sar(variable) + '</b></div>' +
      '<div class="warn"><span>لم يُدفع بعد</span><b>' + sar(cur.due) + '</b></div><div><span>الثابت الشهري المعتمد</span><b>' + sar(fixedNow.total) + '</b></div></div>' +
      expenseTable + breakEven + '</section>' +

      '<section class="sec avoid"><h2><span>3</span>حركة الصندوق</h2><div class="two"><div>' + cashTable + '</div>' +
      (custody ? '<div><h3>عُهد المدربين</h3>' + custody + '</div>' : '<div class="note-box"><b>كيف يُقرأ الصندوق؟</b><p>الإيراد يدخل بتاريخ استلامه، والمصروف يخرج بتاريخ دفعه الفعلي. لذلك قد يختلف رصيد الصندوق عن صافي الربح حين تُدفع فاتورة شهرٍ في الشهر الذي يليه.</p></div>') +
      '</div></section>' +

      (months.length > 1 ? '<section class="sec avoid"><h2><span>4</span>تطوّر الشهور</h2>' + trend + '</section>' : '') +

      '<section class="sec break"><h2><span>' + (months.length > 1 ? 5 : 4) + '</span>ملحق: سجل الحركات التفصيلي</h2>' +
      (moveRows ? '<table class="tbl moves"><thead><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th class="num">المبلغ (ر.س.)</th></tr></thead><tbody>' + moveRows + '</tbody>' +
        '<tfoot><tr><td colspan="3">صافي الحركات (إيرادات + تمويل − مصروفات الفترة)</td><td class="num">' + money(cur.revenue + cur.funding - cur.expenses, { sign: true }) + '</td></tr></tfoot></table>' : '<p class="muted">لا توجد حركات.</p>') +
      '</section>' +

      '<section class="sign avoid"><div><span>أُعدّ بواسطة</span><b>منصة أكاديمية عزم (آليًا)</b></div><div><span>المراجعة والاعتماد</span><i></i></div><div><span>التاريخ</span><i></i></div></section>' +
      '<p class="rules">أسس الإعداد: الإيراد يُسجَّل بتاريخ استلامه. المصروف يُحمَّل على أرباح الشهر الذي يخصّه ويخرج من الصندوق بتاريخ دفعه. التمويل والدعم يدخلان الصندوق ولا يُحسبان ربحًا. ما قبل 1 نوفمبر 2026 محسوب في نوفمبر (شهر التأسيس).</p>';

    const docTitle = 'التقرير المالي - أكاديمية عزم - ' + label;
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(docTitle) + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">' +
      '<style>' + CSS + '</style></head><body><div class="toolbar"><button type="button" onclick="window.print()">حفظ PDF أو طباعة</button><span>في نافذة الطباعة اختر «حفظ بتنسيق PDF»</span></div>' +
      '<main class="page">' + body + '</main><script>(function(){var go=function(){setTimeout(function(){window.focus();window.print();},350);};' +
      'var img=document.querySelector(".cover img");var ready=(document.fonts&&document.fonts.ready)||Promise.resolve();' +
      'ready.then(function(){if(!img||img.complete)go();else{img.onload=go;img.onerror=go;}});})();<\/script></body></html>';
  }

  const CSS = `
@page { size: A4; margin: 12mm 11mm 15mm;
  @bottom-left { content: "صفحة " counter(page) " من " counter(pages); font: 500 8pt Alexandria, sans-serif; color: #7a8580; }
  @bottom-right { content: "أكاديمية عزم لكرة القدم · التقرير المالي"; font: 500 8pt Alexandria, sans-serif; color: #7a8580; } }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html { background: #e9ecea; }
body { margin: 0; font-family: Alexandria, Tahoma, sans-serif; color: #14211b; font-size: 9.6pt; line-height: 1.65; }
.toolbar { position: sticky; top: 0; z-index: 5; display: flex; gap: 14px; align-items: center; justify-content: center; padding: 10px; background: #0b1712; color: #c9d1cc; font-size: 13px; }
.toolbar button { font: 800 14px Alexandria, sans-serif; padding: 10px 22px; border: 0; border-radius: 99px; background: #d5a63e; color: #1a1406; cursor: pointer; }
.page { width: 210mm; max-width: 100%; margin: 18px auto; padding: 12mm 11mm; background: #fff; box-shadow: 0 10px 40px rgba(0,0,0,.12); }
@media print { html { background: #fff; } .toolbar { display: none; } .page { width: auto; margin: 0; padding: 0; box-shadow: none; } }
.n { font-variant-numeric: tabular-nums; font-weight: inherit; }
.cur { font-size: .72em; font-weight: 600; color: #6b7671; }
.muted { color: #7a8580; }
.pos { color: #15803d; } .neg { color: #dc2626; }

.cover { border-radius: 16px; overflow: hidden; background: linear-gradient(120deg, #0b1712 0%, #15291f 60%, #1d3a2b 100%); color: #fff; position: relative; margin-bottom: 7mm; }
.cover::after { content: ""; position: absolute; inset: auto 0 0 0; height: 5px; background: linear-gradient(90deg, #d5a63e, #f3d27a, #d5a63e); }
.cover::before { content: ""; position: absolute; width: 70mm; height: 70mm; left: -18mm; top: -26mm; border-radius: 50%; border: 14mm solid rgba(213,166,62,.09); }
.cover-in { position: relative; display: grid; grid-template-columns: auto 1fr auto; gap: 7mm; align-items: center; padding: 8mm 8mm 9mm; }
.cover img { width: 26mm; height: 26mm; object-fit: contain; background: rgba(255,255,255,.06); border-radius: 14px; padding: 2mm; }
.eyebrow { font-size: 9pt; font-weight: 600; color: #d5a63e; letter-spacing: .3px; }
.cover h1 { margin: 1mm 0 0; font-size: 23pt; font-weight: 900; line-height: 1.2; }
.period { margin: 1.5mm 0 0; font-size: 13pt; font-weight: 700; color: #f3d27a; }
.meta { margin: 0; display: grid; gap: 2.5mm; padding-inline-start: 6mm; border-inline-start: 1px solid rgba(255,255,255,.15); }
.meta div { display: grid; }
.meta dt { font-size: 7.5pt; color: #9fb0a7; }
.meta dd { margin: 0; font-size: 9pt; font-weight: 700; }

.sec { margin-bottom: 7mm; }
.sec.break { break-before: page; }
.avoid, .kpis, .summary, .two, .be, .mini-kpis, tr { break-inside: avoid; }
h2 { display: flex; align-items: center; gap: 3mm; margin: 0 0 4mm; font-size: 14pt; font-weight: 900; color: #0b1712; padding-bottom: 2mm; border-bottom: 2px solid #eef0ef; }
h2 span { display: inline-grid; place-items: center; width: 8mm; height: 8mm; border-radius: 50%; background: #d5a63e; color: #1a1406; font-size: 10pt; }
h3 { margin: 5mm 0 2.5mm; font-size: 10.5pt; font-weight: 800; color: #1d3a2b; }

.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
.kpi { --c: #16a34a; position: relative; display: grid; gap: 1mm; padding: 4mm 4mm 3.5mm; border-radius: 12px; background: color-mix(in srgb, var(--c) 7%, #fff); border: 1px solid color-mix(in srgb, var(--c) 22%, #fff); overflow: hidden; }
.kpi::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 4px; background: var(--c); }
.kpi.out { --c: #ea580c; } .kpi.net { --c: #c8962c; } .kpi.loss { --c: #dc2626; } .kpi.cash { --c: #2563eb; }
.k-title { font-size: 8.5pt; font-weight: 700; color: color-mix(in srgb, var(--c) 80%, #000); }
.k-val { font-size: 15pt; font-weight: 900; line-height: 1.25; color: #0b1712; white-space: nowrap; }
.k-sub { font-size: 7.5pt; color: #6b7671; }
.chg { font-size: 7.5pt; font-weight: 700; }
.chg.good { color: #15803d; } .chg.bad { color: #dc2626; } .chg.flat, .chg.new { color: #6b7671; }

.summary { display: grid; grid-template-columns: 38mm 1fr; gap: 4mm; margin-top: 4mm; padding: 4mm; border-radius: 12px; background: #fbf6ea; border: 1px solid #f0e0b5; }
.summary p { margin: 0; font-size: 9.6pt; line-height: 1.95; }
.summary b { font-weight: 800; }
.health { --c: #16a34a; display: grid; align-content: center; justify-items: center; text-align: center; gap: 1mm; padding: 3mm; border-radius: 10px; background: #fff; border: 2px solid var(--c); }
.health.ok { --c: #65a30d; } .health.warn { --c: #d97706; } .health.bad { --c: #dc2626; }
.health span { font-size: 7.5pt; color: #6b7671; }
.health b { font-size: 13pt; font-weight: 900; color: var(--c); }
.health small { font-size: 7pt; color: #6b7671; line-height: 1.5; }

.flow { display: flex; height: 9mm; border-radius: 8px; overflow: hidden; gap: 2px; }
.flow span { display: grid; place-items: center; color: #fff; font-size: 8.5pt; font-weight: 800; }
.legend { display: flex; flex-wrap: wrap; gap: 2mm 6mm; margin-top: 2.5mm; font-size: 8.5pt; }
.legend i, .bar-head i { display: inline-block; width: 3mm; height: 3mm; border-radius: 1mm; margin-inline-end: 1.5mm; vertical-align: middle; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }
.panel { padding: 0 3.5mm 3mm; border: 1px solid #eef0ef; border-radius: 12px; }
.bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 2.5mm; }
.bar-head { display: flex; justify-content: space-between; gap: 3mm; font-size: 8.5pt; }
.bar-head b { font-weight: 800; white-space: nowrap; } .bar-head small { color: #7a8580; font-weight: 600; }
.bar-track { height: 2.6mm; background: #f1f3f2; border-radius: 99px; overflow: hidden; margin-top: .8mm; }
.bar-track span { display: block; height: 100%; border-radius: inherit; }

.mini-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; margin-bottom: 4mm; }
.mini-kpis div { display: grid; padding: 3mm 3.5mm; border-radius: 10px; background: #f6f8f7; border-inline-start: 3px solid #c8962c; }
.mini-kpis div:nth-child(2) { border-color: #ea580c; } .mini-kpis div.warn { border-color: #d97706; background: #fff8eb; } .mini-kpis div:nth-child(4) { border-color: #2563eb; }
.mini-kpis span { font-size: 7.8pt; color: #6b7671; font-weight: 600; } .mini-kpis b { font-size: 11pt; font-weight: 900; }

.tbl { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 8.6pt; border: 1px solid #e6e9e8; border-radius: 10px; overflow: hidden; }
.tbl th { background: #0b1712; color: #fff; font-weight: 700; font-size: 8pt; text-align: start; padding: 2.2mm 3mm; }
.tbl td { padding: 2mm 3mm; border-top: 1px solid #eef0ef; vertical-align: middle; }
.tbl tbody tr:nth-child(even) td { background: #f8faf9; }
.tbl td small { display: block; font-size: 7.2pt; color: #7a8580; }
.tbl .num { text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tbl tfoot td { background: #fbf6ea !important; font-weight: 900; border-top: 2px solid #d5a63e; }
.cat { display: inline-flex; align-items: center; gap: 1.5mm; font-size: 7.8pt; font-weight: 700; }
.cat::before { content: ""; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: var(--c); }
.tag { display: inline-block; padding: .3mm 2.4mm; border-radius: 99px; font-size: 7.3pt; font-weight: 800; white-space: nowrap; }
.tag.fixed { background: #fbf0d4; color: #946c12; } .tag.var { background: #eef0ef; color: #4b5650; }
.tag.paid { background: #dcfce7; color: #15803d; } .tag.due { background: #fef3c7; color: #b45309; }
.tag.t-subscription { background: #dcfce7; color: #15803d; } .tag.t-uniform { background: #fbf0d4; color: #946c12; } .tag.t-other { background: #ede9fe; color: #6d28d9; }
.tag.t-funding { background: #dbeafe; color: #1d4ed8; } .tag.t-expense { background: #ffedd5; color: #c2410c; }
.moves tr.in .num { color: #15803d; font-weight: 800; } .moves tr.out .num { color: #c2410c; font-weight: 800; } .moves tr.fund .num { color: #1d4ed8; font-weight: 800; }
.recon td { font-size: 9pt; } .recon tr.in td:last-child { color: #15803d; } .recon tr.out td:last-child { color: #c2410c; } .recon tr.fund td:last-child { color: #1d4ed8; }
.recon tr.total td { background: #0b1712 !important; color: #f3d27a; font-weight: 900; font-size: 10pt; }
.recon tr.muted td { color: #b45309; font-size: 8pt; }
.trend tr.on td { background: #fbf6ea !important; }
.trend .viz { width: 30mm; } .mini { display: block; height: 1.6mm; border-radius: 99px; margin: .5mm 0; } .mini.in { background: #16a34a; } .mini.out { background: #ea580c; }
.be { margin-top: 5mm; padding: 4mm; border-radius: 12px; border: 1px solid #e6e9e8; background: #f8faf9; }
.be > div:first-child { display: flex; align-items: baseline; gap: 3mm; flex-wrap: wrap; }
.be span { font-weight: 800; } .be b { font-size: 13pt; font-weight: 900; color: #1d3a2b; } .be small { color: #6b7671; font-size: 8pt; }
.be-track { height: 3mm; border-radius: 99px; background: #e6e9e8; overflow: hidden; margin: 2.5mm 0 1.5mm; }
.be-track span { display: block; height: 100%; background: linear-gradient(90deg, #c8962c, #f3d27a); }
.be.ok .be-track span { background: linear-gradient(90deg, #15803d, #4ade80); }
.be p { margin: 0; font-size: 8.6pt; }
.note-box { padding: 4mm; border-radius: 12px; background: #f6f8f7; font-size: 8.6pt; } .note-box p { margin: 1.5mm 0 0; color: #4b5650; }

.sign { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 6mm; margin-top: 8mm; }
.sign div { display: grid; gap: 2mm; } .sign span { font-size: 8pt; color: #6b7671; } .sign b { font-size: 9pt; }
.sign i { display: block; height: 9mm; border-bottom: 1.5px dashed #b8c0bc; }
.rules { margin-top: 6mm; font-size: 7.6pt; color: #7a8580; line-height: 1.8; border-top: 1px solid #eef0ef; padding-top: 3mm; }
@media screen and (max-width: 820px) { .kpis, .mini-kpis { grid-template-columns: 1fr 1fr; } .two, .summary { grid-template-columns: 1fr; } .cover-in { grid-template-columns: auto 1fr; } .meta { grid-column: 1 / -1; padding: 0; border: 0; grid-auto-flow: column; } }
`;

  function open(input) {
    const html = build(input);
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      return;
    }
    // منع النوافذ المنبثقة: طباعة من إطار مخفي
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;inset:auto 0 0 auto';
    document.body.appendChild(frame);
    frame.contentDocument.open();
    frame.contentDocument.write(html);
    frame.contentDocument.close();
    setTimeout(() => frame.remove(), 120000);
  }

  window.AZM_FINANCE_REPORT = { open, build };
})();
