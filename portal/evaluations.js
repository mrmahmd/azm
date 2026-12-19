/* تقييم اللاعبين: المبدئي والشهري، حسب ملف التقييم المعتمد من الأكاديمية.
   البنود والصياغة والحسابات هنا مرة واحدة، ويستخدمها المدرب وولي الأمر والمشرف العام.
   مفاتيح البنود لازم تطابق azm_reg.eval_items في قاعدة البيانات. */
(function () {
  'use strict';
  const BANDS = {
    '5-7': { label: '5–7 سنوات', focus: 'حركة وتوازن وحب الكرة، من غير تكتيك ولا ضغط', items: [
      ['balance', 'التوازن والتناسق الحركي'], ['running', 'الجري وتغيير الاتجاه'], ['jumping', 'القفز والهبوط الآمن'], ['touch', 'لمس الكرة والتحكم البسيط فيها'],
      ['dribbling', 'الدحرجة بالكرة أثناء المشي والجري'], ['shooting', 'التسديد نحو هدف'], ['attention', 'الانتباه واتباع التعليمات'], ['cooperation', 'التعاون واللعب مع الزملاء']] },
    '8-10': { label: '8–10 سنوات', focus: 'مهارات أساسية وبداية اللعب الجماعي', items: [
      ['speed', 'السرعة'], ['agility', 'الرشاقة وتغيير الاتجاه'], ['balance', 'التوازن'], ['control', 'التحكم في الكرة والاستلام'], ['dribbling', 'المراوغة البسيطة'],
      ['passing', 'التمرير'], ['shooting', 'التسديد'], ['movement', 'التحرك بدون كرة'], ['teamwork', 'اللعب مع الفريق بدل اللعب الفردي'], ['discipline', 'الالتزام والانضباط في التمرين']] },
    '11-13': { label: '11–13 سنة', focus: 'مهارات تحت ضغط وقرارات وتمركز', items: [
      ['speed', 'السرعة'], ['agility', 'الرشاقة'], ['endurance', 'التحمل'], ['strength', 'القوة المناسبة للعمر'], ['control', 'الاستلام تحت ضغط'], ['dribbling', 'المراوغة والاختراق'],
      ['passing', 'التمرير بأنواعه'], ['finishing', 'الإنهاء على المرمى'], ['decision', 'اتخاذ القرار'], ['positioning', 'التمركز والتحرك بدون كرة'], ['defending', 'الواجبات الدفاعية'], ['focus', 'التركيز والثقة']] },
    '14-16': { label: '14–16 سنة', focus: 'أداء متكامل: بدني وفني وتكتيكي وذهني', items: [
      ['speed', 'السرعة والانطلاق'], ['agility', 'الرشاقة وتغيير الاتجاه'], ['endurance', 'التحمل وتكرار الجهد'], ['strength', 'القوة والالتحامات'], ['control', 'الاستلام والتحكم تحت ضغط'], ['dribbling', 'المراوغة والاختراق'],
      ['passing', 'التمرير وبناء اللعب'], ['finishing', 'الإنهاء على المرمى'], ['decision', 'اتخاذ القرار وسرعته'], ['positioning', 'التمركز والوعي بالمساحات'], ['defending', 'الضغط والواجبات الدفاعية'], ['focus', 'التركيز والثقة والروح التنافسية']] }
  };
  // الشهري بس، ولا يدخل في المؤشر العام ولا في المقارنة بالمبدئي
  const EXTRA = [['attendance', 'الالتزام بالحضور والانتظام'], ['effort', 'الجدية والجهد داخل الحصة'], ['application', 'تطبيق ما يتعلمه في المباريات المصغرة'],
    ['progress', 'تطوره مقارنة بهدف الشهر الماضي'], ['behaviour', 'سلوكه وتعامله مع زملائه والمدرب']];
  const LEVELS = ['', 'بداية الطريق', 'في طور التطور', 'مستوى جيد', 'مستوى متقدم', 'متميز'];
  const PHRASES = ['', 'يحتاج إلى عمل أساسي، وسنبدأ معه بخطوات بسيطة ومتدرجة.', 'في طور التطور، ويظهر التحسن عندما يتدرب بتركيز وانتظام.',
    'مستوى جيد ومناسب لعمره، ونعمل على رفعه للمرحلة التالية.', 'مستوى متقدم مقارنة بفئته العمرية، ويظهر بثقة في التمرين والمباريات المصغرة.', 'نقطة قوة واضحة ومتميزة، ونبني عليها في خطة تطويره.'];
  const TRENDS = {
    jump: ['تحسّن واضح', 'ok', 'منذ بدايته معنا.'], up: ['تحسّن', 'ok', 'بشكل تدريجي، ونواصل العمل عليه.'],
    same: ['ثابت', 'off', 'هذا الشهر، وسنركز عليه أكثر في الحصص القادمة.'],
    down: ['يحتاج متابعة', 'warn', 'وسنضع له تمارين خاصة. الانتظام في الحضور يساعد كثيرًا.']
  };
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  const items = band => BANDS[band].items;
  const itemName = (band, key) => (items(band).find(i => i[0] === key) || ['', ''])[1];
  // الأصغر من 5 ياخد أول فئة، والأكبر من 16 ياخد آخر فئة
  const bandFor = age => age == null ? null : age <= 7 ? '5-7' : age <= 10 ? '8-10' : age <= 13 ? '11-13' : '14-16';
  function index(e) { const list = items(e.band), sum = list.reduce((n, [k]) => n + (Number(e.scores[k]) || 0), 0); return Math.round(sum / (list.length * 5) * 100); }
  const level = pct => pct < 40 ? 1 : pct <= 55 ? 2 : pct <= 70 ? 3 : pct <= 85 ? 4 : 5;
  const monthLabel = m => MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  const title = e => e.kind === 'initial' ? 'التقييم المبدئي' : 'تقييم ' + monthLabel(e.month);
  // أعلى بندين وأقل بندين، بترتيب البطاقة لو الدرجات متساوية
  function points(band, scores) {
    const done = items(band).map(([k], i) => ({ k, i, v: Number(scores[k]) || 0 })).filter(x => x.v);
    const strengths = done.slice().sort((a, b) => b.v - a.v || a.i - b.i).slice(0, 2).map(x => x.k);
    const focus = done.filter(x => !strengths.includes(x.k)).sort((a, b) => a.v - b.v || a.i - b.i).slice(0, 2).map(x => x.k);
    return { strengths, focus };
  }
  // الأقدم أولًا، والمبدئي قبل الشهري في نفس الشهر
  const order = list => list.slice().sort((a, b) => a.month.localeCompare(b.month) || (a.kind === 'initial' ? 0 : 1) - (b.kind === 'initial' ? 0 : 1));
  // المبدئي واللي قبله مباشرة من نفس الفئة العمرية بس
  function baseline(e, all) {
    const same = order(all.filter(x => x.band === e.band && x.status === 'published' && x.id !== e.id && (x.month < e.month || (x.month === e.month && x.kind === 'initial' && e.kind === 'monthly'))));
    return { first: same.find(x => x.kind === 'initial') || null, prev: e.kind === 'monthly' ? same[same.length - 1] || null : null };
  }
  function trend(now, first, prev) {
    if (!now || (!first && !prev)) return null;
    const before = prev || first;
    return now < before ? 'down' : first && now - first >= 2 ? 'jump' : now > before ? 'up' : 'same';
  }
  // نسبة الحضور لدرجة: 90% فأكثر 5، 75% 4، 60% 3، 40% 2
  const attendanceScore = c => !c || !c.total ? null : (p => p >= 90 ? 5 : p >= 75 ? 4 : p >= 60 ? 3 : p >= 40 ? 2 : 1)(Math.round((c.present + (c.excused || 0) * .5) / c.total * 100));

  /* ---------- العرض (ولي الأمر والمشرف العام) ---------- */
  function dial(pct, size) {
    const r = 42, c = 2 * Math.PI * r;
    return '<span class="ev-dial lv-' + level(pct) + '"' + (size ? ' style="--d:' + size + 'px"' : '') + '><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="' + r + '"/><circle class="fg" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg><b>' + pct + '<small>%</small></b></span>';
  }
  const dots = v => '<span class="ev-dots" role="img" aria-label="' + (v || 0) + ' من 5">' + [1, 2, 3, 4, 5].map(i => '<i' + (i <= v ? ' class="on"' : '') + '></i>').join('') + '</span>';
  const tag = (text, tone) => '<span class="st st-' + tone + '">' + esc(text) + '</span>';
  function diffText(now, before, name) { const d = now - before; return d ? '<span class="ev-diff ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + '% عن ' + name + '</span>' : '<span class="ev-diff">زي ' + name + '</span>'; }
  function growth(all, band) {
    const list = order(all.filter(e => e.band === band && e.status === 'published')).slice(-6);
    if (list.length < 2) return '';
    return '<div class="ev-growth"><h4>تطور المؤشر العام</h4><ol>' + list.map(e => { const p = index(e); return '<li><b>' + p + '%</b><i class="lv-' + level(p) + '" style="height:' + Math.max(6, p * .8) + 'px"></i><span>' + (e.kind === 'initial' ? 'المبدئي' : MONTHS[+e.month.slice(5, 7) - 1]) + '</span></li>'; }).join('') + '</ol></div>';
  }
  function body(e, all) {
    const pct = index(e), { first, prev } = baseline(e, all), list = items(e.band), before = prev || first;
    const moves = list.map(([k, name]) => ({ k, name, v: e.scores[k], t: trend(e.scores[k], first && first.scores[k], prev && prev.scores[k]), d: before ? e.scores[k] - before.scores[k] : 0 }));
    const best = before ? moves.filter(m => m.d > 0).sort((a, b) => b.d - a.d)[0] : null;
    const point = (keys, name, cls) => keys.length ? '<div class="ev-point ' + cls + '"><small>' + name + '</small>' + keys.map(k => '<b>' + esc(itemName(e.band, k)) + '</b>').join('') + '</div>' : '';
    return '<div class="ev-top">' + dial(pct) + '<div><b class="ev-level">' + LEVELS[level(pct)] + '</b><small>المؤشر العام · بنود سن ' + BANDS[e.band].label + '</small>' +
      (prev && prev.kind === 'monthly' ? diffText(pct, index(prev), MONTHS[+prev.month.slice(5, 7) - 1]) : '') + (first ? diffText(pct, index(first), 'المبدئي') : '') + '</div></div>' +
      (best ? '<p class="ev-best">أكبر تحسّن: <b>' + esc(best.name) + '</b></p>' : '') +
      '<div class="ev-points">' + point(e.strengths || [], 'أقوى ما عنده', 'good') + point(e.focus || [], 'نركّز عليه', 'work') + '</div>' +
      (e.goal ? '<div class="coach-note"><small>هدف الشهر الجاي</small>' + esc(e.goal) + '</div>' : '') + (e.coach_note ? '<div class="coach-note"><small>ملاحظة المدرب</small>' + esc(e.coach_note) + '</div>' : '') +
      growth(all.filter(x => x.month < e.month || x.id === e.id || (x.month === e.month && x.kind === 'initial')), e.band) +
      '<h4>كل البنود</h4><ul class="ev-items">' + moves.map(m => '<li><div><b>' + esc(m.name) + '</b>' + dots(m.v) + '</div><p>' + (m.t ? tag(TRENDS[m.t][0], TRENDS[m.t][1]) + ' ' : '') + (m.t ? TRENDS[m.t][2] : PHRASES[m.v] || '') + '</p>' + (e.notes && e.notes[m.k] ? '<p class="ev-note">' + esc(e.notes[m.k]) + '</p>' : '') + '</li>').join('') + '</ul>' +
      (e.kind === 'monthly' ? '<h4>التقدم والالتزام</h4><ul class="ev-items">' + EXTRA.map(([k, name]) => '<li><div><b>' + name + '</b>' + dots(e.extra[k]) + '</div><p>' + (LEVELS[e.extra[k]] || '') + '</p>' + (e.notes && e.notes[k] ? '<p class="ev-note">' + esc(e.notes[k]) + '</p>' : '') + '</li>').join('') + '</ul>' : '');
  }
  // كل تقييمات اللاعب المنشورة: الأحدث مفتوح، والأقدم مطوي
  function history(all) {
    const list = order(all.filter(e => e.status === 'published')).reverse();
    if (!list.length) return '<section class="kid-sec"><h3>تقييم اللاعب</h3><p class="muted">المدرب بيعمل التقييم المبدئي بعد أول حصتين أو تلاتة، وبعده تقييم كل شهر. هيظهر هنا أول ما ينشره.</p></section>';
    return '<section class="kid-sec ev-card"><h3>' + title(list[0]) + '</h3>' + body(list[0], all) +
      (list.length > 1 ? '<details class="old-reports"><summary>التقييمات السابقة (' + (list.length - 1) + ')</summary>' + list.slice(1).map(e => '<details class="old-report"><summary>' + title(e) + ' · ' + index(e) + '%</summary>' + body(e, all) + '</details>').join('') + '</details>' : '') + '</section>';
  }

  window.AZM_EVAL = { BANDS, EXTRA, LEVELS, MONTHS, items, itemName, bandFor, index, level, title, monthLabel, points, order, baseline, trend, attendanceScore, dial, body, history,
    FIELDS: 'id, player_id, kind, band, month, scores, extra, notes, strengths, focus, goal, coach_note, status, published_at, notified_at, coach_id' };
})();
