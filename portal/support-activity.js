/* الدعم الفني ← «آخر النشاطات»: آخر ظهور لكل حساب، وكل ما حدث في المنصة بالترتيب */
(function () {
  'use strict';
  const PAGE = 40, TZ = 'Asia/Riyadh', L = 'ar-SA-u-nu-latn-ca-gregory';
  const clock = new Intl.DateTimeFormat(L, { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  const longDay = new Intl.DateTimeFormat(L, { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  const key = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ROLE = { coach: 'مدرب', super_admin: 'مشرف', support: 'دعم فني', parent: 'ولي أمر' };
  const GROUPS = [['all', 'الكل'], ['staff', 'الطاقم'], ['parents', 'المشتركون']];
  const SCREENS = {
    'parent:home': 'الرئيسية', 'parent:alerts': 'التنبيهات', 'parent:schedule': 'المواعيد', 'parent:subscription': 'الاشتراك', 'parent:uniform': 'الزي', 'parent:progress': 'الحضور والتقارير', 'parent:account': 'حسابي',
    'coach:home': 'الرئيسية', 'coach:alerts': 'التنبيهات', 'coach:new': 'المشتركون الجدد', 'coach:players': 'المشتركون', 'coach:attendance': 'الحضور', 'coach:reports': 'التقييمات', 'coach:news': 'الإعلانات',
    'coach:uniforms': 'الزي', 'coach:payments': 'مدفوعاتي', 'coach:expenses': 'المصروفات', 'coach:custody': 'العهدة', 'coach:manage': 'إدارة اللاعبين',
    'super:overview': 'الرئيسية', 'super:players': 'اللاعبون', 'super:subscriptions': 'الاشتراكات', 'super:finance': 'المالية', 'super:reports': 'التقارير', 'super:uniforms': 'الزي',
    'support:overview': 'الرئيسية', 'support:registration': 'التسجيل', 'support:uniforms': 'الزي', 'support:parents': 'أولياء الأمور', 'support:staff': 'الطاقم', 'support:problems': 'المشاكل', 'support:pricing': 'الأكاديمية',
    'support:activity': 'آخر النشاطات', 'support:apps': 'التطبيق والتنبيهات', 'support:inbox': 'التنبيهات والرسائل', 'super:inbox': 'التنبيهات والرسائل', 'support:viewas': 'لوحة حساب آخر'
  };
  const dayGap = iso => Math.round((Date.parse(key.format(new Date())) - Date.parse(key.format(new Date(iso)))) / 864e5);
  const dayName = iso => { const g = dayGap(iso); return g === 0 ? 'اليوم' : g === 1 ? 'أمس' : longDay.format(new Date(iso)); };
  const minutes = n => n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n + (n <= 10 ? ' دقائق' : ' دقيقة');
  const count = n => n === 1 ? 'لاعب واحد' : n === 2 ? 'لاعبان' : n + (n <= 10 ? ' لاعبين' : ' لاعبًا');
  function seen(p) {
    if (!p.last_at) return 'لم يدخل بعد';
    if (p.online) return 'متصل الآن';
    const m = Math.round((Date.now() - new Date(p.last_at)) / 6e4);
    return m < 1 ? 'الآن' : m < 60 ? 'منذ ' + minutes(m) : dayName(p.last_at) + '، ' + clock.format(new Date(p.last_at));
  }

  /* ---------- ماذا فعل ---------- */
  const of = (text, names) => text + (names ? ' <b>' + esc(names) + '</b>' : '');
  const SAY = {
    login: () => 'سجّل دخوله', push_on: () => 'فعّل تنبيهات الجوال',
    attendance: i => of('سجّل حضور مجموعة', i.label), excuse: i => of('أرسل عذر غياب:', i.players), message: i => of('أرسل تنبيهًا ' + (i.to === 'staff' ? 'للطاقم' : 'للمشتركين') + ':', i.label),
    request: i => of('أرسل طلب تسجيل:', i.players), request_ok: i => of('وافق على تسجيل', i.account), request_no: i => of('رفض طلب تسجيل', i.account),
    order_add: i => of('أضاف طلب اشتراك رقم', i.order), order_delete: i => of('حذف طلب اشتراك رقم', i.order), player_direct: i => of('سجّل لاعبًا مباشرة:', i.players),
    sub_start: i => of('بدأ اشتراك', i.players), sub_edit: i => of('عدّل اشتراك', i.players), freeze: i => of('جمّد اشتراك', i.players), freeze_edit: i => of('عدّل تجميد', i.players),
    uniform_sale: i => of('سجّل بيع زي:', i.players), uniform_order: i => of('طلب زيًا:', i.players), uniform_ok: i => of('أكّد طلب زي', i.players), uniform_given: i => of('سلّم زي', i.players),
    uniform_no: i => of('رفض طلب زي', i.players), uniform_edit: i => of('عدّل طلب زي', i.players), uniform_delete: i => of('حذف طلب زي', i.players),
    eval_send: i => of('أرسل تقييم', i.players), eval_draft: i => of('حفظ مسودة تقييم', i.players), news: i => of('نشر إعلانًا:', i.label), news_edit: i => of('عدّل إعلانًا:', i.label),
    expense: i => of('سجّل مصروفًا:', i.label), expense_edit: i => of('عدّل مصروفًا:', i.label), income: i => of('سجّل إيرادًا:', i.label), custody: () => 'سجّل حركة عهدة',
    player_add: i => of('أضاف لاعبًا:', i.players), player_edit: i => of('عدّل بيانات', i.players), player_archive: i => of('أرشف', i.players), player_delete: i => of('حذف لاعبًا:', i.players),
    groups: i => of('عدّل مجموعة', i.label), permissions: i => of('عدّل صلاحيات', i.account), settings: () => 'عدّل إعدادات المنصة', profile: i => i.account ? of('عدّل حساب', i.account) : 'عدّل بيانات حسابه',
    joined: () => 'فعّل حسابه في الطاقم', invite: i => of('أصدر رمز تفعيل:', i.label), invite_revoke: i => of('ألغى رمز تفعيل', i.label),
    account_suspend: i => of('أوقف حساب', i.account), account_restore: i => of('أعاد فتح حساب', i.account), account_help: i => of('ساعد في دخول حساب', i.account), other: () => 'عملية أخرى'
  };
  function describe(r) {
    const i = r.info || {};
    if (r.kind !== 'visit') {
      const extra = r.kind === 'attendance' ? count(i.count) + (i.absent ? '، منهم ' + i.absent + ' غياب أو بعذر' : '، كلهم حاضرون') + ' · حصة ' + dayName(i.date + 'T12:00:00Z') : '';
      return [(SAY[r.kind] || SAY.other)(i), extra];
    }
    const stay = Math.round((new Date(i.until) - new Date(r.at)) / 6e4), where = (i.screens || []).map(s => SCREENS[s]).filter(Boolean);
    return [(i.installed ? 'فتح التطبيق' : 'فتح المنصة من المتصفح') + (i.device === 'computer' ? ' على الكمبيوتر' : '') + (stay >= 1 ? ' لمدة ' + minutes(stay) : ''),
      where.length ? 'تصفّح: ' + esc([...new Set(where)].join('، ')) : ''];
  }
  // الضغط المتكرر على نفس الإجراء يحفظ كذا عملية متتالية، فتظهر مرة واحدة
  function merged(rows) {
    return rows.filter((r, n) => {
      const p = rows[n - 1];
      return !(p && p.kind === r.kind && r.kind !== 'visit' && p.user_id === r.user_id && JSON.stringify(p.info) === JSON.stringify(r.info) && new Date(p.at) - new Date(r.at) < 6e5);
    });
  }
  const tone = r => r.kind === 'visit' || r.kind === 'login' ? '' : r.role === 'parent' ? ' is-parent' : ' is-staff';
  function list(rows, single) {
    let day = '', html = '';
    for (const r of merged(rows)) {
      const d = dayName(r.at), [text, extra] = describe(r);
      if (d !== day) { html += (day ? '</ol>' : '') + '<h4 class="act-day">' + d + '</h4><ol class="act-list">'; day = d; }
      html += '<li class="act' + tone(r) + '"><div>' + (single ? '' : '<button type="button" class="act-name" data-act-person="' + esc(r.user_id) + '">' + esc(r.name) + '</button> <small>' + ROLE[r.role] + '</small>') +
        '<p>' + text + '</p>' + (extra ? '<span>' + extra + '</span>' : '') + '</div><time>' + clock.format(new Date(r.at)) + '</time></li>';
    }
    return html ? html + '</ol>' : '<p class="support-empty">لا يوجد نشاط مسجّل.</p>';
  }

  function create({ sb, profile, current, showDialog, chev, viewAs }) {
    const SKEL = '<div class="sup-skel" aria-hidden="true"><i></i><i></i><i></i></div>';
    let mode = 'people', people = [], feeds = {}, box = null, asked = null;
    async function rpc(name, args) { const { data, error } = await sb.rpc(name, args); if (error) throw error; return data || []; }
    const group = () => GROUPS.some(([k]) => k === current.filter) ? current.filter : 'all';
    const inGroup = (p, g) => g === 'all' || (g === 'parents') === (p.role === 'parent');

    function tags(p) {
      if (p.role === 'parent' && p.status !== 'active') return '<span class="st st-off">' + ({ pending: 'قيد المراجعة', rejected: 'مرفوض', disabled: 'موقوف' }[p.status] || '—') + '</span>';
      return (p.has_app ? '<span class="st st-ok">مثبّت التطبيق</span>' : p.device ? '<span class="st st-off">من المتصفح</span>' : '') + (p.push ? '<span class="st st-info">التنبيهات مفعّلة</span>' : '');
    }
    function peopleHtml() {
      const q = current.q.trim().toLowerCase();
      const rows = people.filter(p => inGroup(p, group()) && (!q || [p.name, p.username, p.kids].some(v => String(v || '').toLowerCase().includes(q))));
      if (!rows.length) return '<p class="support-empty">لا توجد نتائج.</p>';
      return '<div class="sup-rows act-people">' + rows.map(p => '<div class="sup-row"><span class="avatar' + (p.online ? ' on' : '') + '">' + esc((p.name || '؟').charAt(0)) + '</span>' +
        '<div class="sup-who"><b>' + esc(p.name || p.username) + (p.id === profile.id ? ' (أنت)' : '') + '</b><span>' + ROLE[p.role] + (p.kids ? ' · ' + esc(p.kids) : '') + '</span></div>' +
        '<button type="button" class="sup-open" data-act-person="' + esc(p.id) + '" aria-label="' + esc('نشاط ' + (p.name || p.username)) + '">' + chev + '</button>' +
        '<div class="sup-info' + (p.online ? ' act-on' : p.last_at ? '' : ' act-never') + '">' + seen(p) + '</div><div class="sup-tags">' + tags(p) + '</div>' +
        '<div class="support-actions"><button type="button" class="btn btn-ghost btn-sm" data-act-person="' + esc(p.id) + '">نشاطه</button></div></div>').join('') + '</div>';
    }
    function feedHtml() {
      const f = feeds[group()];
      if (!f) { fetchFeed(group()); return SKEL; }
      return f.failed ? '<p class="support-empty">تعذّر تحميل النشاط. جرّب التحديث.</p>' : list(f.rows) + (f.more ? '<button type="button" class="btn btn-ghost btn-block sup-more" data-act-more>عرض الأقدم</button>' : '');
    }
    async function fetchFeed(g, older) {
      const had = older ? feeds[g].rows : [];
      try {
        const rows = await rpc('activity_feed', { p_group: g, p_before: had.length ? had[had.length - 1].at : null, p_limit: PAGE });
        feeds[g] = { rows: had.concat(rows), more: rows.length === PAGE };
      } catch (e) { console.error(e); feeds[g] = older ? feeds[g] : { failed: true }; }
      if (box?.isConnected && mode === 'feed' && group() === g) current.view?.render();
    }

    async function view(body) {
      feeds = {}; box = body; current.filter = group();
      const rows = await rpc('activity_people');
      if (!body.isConnected) return;
      people = rows;
      body.innerHTML = '<div class="act-seg" role="group" aria-label="طريقة العرض">' + [['people', 'آخر ظهور'], ['feed', 'كل النشاطات']].map(([k, l]) =>
        '<button type="button" data-act-mode="' + k + '" aria-pressed="' + (mode === k) + '">' + l + '</button>').join('') + '</div>' +
        '<div class="sup-toolbar act-bar"><input type="search" data-sup-q maxlength="80" placeholder="الاسم أو اسم الابن" aria-label="بحث"' + (mode === 'feed' ? ' hidden' : '') + '>' +
        '<div class="sup-chips" role="group" aria-label="تصفية">' + GROUPS.map(([k, l]) => '<button type="button" data-sup-filter="' + k + '" aria-pressed="' + (group() === k) + '">' + l + ' <em>' + people.filter(p => inGroup(p, k)).length + '</em></button>').join('') + '</div></div><div class="sup-list"></div>';
      body.querySelector('[data-sup-q]').value = current.q;
      current.view = { render: () => { const el = body.querySelector('.sup-list'); if (el) el.innerHTML = mode === 'people' ? peopleHtml() : feedHtml(); } };
      current.view.render();
    }

    /* ---------- نشاط شخص واحد ---------- */
    async function person(id, dialog) {
      asked = id;
      let p = people.find(x => x.id === id) || { name: '…' }, rows = [];
      const paint = (inner, more) => showDialog('نشاط ' + esc(p.name || p.username), (p.role ? '<div class="act-me"><p><b class="' + (p.online ? 'act-on' : '') + '">' + seen(p) + '</b> · ' + ROLE[p.role] + '</p>' + (p.kids ? '<p>' + esc(p.kids) + '</p>' : '') +
        '<div class="sup-tags">' + tags(p) + '</div></div>' : '') + inner + (more ? '<button type="button" class="btn btn-ghost btn-block sup-more" data-act-older>عرض الأقدم</button>' : '') +
        (viewAs && p.role && p.role !== 'support' ? '<div class="support-actions act-open"><button type="button" class="btn btn-gold" data-view-as="' + esc(id) + '">فتح لوحته</button></div>' : ''));
      const load = async () => {
        try {
          const [all, next] = await Promise.all([p.role ? people : rpc('activity_people'), rpc('activity_feed', { p_user: id, p_before: rows.length ? rows[rows.length - 1].at : null, p_limit: PAGE })]);
          if (asked !== id || !dialog.open) return;
          people = all; p = people.find(x => x.id === id) || p; rows = rows.concat(next);
          const top = dialog.scrollTop;
          paint(list(rows, true), next.length === PAGE); dialog.scrollTop = top;
          dialog.querySelector('[data-act-older]')?.addEventListener('click', e => { e.target.disabled = true; load(); });
        } catch (e) { console.error(e); if (asked === id && dialog.open) paint('<p class="support-empty">تعذّر تحميل النشاط. جرّب مرة أخرى.</p>'); }
      };
      paint(SKEL);
      await load();
    }

    // آخر 4 نشاطات في الرئيسية
    async function home(el) {
      try {
        const rows = await rpc('activity_feed', { p_limit: 12 });
        if (!el?.isConnected || !rows.length) return;
        el.innerHTML = '<div class="sup-section"><div class="sup-section-head"><h3 class="sup-h">آخر النشاطات</h3><button type="button" class="btn btn-ghost btn-sm" data-area="activity">عرض الكل</button></div>' + list(merged(rows).slice(0, 4)) + '</div>';
      } catch (e) { console.warn('activity', e); }
    }
    // true = الزر تبع النشاطات واتنفذ
    function click(button, dialog, shell) {
      if (button.dataset.actPerson) { person(button.dataset.actPerson, dialog); return true; }
      if (button.dataset.actMode) {
        mode = button.dataset.actMode;
        for (const b of shell.querySelectorAll('[data-act-mode]')) b.setAttribute('aria-pressed', b === button);
        shell.querySelector('.act-bar [data-sup-q]').hidden = mode === 'feed';
        current.view?.render(); return true;
      }
      if (button.hasAttribute('data-act-more')) { button.disabled = true; fetchFeed(group(), true); return true; }
      return button.hasAttribute('data-act-older');
    }
    return { view, home, click };
  }
  window.AZM_SUPPORT_ACTIVITY = { create };
})();
