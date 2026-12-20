/* لوحة ولي الأمر: الرئيسية، مواعيد التدريب، الاشتراك، الزي الرياضي، الحضور والتقارير، حسابي
   على الكمبيوتر قائمة جانبية، وعلى الجوال شريط أيقونات تحت الشاشة.
   الزي: ولي الأمر يشتري من سلة ويرجع يكتب رقم الطلب ومقاس كل ابن، والدعم الفني يأكد،
   وبعدها يظهر عند المدرب ويسلّمه في الملعب.
   شاشات الجوال (شكل التطبيق) في parent-app.js، وبتستخدم نفس البيانات والأحداث اللي هنا. */
(function () {
  'use strict';

  const SIZES = ['XXXS', 'XXS', 'XS', 'S', 'M'];
  const UNIFORM_PRICE = 99;
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const WEEK = [6, 0, 1, 2, 3, 4, 5]; // الأسبوع يبدأ السبت
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const METHOD = { salla: 'متجر سلة', cash: 'كاش', card: 'بطاقة' };
  const numFmt = new Intl.NumberFormat('ar-SA-u-nu-latn', { maximumFractionDigits: 2 });
  const money = n => numFmt.format(Number(n) || 0) + ' ريال';
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  // حصة واحدة، حصتين، 3 حصص، 11 حصة
  const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + few : n + ' ' + many;
  const sessionsText = n => plural(n, 'حصة واحدة', 'حصتين', 'حصص', 'حصة');
  const daysText = n => plural(n, 'يوم واحد', 'يومين', 'أيام', 'يوم');
  const JERSEY = '<path d="M8 3 3.5 5.5 2 10l3 1.2V21h14v-9.8L22 10l-1.5-4.5L16 3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>';
  const SECTIONS = [
    ['home', 'الرئيسية', 'الرئيسية', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['alerts', 'التنبيهات والرسائل', 'التنبيهات', '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'],
    ['schedule', 'مواعيد التدريب', 'المواعيد', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M12 13v3l2 1"/>'],
    ['subscription', 'الاشتراك', 'الاشتراك', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'],
    ['uniform', 'الزي الرياضي', 'الزي', JERSEY],
    ['progress', 'الحضور والتقارير', 'التقارير', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    ['account', 'حسابي', 'حسابي', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>']
  ];
  const U_STATE = {
    none: ['لسه ما اتطلبش', 'st-off'], pending: ['عند الدعم للمراجعة', 'st-warn'], rejected: ['محتاج تعديل', 'st-bad'],
    confirmed: ['مؤكد · جاهز للاستلام', 'st-ok'], delivered: ['تم الاستلام', 'st-ok']
  };

  const A = window.AZM_APP_UI;
  let live = null; // اللوحة المفتوحة: الرجوع بين شاشاتها ما يحمّلش البيانات من جديد

  function open(args) {
    if (live && live.shell.isConnected && live.id === args.profile.id && live.viewing === !!args.viewing) return live.show(args.section, args.kid);
    return create(args);
  }

  function create({ sb, profile, root, ui, section, kid, viewing, staffKids }) {
    const U = ui, esc = U.esc, C = window.AZM_CONFIG || {};
    const UNIFORM_URL = C.uniformUrl || 'https://salla.sa/sorog/الزي-الرياضي-أكاديمية-عزم/p281073959';
    const SUPPORT_WA = C.supportWhatsapp || '966552019074';
    const shopKey = 'azm-uniform-shop-' + profile.id;
    const valid = s => SECTIONS.some(x => x[0] === s) ? s : 'home';
    const st = { section: valid(section), kid: kid || null, d: null, day: null, pushed: false };
    let kidHtml = {}; // الحضور والتقارير المحمّلة لكل ابن، لحد التحديث الجاي
    const first = (profile.full_name || '').split(' ')[0];

    /* ---------- تواريخ ---------- */
    const today = () => U.iso(new Date());
    const toDate = s => { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return U.iso(d); };
    const dayDiff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
    const longDate = s => DAYS[toDate(s).getDay()] + ' ' + U.fmt(s);
    function countDays(a, b, days) {
      if (!days.length || a > b) return 0;
      let n = 0; const d = toDate(a), e = toDate(b);
      for (; d <= e && n < 2000; d.setDate(d.getDate() + 1)) if (days.includes(d.getDay())) n++;
      return n;
    }
    // أيام التجميد: الحصص اللي فيها مش بتتحسب، والنهاية اتمدّت بعددها
    const freezesOf = p => (p.subscriptions || []).flatMap(s => s.subscription_freezes || []);
    const frozenOn = (p, d) => freezesOf(p).find(f => f.start_date <= d && f.end_date >= d) || null;
    function frozenCount(p, a, b) { return freezesOf(p).reduce((n, f) => n + countDays(f.start_date > a ? f.start_date : a, f.end_date < b ? f.end_date : b, p.days), 0); }
    const kidDays = p => [...new Set(((p.groups && p.groups.group_slots) || []).map(s => s.weekday))];
    const firstName = p => p.full_name.split(' ')[0];

    /* ---------- البيانات ---------- */
    async function load() {
      const players = await sb.from('players').select('id, full_name, status, group_id, groups(name, group_slots(weekday, start_time, end_time)), subscriptions(id, plan, start_date, end_date, subscription_freezes(id, start_date, end_date, sessions))')
        .eq('parent_id', profile.id).neq('status', 'archived').order('created_at');
      if (players.error) throw players.error;
      const kids = players.data, ids = kids.map(p => p.id), subIds = kids.flatMap(p => (p.subscriptions || []).map(s => s.id));
      const gids = [...new Set(kids.map(p => p.group_id).filter(Boolean))];
      const [amounts, uniforms, reports, sessions, news, absences, notices] = await Promise.all([
        !subIds.length ? { data: [] } : viewing
          ? sb.from('payments').select('subscription_id, amount, payment_method').in('subscription_id', subIds)
          : sb.rpc('my_subscription_amounts'),
        sb.from('uniform_orders').select('id, player_id, order_no, size, status, amount, reject_reason, created_at, confirmed_at, delivered_at').eq('parent_id', profile.id).order('created_at', { ascending: false }),
        ids.length ? sb.from('player_evaluations').select('id, player_id, kind, month, published_at').in('player_id', ids).eq('status', 'published') : { data: [] },
        gids.length ? sb.from('sessions').select('id, group_id, date, start_time, is_cancelled').in('group_id', gids).gte('date', today()).lte('date', addDays(today(), 28)) : { data: [] },
        sb.from('announcements').select('id, title, body, group_id, created_at').order('created_at', { ascending: false }).limit(10),
        // الغياب في آخر 45 يوم: تنبيه لولي الأمر لحد ما يشوفه أو يبعت عذر
        ids.length ? sb.from('attendance').select('session_id, player_id, status, excuse, parent_seen_at, recorded_at, session:sessions(date, start_time, is_cancelled)').in('player_id', ids).eq('status', 'absent').gte('recorded_at', addDays(today(), -45)) : { data: [] },
        // تنبيهات الأكاديمية (نقل لمجموعة، تجميد الاشتراك) لحد ما ولي الأمر يشوفها
        ids.length ? sb.from('player_notices').select('id, player_id, kind, title, body, created_at').in('player_id', ids).is('seen_at', null).gte('created_at', addDays(today(), -30)).order('created_at', { ascending: false }) : { data: [] }
      ]);
      const amount = new Map();
      for (const a of amounts.error ? [] : amounts.data || []) {
        const prev = amount.get(a.subscription_id);
        amount.set(a.subscription_id, { amount: (prev ? prev.amount : 0) + Number(a.amount || 0), method: a.method || a.payment_method });
      }
      if (uniforms.error) console.error(uniforms.error);
      const uni = uniforms.error ? [] : uniforms.data;
      const t = today();
      for (const p of kids) {
        const subs = (p.subscriptions || []).slice().sort((a, b) => a.start_date.localeCompare(b.start_date));
        subs.forEach(s => { s.pay = amount.get(s.id) || null; });
        p.subs = subs;
        p.current = subs.filter(s => s.start_date <= t && s.end_date >= t).pop() || null;
        p.upcoming = subs.find(s => s.start_date > t) || null;
        p.sub = p.current || p.upcoming || subs[subs.length - 1] || null;
        p.days = kidDays(p);
        p.freeze = frozenOn(p, t) || freezesOf(p).filter(f => f.start_date > t).sort((a, b) => a.start_date.localeCompare(b.start_date))[0] || null;
        p.uniforms = uni.filter(u => u.player_id === p.id);
        // حالة الزي: آخر طلب شغّال (مسلَّم/مؤكد/مراجعة) وإلا آخر مرفوض
        const live = p.uniforms.find(u => u.status === 'delivered') || p.uniforms.find(u => u.status === 'confirmed') || p.uniforms.find(u => u.status === 'pending');
        p.uniform = live || p.uniforms.find(u => u.status === 'rejected') || null;
        p.uState = p.uniform ? p.uniform.status : 'none';
      }
      if (absences.error) console.error(absences.error);
      const abs = (absences.error ? [] : absences.data).filter(a => a.session && !a.session.is_cancelled)
        .sort((a, b) => (b.session.date + b.session.start_time).localeCompare(a.session.date + a.session.start_time));
      if (notices.error) console.error(notices.error);
      st.d = { kids, absences: abs, notices: notices.error ? [] : notices.data, reports: reports.error ? [] : reports.data, sessions: sessions.error ? [] : sessions.data,
        news: (news.error ? [] : news.data).filter(n => !n.group_id || gids.includes(n.group_id)) };
      st.at = Date.now(); kidHtml = {};
    }

    /* ---------- حالة الاشتراك ---------- */
    function subInfo(p) {
      const s = p.sub;
      if (p.status === 'pending' || !s) return { pending: true, badge: '<span class="st st-warn">بانتظار المدرب</span>' };
      const t = today(), left = dayDiff(t, s.end_date), started = s.start_date <= t;
      const total = countDays(s.start_date, s.end_date, p.days) - frozenCount(p, s.start_date, s.end_date);
      const doneTo = t < s.end_date ? addDays(t, -1) : s.end_date;
      const done = started ? countDays(s.start_date, doneTo, p.days) - frozenCount(p, s.start_date, doneTo) : 0;
      const remain = Math.max(0, total - done);
      const frozen = left >= 0 && frozenOn(p, t);
      const badge = left < 0 ? '<span class="st st-bad">منتهي</span>' : frozen ? '<span class="st st-info">متجمّد لحد ' + U.fmt(frozen.end_date) + '</span>' : !started ? '<span class="st st-info">يبدأ ' + U.fmt(s.start_date) + '</span>'
        : left <= 7 ? '<span class="st st-warn">' + (left ? 'باقي ' + daysText(left) : 'ينتهي النهارده') + '</span>' : '<span class="st st-ok">نشط</span>';
      return { s, left, started, total, done, remain, badge, expired: left < 0, soon: left >= 0 && left <= 7 && !p.upcoming };
    }
    function ring(value, total, label, color) {
      const r = 26, c = 2 * Math.PI * r, f = total ? Math.min(1, value / total) : 0;
      return '<div class="pp-ring" style="--c:' + (color || 'var(--gold)') + '"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" class="bg"/>' +
        '<circle cx="32" cy="32" r="' + r + '" class="fg" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg><div><b>' + value + '</b><span>' + label + '</span></div></div>';
    }
    // الحصص الجاية من مواعيد المجموعة، والملغاة من جدول الحصص
    function upcoming(p, limit) {
      const s = p.sub, out = [], slots = (p.groups && p.groups.group_slots) || [];
      if (!s || p.status !== 'active' || !slots.length) return out;
      const now = new Date(), t = today();
      let d = s.start_date > t ? s.start_date : t;
      for (let k = 0; k < 90 && out.length < limit && d <= s.end_date; k++, d = addDays(d, 1)) {
        if (frozenOn(p, d)) continue;
        const dow = toDate(d).getDay();
        slots.filter(x => x.weekday === dow).sort((a, b) => a.start_time.localeCompare(b.start_time)).forEach(x => {
          if (out.length >= limit) return;
          const hm = x.start_time.split(':');
          if (d === t && new Date(now.getFullYear(), now.getMonth(), now.getDate(), +hm[0], +hm[1]) <= now) return;
          const ses = st.d.sessions.find(z => z.group_id === p.group_id && z.date === d && z.start_time.slice(0, 5) === x.start_time.slice(0, 5));
          out.push({ date: d, slot: x, kid: p, cancelled: !!(ses && ses.is_cancelled) });
        });
      }
      return out;
    }
    function whenText(date) {
      const n = dayDiff(today(), date);
      return n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : longDate(date);
    }

    /* ---------- الهيكل ---------- */
    const shell = document.createElement('div');
    shell.className = 'shell parent-shell';
    root.replaceChildren(shell);
    function navHtml() {
      const need = st.d ? st.d.kids.filter(p => p.status === 'active' && (p.uState === 'none' || p.uState === 'rejected')).length : 0;
      const nAbs = st.d ? unseenAbsences().length : 0;
      return SECTIONS.map(([key, label, short, path]) => '<a href="#" data-pp-section="' + key + '"' + (st.section === key ? ' class="on" aria-current="page"' : '') + '>' + icon(path) +
        '<span><span class="pp-long">' + label + '</span><span class="pp-short">' + short + '</span>' + (key === 'alerts' && !viewing ? '<ntf-count></ntf-count>' : '') + (key === 'uniform' && need ? ' <em class="count">' + need + '</em>' : '') + (key === 'progress' && nAbs ? ' <em class="count bad">' + nAbs + '</em>' : '') + '</span></a>').join('');
    }
    function frame(body) {
      shell.innerHTML = '<aside class="side"><div class="side-head"><img src="' + U.LOGO + '" alt=""><div><b>أكاديمية عزم</b><span>لوحة ولي الأمر</span></div></div><nav aria-label="أقسام لوحة ولي الأمر">' + navHtml() + '</nav>' +
        '<div class="pp-side-foot"><a class="btn btn-wa btn-sm btn-block" href="https://wa.me/' + esc(C.academyWhatsapp || '') + '" target="_blank" rel="noopener">تواصل مع الأكاديمية</a></div></aside>' +
        '<main class="main pp-main"><div class="topbar"><div class="who"><img src="' + U.LOGO + '" alt="أكاديمية عزم"><div><h1>' + esc(profile.full_name || '') + (staffKids ? '' : '<span class="role-badge">ولي الأمر</span>') + '</h1><p class="num">' + esc(profile.username || '') + '</p></div></div>' +
        '<div class="prow-actions">' + (staffKids ? '<button class="btn btn-gold btn-sm" type="button" data-back-coach aria-label="رجوع للوحة المدرب">رجوع</button>' : '') + '<button class="btn btn-ghost btn-sm" type="button" data-pp-refresh>تحديث</button>' + (viewing || staffKids ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button>') + '</div></div>' +
        '<div class="pp-body" aria-live="polite">' + body + '</div></main>';
    }
    /* ---------- شكل التطبيق على الجوال ----------
       الشريطين ثابتين، والمحتوى بس هو اللي بيتغيّر. التحديث بيحصل والبيانات القديمة ظاهرة، ومكان التمرير محفوظ لكل شاشة. */
    const appRoot = document.createElement('div'), scrolls = {};
    appRoot.innerHTML = '<div class="pa-top"></div><main class="main pa-main" aria-live="polite"></main><div class="pa-bottom"></div>';
    let painted = null;
    A.pull({ shell: appRoot, refresh, blocked: () => !st.d || !!document.querySelector('#modal-root > *') });
    const screens = window.AZM_PARENT_APP({ st, U, C, esc, profile, viewing, staffKids, today, toDate, addDays, dayDiff, DAYS, AR_MONTHS, METHOD, money, sessionsText, daysText, firstName, subInfo, upcoming, alertsList, unseenAbsences, whenAgo, newReport, kidOf: id => kidOf(id) });
    function appChrome() { appRoot.children[1].innerHTML = screens.bar(); appRoot.lastChild.innerHTML = screens.tabs(); }
    function appError(e) { console.error(e); return '<div class="pa-empty"><b>تعذّر التحميل</b><p>' + esc(U.friendly(e)) + '</p><button class="btn btn-gold" type="button" data-pp-refresh>حاول مرة ثانية</button></div>'; }
    async function renderApp() {
      const main = appRoot.querySelector('.pa-main');
      shell.classList.add('app-shell'); history.scrollRestoration = 'manual';
      if (shell.firstChild !== appRoot) { shell.replaceChildren(appRoot); painted = null; }
      if (!st.d) { appChrome(); main.innerHTML = A.skeleton; painted = null; try { await load(); } catch (e) { main.innerHTML = appError(e); return; } if (!shell.isConnected) return; }
      const moved = painted !== st.section, y = moved ? scrolls[st.section] || 0 : window.scrollY;
      main.innerHTML = { home: screens.home, alerts: screens.alerts, schedule: screens.schedule, subscription: screens.subscription, uniform: viewUniform, progress: viewProgress, account: screens.account }[st.section]();
      appChrome();
      if (moved) { main.className = 'main pa-main v-' + st.section; void main.offsetWidth; main.classList.add(screens.parentOf[st.section] ? 'push' : 'enter'); }
      painted = st.section;
      if (st.section === 'progress') loadKid();
      window.scrollTo(0, y);
    }
    async function refresh() {
      if (!A.isApp() || !st.d) { st.d = null; return render(); }
      try { await load(); } catch (e) { console.error(e); U.toast(U.friendly(e)); return; }
      if (shell.isConnected) return render();
    }
    const media = window.matchMedia('(max-width: 850px)');
    const onMedia = () => { if (shell.isConnected) render(); else media.removeEventListener('change', onMedia); };
    media.addEventListener('change', onMedia);
    const onNotify = () => { if (!shell.isConnected) { window.removeEventListener('azm-ntf', onNotify); return; } if (A.isApp() && st.d && painted) appChrome(); };
    window.addEventListener('azm-ntf', onNotify);

    async function render() {
      if (A.isApp()) return renderApp();
      shell.classList.remove('app-shell'); painted = null;
      if (!st.d) { frame('<div class="loading pp-loading"><div><div class="spinner"></div>جاري التحميل…</div></div>'); try { await load(); } catch (e) { console.error(e); frame('<div class="pp-empty"><h2>تعذّر التحميل</h2><p class="muted">' + esc(U.friendly(e)) + '</p><button class="btn btn-gold" type="button" data-pp-refresh>حاول مرة ثانية</button></div>'); return; } }
      const views = { home: viewHome, alerts: viewAlerts, schedule: viewSchedule, subscription: viewSubscription, uniform: viewUniform, progress: viewProgress, account: viewAccount };
      frame(views[st.section]());
      if (st.section === 'progress') loadKid();
      if (st.section === 'account') bindAccount();
      window.scrollTo(0, 0);
    }
    function show(section, kidId) {
      if (painted) scrolls[painted] = window.scrollY;
      st.section = valid(section); st.kid = kidId || null; st.pushed = false;
      return render();
    }
    function go(section, kidId) {
      if (A.isApp() && section === st.section && !kidId) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } // الضغط على التبويب المفتوح يطلّع لأوله
      if (painted) { scrolls[painted] = window.scrollY; scrolls[section] = 0; }
      st.section = section; st.kid = kidId || null; st.pushed = true; closeAny();
      U.navPush({ kind: 'parent', section, kid: st.kid });
      render();
    }
    function closeAny() { U.closeModal(); }

    /* ---------- الرئيسية ---------- */
    function alertsList() {
      const out = [], kids = st.d.kids;
      kids.forEach(p => {
        const i = subInfo(p);
        if (p.status === 'pending') out.push(['info', 'المدرب بيحدد مجموعة ' + firstName(p), 'هيظهر لك موعد الحصص ومدة الاشتراك أول ما يخلص.', null]);
        else if (i.expired && !p.upcoming) out.push(['bad', 'اشتراك ' + firstName(p) + ' خلص', 'انتهى ' + U.fmt(i.s.end_date) + '. جدّد علشان ' + firstName(p) + ' يكمّل التدريب.', ['تفاصيل الاشتراك', 'subscription']]);
        else if (i.soon) out.push(['warn', 'اشتراك ' + firstName(p) + ' يخلص ' + (i.left === 0 ? 'النهارده' : 'بعد ' + daysText(i.left)), (i.remain ? 'باقي ' + sessionsText(i.remain) + '. ' : '') + 'جدّد بدري علشان ما يفوتش تمرين.', ['تفاصيل الاشتراك', 'subscription']]);
        if (p.status === 'active' && p.freeze && !i.expired) out.push(['info', p.freeze.start_date <= today() ? 'اشتراك ' + firstName(p) + ' متجمّد لحد ' + U.fmt(p.freeze.end_date) : 'اشتراك ' + firstName(p) + ' هيتجمّد من ' + U.fmt(p.freeze.start_date) + ' لحد ' + U.fmt(p.freeze.end_date),
          'التدريب بيرجع بعد التجميد، والحصص اللي فاتت اتضافت لآخر الاشتراك. النهاية الجديدة ' + U.fmt(i.s.end_date) + '.', ['تفاصيل الاشتراك', 'subscription']]);
        if (newReport(p)) out.push(['info', (lastEval(p).kind === 'initial' ? 'التقييم المبدئي' : 'التقييم الشهري') + ' لـ' + firstName(p) + ' جاهز', 'شوف مستواه ونقاط قوته وهدف الشهر الجاي.', ['شوف التقييم', 'progress', p.id]]);
        if (p.status === 'active') {
          if (p.uState === 'none') out.push(['gold', firstName(p) + ' لسه ماعندوش زي الأكاديمية', 'الزي الرسمي 99 ريال شامل الشراريب والشنطة.', ['اطلب الزي', 'uniform']]);
          if (p.uState === 'rejected') out.push(['bad', 'طلب زي ' + firstName(p) + ' محتاج تعديل', p.uniform.reject_reason || '', ['عدّل الطلب', 'uniform']]);
          if (p.uState === 'confirmed') out.push(['ok', 'زي ' + firstName(p) + ' اتأكد ✓', 'مقاس ' + p.uniform.size + '، وهيستلمه من المدرب في الملعب.', null]);
        }
      });
      const shop = shopPending();
      if (shop) out.unshift(['gold', 'رجعت من المتجر؟', 'اكتب رقم طلب الزي دلوقتي علشان الدعم الفني يأكده.', ['اكتب رقم الطلب', 'uniform-enter']]);
      return out;
    }
    function alertCards(list) {
      return list.map(([tone, title, text, act]) => '<article class="pp-alert pp-' + tone + '"><div><b>' + esc(title) + '</b>' + (text ? '<p>' + esc(text) + '</p>' : '') + '</div>' +
        (act ? '<button type="button" class="btn ' + (tone === 'gold' ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-pp-go="' + act[1] + '"' + (act[2] ? ' data-pp-kid="' + act[2] + '"' : '') + '>' + esc(act[0]) + '</button>' : '') + '</article>').join('');
    }
    // على الكمبيوتر. شكل الجوال في parent-app.js
    function viewAlerts() {
      const al = alertsList(), n = al.length + unseenAbsences().length + (st.d.notices || []).filter(x => kidOf(x.player_id)).length;
      const todo = n ? '<div class="pp-alerts">' + noticeCards() + absenceCards() + alertCards(al) + '</div>' : '<div class="pp-empty"><h2>كله تمام</h2><p class="muted">مفيش حاجة محتاجة منك دلوقتي.</p></div>';
      const news = st.d.news.length ? st.d.news.map(x => '<article class="pp-news" style="margin-bottom:10px"><b>' + esc(x.title) + '</b><p>' + esc(x.body) + '</p><span class="muted">' + U.fmt(x.created_at.slice(0, 10)) + '</span></article>').join('') : '<div class="pp-empty"><p class="muted">مفيش إعلانات دلوقتي.</p></div>';
      return window.AZM_NOTIFY ? window.AZM_NOTIFY.page({ before: [['todo', 'المهم', n, todo]], after: [['news', 'الإعلانات', 0, news]] }) : todo + news;
    }
    function viewHome() {
      const kids = st.d.kids;
      if (!kids.length) return '<div class="pp-empty"><h2>لا يوجد لاعبون بعد</h2><p class="muted">تواصل مع الأكاديمية لو فيه مشكلة.</p></div>';
      const next = kids.flatMap(p => upcoming(p, 3)).filter(x => !x.cancelled).sort((a, b) => (a.date + a.slot.start_time).localeCompare(b.date + b.slot.start_time))[0];
      const hour = new Date().getHours(), greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';
      const al = alertsList();
      const cards = kids.map(p => {
        const i = subInfo(p), g = p.groups;
        const nx = upcoming(p, 1)[0];
        const ringHtml = i.pending ? '' : ring(i.expired ? 0 : i.remain, i.total, 'حصة باقية', i.expired ? 'var(--red)' : i.soon ? 'var(--yellow)' : 'var(--green)');
        return '<article class="pp-kid"><div class="pp-kid-top"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + (newReport(p) ? ' <span class="st st-info">تقرير جديد</span>' : '') + '</h3><p class="muted">' + esc(g ? 'مجموعة ' + g.name : 'لسه بدون مجموعة') + '</p></div>' + i.badge + '</div>' +
          (i.pending ? '<p class="muted">المدرب بيحدد المجموعة ومدة الاشتراك، وتظهر هنا أول ما يخلص.</p>'
            : '<div class="pp-kid-body">' + ringHtml + '<dl><div><dt>الحصة الجاية</dt><dd class="gold">' + (nx ? esc(whenText(nx.date) + ' · ' + U.t12(nx.slot.start_time)) + (nx.cancelled ? ' <span class="st st-bad">ملغاة</span>' : '') : '—') + '</dd></div>' +
              '<div><dt>ينتهي الاشتراك</dt><dd>' + longDate(i.s.end_date) + '</dd></div><div><dt>الزي</dt><dd><span class="st ' + U_STATE[p.uState][1] + '">' + U_STATE[p.uState][0] + '</span></dd></div></dl></div>' +
              '<div class="prow-actions"><button type="button" class="btn btn-ghost btn-sm" data-pp-go="progress" data-pp-kid="' + p.id + '">الحضور والتقارير</button><button type="button" class="btn btn-ghost btn-sm" data-pp-go="subscription">الاشتراك</button></div>') + '</article>';
      }).join('');
      const latest = st.d.news[0];
      return (viewing ? '' : '<ntf-card></ntf-card>') + '<section class="pp-hero"><div><p class="muted">' + greet + '</p><h2>' + esc(first || 'أهلًا') + ' 👋</h2><p class="muted">' + longDate(today()) + ' ' + new Date().getFullYear() + '</p></div>' +
        (next ? '<div class="pp-next"><span>الحصة الجاية</span><b>' + esc(whenText(next.date)) + '</b><em>' + U.t12(next.slot.start_time) + ' · ' + esc(firstName(next.kid)) + '</em><a href="' + U.MAP_URL + '" target="_blank" rel="noopener">' + esc(U.VENUE) + ' · الخرائط ←</a></div>' : '') + '</section>' +
        (al.length || unseenAbsences().length || (st.d.notices || []).length ? '<section class="pp-sec"><h3 class="pp-h">محتاج انتباهك</h3><div class="pp-alerts">' + noticeCards() + absenceCards() + alertCards(al) + '</div></section>' : '') +
        '<section class="pp-sec"><h3 class="pp-h">أبنائي</h3><div class="pp-kids">' + cards + '</div></section>' +
        (latest ? '<section class="pp-sec"><h3 class="pp-h">آخر إعلان</h3><article class="pp-news"><b>' + esc(latest.title) + '</b><p>' + esc(latest.body) + '</p><span class="muted">' + U.fmt(latest.created_at.slice(0, 10)) + '</span></article></section>' : '');
    }
    /* ---------- الغياب: تنبيه لولي الأمر، والحضور بيتسجّل في السجل بس ---------- */
    const kidOf = id => st.d.kids.find(p => p.id === id);
    function noticeCards() {
      return (st.d.notices || []).filter(n => kidOf(n.player_id)).map(n => '<article class="pp-alert pp-info"><div><b>' + esc(n.title) + '</b><p>' + esc(n.body) + '</p></div>' +
        (viewing ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-pp-notice="' + n.id + '">تمام</button>') + '</article>').join('');
    }
    function unseenAbsences() { return (st.d.absences || []).filter(a => !a.parent_seen_at && !a.excuse && kidOf(a.player_id)); }
    function absenceCards() {
      return unseenAbsences().map(a => {
        const p = kidOf(a.player_id);
        return '<article class="pp-alert pp-bad pp-absence"><div><b>' + esc(firstName(p)) + ' غاب عن حصة ' + esc(whenAgo(a.session.date)) + '</b><p>' + esc(longDate(a.session.date)) + ' · ' + U.t12(a.session.start_time) + (p.groups ? ' · مجموعة ' + esc(p.groups.name) : '') + '</p></div>' +
          (viewing ? '' : '<div class="pp-absence-act"><button type="button" class="btn btn-gold btn-sm" data-pp-excuse="' + a.session_id + '|' + a.player_id + '">كان عنده عذر؟</button><button type="button" class="btn btn-ghost btn-sm" data-pp-seen="' + a.player_id + '">تمام، شفته</button></div>') + '</article>';
      }).join('');
    }
    function whenAgo(date) { const n = dayDiff(date, today()); return n === 0 ? 'النهارده' : n === 1 ? 'امبارح' : DAYS[toDate(date).getDay()]; }
    function excuseModal(sid, pid) {
      const p = kidOf(pid), a = (st.d.absences || []).find(x => x.session_id === sid && x.player_id === pid);
      if (!p || !a || viewing) return;
      const m = modal('<h3>عذر غياب ' + esc(firstName(p)) + '</h3><p class="muted">حصة ' + esc(longDate(a.session.date)) + ' · ' + U.t12(a.session.start_time) + '. العذر بيوصل للمدرب، ولو قبله الغياب يتسجّل «بعذر».</p>' +
        '<div class="pp-reasons">' + ['كان تعبان', 'سفر', 'ظرف عائلي', 'امتحانات'].map(x => '<button type="button" data-reason="' + x + '">' + x + '</button>').join('') + '</div>' +
        '<div class="field"><label for="pp-excuse">العذر</label><textarea id="pp-excuse" maxlength="300" rows="3" placeholder="اكتب العذر باختصار">' + esc(a.excuse || '') + '</textarea></div><p class="form-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-send>إرسال العذر للمدرب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const box = m.querySelector('#pp-excuse');
      m.querySelector('.pp-reasons').addEventListener('click', e => { const b = e.target.closest('[data-reason]'); if (!b) return; box.value = b.dataset.reason; box.focus(); });
      m.querySelector('[data-send]').addEventListener('click', async function () {
        const text = box.value.trim(), err = m.querySelector('.form-error'); err.textContent = '';
        if (text.length < 3) { err.textContent = 'اكتب العذر (3 أحرف على الأقل).'; box.focus(); return; }
        U.busy(this, true, 'جاري الإرسال…');
        const r = await sb.rpc('parent_absence_excuse', { p_session: sid, p_player: pid, p_text: text });
        U.busy(this, false);
        if (r.error) { console.error(r.error); err.textContent = /not absent/.test(r.error.message) ? 'المدرب عدّل الحضور، الغياب ده مبقاش موجود.' : U.friendly(r.error); return; }
        a.excuse = text; a.parent_seen_at = new Date().toISOString(); kidHtml = {};
        U.closeModal(); U.toast('العذر وصل للمدرب ✓'); render();
      });
    }
    async function markSeen(pid) {
      if (viewing || !(st.d.absences || []).some(a => a.player_id === pid && !a.parent_seen_at)) return;
      const r = await sb.rpc('parent_absence_seen', { p_player: pid });
      if (r.error) { console.error(r.error); return; }
      const t = new Date().toISOString();
      st.d.absences.forEach(a => { if (a.player_id === pid && !a.parent_seen_at) a.parent_seen_at = t; });
    }

    const lastEval = p => st.d.reports.filter(r => r.player_id === p.id).sort((a, b) => b.published_at.localeCompare(a.published_at))[0];
    function newReport(p) {
      const mine = lastEval(p);
      if (!mine) return false;
      try { return localStorage.getItem('azm-report-seen-' + p.id) !== mine.id; } catch (e) { return false; }
    }

    /* ---------- مواعيد التدريب ---------- */
    function viewSchedule() {
      const kids = st.d.kids.filter(p => p.status === 'active' && p.groups);
      if (!kids.length) return '<h2 class="page-title">مواعيد التدريب</h2><p class="empty">المواعيد هتظهر هنا أول ما المدرب يحدد مجموعة ابنك.</p>';
      const todayDow = new Date().getDay();
      const week = '<div class="pp-week" role="table" aria-label="جدول الأسبوع">' + WEEK.map(dow => {
        const items = kids.flatMap(p => ((p.groups.group_slots) || []).filter(s => s.weekday === dow).map(s => ({ p, s })));
        return '<div class="pp-day' + (items.length ? ' on' : '') + (dow === todayDow ? ' today' : '') + '" role="row"><b role="rowheader">' + DAYS[dow] + (dow === todayDow ? '<small>النهارده</small>' : '') + '</b>' +
          (items.length ? items.map(({ p, s }) => '<span role="cell"><i>' + U.t12(s.start_time) + ' – ' + U.t12(s.end_time) + '</i>' + (kids.length > 1 ? esc(firstName(p)) : esc('مجموعة ' + p.groups.name)) + '</span>').join('') : '<span class="rest" role="cell">راحة</span>') + '</div>';
      }).join('') + '</div>';
      const list = kids.flatMap(p => upcoming(p, 6)).sort((a, b) => (a.date + a.slot.start_time).localeCompare(b.date + b.slot.start_time)).slice(0, 8);
      return '<h2 class="page-title">مواعيد التدريب</h2>' +
        '<section class="pp-sec"><h3 class="pp-h">جدول الأسبوع</h3>' + week + '</section>' +
        '<section class="pp-sec"><h3 class="pp-h">الحصص الجاية</h3>' + (list.length ? '<ul class="pp-upcoming">' + list.map((x, i) =>
          '<li class="' + (x.cancelled ? 'off' : i === 0 ? 'first' : '') + '"><div class="pp-date"><b>' + toDate(x.date).getDate() + '</b><span>' + AR_MONTHS[toDate(x.date).getMonth()] + '</span></div>' +
          '<div><b>' + esc(whenText(x.date)) + '</b><p class="muted">' + U.t12(x.slot.start_time) + ' إلى ' + U.t12(x.slot.end_time) + ' · ' + esc(firstName(x.kid)) + ' · مجموعة ' + esc(x.kid.groups.name) + '</p></div>' +
          (x.cancelled ? '<span class="st st-bad">الحصة اتلغت</span>' : i === 0 ? '<span class="st st-ok">الجاية</span>' : '') + '</li>').join('') + '</ul>'
          : '<p class="empty">مفيش حصص جاية داخل مدة الاشتراك الحالي.</p>') + '</section>' +
        '<a class="venue-box" href="' + U.MAP_URL + '" target="_blank" rel="noopener"><span>مكان التدريب</span><b>' + esc(U.VENUE) + '</b><em>افتح الموقع في الخرائط ←</em></a>' +
        '<p class="muted pp-tip">احضر قبل الحصة بربع ساعة، ومعاك مية والزي الرياضي.</p>';
    }

    /* ---------- الاشتراك ---------- */
    function viewSubscription() {
      const kids = st.d.kids;
      const cards = kids.map(p => {
        const i = subInfo(p);
        if (i.pending) return '<article class="pp-sub"><header><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><h3>' + esc(p.full_name) + '</h3>' + i.badge + '</header><p class="muted">المدرب بيحدد مدة الاشتراك والمجموعة.</p></article>';
        const s = i.s, pct = i.total ? Math.round(i.done / i.total * 100) : 0;
        const past = p.subs.filter(x => x !== s && x !== p.upcoming);
        return '<article class="pp-sub"><header><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3><p class="muted">' + esc(p.groups ? 'مجموعة ' + p.groups.name : '') + '</p></div>' + i.badge + '</header>' +
          '<div class="pp-sub-grid"><div class="pp-amount"><span>قيمة الاشتراك</span><b>' + (s.pay ? money(s.pay.amount) : '—') + '</b><em>' + esc(U.durationLabel(s, p.groups && p.groups.group_slots)) + (s.pay && METHOD[s.pay.method] ? ' · ' + METHOD[s.pay.method] : '') + '</em></div>' +
          '<div class="pp-dates"><div><span>تاريخ البدء</span><b>' + longDate(s.start_date) + '</b><em>' + s.start_date.slice(0, 4) + '</em></div><i aria-hidden="true">←</i><div><span>تاريخ الانتهاء</span><b>' + longDate(s.end_date) + '</b><em>' + s.end_date.slice(0, 4) + '</em></div></div></div>' +
          (i.total ? '<div class="pp-progress"><div class="pp-progress-top"><span>' + (i.started ? 'خلص ' + i.done + ' من ' + i.total + ' حصة' : 'يبدأ بعد ' + dayDiff(today(), s.start_date) + ' يوم') + '</span><b>' + (i.expired ? 'منتهي' : 'باقي ' + i.remain + ' حصة') + '</b></div><div class="bar" style="--c:' + (i.expired ? 'var(--red)' : i.soon ? 'var(--yellow)' : 'var(--green)') + '"><i style="width:' + pct + '%"></i></div></div>' : '') +
          ((s.subscription_freezes || []).length ? '<div class="pp-renew"><span class="st st-info">تجميد</span> ' + s.subscription_freezes.map(f => 'من ' + U.fmt(f.start_date) + ' إلى ' + U.fmt(f.end_date) + ' (' + f.sessions + ' حصة اتضافت للآخر)').join('، ') + '</div>' : '') +
          (p.upcoming && p.upcoming !== s ? '<div class="pp-renew"><span class="st st-ok">التجديد جاهز</span> ' + esc(U.durationLabel(p.upcoming, p.groups && p.groups.group_slots)) + ' من ' + U.fmt(p.upcoming.start_date) + ' إلى ' + U.fmt(p.upcoming.end_date) + (p.upcoming.pay ? ' · ' + money(p.upcoming.pay.amount) : '') + '</div>' : '') +
          (i.expired || i.soon ? '<div class="pp-renew warn"><p>' + (i.expired ? 'الاشتراك انتهى.' : 'الاشتراك قرب يخلص.') + ' تقدر تجدّد من متجر سلة أو كاش مع المدرب في الملعب.</p><a class="btn btn-gold btn-sm" href="' + esc(C.sallaUrl || '#') + '" target="_blank" rel="noopener">جدّد من المتجر</a></div>' : '') +
          (past.length ? '<details class="pp-history"><summary>الاشتراكات السابقة (' + past.length + ')</summary><ul>' + past.reverse().map(x => '<li><span>' + U.fmt(x.start_date) + ' ← ' + U.fmt(x.end_date) + ' ' + x.end_date.slice(0, 4) + '</span><b>' + (x.pay ? money(x.pay.amount) : '—') + '</b></li>').join('') + '</ul></details>' : '') + '</article>';
      }).join('');
      return '<h2 class="page-title">الاشتراك</h2>' + (cards || '<p class="empty">لا يوجد لاعبون بعد.</p>');
    }

    /* ---------- الزي الرياضي ---------- */
    function shopPending() {
      if (viewing) return false;
      try { const t = +localStorage.getItem(shopKey); return t && Date.now() - t < 14 * 864e5 ? t : false; } catch (e) { return false; }
    }
    function setShop(on) { try { if (on) localStorage.setItem(shopKey, String(Date.now())); else localStorage.removeItem(shopKey); } catch (e) { /* التخزين مقفول */ } }
    const STEPS = [['pending', 'وصل الطلب'], ['review', 'مراجعة الدعم'], ['confirmed', 'تم التأكيد'], ['delivered', 'استلمه في الملعب']];
    function tracker(state) {
      const at = { pending: 1, rejected: 1, confirmed: 2, delivered: 4 }[state];
      return '<ol class="pp-track' + (state === 'rejected' ? ' bad' : '') + '">' + STEPS.map(([, label], i) =>
        '<li class="' + (i < at ? 'done' : i === at ? (state === 'rejected' ? 'stop' : 'now') : '') + '"><i>' + (i < at ? '✓' : state === 'rejected' && i === at ? '!' : i + 1) + '</i><span>' + (state === 'rejected' && i === at ? 'محتاج تعديل' : label) + '</span></li>').join('') + '</ol>';
    }
    function viewUniform() {
      const kids = st.d.kids.filter(p => p.status !== 'archived');
      const freshNeed = kids.filter(p => p.uState === 'none');
      const shop = shopPending();
      const hero = '<section class="pp-uni-hero"><div class="pp-uni-art" aria-hidden="true">' + icon(JERSEY) + '<span>AZM</span></div><div class="pp-uni-info"><p class="muted">من متجر الأكاديمية</p><h2>الزي الرسمي لأكاديمية عزم</h2>' +
        '<p class="pp-price"><b>' + UNIFORM_PRICE + '</b> ريال</p><ul class="pp-incl"><li>✓ طقم التدريب الكامل</li><li>✓ الشراريب</li><li>✓ شنطة الأكاديمية</li></ul>' +
        '<div class="pp-sizes-line">المقاسات: ' + SIZES.map(s => '<span>' + s + '</span>').join('') + '</div></div></section>';
      let ask = '';
      if (viewing) ask = '<p class="support-note pp-note">أنت تشاهد لوحة ولي الأمر. ولي الأمر هو اللي يكتب رقم طلب الزي، وتأكيده من قسم «الزي» في لوحة الدعم.</p>';
      else if (shop && freshNeed.length) {
        ask = '<section class="pp-ask back"><span class="pp-ask-ic">🛍️</span><h3>رجعت من المتجر؟</h3><p>اكتب رقم طلب الزي والمقاس دلوقتي علشان نأكده ونجهّزه لـ' + esc(freshNeed.map(firstName).join(' و')) + '.</p>' +
          '<div class="pp-ask-btns"><button type="button" class="btn btn-gold" data-pp-uni="enter">اكتب رقم الطلب</button><button type="button" class="btn btn-ghost" data-pp-uni="shop">أرجع للمتجر</button></div>' +
          '<button type="button" class="pp-link" data-pp-uni="cancel-shop">لسه ما اشتريتش</button></section>';
      } else if (freshNeed.length) {
        ask = '<section class="pp-ask"><span class="pp-ask-ic">' + icon(JERSEY) + '</span><h3>اشتريت زي الأكاديمية لـ' + esc(freshNeed.map(firstName).join(' و')) + '؟</h3><p>بعد ما تشتريه من المتجر اكتب رقم الطلب والمقاس هنا، والدعم الفني يأكده وابنك يستلمه من المدرب في الملعب.</p>' +
          '<div class="pp-ask-btns"><button type="button" class="btn btn-gold" data-pp-uni="yes">أيوه، اشتريته</button><button type="button" class="btn btn-ghost" data-pp-uni="no">لسه</button></div></section>';
      }
      const rows = kids.map(p => {
        const u = p.uniform, s = U_STATE[p.uState];
        return '<article class="pp-uni-kid"><header><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3>' +
          (u ? '<p class="muted">' + (u.order_no ? 'طلب <b class="num">' + esc(u.order_no) + '</b>' : 'اشتُري من الأكاديمية') + ' · مقاس <b>' + esc(u.size) + '</b></p>' : '<p class="muted">ما اتسجّلش طلب زي.</p>') + '</div><span class="st ' + s[1] + '">' + s[0] + '</span></header>' +
          (u ? tracker(u.status) : '') +
          (u && u.status === 'rejected' ? '<div class="reject-box"><span>سبب الرفض</span><p>' + esc(u.reject_reason || '') + '</p></div>' : '') +
          (u && u.status === 'confirmed' ? '<p class="pp-ok-note">✓ ' + (u.order_no ? 'الدعم الفني أكّد طلبك. ' : 'اتسجّل شراء الزي من الأكاديمية. ') + esc(firstName(p)) + ' هيستلم الزي من المدرب في الملعب.</p>' : '') +
          (u && u.status === 'delivered' ? '<p class="pp-ok-note">✓ استلم الزي ' + (u.delivered_at ? U.fmt(u.delivered_at.slice(0, 10)) : '') + '.</p>' : '') +
          (!viewing && u && (u.status === 'pending' || u.status === 'rejected') ? '<div class="prow-actions"><button type="button" class="btn ' + (u.status === 'rejected' ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-pp-uni="edit" data-id="' + u.id + '">تعديل رقم الطلب أو المقاس</button></div>' : '') +
          (!viewing && !u && p.status === 'active' ? '<div class="prow-actions"><button type="button" class="btn btn-ghost btn-sm" data-pp-uni="yes" data-kid="' + p.id + '">سجّل طلب الزي</button></div>' : '') + '</article>';
      }).join('');
      return '<h2 class="page-title">الزي الرياضي</h2>' + hero + ask +
        '<section class="pp-sec"><h3 class="pp-h">حالة الزي لكل ابن</h3><div class="pp-uni-list">' + (rows || '<p class="empty">لا يوجد لاعبون بعد.</p>') + '</div></section>' +
        (viewing ? '' : '<button type="button" class="pp-help" data-pp-uni="help"><span>🤔</span><div><b>اشتريت الزي بس مش عارف أوصل لرقم الطلب</b><em>هنوريك مكانه، أو كلّم الدعم الفني مباشرة</em></div><i>←</i></button>');
    }
    // «لسه»: تنبيه قبل التحويل للمتجر
    function shopModal() {
      const m = modal('<div class="pp-modal-ic">🛍️</div><h3>قبل ما تروح المتجر</h3><p class="muted">3 خطوات بسيطة علشان الزي يوصل لابنك:</p>' +
        '<ol class="pp-steps"><li><b>اشتري الزي</b><span>اختار المقاس المناسب وكمّل الدفع في متجر سلة.</span></li><li><b>احتفظ برقم الطلب</b><span>بيوصلك في رسالة SMS من سلة، وموجود في «طلباتي».</span></li><li class="must"><b>ارجع هنا ضروري</b><span>اكتب رقم الطلب والمقاس علشان الدعم الفني يأكده والمدرب يسلّمه.</span></li></ol>' +
        '<div class="actions"><a class="btn btn-gold btn-block" href="' + esc(UNIFORM_URL) + '" target="_blank" rel="noopener" data-pp-shop-go>تمام، افتح المتجر ←</a><button class="btn btn-ghost btn-block" type="button" data-close>بعدين</button></div>');
      m.querySelector('[data-pp-shop-go]').addEventListener('click', () => { setShop(true); setTimeout(() => { U.closeModal(); render(); }, 300); });
    }
    function helpModal() {
      const kidsNames = st.d.kids.map(p => p.full_name).join(' و');
      const phone = profile.phone || profile.username || '';
      const text = 'السلام عليكم،\nأنا ' + (profile.full_name || '') + ' ولي أمر ' + kidsNames + ' في أكاديمية عزم، وجوالي ' + phone + '.\nاشتريت الزي الرياضي من متجر سلة لكن مش لاقي رقم الطلب. ممكن تساعدوني؟';
      modal('<div class="pp-modal-ic">🔎</div><h3>فين ألاقي رقم الطلب؟</h3><p class="muted">رقم طلب سلة أرقام بس (زي 123456789)، وتلاقيه في واحد من دول:</p>' +
        '<ul class="pp-where"><li><b>رسالة SMS</b><span>من سلة بعد الدفع مباشرة، فيها «رقم الطلب».</span></li><li><b>البريد الإلكتروني</b><span>رسالة تأكيد الطلب من متجر سرج.</span></li><li><b>المتجر ← حسابي ← طلباتي</b><span>ادخل المتجر بنفس الجوال اللي اشتريت بيه.</span></li></ul>' +
        '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="https://wa.me/' + esc(SUPPORT_WA) + '?text=' + encodeURIComponent(text) + '">ما لقيتوش؟ كلّم الدعم الفني واتساب</a><button class="btn btn-ghost btn-block" type="button" data-close>تمام</button></div>');
    }
    // «أيوه»: رقم الطلب ← المقاس لكل ابن ← مراجعة وإرسال
    function enterModal(onlyKid) {
      const cand = st.d.kids.filter(p => p.status !== 'archived' && (p.uState === 'none' || p.uState === 'rejected'));
      const kids = onlyKid ? cand.filter(p => p.id === onlyKid) : cand.filter(p => p.uState === 'none').length ? cand.filter(p => p.uState === 'none') : cand;
      if (!kids.length) { U.toast('كل أبنائك عندهم طلب زي'); return; }
      const w = { step: 1, order: '', picks: {} };
      kids.forEach(p => { w.picks[p.id] = { on: true, size: '' }; });
      const m = U.modal('<div class="pp-wizard"></div>');
      m.querySelector('.modal-box').classList.add('pp-wide');
      const box = m.querySelector('.pp-wizard');
      const dots = () => '<div class="pp-dots" aria-hidden="true">' + [1, 2, 3].map(n => '<i class="' + (n <= w.step ? 'on' : '') + '"></i>').join('') + '</div>';
      function draw() {
        if (w.step === 1) {
          box.innerHTML = dots() + '<h3>رقم طلب الزي</h3><p class="muted">اكتب رقم الطلب اللي وصلك من سلة بعد الشراء.</p>' +
            '<div class="field"><label for="pu-order">رقم الطلب</label><div class="pp-order-in"><input id="pu-order" inputmode="numeric" autocomplete="off" dir="ltr" maxlength="24" placeholder="مثال: 123456789" value="' + esc(w.order) + '"><button type="button" class="btn btn-ghost btn-sm" data-pu-paste>لصق</button></div><span class="hint">أرقام بس، من غير # أو مسافات.</span></div>' +
            '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-pu-next>التالي: المقاس</button><button class="btn btn-ghost btn-block" type="button" data-pu-help>مش لاقي رقم الطلب</button></div>';
          const inp = box.querySelector('#pu-order'); inp.focus();
          inp.addEventListener('input', () => { w.order = clean(inp.value); });
        } else if (w.step === 2) {
          box.innerHTML = dots() + '<h3>اختار المقاس</h3><p class="muted">' + (kids.length > 1 ? 'حدد الأبناء اللي اشتريت لهم بنفس الطلب، ومقاس كل واحد.' : 'المقاس اللي اشتريته لـ' + esc(firstName(kids[0])) + '.') + '</p>' +
            kids.map(p => '<fieldset class="pp-size-set' + (w.picks[p.id].on ? '' : ' off') + '"><legend>' + (kids.length > 1 ? '<label><input type="checkbox" data-pu-on="' + p.id + '"' + (w.picks[p.id].on ? ' checked' : '') + '> ' + esc(p.full_name) + '</label>' : esc(p.full_name)) + '</legend>' +
              '<div class="pp-sizes" role="radiogroup">' + SIZES.map(s => '<label class="pp-size"><input type="radio" name="sz-' + p.id + '" value="' + s + '"' + (w.picks[p.id].size === s ? ' checked' : '') + (w.picks[p.id].on ? '' : ' disabled') + '><span>' + s + '</span></label>').join('') + '</div></fieldset>').join('') +
            '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-pu-next>مراجعة الطلب</button><button class="btn btn-ghost btn-block" type="button" data-pu-back>رجوع</button></div>';
        } else if (w.step === 3) {
          const chosen = kids.filter(p => w.picks[p.id].on);
          box.innerHTML = dots() + '<h3>راجع قبل الإرسال</h3><div class="pp-review"><div><span>رقم الطلب</span><b class="num">' + esc(w.order) + '</b></div>' +
            chosen.map(p => '<div><span>' + esc(p.full_name) + '</span><b>مقاس ' + esc(w.picks[p.id].size) + '</b></div>').join('') + '</div>' +
            '<p class="muted">بعد الإرسال الدعم الفني بيراجع الطلب ويأكده، ويوصلك تأكيد بالواتساب.</p>' +
            '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-pu-send>إرسال للتأكيد</button><button class="btn btn-ghost btn-block" type="button" data-pu-back>تعديل</button></div>';
        } else {
          box.innerHTML = '<div class="pp-done"><div class="pp-check">✓</div><h3>وصل طلبك!</h3><p class="muted">الدعم الفني هيراجع رقم الطلب <b class="num">' + esc(w.order) + '</b> ويأكده، وتقدر تتابع حالته من هنا.</p><button class="btn btn-gold btn-block" type="button" data-close>تمام</button></div>';
        }
      }
      const err = t => { const e = box.querySelector('.form-error'); if (e) e.textContent = t || ''; };
      box.addEventListener('change', e => {
        const on = e.target.closest('[data-pu-on]');
        if (on) { w.picks[on.dataset.puOn].on = on.checked; draw(); return; }
        if (e.target.type === 'radio') w.picks[e.target.name.slice(3)].size = e.target.value;
      });
      box.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-pu-help')) { helpModal(); return; }
        if (b.hasAttribute('data-pu-paste')) {
          const inp = box.querySelector('#pu-order');
          try { const t = await navigator.clipboard.readText(); inp.value = w.order = clean(t); } catch (x) { U.toast('اضغط مطوّلًا على الخانة واختر لصق'); }
          inp.focus(); return;
        }
        if (b.hasAttribute('data-pu-back')) { w.step--; draw(); return; }
        if (b.hasAttribute('data-pu-next')) {
          if (w.step === 1) {
            w.order = clean(box.querySelector('#pu-order').value);
            if (!/^\d{3,20}$/.test(w.order)) { err('اكتب رقم الطلب زي ما وصلك من سلة (أرقام بس).'); return; }
            const dup = st.d.kids.some(p => p.uniforms.some(u => u.order_no === w.order && u.status !== 'rejected' && kids.indexOf(p) < 0));
            if (dup) { err('رقم الطلب ده مسجّل قبل كده لابن تاني عندك.'); return; }
          } else {
            const chosen = kids.filter(p => w.picks[p.id].on);
            if (!chosen.length) { err('حدد ابن واحد على الأقل.'); return; }
            const miss = chosen.find(p => !w.picks[p.id].size);
            if (miss) { err('اختار مقاس ' + firstName(miss) + '.'); return; }
          }
          w.step++; draw(); return;
        }
        if (b.hasAttribute('data-pu-send')) {
          const items = kids.filter(p => w.picks[p.id].on).map(p => ({ player: p.id, size: w.picks[p.id].size }));
          U.busy(b, true, 'جاري الإرسال…');
          const r = await sb.rpc('uniform_submit', { p_order: w.order, p_items: items });
          if (r.error || r.data !== 'ok') { U.busy(b, false); err(r.error ? U.friendly(r.error) : (UNI_MSG[r.data] || 'تعذّر الإرسال.')); return; }
          setShop(false); w.step = 4; draw();
          refresh();
        }
      });
      draw();
    }
    function editModal(id) {
      const u = st.d.kids.flatMap(p => p.uniforms).find(x => x.id === id); if (!u) return;
      const p = st.d.kids.find(k => k.id === u.player_id);
      const m = U.modal('<h3>تعديل طلب زي ' + esc(firstName(p)) + '</h3>' + (u.reject_reason ? '<div class="reject-box"><span>سبب الرفض</span><p>' + esc(u.reject_reason) + '</p></div>' : '') +
        '<div class="field" style="margin-top:12px"><label for="pe-order">رقم الطلب</label><input id="pe-order" inputmode="numeric" dir="ltr" maxlength="24" value="' + esc(u.order_no) + '"></div>' +
        '<div class="field"><label>المقاس</label><div class="pp-sizes" role="radiogroup">' + SIZES.map(s => '<label class="pp-size"><input type="radio" name="pe-size" value="' + s + '"' + (u.size === s ? ' checked' : '') + '><span>' + s + '</span></label>').join('') + '</div></div>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-pe-save>إرسال للمراجعة</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('[data-pe-save]').addEventListener('click', async function () {
        const order = clean(m.querySelector('#pe-order').value), size = (m.querySelector('[name="pe-size"]:checked') || {}).value, e = m.querySelector('.form-error');
        if (!/^\d{3,20}$/.test(order)) { e.textContent = 'اكتب رقم الطلب صحيح (أرقام بس).'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const r = await sb.rpc('uniform_update', { p_id: u.id, p_order: order, p_size: size });
        if (r.error || r.data !== 'ok') { U.busy(this, false); e.textContent = r.error ? U.friendly(r.error) : (UNI_MSG[r.data] || 'تعذّر الحفظ.'); return; }
        U.closeModal(); U.toast('اتبعت الطلب للمراجعة'); refresh();
      });
    }
    const UNI_MSG = {
      invalid_order: 'اكتب رقم الطلب زي ما وصلك من سلة (أرقام بس).',
      invalid_size: 'اختار المقاس.', invalid_items: 'حدد ابن واحد على الأقل.',
      order_used: 'رقم الطلب ده مسجّل باسم ولي أمر تاني. اتأكد من الرقم أو كلّم الدعم الفني.',
      duplicate: 'الطلب ده متسجّل ومتأكد قبل كده لنفس الابن.'
    };
    function clean(v) { return U.toDigits(v).replace(/\D/g, ''); }

    /* ---------- الحضور والتقارير ---------- */
    function viewProgress() {
      const kids = st.d.kids.filter(p => p.status === 'active');
      if (!kids.length) return '<h2 class="page-title">الحضور والتقارير</h2><p class="empty">الحضور والتقارير هتظهر هنا بعد بداية الاشتراك.</p>';
      if (!st.kid || !kids.some(p => p.id === st.kid)) st.kid = kids[0].id;
      return '<h2 class="page-title">الحضور والتقارير</h2>' +
        (kids.length > 1 ? '<div class="chips pp-kid-tabs" role="tablist">' + kids.map(p => '<button type="button" role="tab" aria-selected="' + (p.id === st.kid) + '" data-pp-kidtab="' + p.id + '"' + (p.id === st.kid ? ' class="on"' : '') + '>' + esc(firstName(p)) + (newReport(p) ? ' •' : '') + '</button>').join('') + '</div>' : '') +
        '<div class="pp-kid-detail">' + kidLoading() + '</div>';
    }
    const kidLoading = () => A.isApp() ? A.skeleton : '<div class="loading"><div><div class="spinner"></div>جاري التحميل…</div></div>';
    async function loadKid() {
      const box = shell.querySelector('.pp-kid-detail'); if (!box) return;
      const id = st.kid;
      if (kidHtml[id]) box.innerHTML = kidHtml[id];
      markSeen(id).then(() => { if (A.isApp()) { if (st.section === 'progress') appChrome(); return; } const nav = shell.querySelector('[data-pp-section="progress"] .count.bad'); if (nav && !unseenAbsences().length) nav.remove(); else if (nav) nav.textContent = unseenAbsences().length; });
      try {
        const html = kidHtml[id] || (kidHtml[id] = await U.kidSections(id, !viewing));
        if (st.kid === id && box.isConnected) { box.innerHTML = html; shell.querySelectorAll('[data-pp-kidtab]').forEach(b => { if (b.dataset.ppKidtab === id) b.textContent = b.textContent.replace(' •', ''); }); }
      } catch (e) { console.error(e); box.innerHTML = '<p class="form-error">تعذّر تحميل الحضور والتقارير.</p>'; }
    }

    /* ---------- حسابي ---------- */
    function viewAccount() {
      const kids = st.d.kids;
      return '<h2 class="page-title">حسابي</h2><section class="pp-account"><div class="pp-acc-head"><span class="avatar big">' + esc((profile.full_name || '؟').charAt(0)) + '</span><div><h3>' + esc(profile.full_name || '') + '</h3><span class="st st-ok">حساب مفعّل</span></div></div>' +
        '<dl class="pp-acc-dl"><div><dt>رقم الجوال (اسم الدخول)</dt><dd class="num" dir="ltr">' + esc(profile.phone || profile.username || '') + '</dd></div>' +
        '<div><dt>الأبناء</dt><dd>' + (kids.map(p => esc(p.full_name)).join('، ') || '—') + '</dd></div>' +
        '<div><dt>عضو من</dt><dd>' + (profile.created_at ? U.fmt(profile.created_at.slice(0, 10)) + ' ' + profile.created_at.slice(0, 4) : '—') + '</dd></div></dl></section>' +
        (viewing ? '<p class="support-note pp-note">تغيير كلمة المرور من صاحب الحساب بس. لو نسيها، أصدر له رابط استعادة من «أولياء الأمور».</p>'
          : '<section class="pp-account"><h3 class="pp-h">تغيير كلمة المرور</h3><form id="pp-pass" class="pp-pass" autocomplete="off">' +
            '<div class="field"><label for="pp-p1">كلمة المرور الجديدة</label><input id="pp-p1" type="password" autocomplete="new-password" minlength="8" required></div>' +
            '<div class="field"><label for="pp-p2">أكّد كلمة المرور</label><input id="pp-p2" type="password" autocomplete="new-password" minlength="8" required></div>' +
            '<p class="hint muted">8 أحرف على الأقل، فيها حرف ورقم.</p><p class="form-error" role="alert"></p><button class="btn btn-gold">حفظ كلمة المرور</button></form></section>') +
        '<section class="pp-account pp-acc-links"><a class="btn btn-wa btn-block" href="https://wa.me/' + esc(C.academyWhatsapp || '') + '" target="_blank" rel="noopener">تواصل مع الأكاديمية</a>' +
        (viewing || staffKids ? '' : '<button class="btn btn-gold btn-block" type="button" data-pwa-install data-pwa-install-link>ثبّت التطبيق على جوالك</button>') +
        (viewing ? '' : '<button class="btn btn-ghost btn-block" type="button" data-logout>تسجيل الخروج</button>') + '</section>';
    }
    function passModal() {
      if (viewing) return;
      const m = modal('<h3>تغيير كلمة المرور</h3><p class="muted">8 أحرف على الأقل، فيها حرف ورقم.</p><form id="pp-pass" class="pa-form" autocomplete="off">' +
        '<div class="field"><label for="pp-p1">كلمة المرور الجديدة</label><input id="pp-p1" type="password" dir="ltr" autocomplete="new-password"></div>' +
        '<div class="field"><label for="pp-p2">أكّد كلمة المرور</label><input id="pp-p2" type="password" dir="ltr" autocomplete="new-password"></div>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block">حفظ كلمة المرور</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div></form>');
      bindAccount(m);
    }
    function bindAccount(host = shell) {
      const f = host.querySelector('#pp-pass'); if (!f) return;
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const a = f.querySelector('#pp-p1').value, b = f.querySelector('#pp-p2').value, err = f.querySelector('.form-error'), btn = f.querySelector('button');
        err.textContent = '';
        if (a.length < 8 || !/[a-zA-Z؀-ۿ]/.test(a) || !/\d/.test(a)) { err.textContent = 'كلمة المرور لازم 8 أحرف على الأقل وفيها حرف ورقم.'; return; }
        if (a !== b) { err.textContent = 'كلمتا المرور مش متطابقتين.'; return; }
        U.busy(btn, true, 'جاري الحفظ…');
        const r = await sb.auth.updateUser({ password: a });
        U.busy(btn, false);
        if (r.error) { err.textContent = U.friendly(r.error); return; }
        f.reset(); if (host !== shell) U.closeModal(); U.toast('اتغيّرت كلمة المرور ✓');
      });
    }

    /* ---------- النوافذ السفلية في التطبيق: تتقفل بالسحب لو ما فيهاش كتابة ---------- */
    function modal(html) {
      const m = U.modal(html), box = m.querySelector('.modal-box');
      if (A.isApp() && !box.querySelector('input, textarea, .pp-wizard')) {
        box.insertAdjacentHTML('afterbegin', '<i class="pa-grip" aria-hidden="true"></i>');
        box.close = U.closeModal;
        A.sheet({ dialog: box, blocked: () => box.scrollTop > 0, handle: '.modal-box' });
      }
      return m;
    }
    function noticeModal(id) {
      const n = st.d.notices.find(q => q.id === id); if (!n) return;
      const m = modal('<h3>' + esc(n.title) + '</h3><p class="pa-body">' + esc(n.body) + '</p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>تمام، شفته</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', async function () { U.busy(this, true, 'لحظة…'); await noticeSeen(id); U.closeModal(); render(); });
    }
    function absenceModal(sid, pid) {
      const p = kidOf(pid), a = (st.d.absences || []).find(q => q.session_id === sid && q.player_id === pid); if (!p || !a) return;
      const m = modal('<h3>' + esc(firstName(p)) + ' غاب عن حصة ' + esc(whenAgo(a.session.date)) + '</h3><p class="pa-body">' + esc(longDate(a.session.date)) + ' · ' + U.t12(a.session.start_time) + (p.groups ? ' · مجموعة ' + esc(p.groups.name) : '') + '. لو كان عنده عذر ابعته للمدرب، ولو قبله الغياب يتسجّل «بعذر».</p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-why>كان عنده عذر</button><button class="btn btn-ghost btn-block" type="button" data-ok>تمام، شفته</button></div>');
      m.querySelector('[data-why]').addEventListener('click', () => excuseModal(sid, pid));
      m.querySelector('[data-ok]').addEventListener('click', async function () { U.busy(this, true, 'لحظة…'); await markSeen(pid); U.closeModal(); render(); });
    }
    async function noticeSeen(id) {
      const r = await sb.rpc('parent_notice_seen', { p_id: id });
      if (r.error) console.error(r.error);
      st.d.notices = st.d.notices.filter(n => n.id !== id);
    }

    /* ---------- الأحداث ---------- */
    shell.addEventListener('click', e => {
      const t = e.target.closest('[data-pp-section], [data-pp-go], [data-pp-refresh], [data-pp-uni], [data-pp-kidtab], [data-pp-excuse], [data-pp-seen], [data-pp-notice], [data-pa-back], [data-pa-day], [data-pa-notice], [data-pa-absence], [data-pa-pass]');
      if (!t) return;
      if (t.dataset.paBack) { if (st.pushed) history.back(); else go(t.dataset.paBack); return; }
      if ('paDay' in t.dataset) {
        const strip = shell.querySelector('.pa-days'), x = strip && strip.scrollLeft;
        st.day = st.day === t.dataset.paDay ? null : t.dataset.paDay || null; render();
        if (strip) shell.querySelector('.pa-days').scrollLeft = x;
        return;
      }
      if (t.dataset.paNotice) { noticeModal(Number(t.dataset.paNotice)); return; }
      if (t.dataset.paAbsence) { absenceModal(...t.dataset.paAbsence.split('|')); return; }
      if (t.hasAttribute('data-pa-pass')) { passModal(); return; }
      if (t.dataset.ppSection) { e.preventDefault(); go(t.dataset.ppSection); return; }
      if (t.dataset.ppGo) {
        if (t.dataset.ppGo === 'uniform-enter') { go('uniform'); enterModal(); return; }
        go(t.dataset.ppGo, t.dataset.ppKid); return;
      }
      if (t.hasAttribute('data-pp-refresh')) { refresh(); return; }
      if (t.dataset.ppExcuse) { const [sid, pid] = t.dataset.ppExcuse.split('|'); excuseModal(sid, pid); return; }
      if (t.dataset.ppNotice) {
        const id = Number(t.dataset.ppNotice);
        U.busy(t, true, '…');
        noticeSeen(id).then(render);
        return;
      }
      if (t.dataset.ppSeen) { U.busy(t, true, '…'); markSeen(t.dataset.ppSeen).then(render); return; }
      if (t.dataset.ppKidtab) {
        st.kid = t.dataset.ppKidtab; U.navPush({ kind: 'parent', section: 'progress', kid: st.kid });
        shell.querySelectorAll('[data-pp-kidtab]').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
        shell.querySelector('.pp-kid-detail').innerHTML = kidLoading();
        loadKid(); return;
      }
      const a = t.dataset.ppUni;
      if (a === 'no' || a === 'shop') shopModal();
      else if (a === 'yes') enterModal(t.dataset.kid);
      else if (a === 'enter') enterModal();
      else if (a === 'help') helpModal();
      else if (a === 'edit') editModal(t.dataset.id);
      else if (a === 'cancel-shop') { setShop(false); render(); }
    });
    // لما يرجع من تبويب المتجر نعرض له خطوة رقم الطلب على طول
    const onBack = () => { if (!shell.isConnected) { document.removeEventListener('visibilitychange', onBack); return; } if (document.visibilityState === 'visible' && shopPending() && st.d && !document.querySelector('#modal-root .modal')) render();
      // التطبيق ممكن يفضل مفتوح أيام: لما يرجع له بعد 5 دقايق نجيب الجديد من غير ما نفضّي الشاشة
      if (A.isApp() && document.visibilityState === 'visible' && st.d && Date.now() - st.at > 5 * 60e3 && !document.querySelector('#modal-root .modal')) { st.at = Date.now(); refresh(); } };
    document.addEventListener('visibilitychange', onBack);

    live = { id: profile.id, viewing: !!viewing, shell, show };
    return render();
  }

  window.AZM_PARENT = { open, SIZES };
})();
