/* «طلبات الحصة المجانية»: نفس القائمة والمراجعة ورسالة الواتساب عند الكابتن المسؤول وعند الدعم الفني */
(function () {
  'use strict';
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  // data(): رد trial_list · reload(): يحمّلها ويرسم من جديد · changed(): يرسم بس
  function create({ sb, ui: U, sender, groups, groupLabel, data, reload, changed, preview = false, heading = true }) {
    const esc = U.esc, badge = (text, kind) => '<span class="st st-' + kind + '">' + esc(text) + '</span>';
    const dayName = s => DAYS[new Date(s + 'T12:00:00').getDay()] + ' ' + U.fmt(s);
    let filter = 'new';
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
    function view() {
      const all = data()?.rows, title = heading ? '<h2 class="page-title">طلبات الحصة المجانية</h2>' : '';
      if (!all) return title + '<p class="empty">تعذّر تحميل الطلبات. اضغط «تحديث».</p>';
      const f = filter, list = all.filter(r => r.status === f);
      const empty = { new: 'لا توجد طلبات بانتظار المراجعة 👌', approved: 'لا توجد طلبات تمت الموافقة عليها بعد.', closed: 'لا توجد طلبات مغلقة.' };
      return title + '<p class="muted app-intro" style="margin-bottom:12px">الطلبات من زر الحجز في الموقع، والأقدم أولًا. اضغط على الطلب لمراجعته والموافقة عليه.</p>' +
        '<div class="chips" style="margin-bottom:14px">' + [['new', 'بانتظار المراجعة'], ['approved', 'تمت الموافقة'], ['closed', 'مغلق']].map(([k, l]) => {
          const n = all.filter(r => r.status === k).length;
          return '<button type="button" data-trial-filter="' + k + '" aria-pressed="' + (f === k) + '"' + (f === k ? ' class="on"' : '') + '>' + l + (n ? ' (' + n + ')' : '') + '</button>';
        }).join('') + '</div>' +
        (list.length ? '<ol class="trial-list">' + list.map((r, i) => '<li><button type="button" class="trial-row" data-trial-open="' + r.id + '"><span class="trial-no">' + (i + 1) + '</span>' +
          '<span class="trial-main"><b>' + esc(r.kid_name) + ' <small>' + trialAge(r.kid_age) + '</small></b><span>' + esc(dayName(r.date)) + '، ' + U.t12(r.start) + '</span><span class="muted">' + esc(r.parent_name) + ' · سجّل ' + trialAgo(r.created_at) + '</span></span>' +
          (r.status === 'approved' ? badge(r.sent_at ? 'أُرسلت الرسالة' : 'لم تُرسل الرسالة', r.sent_at ? 'ok' : 'warn') : r.status === 'new' && trialPast(r) ? badge('فات موعده', 'bad') : '') + '</button></li>').join('') + '</ol>'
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
      if (button.dataset.trialFilter) { filter = button.dataset.trialFilter; changed(); return true; }
      return false;
    }
    return { view, open, click, ago: trialAgo, showNew: () => { filter = 'new'; } };
  }
  window.AZM_TRIALS = { create };
})();
