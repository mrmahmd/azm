/* الدعم الفني ← «التطبيق والتنبيهات»: مين ثبّت التطبيق وفعّل التنبيهات، ومين لسه، والترحيب والدعوة من نفس المكان */
(function () {
  'use strict';
  const TZ = 'Asia/Riyadh', SINCE = '2026-12-20'; // تسجيل فتح التطبيق بدأ من اليوم ده
  const dayFmt = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', timeZone: TZ });
  const key = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const ROLE = { coach: 'مدرب', super_admin: 'مشرف', support: 'دعم فني', parent: 'ولي أمر' };
  const STATES = { ready: 'فعّلوا التنبيهات', silent: 'ثبّتوا بدون تنبيهات', browser: 'من المتصفح', absent: 'لم يظهروا بعد' };
  const TITLE = '🎉 أهلًا بك في أكاديمية عزم';
  const BODY = {
    parents: 'أهلًا {الاسم}! التنبيهات شغالة عندك، وكل جديد عن التمارين والتقييمات هيوصلك هنا.',
    staff: 'أهلًا {الاسم}! التنبيهات شغالة عندك، وكل جديد يخص شغلك في الأكاديمية هيوصلك هنا.'
  };
  function day(iso) {
    const gap = Math.round((Date.parse(key.format(new Date())) - Date.parse(key.format(new Date(iso)))) / 864e5);
    return gap === 0 ? 'اليوم' : gap === 1 ? 'أمس' : dayFmt.format(new Date(iso));
  }
  const persons = n => n === 1 ? 'شخص واحد' : n === 2 ? 'شخصين' : n + (n <= 10 ? ' أشخاص' : ' شخصًا');
  const stateOf = p => p.push_since ? 'ready' : p.installed_at ? 'silent' : p.seen_at ? 'browser' : 'absent';

  function inviteText(p) {
    const staff = p.role !== 'parent', link = 'https://azm.sorog.net/' + (staff ? 'staff/' : 'portal/');
    const why = staff ? 'علشان يوصلك كل جديد يخص شغلك أول بأول' : 'علشان توصلك مواعيد التمارين والتقييمات وكل جديد أول بأول';
    const turnOn = 'افتح التطبيق، واضغط «فعّل التنبيهات»، ووافق على السماح بالإشعارات.';
    return 'السلام عليكم ' + first(p.name) + '،\nمعك الدعم الفني لأكاديمية عزم.\n' + (stateOf(p) === 'silent'
      ? 'شكرًا لتثبيت التطبيق 🌟 باقي خطوة واحدة ' + why + ':\n' + turnOn
      : 'ثبّت تطبيق الأكاديمية على جوالك ' + why + ':\n1) افتح الرابط وسجّل دخولك: ' + link +
        '\n2) آيفون: من سفاري اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية». أندرويد: من كروم اضغط «تثبيت».\n3) ' + turnOn) + '\nولو احتجت مساعدة أنا معك.';
  }

  function create({ sb, profile, current, showDialog, toast, chev, waLink, mobileOf }) {
    let group = 'parents', people = [], draft = null, body = null;
    async function rpc(name, args) { const { data, error } = await sb.rpc(name, args); if (error) throw error; return data; }
    const mine = g => people.filter(p => (p.role === 'parent') === (g === 'parents'));
    const canWelcome = p => p.push_since && !p.welcomed_at && p.id !== profile.id;
    const canRepeat = p => !p.welcome_shown && Date.now() - new Date(p.welcome_try || p.welcomed_at) > 10 * 6e4; // نفس مهلة السيرفر
    const filter = () => STATES[current.filter] ? current.filter : 'all';

    function follow(p) {
      const out = [];
      if (p.push_since) out.push('فعّل التنبيهات ' + day(p.push_since) + (p.installed_at ? '' : ' · من المتصفح'));
      else if (p.installed_at) out.push('آخر فتح للتطبيق ' + day(p.installed_at));
      else if (p.seen_at) out.push('آخر دخول من المتصفح ' + day(p.seen_at));
      if (p.welcomed_at) out.push('رحّبنا به ' + day(p.welcomed_at) + (p.welcome_shown ? ' · وصل جواله' : p.push_since ? ' · لم يتأكد وصوله للجوال' : '') + (p.welcome_seen ? ' · شاهد الرسالة' : ''));
      else if (!p.push_since && p.invited_at) out.push('آخر دعوة واتساب ' + day(p.invited_at) + (p.invites > 1 ? ' (عدد الدعوات: ' + p.invites + ')' : ''));
      return out.join('<br>');
    }
    function action(p) {
      if (p.id === profile.id) return '';
      if (p.push_since) return p.welcomed_at ? (canRepeat(p) ? '<button type="button" class="btn btn-ghost btn-sm" data-apps-again="' + esc(p.id) + '">أعد الإرسال</button>' : '<span class="apps-done">تم الترحيب ✓</span>') : '<button type="button" class="btn btn-gold btn-sm" data-apps-welcome="' + esc(p.id) + '">رحّب به</button>';
      const mobile = mobileOf(p);
      return mobile ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" data-apps-invite="' + esc(p.id) + '" href="' + esc(waLink(mobile, inviteText(p))) + '">' + (p.invited_at ? 'ذكّره' : 'ادعُه') + '</a>'
        : '<span class="apps-done">لا يوجد جوال</span>';
    }
    function row(p) {
      const more = follow(p);
      return '<li><span class="avatar">' + esc((p.name || '؟').charAt(0)) + '</span><div><b>' + esc(p.name || p.username) + (p.id === profile.id ? ' (أنت)' : '') + '</b><span>' +
        (p.role === 'parent' ? esc(p.kids || 'ولي أمر') : ROLE[p.role]) + '</span>' + (more ? '<small>' + more + '</small>' : '') + '</div>' + action(p) + '</li>';
    }
    function listHtml() {
      const q = current.q.trim().toLowerCase(), f = filter();
      const rows = mine(group).filter(p => (f === 'all' || stateOf(p) === f) && (!q || [p.name, p.username, p.phone, p.kids].some(v => String(v || '').toLowerCase().includes(q))));
      if (!rows.length) return '<p class="support-empty">لا توجد نتائج.</p>';
      return Object.keys(STATES).map(s => {
        const part = rows.filter(p => stateOf(p) === s);
        return part.length ? '<section class="apps-group"><h3 class="sup-h">' + STATES[s] + ' <span class="muted">(' + part.length + ')</span></h3><ul class="apps-list">' + part.map(row).join('') + '</ul></section>' : '';
      }).join('');
    }
    function paint() {
      if (!body?.isConnected) return;
      const list = mine(group), n = s => list.filter(p => stateOf(p) === s).length, ready = n('ready');
      const installed = list.filter(p => p.installed_at).length, fresh = list.filter(canWelcome).length;
      body.querySelector('.apps-top').innerHTML = '<div class="apps-sum"><p><b>' + ready + '</b> من ' + list.length + ' فعّلوا التنبيهات</p>' +
        '<div class="apps-bar" aria-hidden="true"><i style="width:' + (list.length ? Math.round(ready / list.length * 100) : 0) + '%"></i></div>' +
        '<p class="apps-sub">فتحوا من التطبيق المثبّت: ' + installed + '</p>' +
        (fresh ? '<button type="button" class="btn btn-gold btn-block" data-apps-welcome="new">رحّب بالجدد (' + fresh + ')</button>' : '') + '</div>';
      for (const b of body.querySelectorAll('[data-apps-group]')) b.setAttribute('aria-pressed', b.dataset.appsGroup === group);
      body.querySelector('.sup-chips').innerHTML = [['all', 'الكل', list.length]].concat(Object.keys(STATES).map(s => [s, STATES[s], n(s)])).map(([k, l, c]) =>
        '<button type="button" data-sup-filter="' + k + '" aria-pressed="' + (filter() === k) + '">' + l + ' <em>' + c + '</em></button>').join('');
      current.view?.render();
    }
    async function view(el) {
      const rows = await rpc('app_people');
      if (!el.isConnected) return;
      people = rows || []; body = el;
      el.innerHTML = '<div class="act-seg" role="group" aria-label="الحسابات">' + [['parents', 'المشتركون'], ['staff', 'الطاقم']].map(([k, l]) => '<button type="button" data-apps-group="' + k + '">' + l + '</button>').join('') + '</div>' +
        '<div class="apps-top"></div><div class="sup-toolbar apps-tools"><input type="search" data-sup-q maxlength="80" placeholder="الاسم أو اسم الابن أو الجوال" aria-label="بحث"><div class="sup-chips" role="group" aria-label="تصفية"></div></div><div class="sup-list"></div>' +
        '<p class="apps-note">تسجيل فتح التطبيق بدأ يوم ' + dayFmt.format(new Date(SINCE + 'T12:00:00Z')) + '، ومن ثبّته قبل ذلك يظهر هنا أول ما يفتحه. وحذف التطبيق لا نعرف به إلا عند فشل وصول تنبيه.</p>';
      el.querySelector('[data-sup-q]').value = current.q;
      current.view = { render: () => { const list = el.querySelector('.sup-list'); if (list) list.innerHTML = listHtml(); } };
      paint();
    }

    /* ---------- الترحيب: مراجعة ثم إرسال ---------- */
    function compose(ids, dialog) {
      const to = people.filter(p => ids.includes(p.id) && canWelcome(p));
      if (!to.length) return;
      draft = { ids: to.map(p => p.id), name: first(to[0].name), busy: false };
      const names = to.slice(0, 4).map(p => p.name).join('، ') + (to.length > 4 ? ' و' + persons(to.length - 4) + ' غيرهم' : ''), staff = group === 'staff';
      showDialog('رسالة الترحيب', '<div class="support-form apps-form"><p>إلى <b>' + esc(names) + '</b></p>' +
        '<label>العنوان<input data-apps-title maxlength="80" value="' + esc(TITLE) + '"></label><label>الرسالة<textarea data-apps-body maxlength="200" rows="4">' + esc(BODY[group]) + '</textarea></label>' +
        '<p class="muted">{الاسم} تتحوّل إلى الاسم الأول لكل شخص، ورسالة الترحيب تصل لكل شخص مرة واحدة. ومن كان فاتح التطبيق الآن تصله الرسالة مع تنبيه الجوال أول ما يخرج منه، أو بعد 5 دقائق.</p>' +
        '<div class="ntf-phone" aria-hidden="true"><div><img src="../assets/app/' + (staff ? 'staff' : 'portal') + '-192.png" alt=""><span><small>' + (staff ? 'عزم – الطاقم' : 'أكاديمية عزم') + ' · الآن</small><b></b><p></p></span></div></div>' +
        '<p class="form-error" role="alert"></p><button type="button" class="btn btn-gold btn-block" data-apps-send>أرسل إلى ' + persons(to.length) + '</button></div>');
      preview(dialog.querySelector('.apps-form'));
    }
    function preview(form) {
      form.querySelector('.ntf-phone b').textContent = form.querySelector('[data-apps-title]').value;
      form.querySelector('.ntf-phone p').textContent = form.querySelector('[data-apps-body]').value.replaceAll('{الاسم}', draft.name);
    }
    async function send(button, dialog) {
      const form = button.closest('.apps-form'), error = form.querySelector('[role="alert"]'), job = draft;
      const title = form.querySelector('[data-apps-title]').value.trim(), text = form.querySelector('[data-apps-body]').value.trim();
      if (!job || job.busy) return;
      error.textContent = title.length < 2 || text.length < 2 ? 'اكتب العنوان والرسالة.' : title.includes('{') ? 'اكتب {الاسم} داخل الرسالة، وليس في العنوان.' : '';
      if (error.textContent) return;
      const label = button.textContent; job.busy = button.disabled = true; button.textContent = 'جاري الإرسال…';
      try {
        const n = await rpc('app_welcome', { p_users: job.ids, p_title: title, p_body: text });
        if (dialog.open && form.isConnected) dialog.close();
        toast(n ? 'تم إرسال الترحيب إلى ' + persons(n) : 'لم يُرسل: رحّبنا بهم من قبل أو أوقفوا التنبيهات');
      } catch (e) {
        console.error(e); job.busy = button.disabled = false; button.textContent = label;
        error.textContent = 'تعذّر الإرسال. راجع الاتصال وحاول مرة أخرى، ولن تتكرر الرسالة لو كانت وصلت.';
        return;
      }
      reload();
    }
    async function again(button) {
      if (button.disabled) return;
      button.disabled = true;
      try { toast(await rpc('app_welcome_again', { p_user: button.dataset.appsAgain }) ? 'أُعيد إرسال الترحيب إلى جواله' : 'لم يُرسل: وصل من قبل أو أُرسل منذ قليل'); }
      catch (e) { console.error(e); button.disabled = false; toast('تعذّر الإرسال. راجع الاتصال وحاول مرة أخرى'); return; }
      reload();
    }
    function reload() { return rpc('app_people').then(rows => { people = rows || []; paint(); }, e => console.warn('apps', e)); }

    // كارت الرئيسية
    async function home(el) {
      try {
        const rows = await rpc('app_people');
        if (!el?.isConnected || !rows?.length) return;
        const ready = rows.filter(p => p.push_since).length, fresh = rows.filter(canWelcome).length;
        el.innerHTML = '<button type="button" class="apps-card" data-area="apps"><span><b>التطبيق والتنبيهات</b><small>' + ready + ' من ' + rows.length + ' فعّلوا التنبيهات' + (fresh ? ' · بانتظار الترحيب: ' + fresh : '') + '</small></span>' + chev + '</button>';
      } catch (e) { console.warn('apps', e); }
    }
    // true = الزر تبع القسم واتنفذ
    function click(button, dialog) {
      const d = button.dataset;
      if (d.appsGroup) { group = d.appsGroup; current.filter = ''; paint(); return true; }
      if (d.appsWelcome) { compose(d.appsWelcome === 'new' ? mine(group).map(p => p.id) : [d.appsWelcome], dialog); return true; }
      if (d.appsAgain) { again(button); return true; }
      if ('appsSend' in d) { send(button, dialog); return true; }
      return false;
    }
    function input(target) { const form = target.closest('.apps-form'); if (form && draft) preview(form); }
    // اللينك نفسه بيفتح واتساب، وهنا بنسجّل الدعوة بس
    function invited(id) { rpc('app_invited', { p_user: id }).then(reload, e => { console.warn('apps', e); toast('تعذّر تسجيل الدعوة'); }); }
    return { view, home, click, input, invited };
  }
  window.AZM_SUPPORT_APPS = { create };
})();
