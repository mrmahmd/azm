/* «طلبات الحصة المجانية»: المراجعة والموافقة، ثم حضور يوم التدريب، ثم استبيان رأي ولي الأمر ونتائجه.
   نفس الشاشة عند الكابتن المسؤول وعند الدعم الفني */
(function () {
  'use strict';
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const SURVEY_URL = 'https://azm.sorog.net/survey/';
  const RATES = [['overall', 'التجربة بشكل عام'], ['coach', 'المدرب وتعامله'], ['enjoyment', 'استمتاع اللاعب واستفادته'], ['organization', 'الاستقبال والتنظيم'], ['venue', 'الملعب والمرافق']];
  const LIKED = { coaches: 'أسلوب المدربين', skills: 'تطوير المهارات', discipline: 'الانضباط والقيم', spirit: 'روح الفريق', venue: 'الملعب', timing: 'مواعيد التدريب' };
  const RECOMMEND = { yes: ['نعم، أكيد', 'ok'], maybe: ['ربما', 'warn'], no: ['لا', 'bad'] };
  // data(): رد trial_list · reload(): يحمّلها ويرسم من جديد · changed(): يرسم بس
  function create({ sb, ui: U, sender, groups, groupLabel, data, reload, changed, preview = false, heading = true }) {
    const esc = U.esc, badge = (text, kind) => '<span class="st st-' + kind + '">' + esc(text) + '</span>';
    const dayName = s => DAYS[new Date(s + 'T12:00:00').getDay()] + ' ' + U.fmt(s);
    let filter = null; // null = لسه ما اختارش، فنفتح على اللي محتاج شغل
    const trialAge = n => n + (n <= 10 ? ' سنوات' : ' سنة');
    const trialTime = s => 'من ' + U.t12(s.start).replace(/ [صم]$/, '') + ' إلى ' + U.t12(s.end).replace(/ ص$/, ' صباحًا').replace(/ م$/, ' مساءً');
    const trialPast = r => new Date(r.date + 'T' + r.start) < new Date();
    function trialAgo(at) {
      const m = Math.max(0, Math.round((Date.now() - new Date(at)) / 6e4)), h = Math.round(m / 60), days = Math.round(h / 24);
      return m < 2 ? 'الآن' : m < 60 ? 'منذ ' + m + ' دقيقة' : h < 24 ? 'منذ ' + (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + (h <= 10 ? ' ساعات' : ' ساعة')) : 'منذ ' + (days === 1 ? 'يوم' : days === 2 ? 'يومين' : days + (days <= 10 ? ' أيام' : ' يومًا'));
    }
    function trialGroup(age) {
      let best = null;
      for (const g of groups()) { const n = parseInt((g.name.match(/\d+/) || [])[0], 10); if (n && age < n && (!best || n < best.n)) best = { id: g.id, n }; }
      return best ? groupLabel(best.id) : '';
    }
    function trialText(r) {
      const kid = r.kid_name.split(' ')[0];
      return 'السلام عليكم ورحمة الله ' + r.parent_name + ' 🌟\nمعك ' + sender() + ' من أكاديمية عزم لكرة القدم ⚽\n\n' +
        'يسعدني أبشّرك: تم تأكيد الحصة الأولى المجانية لبطلنا *' + r.kid_name + '* 🎉\n\n' +
        '📅 *' + dayName(r.date) + '*\n⏰ ' + trialTime(r) + '\n📍 ملعب الأكاديمية، ' + U.VENUE + '\n' + U.MAP_URL + '\n\n' +
        'مكان ' + kid + ' محجوز معنا. بيتعرّف على المدربين وزملائه، ويعيش تدريبًا كاملًا بأجواء كلها حماس ومهارة وروح فريق 💪\n\n' +
        'قبل ما تجون:\n✅ ملابس وحذاء رياضي مريح\n✅ قارورة ماء\n✅ الحضور قبل الموعد بـ 10 دقائق\n\n' +
        'يشرّفنا حضوركم، ومتحمسين نشوف ' + kid + ' في الملعب 💚\n' +
        'رد علينا بكلمة «تم» لتأكيد الحضور، ولو الموعد ما يناسبكم بلّغني وأرتّب لكم موعدًا ثانيًا.\n\n' +
        '*أكاديمية عزم* | مهارة في الملعب، وقيم في الحياة';
    }
    /* ---------- الحضور ---------- */
    const today = () => U.iso(new Date());
    const due = rows => rows.filter(r => r.status === 'approved' && r.date <= today());
    const surveys = () => data()?.surveys || [];
    const one = n => (Math.round(n * 10) / 10).toString();
    const firstNames = list => list.map(r => r.kid_name.split(' ')[0]).join(' و');
    // الإخوة في نفس الحصة لهم رسالة استبيان واحدة
    const family = r => due(data().rows).filter(x => x.phone === r.phone && x.date === r.date && x.attended);
    function attRow(r) {
      const pick = (v, label) => '<button type="button" data-trial-att="' + r.id + ':' + v + '" class="' + (v ? 'yes' : 'no') + (r.attended === v ? ' on' : '') + '" aria-pressed="' + (r.attended === v) + '">' + label + '</button>';
      const s = r.survey_id && surveys().find(x => x.id === r.survey_id);
      return '<li class="trial-att" data-att-row="' + r.id + '"><div class="trial-att-top"><div class="trial-main"><b>' + esc(r.kid_name) + ' <small>' + trialAge(r.kid_age) + '</small></b><span class="muted">' + esc(r.parent_name) + ' · ' + U.t12(r.start) + '</span></div>' +
        '<div class="trial-pick" role="group" aria-label="حضور ' + esc(r.kid_name) + '">' + pick(true, 'حضر') + pick(false, 'لم يحضر') + '</div></div>' +
        (s ? '<button type="button" class="trial-next done" data-trial-survey="' + s.id + '"><span>وصل رأي ولي الأمر: <b>' + s.overall + ' من 5</b></span><i>عرض</i></button>'
          : r.attended ? '<button type="button" class="trial-next' + (r.survey_sent_at ? ' sent' : '') + '" data-trial-ask="' + r.id + '"><span>' + (r.survey_sent_at ? '✓ أُرسل الاستبيان ' + trialAgo(r.survey_sent_at) : 'إرسال رابط الاستبيان') + '</span><i>' + (r.survey_sent_at ? 'إرسال مرة أخرى' : 'واتساب') + '</i></button>' : '') + '</li>';
    }
    function dayCount(rows) {
      const came = rows.filter(r => r.attended).length, left = rows.filter(r => r.attended == null).length;
      return 'حضر ' + came + ' من ' + rows.length + (left ? ' · باقي ' + left + ' بدون تحديد' : '');
    }
    function attView(all) {
      const days = {};
      due(all).forEach(r => (days[r.date] = days[r.date] || []).push(r));
      const keys = Object.keys(days).sort().reverse(), t = today();
      const head = (d, text) => '<div class="trial-day"><h3>' + (d === t ? 'اليوم، ' : '') + esc(dayName(d)) + '</h3><span data-att-count="' + d + '">' + text + '</span></div>';
      return (days[t] ? '' : head(t, '') + '<p class="empty">لا توجد حصص مجانية مؤكدة اليوم.</p>') +
        keys.map(d => head(d, dayCount(days[d])) + '<ol class="trial-list">' + days[d].sort((a, b) => a.start.localeCompare(b.start) || a.kid_name.localeCompare(b.kid_name, 'ar')).map(attRow).join('') + '</ol>').join('');
    }
    // نحدّث الصف نفسه بس، علشان الشاشة ما تتحركش وهو بيحضّر
    function paintRow(r) {
      const li = document.querySelector('[data-att-row="' + r.id + '"]'), n = document.querySelector('[data-att-count="' + r.date + '"]');
      if (li) li.outerHTML = attRow(r);
      if (n) n.textContent = dayCount(due(data().rows).filter(x => x.date === r.date));
    }
    const saving = new Set();
    async function attend(key) {
      const [id, v] = key.split(':'), r = data()?.rows.find(x => x.id === id);
      if (!r || saving.has(id)) return;
      if (preview) { U.toast('هذه معاينة فقط.'); return; }
      const was = r.attended, next = was === (v === 'true') ? null : v === 'true'; // ضغطة ثانية على نفس الاختيار تمسحه
      saving.add(id); r.attended = next; paintRow(r);
      document.querySelector('[data-trial-att="' + key + '"]')?.focus({ preventScroll: true });
      const res = await sb.rpc('trial_attend', { p_id: id, p_attended: next });
      saving.delete(id);
      if (res.error) { console.error(res.error); r.attended = was; paintRow(r); U.toast('لم يُحفظ الحضور. حاول مرة أخرى'); }
    }

    /* ---------- الاستبيان ---------- */
    function askText(r, list) {
      const kids = firstNames(list), many = list.length > 1;
      return 'السلام عليكم ورحمة الله ' + r.parent_name + ' 🌟\nمعك ' + sender() + ' من أكاديمية عزم لكرة القدم ⚽\n\n' +
        'سعدنا بحضور ' + (many ? 'أبطالنا' : 'بطلنا') + ' *' + kids + '* في الحصة المجانية، ونتمنى أنها كانت تجربة ممتعة 💚\n\n' +
        'رأيك يهمنا ويساعدنا نتطوّر. الاستبيان قصير وما ياخذ من وقتك إلا دقيقة:\n' + SURVEY_URL + '?k=' + r.survey_code + '\n\n' +
        'شاكرين لك وقتك، ونتشرف فيكم دائمًا.\n*أكاديمية عزم* | مهارة في الملعب، وقيم في الحياة';
    }
    function ask(id) {
      const r = data()?.rows.find(x => x.id === id);
      if (!r) return;
      const list = family(r), text = askText(r, list.length ? list : [r]);
      const m = U.modal('<h3>إرسال استبيان الحصة المجانية</h3><p class="muted">' + (list.length > 1 ? 'رسالة واحدة عن ' + esc(firstNames(list)) + ' لأنهم على نفس الجوال. ' : '') + 'عدّل الرسالة لو تحب، ثم اضغط الزر.</p>' +
        '<div class="field" style="margin-top:12px"><label for="trial-msg">الرسالة إلى ' + esc(r.parent_name) + ' <span class="num">' + r.phone + '</span></label><textarea id="trial-msg" class="trial-msg">' + esc(text) + '</textarea></div>' +
        '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" data-ask-wa href="' + esc(U.waLink(r.phone, text)) + '">أرسل الاستبيان عبر واتساب</a>' +
        '<button class="btn btn-ghost btn-block" type="button" data-ask-copy>نسخ رابط الاستبيان</button><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      const link = m.querySelector('[data-ask-wa]'), msg = m.querySelector('#trial-msg');
      link.focus({ preventScroll: true }); msg.scrollTop = 0;
      msg.addEventListener('input', () => { link.href = U.waLink(r.phone, msg.value); });
      const sent = async () => {
        if (preview) return;
        const res = await sb.rpc('trial_survey_sent', { p_id: r.id });
        if (res.error) { console.error(res.error); return; }
        family(r).forEach(x => { x.survey_sent_at = new Date().toISOString(); paintRow(x); });
      };
      link.addEventListener('click', sent);
      m.querySelector('[data-ask-copy]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(SURVEY_URL + '?k=' + r.survey_code); U.toast('تم نسخ الرابط'); sent(); }
        catch (e) { U.toast('تعذّر النسخ. انسخ الرابط من الرسالة'); }
      });
    }
    const when = s => trialAgo(s.updated_at);
    function surveyView(all) {
      const list = surveys();
      if (!list.length) return '<p class="empty">لم تصل ردود بعد. حدّد من حضر في «الحضور»، ثم أرسل له رابط الاستبيان.</p>';
      const avg = k => list.reduce((n, s) => n + s[k], 0) / list.length, want = list.filter(s => s.subscribe).length;
      const asked = all.filter(r => r.survey_sent_at), answered = asked.filter(r => r.survey_id).length;
      return '<div class="trial-sum"><div class="trial-score"><b>' + one(avg('overall')) + '</b><span>من 5</span><small>التقييم العام<br>من ' + (list.length === 1 ? 'رد واحد' : list.length === 2 ? 'ردين' : list.length + (list.length <= 10 ? ' ردود' : ' ردًا')) + '</small></div>' +
        '<div class="trial-bars">' + RATES.slice(1).map(([k, l]) => '<div><span>' + l + '</span><b>' + one(avg(k)) + '</b><i><em style="width:' + avg(k) * 20 + '%"></em></i></div>').join('') + '</div>' +
        '<dl><div><dt>يرغبون في الاشتراك</dt><dd>' + want + ' من ' + list.length + '</dd></div><div><dt>ينصحون بالأكاديمية</dt><dd>' + list.filter(s => s.recommend === 'yes').length + ' من ' + list.length + '</dd></div>' +
        (asked.length ? '<div><dt>ردّوا على الاستبيان المرسل</dt><dd>' + answered + ' من ' + asked.length + '</dd></div>' : '') + '</dl></div>' +
        '<ol class="trial-list">' + list.map(s => '<li><button type="button" class="trial-row" data-trial-survey="' + s.id + '"><span class="trial-no" dir="ltr">' + s.overall + '<small>/5</small></span>' +
          '<span class="trial-main"><b>' + esc(s.parent_name) + '</b><span>' + (s.kids ? esc(s.kids) : 'غير مرتبط بحجز') + '</span>' + (s.comment ? '<span class="trial-quote">«' + esc(s.comment) + '»</span>' : '') + '<span class="muted">' + when(s) + '</span>' + (s.subscribe ? '<span>' + badge('يرغب في الاشتراك', 'ok') + '</span>' : '') + '</span></button></li>').join('') + '</ol>';
    }
    function openSurvey(id) {
      const s = surveys().find(x => x.id === id);
      if (!s) return;
      const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
      U.modal('<h3>رأي ' + esc(s.parent_name) + '</h3><p class="muted">' + (s.kids ? esc(s.kids) + (s.date ? '، حصة ' + esc(dayName(s.date)) : '') : 'هذا الرد غير مرتبط بحجز في القائمة.') + '</p>' +
        '<dl class="trial-facts">' + RATES.map(([k, l]) => row(l, s[k] + ' من 5')).join('') + row('ينصح بالأكاديمية', badge(...RECOMMEND[s.recommend])) +
        (s.liked.length ? row('أكثر ما أعجبه', esc(s.liked.map(k => LIKED[k]).join('، '))) : '') + row('الاشتراك', s.subscribe ? badge('يرغب، وانتقل لصفحة التسجيل', 'ok') : badge('لا يرغب حاليًا', 'off')) +
        row('الجوال', '<a class="num" href="tel:' + s.phone + '">' + s.phone + '</a>') + row('وصل الرد', when(s)) + '</dl>' +
        (s.comment ? '<div class="trial-comment"><b>تعليقه</b><p>' + esc(s.comment) + '</p></div>' : '') +
        '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(U.waLink(s.phone, 'السلام عليكم ' + s.parent_name + '،\nمعك ' + sender() + ' من أكاديمية عزم. شكرًا لك على رأيك في الحصة المجانية 💚\n')) + '">تواصل عبر واتساب</a><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
    }

    /* ---------- الشاشة ---------- */
    function startTab(all) {
      const fresh = surveys().some(s => Date.now() - new Date(s.updated_at) < 864e5);
      return all.some(r => r.status === 'new') ? 'new' : due(all).some(r => r.date === today()) ? 'attend' : fresh ? 'survey' : 'new';
    }
    const TABS = [['new', 'بانتظار المراجعة'], ['attend', 'الحضور'], ['survey', 'آراء أولياء الأمور'], ['approved', 'تمت الموافقة'], ['closed', 'مغلق']];
    const INTRO = {
      attend: 'حدّد من حضر، ثم أرسل لولي الأمر رابط الاستبيان.', survey: 'ردود أولياء الأمور بعد الحصة المجانية، والأحدث أولًا.',
      other: 'الطلبات من زر الحجز في الموقع، والأقدم أولًا. اضغط على الطلب لمراجعته والموافقة عليه.'
    };
    function view() {
      const all = data()?.rows, title = heading ? '<h2 class="page-title">طلبات الحصة المجانية</h2>' : '';
      if (!all) return title + '<p class="empty">تعذّر تحميل الطلبات. اضغط «تحديث».</p>';
      const f = filter = filter || startTab(all), list = all.filter(r => r.status === f);
      const counts = { attend: due(all).filter(r => r.attended == null).length, survey: surveys().length };
      const empty = { new: 'لا توجد طلبات بانتظار المراجعة 👌', approved: 'لا توجد طلبات تمت الموافقة عليها بعد.', closed: 'لا توجد طلبات مغلقة.' };
      return title + '<p class="muted app-intro" style="margin-bottom:12px">' + (INTRO[f] || INTRO.other) + '</p>' +
        '<div class="chips" style="margin-bottom:14px">' + TABS.map(([k, l]) => {
          const n = k in counts ? counts[k] : all.filter(r => r.status === k).length;
          return '<button type="button" data-trial-filter="' + k + '" aria-pressed="' + (f === k) + '"' + (f === k ? ' class="on"' : '') + '>' + l + (n ? ' (' + n + ')' : '') + '</button>';
        }).join('') + '</div>' +
        (f === 'attend' ? attView(all) : f === 'survey' ? surveyView(all) : list.length ? '<ol class="trial-list">' + list.map((r, i) => '<li><button type="button" class="trial-row" data-trial-open="' + r.id + '"><span class="trial-no">' + (i + 1) + '</span>' +
          '<span class="trial-main"><b>' + esc(r.kid_name) + ' <small>' + trialAge(r.kid_age) + '</small></b><span>' + esc(dayName(r.date)) + '، ' + U.t12(r.start) + '</span><span class="muted">' + esc(r.parent_name) + ' · سجّل ' + trialAgo(r.created_at) + '</span></span>' +
          (r.status === 'approved' ? badge(r.attended ? 'حضر' : r.attended === false ? 'لم يحضر' : r.sent_at ? 'أُرسلت الرسالة' : 'لم تُرسل الرسالة', r.attended ? 'ok' : r.attended === false ? 'bad' : r.sent_at ? 'ok' : 'warn') : r.status === 'new' && trialPast(r) ? badge('فات موعده', 'bad') : '') + '</button></li>').join('') + '</ol>'
          : '<p class="empty">' + empty[f] + '</p>');
    }
    // خطوة المراجعة، وبعد الموافقة نفس النافذة تعرض رسالة الواتساب
    function open(id, change) {
      const r = data()?.rows.find(x => x.id === id);
      if (!r) return;
      const slots = data().slots, keyOf = s => s.date + '|' + s.start, wanted = slots.some(s => keyOf(s) === keyOf(r));
      const group = trialGroup(r.kid_age), approved = r.status === 'approved' && !change;
      const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
      const facts = '<dl class="trial-facts">' + row('الابن', esc(r.kid_name) + '، ' + trialAge(r.kid_age)) + row('ولي الأمر', esc(r.parent_name)) +
        row('الجوال', '<a class="num" href="tel:' + r.phone + '">' + r.phone + '</a>') + row(r.status === 'approved' ? 'الموعد المؤكد' : 'الموعد المطلوب', esc(dayName(r.date)) + '<br>' + trialTime(r)) +
        (group ? row('المجموعة حسب العمر', esc(group)) : '') + row('وقت التسجيل', U.fmt(U.iso(new Date(r.created_at))) + '، ' + trialAgo(r.created_at)) + (r.by ? row(r.status === 'closed' ? 'أغلقه' : 'وافق عليه', esc(r.by)) : '') + '</dl>';
      const decide = r.status === 'new' || change;
      const m = U.modal('<h3>' + (approved ? 'تمت الموافقة على حصة ' + esc(r.kid_name.split(' ')[0]) : change ? 'تغيير موعد ' + esc(r.kid_name.split(' ')[0]) : 'طلب حصة مجانية') + '</h3>' + (approved ? '' : facts) +
        (decide ? (slots.length ? '<div class="field"><label for="trial-slot">' + (wanted ? 'موعد الحصة' : 'الموعد المطلوب لم يعد متاحًا، اختر موعدًا آخر') + '</label><select id="trial-slot">' + (wanted ? '' : '<option value="">اختر الموعد</option>') +
          slots.map(s => '<option value="' + keyOf(s) + '"' + (keyOf(s) === keyOf(r) ? ' selected' : '') + '>' + esc(dayName(s.date)) + '، ' + trialTime(s) + '</option>').join('') + '</select></div>' : '<p class="muted">لا توجد مواعيد متاحة خلال الأسبوعين القادمين.</p>') : '') +
        (approved ? '<p class="muted">' + (r.sent_at ? '✓ رسالة الواتساب اتفتحت من قبل. تقدر ترسلها مرة أخرى.' : 'باقي ترسل الموافقة لولي الأمر. عدّل الرسالة لو تحب، ثم اضغط الزر.') + (r.by ? ' وافق على الطلب: ' + esc(r.by) + '.' : '') + '</p>' +
          '<div class="field" style="margin-top:12px"><label for="trial-msg">الرسالة إلى ' + esc(r.parent_name) + ' <span class="num">' + r.phone + '</span></label><textarea id="trial-msg" class="trial-msg">' + esc(trialText(r)) + '</textarea></div>' : '') +
        '<p class="form-error" id="trial-error" role="alert"></p><div class="actions">' +
        (approved ? '<a class="btn btn-wa btn-block" id="trial-wa" target="_blank" rel="noopener" href="' + esc(U.waLink(r.phone, trialText(r))) + '">أرسل الموافقة عبر واتساب</a><button class="btn btn-ghost btn-block" type="button" data-trial-do="change">تغيير الموعد</button>' : '') +
        (decide && slots.length ? '<button class="btn btn-gold btn-block" type="button" data-trial-do="approved">' + (change ? 'تأكيد الموعد الجديد' : 'موافق') + '</button>' : '') +
        (r.status === 'closed' ? '<button class="btn btn-gold btn-block" type="button" data-trial-do="new">إرجاع الطلب للمراجعة</button>' : change ? '' : '<button class="btn btn-ghost btn-block" type="button" data-trial-do="closed">إغلاق الطلب</button>') +
        '<button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      if (approved) {
        const link = m.querySelector('#trial-wa'), msg = m.querySelector('#trial-msg');
        link.focus({ preventScroll: true }); msg.scrollTop = 0;
        msg.addEventListener('input', () => { link.href = U.waLink(r.phone, msg.value); });
        link.addEventListener('click', () => {
          if (preview) return;
          sb.rpc('trial_sent', { p_id: r.id }).then(res => { if (res.error) { console.error(res.error); return; } r.sent_at = new Date().toISOString(); changed(); });
        });
      }
      m.querySelectorAll('[data-trial-do]').forEach(b => b.addEventListener('click', async () => {
        const to = b.dataset.trialDo, err = m.querySelector('#trial-error');
        if (to === 'change') { open(id, true); return; }
        if (preview) { err.textContent = 'هذه معاينة فقط.'; return; }
        const pick = to === 'approved' ? m.querySelector('#trial-slot').value : '';
        if (to === 'approved' && !pick) { err.textContent = 'اختر موعد الحصة أولًا.'; return; }
        U.busy(b, true, 'جاري الحفظ…');
        // القائمة عند شادي والدعم مع بعض: لو التاني سبق على نفس الطلب ما نكررش عليه
        const live = await sb.rpc('trial_list'), was = r.status, now = live.data?.rows.find(x => x.id === r.id);
        if (now && now.status !== was) {
          U.busy(b, false); U.closeModal(); U.toast('سبقك ' + (now.by || 'زميلك') + ' وراجع هذا الطلب');
          await reload(); open(id); return;
        }
        const res = await sb.rpc('trial_decide', { p_id: r.id, p_status: to, p_date: pick ? pick.split('|')[0] : null, p_start: pick ? pick.split('|')[1] : null });
        U.busy(b, false);
        if (res.error) { console.error(res.error); err.textContent = /slot unavailable/.test(res.error.message) ? 'هذا الموعد لم يعد متاحًا. اضغط «رجوع» ثم «تحديث».' : U.friendly(res.error); return; }
        if (to !== 'approved') { U.closeModal(); U.toast(to === 'closed' ? 'أُغلق الطلب' : 'رجع الطلب للمراجعة'); }
        await reload();
        if (to === 'approved') open(id);
      }));
    }
    // true = الزر تبع القائمة واتنفذ
    function click(button) {
      if (button.dataset.trialOpen) { open(button.dataset.trialOpen); return true; }
      if (button.dataset.trialAtt) { attend(button.dataset.trialAtt); return true; }
      if (button.dataset.trialAsk) { ask(button.dataset.trialAsk); return true; }
      if (button.dataset.trialSurvey) { openSurvey(button.dataset.trialSurvey); return true; }
      if (button.dataset.trialFilter) { filter = button.dataset.trialFilter; changed(); return true; }
      return false;
    }
    return { view, open, click, ago: trialAgo, showNew: () => { filter = 'new'; } };
  }
  window.AZM_TRIALS = { create };
})();
