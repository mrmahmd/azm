/* لوحة المدرب: الرئيسية، التنبيهات، المشتركين الجدد (الطلبات)، المشتركين، مدفوعاتي
   المدرب يضيف الطلب بالمدة والمبلغ لكل ابن، وولي الأمر يكتب أسماء الأبناء وقت التسجيل،
   وبعد تفعيل الدعم الفني المدرب يختار المجموعة فيبدأ الاشتراك. */
(function () {
  'use strict';

  const MONTHS_LABEL = { 1: 'شهر', 2: 'شهرين', 6: '6 شهور', 12: 'سنة' };
  const METHOD = { salla: 'سلة', cash: 'كاش', card: 'بطاقة' };
  const SECTIONS = [
    ['home', 'الرئيسية', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['alerts', 'التنبيهات', '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'],
    ['new', 'المشتركين الجدد', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M18 8v6M15 11h6"/>'],
    ['players', 'المشتركين', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.6.1 4.6 1.8 5.3 4.5"/>'],
    ['attendance', 'الحضور', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8.5 14.5l2.5 2.5 4.5-5"/>'],
    ['reports', 'التقارير الشهرية', '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'],
    ['news', 'الإعلانات', '<path d="M3 11v3a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>'],
    ['uniforms', 'الزي', '<path d="M8 3 3.5 5.5 2 10l3 1.2V21h14v-9.8L22 10l-1.5-4.5L16 3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>'],
    ['payments', 'مدفوعاتي', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>']
  ];
  const SCORES = [['ball', 'التحكم بالكرة'], ['pass', 'التمرير'], ['shot', 'التسديد'], ['fitness', 'اللياقة'], ['discipline', 'الانضباط']];
  const ATT = { present: ['حاضر', 'ok'], absent: ['غايب', 'bad'], excused: ['بعذر', 'warn'] };
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const numFmt = new Intl.NumberFormat('ar-SA-u-nu-latn', { maximumFractionDigits: 2 });
  const money = n => numFmt.format(Number(n) || 0) + ' ريال';
  const SIGNUP_URL = 'https://azm.sorog.net/portal/#signup';
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';

  // رسالة الواتساب لولي الأمر بعد إضافة الطلب
  function welcomeText(order, kids) {
    return 'السلام عليكم ورحمة الله،\nمعك أكاديمية عزم لكرة القدم.\nشكرًا لاشتراكك في الأكاديمية، ونتشرف بانضمام ' + (kids > 1 ? 'أبنائك' : 'ابنك') + ' لنا 🌟\n\n' +
      'باقي خطوة وحدة: أنشئ حسابك من الرابط:\n' + SIGNUP_URL + '\n\nاكتب رقم الطلب: ' + order + '\nوسجّل برقم جوالك هذا.\n' +
      (kids > 1 ? 'طلبك يشمل ' + kids + ' أبناء، سجّلهم كلهم في نفس الخطوة.\n' : '') +
      '\nبعد تفعيل حسابك تتابع الاشتراك ومواعيد الحصص من حسابك.';
  }

  function open({ sb, profile, root, ui, section }) {
    const U = ui;
    const esc = U.esc;
    const isSupport = profile.role === 'support';
    const st = { section: SECTIONS.some(s => s[0] === section) ? section : 'home', data: null, filter: 'all', search: '', group: '', pstate: '', att: null, month: null };

    const today = () => U.iso(new Date());
    const toDate = s => { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
    const dowOf = s => toDate(s).getDay();
    const monthStart = s => s.slice(0, 7) + '-01';
    function shiftMonth(m, n) { const p = m.split('-'); return U.iso(new Date(+p[0], +p[1] - 1 + n, 1)); }
    function monthName(m) { const p = m.split('-'); return AR_MONTHS[+p[1] - 1] + ' ' + p[0]; }
    function dayName(s) { return DAYS[dowOf(s)] + ' ' + U.fmt(s); }
    // أيام التمرين (الأسبوع فيه 3 حصص): من مواعيد المجموعة، أو من كل مجموعات المدرب لو المجموعة لسه ما اتحددتش
    function trainDays(groupId) {
      const gs = st.data ? (groupId ? st.data.allGroups.filter(g => g.id === groupId) : st.data.groups) : [];
      return [...new Set(gs.flatMap(g => (g.group_slots || []).map(s => s.weekday)))];
    }
    function sessionsBetween(start, end, days) {
      const out = []; const d = toDate(start), e = toDate(end);
      for (; d <= e && out.length < 400; d.setDate(d.getDate() + 1)) if (days.includes(d.getDay())) out.push(U.iso(d));
      return out;
    }
    // نفس حساب قاعدة البيانات: نفس التاريخ بعد عدد الشهور (ولو اليوم مش موجود ياخد آخر الشهر)
    function addMonths(s, m) { const p = s.split('-'); const y = +p[0], mo = +p[1] - 1 + Number(m), last = new Date(y, mo + 1, 0).getDate(); return U.iso(new Date(y, mo, Math.min(+p[2], last))); }
    // الشهر = 12 حصة: النهاية يوم الحصة رقم 12 × عدد الشهور من البداية، على أيام التمرين (نفس حساب قاعدة البيانات)
    const SESSIONS_PER_MONTH = 12;
    function subEnd(s, m, days) {
      days = days || trainDays();
      if (days.length) { const list = sessionsBetween(s, U.iso(new Date(toDate(s).getTime() + (m * 35 + 7) * 864e5)), days); if (list.length >= m * SESSIONS_PER_MONTH) return list[m * SESSIONS_PER_MONTH - 1]; }
      const p = addMonths(s, m).split('-'); return U.iso(new Date(+p[0], +p[1] - 1, +p[2] - 1));
    }
    function fullDate(s) { return dayName(s) + ' ' + s.slice(0, 4); }
    function dayAfter(s) { const p = s.split('-'); const d = new Date(+p[0], +p[1] - 1, +p[2] + 1); return U.iso(d); }
    function ageText(birth) { const a = U.ageOf(birth); return a == null ? '' : 'العمر ' + a + (a >= 3 && a <= 10 ? ' سنوات' : ' سنة'); }
    function badge(text, kind) { return '<span class="st st-' + kind + '">' + esc(text) + '</span>'; }
    // إرسال الرسائل لأولياء الأمور عند الدعم الفني بس، فالمدرب ما يشوفش أزرار الواتساب
    function wa(phone, text) { return isSupport && U.validPhone(phone || '') ? U.waLink(phone, text) : null; }
    function waModal(title, intro, phone, msg) { if (isSupport) U.waModal(title, intro, phone, msg); else U.toast(title + ' ✓ والدعم الفني هيبلّغ ولي الأمر'); }

    /* ---------- البيانات ---------- */
    async function loadData() {
      const since = shiftMonth(monthStart(today()), -3);
      const [groups, orders, players, sessions, reports, news, uniforms] = await Promise.all([
        sb.from('groups').select('id, name, coach_id, is_active, group_slots(weekday, start_time, end_time)').eq('is_active', true).order('name'),
        sb.from('salla_orders').select('id, order_no, method, kind, phone, status, created_at, created_by, request_id, request:registration_requests(status), order_items(id, position, months, start_date, end_date, amount, is_offer, player_id, subscription_id, payment_id)').order('created_at', { ascending: false }),
        sb.from('players').select('id, full_name, birth_date, status, group_id, parent_id, created_at, parent:profiles!players_parent_id_fkey(id, full_name, username, phone, status), subscriptions(id, plan, start_date, end_date)').neq('status', 'archived').order('full_name'),
        sb.from('sessions').select('id, group_id, date, start_time, end_time, is_cancelled, attendance(player_id, status)').gte('date', since).order('date', { ascending: false }),
        sb.from('monthly_reports').select('*').gte('month', shiftMonth(since, -3)),
        sb.from('announcements').select('id, title, body, group_id, created_by, created_at').order('created_at', { ascending: false }).limit(60),
        sb.from('uniform_orders').select('id, player_id, order_no, size, status, amount, confirmed_at, delivered_at, player:players(full_name, group_id), parent:profiles!uniform_orders_parent_id_fkey(full_name, username, phone)')
          .in('status', ['confirmed', 'delivered']).order('confirmed_at', { ascending: false })
      ]);
      if (uniforms.error) console.error(uniforms.error);
      for (const r of [groups, orders, players, sessions, reports, news]) if (r.error) throw r.error;
      const t = today();
      const mine = groups.data.filter(g => isSupport || g.coach_id === profile.id);
      const playerMap = new Map(players.data.map(p => [p.id, p]));
      for (const p of players.data) {
        const subs = (p.subscriptions || []).slice().sort((a, b) => a.end_date.localeCompare(b.end_date));
        const current = subs.filter(s => s.start_date <= t && s.end_date >= t).pop();
        const upcoming = subs.find(s => s.start_date > t);
        const last = subs[subs.length - 1];
        p.current = current; p.upcoming = upcoming; p.last = last;
        p.left = last ? Math.round((new Date(last.end_date) - new Date(t)) / 864e5) : null;
        p.state = p.status === 'pending' ? 'waiting' : current ? (p.left <= 7 ? 'soon' : 'active') : upcoming ? 'upcoming' : last ? 'expired' : 'none';
      }
      const items = [];
      for (const o of orders.data) for (const i of o.order_items || []) items.push(Object.assign(i, { order: o }));
      orders.data.forEach(o => (o.order_items || []).sort((a, b) => a.position - b.position));
      const mineIds = new Set(mine.map(g => g.id));
      const mySessions = sessions.data.filter(s => mineIds.has(s.group_id))
        .sort((a, b) => b.date.localeCompare(a.date) || b.start_time.localeCompare(a.start_time));
      const myPlayers = players.data.filter(p => p.status === 'active' && mineIds.has(p.group_id));
      const myNews = news.data.filter(n => isSupport || !n.group_id || mineIds.has(n.group_id));
      return { groups: mine, allGroups: groups.data, orders: orders.data, players: players.data, playerMap, items,
        sessions: mySessions, reports: reports.data, news: myNews, myPlayers, uniforms: uniforms.error ? [] : uniforms.data };
    }

    function orderState(o) {
      const its = o.order_items || [];
      if (o.status === 'available') return ['بانتظار تسجيل ولي الأمر', 'off'];
      if (o.kind === 'renewal') return ['تجديد', 'ok'];
      if (o.request?.status === 'pending') return ['سجّل، مستني التفعيل', 'warn'];
      if (o.request?.status === 'rejected') return ['الطلب اترفض', 'bad'];
      if (its.some(i => !i.subscription_id)) return ['مفعّل، ناقص المجموعة', 'warn'];
      return ['شغّال', 'ok'];
    }
    function kidLabel(i, d) { const p = i.player_id && d.playerMap.get(i.player_id); return p ? p.full_name : 'الابن ' + i.position; }
    function itemLine(i) {
      if (i.months == null) return 'ناقص المدة والمبلغ';
      return MONTHS_LABEL[i.months] + ' · ' + U.fmt(i.start_date) + ' ← ' + U.fmt(i.end_date) + (i.amount != null ? ' · ' + money(i.amount) : '') + (i.is_offer ? ' · عرض التأسيس' : '');
    }
    function suggestGroup(birth, groups) {
      const a = U.ageOf(birth); let best = null;
      groups.forEach(g => { const n = parseInt((g.name.match(/\d+/) || [])[0], 10); if (a != null && n && a < n && (!best || n < best.n)) best = { id: g.id, n }; });
      return best ? best.id : groups[0] && groups[0].id;
    }

    /* ---------- التنبيهات ---------- */
    function alerts(d) {
      const list = [];
      const add = (level, title, detail, actions) => list.push({ level, title, detail, actions: actions.filter(Boolean) });
      for (const o of d.orders) {
        const waiting = (o.order_items || []).filter(i => i.player_id && !i.subscription_id);
        if (!waiting.length) continue;
        const kids = waiting.map(i => d.playerMap.get(i.player_id)).filter(Boolean);
        if (!kids.length) continue;
        const parent = kids[0].parent || {};
        const names = kids.map(k => k.full_name).join(' و');
        if (!(parent.status === 'active' && o.request?.status === 'approved')) {
          if (o.request?.status === 'pending') add('low', names + ': سجّل ومستني تفعيل الدعم الفني', 'طلب ' + o.order_no + '. أول ما الدعم يفعّل الحساب هيظهر لك هنا علشان تختار المجموعة.', []);
          continue;
        }
        const incomplete = waiting.filter(i => i.months == null || i.payment_id == null);
        if (incomplete.length) {
          add('high', names + ': ناقص المدة والمبلغ والمجموعة', 'الطلب ' + o.order_no + ' اتسجّل قبل نظام المدرب. اكتب المدة والمبلغ لكل ابن، وبعدها اختار المجموعة.',
            [{ label: 'إكمال الاشتراك', run: () => itemModal(o, incomplete[0]), primary: true }]);
        } else {
          add('high', names + ': ناقص تختار المجموعة', (parent.full_name || 'ولي الأمر') + ' فعّل حسابه. اختار المجموعة وهيبدأ الاشتراك بالتواريخ المسجّلة.',
            [{ label: 'اختيار المجموعة', run: () => groupModal(o), primary: true }]);
        }
      }
      for (const o of d.orders) {
        if (o.status !== 'available' || Date.now() - new Date(o.created_at).getTime() < 2 * 864e5) continue;
        const n = (o.order_items || []).length;
        add('mid', 'طلب ' + o.order_no + ' لسه ولي الأمر ما سجّلش', 'اتضاف ' + U.fmt(o.created_at.slice(0, 10)) + '. ممكن تفكّره برسالة التسجيل.',
          [wa(o.phone, welcomeText(o.order_no, n)) ? { label: 'واتساب', href: wa(o.phone, welcomeText(o.order_no, n)) } : null]);
      }
      for (const p of d.players) {
        if (p.status !== 'active' || !p.last || p.upcoming) continue;
        if (!isSupport && !d.groups.some(g => g.id === p.group_id)) continue;
        if (p.left > 7 || p.left < -30) continue;
        add(p.left < 0 ? 'high' : 'mid', p.left < 0 ? 'اشتراك ' + p.full_name + ' خلص من ' + (-p.left) + ' يوم' : p.left === 0 ? 'اشتراك ' + p.full_name + ' بيخلص النهارده' : 'اشتراك ' + p.full_name + ' بيخلص بعد ' + p.left + ' يوم',
          'آخر اشتراك ينتهي ' + U.fmt(p.last.end_date) + '. لو ولي الأمر جدّد سجّل التجديد.',
          [{ label: 'تجديد', run: () => renewModal(p), primary: true },
           wa(p.parent?.phone || p.parent?.username, 'أهلًا ' + (p.parent?.full_name || '') + '،\nمعك أكاديمية عزم. اشتراك ' + p.full_name + ' ينتهي ' + U.fmt(p.last.end_date) + '، ونتمنى نكمل مع بعض. تقدر تجدّد من متجر سرج أو كاش في الملعب.') ? { label: 'واتساب', href: wa(p.parent?.phone || p.parent?.username, 'أهلًا ' + (p.parent?.full_name || '') + '،\nمعك أكاديمية عزم. اشتراك ' + p.full_name + ' ينتهي ' + U.fmt(p.last.end_date) + '، ونتمنى نكمل مع بعض. تقدر تجدّد من متجر سرج أو كاش في الملعب.') } : null]);
      }
      const order = { high: 0, mid: 1, low: 2 };
      return list.sort((a, b) => order[a.level] - order[b.level]);
    }

    /* ---------- الهيكل ---------- */
    function shell(body) {
      const d = st.data, nAlerts = d ? alerts(d).filter(a => a.level !== 'low').length : 0;
      const nNew = d ? d.orders.filter(o => o.status === 'available').length : 0;
      const nav = SECTIONS.map(([key, label, path]) => {
        const n = key === 'alerts' ? nAlerts : key === 'new' ? nNew : key === 'uniforms' && d ? d.uniforms.filter(u => u.status === 'confirmed').length : 0;
        return '<a href="#" data-coach-section="' + key + '"' + (st.section === key ? ' class="on" aria-current="page"' : '') + '>' + icon(path) + '<span>' + label + (n ? ' <em class="count">' + n + '</em>' : '') + '</span></a>';
      }).join('') + (isSupport ? '<button type="button" class="btn btn-ghost btn-sm" data-support-home>لوحة الدعم الفني</button>' : '');
      return '<div class="shell coach-shell"><aside class="side"><div class="side-head"><img src="' + U.LOGO + '" alt=""><div><b>أكاديمية عزم</b><span>لوحة المدرب</span></div></div><nav aria-label="أقسام لوحة المدرب">' + nav + '</nav></aside>' +
        '<main class="main"><div class="topbar"><div class="who"><img src="' + U.LOGO + '" alt="أكاديمية عزم"><div><h1>' + esc(profile.full_name || '') + '<span class="role-badge">' + esc(U.ROLE_NAMES[profile.role] || '') + '</span></h1><p class="num">' + esc(profile.username) + '</p></div></div>' +
        '<div class="prow-actions"><button class="btn btn-ghost btn-sm" type="button" data-coach-refresh>تحديث</button><button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button></div></div>' + body + '</main></div>';
    }
    function actionsHtml(actions, prefix) {
      return actions.map((a, j) => a.href ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(a.href) + '">' + esc(a.label) + '</a>'
        : '<button type="button" class="btn ' + (a.primary ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-coach-fix="' + prefix + '-' + j + '">' + esc(a.label) + '</button>').join('');
    }
    let fixes = [];
    function alertList(list, limit) {
      fixes = list;
      const lvl = { high: ['مهم', 'warn'], mid: ['متابعة', 'info'], low: ['للعلم', 'off'] };
      const shown = limit ? list.slice(0, limit) : list;
      return shown.length ? '<div class="c-list">' + shown.map((a, i) => '<article class="c-card c-' + a.level + '"><div class="c-head">' + badge(lvl[a.level][0], lvl[a.level][1]) + '<h3>' + esc(a.title) + '</h3></div><p class="muted">' + esc(a.detail) + '</p>' +
        (a.actions.length ? '<div class="prow-actions">' + actionsHtml(a.actions, i) + '</div>' : '') + '</article>').join('') + '</div>'
        : '<p class="empty">مفيش تنبيهات دلوقتي 👌</p>';
    }

    /* ---------- الأقسام ---------- */
    function viewHome(d) {
      const t = today(), dow = new Date().getDay();
      const active = d.players.filter(p => p.state === 'active' || p.state === 'soon').length;
      const soon = d.players.filter(p => p.state === 'soon').length;
      const list = alerts(d);
      const sessions = d.groups.flatMap(g => (g.group_slots || []).filter(s => s.weekday === dow).map(s => ({ g, s }))).sort((a, b) => a.s.start_time.localeCompare(b.s.start_time));
      return '<h2 class="page-title">أهلًا ' + esc((profile.full_name || '').split(' ')[0]) + '</h2>' +
        '<div class="kpis coach-kpis">' +
        '<div class="kpi" style="--c:var(--green)"><b>' + active + '</b><span>مشترك نشط</span></div>' +
        '<div class="kpi" style="--c:var(--gold)"><b>' + list.filter(a => a.level !== 'low').length + '</b><span>تنبيه محتاج إجراء</span></div>' +
        '<div class="kpi" style="--c:var(--yellow)"><b>' + soon + '</b><span>اشتراك بيخلص خلال 7 أيام</span></div>' +
        '<div class="kpi" style="--c:var(--blue)"><b>' + d.orders.filter(o => o.status === 'available').length + '</b><span>طلب مستني تسجيل ولي الأمر</span></div></div>' +
        '<div class="prow-actions" style="margin-bottom:18px"><button type="button" class="btn btn-gold" data-coach-add>+ إضافة مشترك جديد</button><button type="button" class="btn btn-ghost" data-coach-section="alerts">كل التنبيهات</button></div>' +
        '<section class="c-block"><h3>حصص النهارده</h3>' + (sessions.length ? '<ul class="c-sessions">' + sessions.map(({ g, s }) =>
          '<li><b>' + esc(g.name) + '</b><span>' + U.t12(s.start_time) + ' إلى ' + U.t12(s.end_time) + '</span><span class="muted">' + d.players.filter(p => p.group_id === g.id && (p.state === 'active' || p.state === 'soon')).length + ' لاعب</span>' +
          '<button type="button" class="btn btn-gold btn-sm" data-coach-att="' + g.id + '|' + t + '|' + s.start_time + '">' + (sessionOf(g.id, t, s.start_time) ? 'تعديل الحضور' : 'تسجيل الحضور') + '</button></li>').join('') + '</ul>'
          : '<p class="empty">مفيش حصص النهارده.</p>') + '</section>' + reportBanner(d) +
        '<section class="c-block"><h3>أهم التنبيهات</h3>' + alertList(list, 3) + '</section>';
    }
    function viewAlerts(d) {
      return '<h2 class="page-title">التنبيهات</h2><p class="muted" style="margin-bottom:14px">كل اللي ناقص يتعمل، وجنب كل تنبيه زر الحل.</p>' + alertList(alerts(d));
    }
    function viewNew(d) {
      const filters = [['all', 'الكل'], ['available', 'بانتظار التسجيل'], ['pending', 'مستني التفعيل'], ['group', 'ناقص المجموعة'], ['live', 'شغّال']];
      const list = d.orders.filter(o => o.kind !== 'renewal').filter(o => {
        if (st.filter === 'all') return true;
        const s = orderState(o)[0];
        return (st.filter === 'available' && o.status === 'available') || (st.filter === 'pending' && s.startsWith('سجّل')) ||
          (st.filter === 'group' && s.startsWith('مفعّل')) || (st.filter === 'live' && s === 'شغّال');
      });
      return '<div class="c-title"><h2 class="page-title">المشتركين الجدد</h2><button type="button" class="btn btn-gold" data-coach-add>+ إضافة مشترك</button></div>' +
        '<p class="muted" style="margin-bottom:12px">ضيف الطلب بالمدة والمبلغ لكل ابن. ولي الأمر يكتب أسماء الأبناء وقت التسجيل، والمنصة تربط كل ابن باشتراكه.</p>' +
        '<div class="chips" style="margin-bottom:14px">' + filters.map(([k, l]) => '<button type="button" data-coach-filter="' + k + '"' + (st.filter === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div>' +
        (list.length ? '<div class="c-list">' + list.map(o => orderCard(o, d)).join('') + '</div>' : '<p class="empty">مفيش طلبات هنا.</p>');
    }
    function orderCard(o, d) {
      const [label, kind] = orderState(o), its = o.order_items || [];
      const total = its.reduce((s, i) => s + (Number(i.amount) || 0), 0);
      const link = o.status === 'available' && wa(o.phone, welcomeText(o.order_no, its.length));
      return '<article class="c-card"><div class="c-head"><b class="c-order num">' + esc(o.order_no) + '</b>' + badge(METHOD[o.method] || '', 'info') + badge(label, kind) + '</div>' +
        '<p class="muted">جوال ولي الأمر <span class="num">' + esc(o.phone || '—') + '</span> · ' + its.length + (its.length === 1 ? ' ابن' : ' أبناء') + (total ? ' · الإجمالي ' + money(total) : '') + ' · ' + U.fmt(o.created_at.slice(0, 10)) + '</p>' +
        '<ul class="c-items">' + its.map(i => '<li><b>' + esc(kidLabel(i, d)) + '</b><span>' + esc(itemLine(i)) + '</span>' + (i.subscription_id ? badge('بدأ', 'ok') : '<button type="button" class="btn btn-ghost btn-sm" data-coach-edit="' + i.id + '">تعديل</button>') + '</li>').join('') + '</ul>' +
        '<div class="prow-actions">' + (link ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(link) + '">رسالة التسجيل</a>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" data-coach-copy="' + esc(o.order_no) + '">نسخ الرقم</button>' +
        (o.status === 'available' ? '<button type="button" class="btn btn-danger btn-sm" data-coach-delete="' + o.id + '">حذف</button>' : '') + '</div></article>';
    }
    function viewPlayers(d) {
      const stateNames = { active: ['نشط', 'ok'], soon: ['بيخلص قريب', 'warn'], upcoming: ['لسه ما بدأش', 'info'], expired: ['منتهي', 'bad'], none: ['بدون اشتراك', 'off'], waiting: ['مستني المجموعة', 'warn'] };
      const needle = st.search.trim();
      const list = d.players.filter(p => (!st.group || (p.group_id || 'none') === st.group) && (!st.pstate || p.state === st.pstate) &&
        (!needle || [p.full_name, p.parent?.full_name, p.parent?.phone, p.parent?.username].some(v => (v || '').includes(needle))));
      const groupName = id => (d.allGroups.find(g => g.id === id) || {}).name || 'بدون مجموعة';
      return '<h2 class="page-title">المشتركين <span class="muted">(' + list.length + ')</span></h2>' +
        '<form class="c-filters" data-coach-players-filter><input type="search" name="search" placeholder="اسم اللاعب أو ولي الأمر أو الجوال" value="' + esc(st.search) + '">' +
        '<select name="group"><option value="">كل المجموعات</option>' + d.groups.map(g => '<option value="' + g.id + '"' + (st.group === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '<option value="none"' + (st.group === 'none' ? ' selected' : '') + '>بدون مجموعة</option></select>' +
        '<select name="pstate"><option value="">كل الحالات</option>' + Object.entries(stateNames).map(([k, [l]]) => '<option value="' + k + '"' + (st.pstate === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
        '<button class="btn btn-ghost btn-sm">بحث</button></form>' +
        (list.length ? '<div class="c-list">' + list.map(p => {
          const [l, k] = stateNames[p.state] || ['—', 'off'];
          const phone = p.parent?.phone || p.parent?.username;
          return '<article class="c-card c-player"><div class="c-head"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3><p class="muted">' + esc(ageText(p.birth_date)) + ' · ' + esc(groupName(p.group_id)) + '</p></div>' + badge(l, k) + '</div>' +
            '<p class="muted">' + (p.last ? 'الاشتراك ' + U.fmt(p.last.start_date) + ' ← ' + U.fmt(p.last.end_date) + (p.left != null && p.left >= 0 ? ' · باقي ' + p.left + ' يوم' : '') : 'مفيش اشتراك لسه') +
            ' · ولي الأمر ' + esc(p.parent?.full_name || '—') + ' <span class="num">' + esc(phone || '') + '</span></p>' +
            '<div class="prow-actions">' + (p.status === 'active' && p.group_id ? '<button type="button" class="btn btn-gold btn-sm" data-coach-renew="' + p.id + '">تجديد</button>' : '') +
            (wa(phone, 'أهلًا ' + (p.parent?.full_name || '')) ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(phone, 'أهلًا ' + (p.parent?.full_name || ''))) + '">واتساب</a>' : '') + '</div></article>';
        }).join('') + '</div>' : '<p class="empty">مفيش مشتركين بالتصفية دي.</p>');
    }
    function viewPayments(d) {
      const rows = d.items.filter(i => i.payment_id && i.amount != null).sort((a, b) => b.order.created_at.localeCompare(a.order.created_at));
      const total = rows.reduce((s, i) => s + Number(i.amount), 0);
      const month = today().slice(0, 7);
      const monthTotal = rows.filter(i => i.order.created_at.slice(0, 7) === month).reduce((s, i) => s + Number(i.amount), 0);
      return '<h2 class="page-title">مدفوعاتي</h2><p class="muted" style="margin-bottom:12px">' + (isSupport ? 'كل الدفعات المسجّلة.' : 'الدفعات اللي سجّلتها انت بس.') + '</p>' +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + money(monthTotal) + '</b><span>الشهر ده</span></div><div class="kpi" style="--c:var(--green)"><b>' + money(total) + '</b><span>الإجمالي</span></div></div>' +
        (rows.length ? '<div class="table-wrap"><table class="t c-table"><thead><tr><th>التاريخ</th><th>رقم الطلب</th><th>الطريقة</th><th>الابن</th><th>المدة</th><th>المبلغ</th></tr></thead><tbody>' +
          rows.map(i => '<tr><td>' + U.fmt(i.order.created_at.slice(0, 10)) + '</td><td class="num">' + esc(i.order.order_no) + '</td><td>' + esc(METHOD[i.order.method] || '') + (i.order.kind === 'renewal' ? ' · تجديد' : '') + '</td><td>' + esc(kidLabel(i, d)) + '</td><td>' + esc(MONTHS_LABEL[i.months] || '—') + '</td><td class="num">' + money(i.amount) + '</td></tr>').join('') +
          '</tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="num">' + money(total) + '</td></tr></tfoot></table></div>' : '<p class="empty">مفيش دفعات لسه.</p>') + uniFinance(d);
    }
    // مالية الزي: منفصلة عن الاشتراكات
    function uniFinance(d) {
      const rows = d.uniforms, total = rows.reduce((s, u) => s + Number(u.amount || 0), 0), month = today().slice(0, 7);
      const monthTotal = rows.filter(u => (u.confirmed_at || '').slice(0, 7) === month).reduce((s, u) => s + Number(u.amount || 0), 0);
      return '<section class="c-block"><h3>مبيعات الزي</h3><div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + money(monthTotal) + '</b><span>الشهر ده</span></div>' +
        '<div class="kpi" style="--c:var(--green)"><b>' + money(total) + '</b><span>الإجمالي · ' + rows.length + ' قطعة</span></div></div>' +
        (rows.length ? '<div class="table-wrap"><table class="t c-table"><thead><tr><th>تاريخ التأكيد</th><th>رقم الطلب</th><th>اللاعب</th><th>المقاس</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
          rows.map(u => '<tr><td>' + (u.confirmed_at ? U.fmt(u.confirmed_at.slice(0, 10)) : '—') + '</td><td class="num">' + esc(u.order_no) + '</td><td>' + esc(u.player?.full_name || '') + '</td><td dir="ltr">' + esc(u.size) + '</td><td>' + (u.status === 'delivered' ? 'اتسلّم' : 'مستني التسليم') + '</td><td class="num">' + money(u.amount) + '</td></tr>').join('') +
          '</tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="num">' + money(total) + '</td></tr></tfoot></table></div>' : '<p class="empty">مفيش زي مؤكد لسه.</p>') + '</section>';
    }

    /* ---------- الزي: المؤكد من الدعم الفني، والمدرب يسلّمه في الملعب ---------- */
    const UNI_SIZES = ['XXXS', 'XXS', 'XS', 'S', 'M'];
    function viewUniforms(d) {
      const all = d.uniforms, waiting = all.filter(u => u.status === 'confirmed'), done = all.filter(u => u.status === 'delivered');
      const f = st.uni || 'confirmed', list = f === 'all' ? all : all.filter(u => u.status === f);
      const revenue = all.reduce((s, u) => s + Number(u.amount || 0), 0);
      const g = id => (d.allGroups.find(x => x.id === id) || {}).name || 'بدون مجموعة';
      return '<h2 class="page-title">الزي الرياضي</h2><p class="muted" style="margin-bottom:12px">الطلبات اللي الدعم الفني أكّدها. سلّم كل لاعب الزي بالمقاس المكتوب، ودوس «تم التسليم».</p>' +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + waiting.length + '</b><span>مستني التسليم</span></div><div class="kpi" style="--c:var(--green)"><b>' + done.length + '</b><span>اتسلّم</span></div>' +
        '<div class="kpi" style="--c:var(--blue)"><b>' + money(revenue) + '</b><span>إيراد الزي (' + all.length + ' قطعة)</span></div></div>' +
        (waiting.length ? '<section class="c-block"><h3>جهّز المقاسات دي</h3><div class="uni-prep">' + UNI_SIZES.map(sz => { const n = waiting.filter(u => u.size === sz).length; return '<span class="' + (n ? 'on' : '') + '"><b dir="ltr">' + sz + '</b><em>× ' + n + '</em></span>'; }).join('') + '</div></section>' : '') +
        '<div class="chips" style="margin:16px 0 12px">' + [['confirmed', 'مستني التسليم', waiting.length], ['delivered', 'اتسلّم', done.length], ['all', 'الكل', all.length]].map(([k, l, n]) =>
          '<button type="button" data-uni-filter="' + k + '"' + (f === k ? ' class="on"' : '') + '>' + l + ' ' + n + '</button>').join('') + '</div>' +
        (list.length ? '<div class="c-list">' + list.map(u => '<article class="c-card"><div class="c-head"><span class="uni-size-big" dir="ltr">' + esc(u.size) + '</span><div><h3>' + esc(u.player?.full_name || '—') + '</h3>' +
          '<p class="muted">' + esc(g(u.player?.group_id)) + ' · ولي الأمر ' + esc(u.parent?.full_name || '—') + ' · <span class="num" dir="ltr">' + esc(u.parent?.phone || u.parent?.username || '—') + '</span></p></div>' +
          badge(u.status === 'delivered' ? 'اتسلّم' : 'مؤكد', u.status === 'delivered' ? 'ok' : 'info') + '</div>' +
          '<p class="muted">رقم الطلب <b class="num">' + esc(u.order_no) + '</b> · المقاس <b>' + esc(u.size) + '</b> · اتأكد ' + (u.confirmed_at ? U.fmt(u.confirmed_at.slice(0, 10)) : '—') + (u.delivered_at ? ' · اتسلّم ' + U.fmt(u.delivered_at.slice(0, 10)) : '') + '</p>' +
          '<div class="prow-actions">' + (u.status === 'confirmed' ? '<button type="button" class="btn btn-gold btn-sm" data-uni-deliver="' + u.id + ':1">✓ تم التسليم</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-uni-deliver="' + u.id + ':0">إلغاء التسليم</button>') + '</div></article>').join('') + '</div>'
          : '<p class="empty">' + (f === 'confirmed' ? 'مفيش زي مستني التسليم 👌' : 'مفيش طلبات هنا.') + '</p>');
    }

    /* ---------- الحضور ---------- */
    function sessionOf(gid, date, start) { return st.data.sessions.find(s => s.group_id === gid && s.date === date && s.start_time === start); }
    function attInit(gid, date, start) {
      const d = st.data; date = date || today();
      let g = gid && d.groups.find(x => x.id === gid);
      if (!g) g = d.groups.find(x => (x.group_slots || []).some(s => s.weekday === dowOf(date))) || d.groups[0];
      st.att = { group: g ? g.id : '', date, slot: start || null, marks: null };
    }
    function attContext() {
      const d = st.data, a = st.att, g = d.groups.find(x => x.id === a.group);
      const slots = (g ? g.group_slots || [] : []).filter(s => s.weekday === dowOf(a.date)).sort((x, y) => x.start_time.localeCompare(y.start_time));
      const slot = slots.find(s => s.start_time === a.slot) || slots[0];
      const session = slot && sessionOf(a.group, a.date, slot.start_time);
      const roster = d.myPlayers.filter(p => p.group_id === a.group);
      for (const r of (session && session.attendance) || []) if (!roster.some(p => p.id === r.player_id) && d.playerMap.get(r.player_id)) roster.push(d.playerMap.get(r.player_id));
      if (!a.marks) { a.marks = {}; ((session && session.attendance) || []).forEach(r => { a.marks[r.player_id] = r.status; }); }
      return { g, slots, slot, session, roster };
    }
    function attCounts(roster) {
      const m = st.att.marks, c = { present: 0, absent: 0, excused: 0 };
      roster.forEach(p => { if (m[p.id]) c[m[p.id]]++; });
      const left = roster.length - c.present - c.absent - c.excused;
      return 'حاضر ' + c.present + ' · غايب ' + c.absent + ' · بعذر ' + c.excused + (left ? ' · <b>باقي ' + left + '</b>' : ' · ✓ الكل اتسجّل');
    }
    function viewAttendance(d) {
      if (!st.att) attInit();
      const a = st.att, { g, slots, slot, session, roster } = attContext(), future = a.date > today();
      let body = '<form class="c-filters" data-att-pick><select name="group" aria-label="المجموعة">' + d.groups.map(x => '<option value="' + x.id + '"' + (x.id === a.group ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' +
        '<input type="date" name="date" aria-label="تاريخ الحصة" value="' + a.date + '"></form>';
      if (!g) return '<h2 class="page-title">الحضور</h2><p class="empty">مفيش مجموعات مربوطة بحسابك.</p>';
      if (slots.length > 1) body += '<div class="chips" style="margin-bottom:12px">' + slots.map(s => '<button type="button" data-att-slot="' + s.start_time + '"' + (s === slot ? ' class="on"' : '') + '>' + U.t12(s.start_time) + '</button>').join('') + '</div>';
      if (!slot) {
        body += '<p class="empty">مفيش حصة لمجموعة ' + esc(g.name) + ' يوم ' + DAYS[dowOf(a.date)] + '.<br>مواعيدها: ' + esc(U.slotsText(g.group_slots)) + '</p>';
      } else {
        body += '<section class="c-card"><div class="c-head"><h3>' + esc(g.name) + ' · ' + esc(dayName(a.date)) + ' · ' + U.t12(slot.start_time) + '</h3>' +
          (session ? session.is_cancelled ? badge('الحصة ملغية', 'bad') : badge('الحضور متسجّل', 'ok') : badge('لسه ما اتسجّلش', 'off')) + '</div>';
        if (session && session.is_cancelled) {
          body += '<p class="muted">الحصة دي اتلغت، ومش بتتحسب في نسبة حضور اللاعبين.</p><div class="prow-actions"><button type="button" class="btn btn-gold btn-sm" data-att-save="restore">إرجاع الحصة</button></div>';
        } else if (!roster.length) {
          body += '<p class="empty">مفيش لاعبين نشطين في المجموعة دي.</p>';
        } else {
          body += '<p class="muted" data-att-counts>' + attCounts(roster) + '</p>' +
            (future ? '<p class="hint">الحصة لسه ما جاتش. تقدر تلغيها من دلوقتي، والحضور يتسجّل يوم الحصة.</p>' : '') +
            '<ul class="att-list">' + roster.map(p => '<li data-att-row="' + p.id + '"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><b>' + esc(p.full_name) + '</b><div class="att-pick" role="group" aria-label="حضور ' + esc(p.full_name) + '">' +
              Object.entries(ATT).map(([k, [l, c]]) => '<button type="button" class="att-' + c + (a.marks[p.id] === k ? ' on' : '') + '" aria-pressed="' + (a.marks[p.id] === k) + '" data-att-mark="' + p.id + ':' + k + '"' + (future ? ' disabled' : '') + '>' + l + '</button>').join('') + '</div></li>').join('') + '</ul>' +
            '<div class="prow-actions">' + (future ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-att-all>الكل حاضر</button><button type="button" class="btn btn-gold btn-sm" data-att-save="save">حفظ الحضور</button>') +
            '<button type="button" class="btn btn-danger btn-sm" data-att-save="cancel">إلغاء الحصة</button></div>';
        }
        body += '</section>';
      }
      const recent = d.sessions.slice(0, 10);
      body += '<section class="c-block"><h3>آخر الحصص</h3>' + (recent.length ? '<ul class="c-items">' + recent.map(s => {
        const gr = d.allGroups.find(x => x.id === s.group_id) || {}, at = s.attendance || [];
        return '<li><b>' + esc(gr.name || '') + '</b><span>' + esc(dayName(s.date)) + ' · ' + U.t12(s.start_time) + ' · ' + (s.is_cancelled ? 'ملغية' : 'حضر ' + at.filter(x => x.status === 'present').length + ' من ' + at.length) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-coach-att="' + s.group_id + '|' + s.date + '|' + s.start_time + '">فتح</button></li>';
      }).join('') + '</ul>' : '<p class="empty">لسه مفيش حصص متسجّلة.</p>') + '</section>';
      return '<h2 class="page-title">الحضور</h2><p class="muted" style="margin-bottom:12px">اختار المجموعة واليوم، وعلّم كل لاعب. ولي الأمر يشوف حضور ابنه من حسابه.</p>' + body;
    }
    async function saveAttendance(btn, mode) {
      const a = st.att, { g, slot, roster } = attContext();
      if (mode === 'save') {
        const missing = roster.filter(p => !a.marks[p.id]).length;
        if (missing) { U.toast('باقي ' + missing + (missing === 1 ? ' لاعب' : ' لاعبين') + ' ما اتحددش حضورهم'); return; }
      }
      if (mode === 'cancel' && !window.confirm('تلغي حصة ' + g.name + ' يوم ' + dayName(a.date) + '؟')) return;
      U.busy(btn, true, 'جاري الحفظ…');
      const s = await sb.from('sessions').upsert({ group_id: g.id, date: a.date, start_time: slot.start_time, end_time: slot.end_time, is_cancelled: mode === 'cancel' }, { onConflict: 'group_id,date,start_time' }).select('id').single();
      if (s.error) { U.busy(btn, false); console.error(s.error); U.toast(U.friendly(s.error)); return; }
      if (mode === 'save') {
        const rows = roster.map(p => ({ session_id: s.data.id, player_id: p.id, status: a.marks[p.id], recorded_by: profile.id }));
        const r = await sb.from('attendance').upsert(rows, { onConflict: 'session_id,player_id' });
        if (r.error) { U.busy(btn, false); console.error(r.error); U.toast(U.friendly(r.error)); return; }
      }
      U.toast(mode === 'save' ? 'اتحفظ الحضور' : mode === 'cancel' ? 'اتلغت الحصة' : 'رجعت الحصة');
      a.marks = null; await reload(true);
    }

    /* ---------- التقارير الشهرية ---------- */
    function monthAtt(d, pid, month) {
      const end = shiftMonth(month, 1), c = { present: 0, absent: 0, excused: 0, total: 0 };
      for (const s of d.sessions) {
        if (s.is_cancelled || s.date < month || s.date >= end) continue;
        const r = (s.attendance || []).find(x => x.player_id === pid);
        if (r) { c[r.status]++; c.total++; }
      }
      return c;
    }
    function attLine(c) { return c.total ? 'حضر ' + c.present + ' من ' + c.total + ' حصة' + (c.excused ? ' (بعذر ' + c.excused + ')' : '') : 'مفيش حضور متسجّل'; }
    function reportOf(d, pid, month) { return d.reports.find(r => r.player_id === pid && r.month === month); }
    function reportBanner(d) {
      const t = today(), m = monthStart(t);
      if (+t.slice(8) < 25) return '';
      const missing = d.myPlayers.filter(p => (reportOf(d, p.id, m) || {}).status !== 'published').length;
      if (!missing) return '';
      return '<div class="c-banner"><b>باقي ' + missing + (missing === 1 ? ' تقرير' : ' تقارير') + ' لشهر ' + monthName(m) + '</b><span>الشهر قرّب يخلص، اكتب تقارير اللاعبين وانشرها لأولياء الأمور.</span>' +
        (st.section !== 'reports' ? '<button type="button" class="btn btn-gold btn-sm" data-coach-section="reports">اكتب التقارير</button>' : '') + '</div>';
    }
    function viewReports(d) {
      if (!st.month) st.month = monthStart(today());
      const m = st.month, cur = monthStart(today());
      const months = [shiftMonth(cur, -2), shiftMonth(cur, -1), cur];
      const rows = d.myPlayers.map(p => ({ p, r: reportOf(d, p.id, m), att: monthAtt(d, p.id, m) }));
      const pub = rows.filter(x => x.r && x.r.status === 'published').length;
      return '<h2 class="page-title">التقارير الشهرية</h2>' + (m === cur ? reportBanner(d) : '') +
        '<div class="chips" style="margin-bottom:12px">' + months.map(x => '<button type="button" data-coach-month="' + x + '"' + (x === m ? ' class="on"' : '') + '>' + monthName(x) + '</button>').join('') + '</div>' +
        '<p class="muted" style="margin-bottom:12px">اتنشر ' + pub + ' من ' + rows.length + '. ولي الأمر يشوف التقرير المنشور بس، والمسودة محدش يشوفها غيرك.</p>' +
        (rows.length ? '<div class="c-list">' + rows.map(({ p, r, att }) => {
          const [l, k] = !r ? ['لسه ما اتكتبش', 'off'] : r.status === 'published' ? ['منشور', 'ok'] : ['مسودة', 'warn'];
          const g = d.allGroups.find(x => x.id === p.group_id) || {};
          return '<article class="c-card c-player"><div class="c-head"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3><p class="muted">' + esc(g.name || '') + ' · ' + esc(attLine(att)) + '</p></div>' + badge(l, k) + '</div>' +
            (r && r.status === 'published' ? '<p class="muted">' + (r.notified_at ? '✓ اتبعت لولي الأمر' : 'لسه ما اتبعتش لولي الأمر') + '</p>' : '') +
            '<div class="prow-actions"><button type="button" class="btn ' + (r ? 'btn-ghost' : 'btn-gold') + ' btn-sm" data-coach-report="' + p.id + '">' + (r ? 'تعديل التقرير' : 'كتابة التقرير') + '</button>' +
            (isSupport && r && r.status === 'published' ? '<button type="button" class="btn btn-wa btn-sm" data-coach-report-wa="' + r.id + '">إرسال لولي الأمر</button>' : '') + '</div></article>';
        }).join('') + '</div>' : '<p class="empty">مفيش لاعبين نشطين في مجموعاتك.</p>');
    }
    function reportText(p, r) {
      const parent = p.parent || {}, first = p.full_name.split(' ')[0];
      const avg = SCORES.reduce((s, [k]) => s + (r[k] || 0), 0) / SCORES.length;
      return 'أهلًا ' + (parent.full_name || '') + '،\nتقرير ' + first + ' لشهر ' + monthName(r.month) + ' من أكاديمية عزم جاهز 🌟\n' +
        'التقييم العام: ' + numFmt.format(Math.round(avg * 10) / 10) + ' من 5\n' + (r.strength ? 'نقطة قوة: ' + r.strength + '\n' : '') + (r.next_goal ? 'هدف الشهر الجاي: ' + r.next_goal + '\n' : '') +
        '\nالتقرير كامل بالدرجات والحضور في حسابك: ' + U.PORTAL_URL;
    }
    function reportWaModal(r) {
      const p = st.data.playerMap.get(r.player_id); if (!p) return;
      const phone = p.parent?.phone || p.parent?.username, msg = reportText(p, r), link = wa(phone, msg);
      const m = U.modal('<h3>إرسال التقرير لولي الأمر</h3><p class="muted">رسالة تنبيه بالتقرير، والتفاصيل كاملة في حساب ولي الأمر.</p><div class="wa-preview">' + esc(msg) + '</div>' +
        '<div class="actions">' + (link ? '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(link) + '" data-report-sent>أرسل عبر واتساب</a>' : '<p class="muted">لا يوجد جوال مسجّل لولي الأمر.</p>') +
        '<button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>');
      const a = m.querySelector('[data-report-sent]');
      if (a) a.addEventListener('click', () => {
        sb.from('monthly_reports').update({ notified_at: new Date().toISOString() }).eq('id', r.id).then(res => { if (!res.error) { r.notified_at = new Date().toISOString(); if (st.section === 'reports') render(); } });
      });
    }
    function reportModal(p) {
      const d = st.data, month = st.month || monthStart(today()), r = reportOf(d, p.id, month) || {};
      const prev = d.reports.filter(x => x.player_id === p.id && x.month < month && x.status === 'published').sort((a, b) => b.month.localeCompare(a.month))[0];
      const area = (name, label, ph) => '<div class="field"><label for="r-' + name + '">' + label + '</label><textarea id="r-' + name + '" maxlength="600" placeholder="' + ph + '">' + esc(r[name] || '') + '</textarea></div>';
      const m = U.modal('<h3>تقرير ' + esc(p.full_name) + '</h3><p class="muted">' + monthName(month) + ' · ' + esc(attLine(monthAtt(d, p.id, month))) + '</p>' +
        '<p class="form-section" style="margin-top:12px">الدرجات من 1 إلى 5</p><div class="score-list">' + SCORES.map(([k, l]) =>
          '<div class="score-row" data-score="' + k + '"><span>' + l + (prev && prev[k] ? ' <small class="muted">(الشهر اللي فات ' + prev[k] + ')</small>' : '') + '</span><div class="score-pick" role="group" aria-label="' + l + '">' +
          [1, 2, 3, 4, 5].map(v => '<button type="button" data-v="' + v + '"' + (r[k] === v ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + v + '</button>').join('') + '</div></div>').join('') + '</div>' +
        '<p class="form-section" style="margin-top:12px">ملاحظات المدرب</p><div class="form-grid">' +
        area('strength', 'نقطة قوة', 'مثال: سرعته في استلام الكرة') + area('to_improve', 'محتاج يتحسن فيه', 'مثال: التمرير بالقدم الشمال') + area('next_goal', 'هدف الشهر الجاي', 'مثال: يسدد 5 من 10 على المرمى') + '</div>' +
        '<p class="form-error" id="r-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-r-save="published">' + (r.status === 'published' ? 'حفظ التعديلات' : 'نشر لولي الأمر') + '</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-r-save="draft">' + (r.status === 'published' ? 'إخفاء ورجوعه مسودة' : 'حفظ كمسودة') + '</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.modal-box').classList.add('c-wide');
      m.querySelectorAll('.score-pick').forEach(box => box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        box.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      }));
      m.querySelectorAll('[data-r-save]').forEach(btn => btn.addEventListener('click', async function () {
        const status = this.dataset.rSave, err = m.querySelector('#r-error'); err.textContent = '';
        const row = { player_id: p.id, month, status, coach_id: profile.id };
        SCORES.forEach(([k]) => { const on = m.querySelector('[data-score="' + k + '"] button.on'); row[k] = on ? Number(on.dataset.v) : null; });
        ['strength', 'to_improve', 'next_goal'].forEach(k => { row[k] = m.querySelector('#r-' + k).value.trim() || null; });
        if (status === 'published') {
          const miss = SCORES.filter(([k]) => row[k] == null).map(x => x[1]);
          if (miss.length) { err.textContent = 'اختار درجة لـ: ' + miss.join('، ') + ' قبل النشر.'; return; }
        }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.from('monthly_reports').upsert(row, { onConflict: 'player_id,month' }).select().single();
        U.busy(this, false);
        if (res.error) { console.error(res.error); err.textContent = U.friendly(res.error); return; }
        U.closeModal(); await reload(true);
        if (status === 'published' && r.status !== 'published') reportWaModal(res.data);
        else U.toast(status === 'published' ? 'اتحفظ التقرير' : 'اتحفظ كمسودة');
      }));
    }

    /* ---------- الإعلانات ---------- */
    function viewNews(d) {
      const gName = id => id ? 'مجموعة ' + ((d.allGroups.find(g => g.id === id) || {}).name || '') : 'كل الأكاديمية';
      return '<h2 class="page-title">الإعلانات</h2><p class="muted" style="margin-bottom:12px">الإعلان يظهر في حساب كل ولي أمر في المجموعة اللي تختارها.</p>' +
        '<form class="c-card" data-coach-news-form><div class="form-grid"><div class="field"><label for="n-title">العنوان</label><input id="n-title" name="title" maxlength="120" required placeholder="مثال: تغيير موعد حصة الخميس"></div>' +
        '<div class="field"><label for="n-body">التفاصيل</label><textarea id="n-body" name="body" maxlength="1500" required></textarea></div>' +
        '<div class="field"><label for="n-group">لمين؟</label><select id="n-group" name="group"><option value="">كل الأكاديمية</option>' + d.groups.map(g => '<option value="' + g.id + '">مجموعة ' + esc(g.name) + '</option>').join('') + '</select></div></div>' +
        '<p class="form-error" id="n-error" role="alert"></p><div class="prow-actions"><button class="btn btn-gold btn-sm">نشر الإعلان</button></div></form>' +
        '<section class="c-block"><h3>الإعلانات المنشورة</h3>' + (d.news.length ? '<div class="c-list">' + d.news.map(n =>
          '<article class="c-card"><div class="c-head"><h3>' + esc(n.title) + '</h3>' + badge(gName(n.group_id), n.group_id ? 'info' : 'ok') + '</div><p class="c-body">' + esc(n.body) + '</p>' +
          '<p class="muted">' + U.fmt(n.created_at.slice(0, 10)) + '</p>' + (isSupport || n.created_by === profile.id ? '<div class="prow-actions"><button type="button" class="btn btn-danger btn-sm" data-coach-news-del="' + n.id + '">حذف</button></div>' : '') + '</article>').join('') + '</div>'
          : '<p class="empty">لسه مفيش إعلانات.</p>') + '</section>';
    }

    const views = { home: viewHome, alerts: viewAlerts, new: viewNew, players: viewPlayers, attendance: viewAttendance, reports: viewReports, news: viewNews, uniforms: viewUniforms, payments: viewPayments };
    function render() {
      root.innerHTML = shell(views[st.section](st.data));
      window.scrollTo(0, 0);
    }
    async function reload(silent) {
      if (!silent) root.innerHTML = shell('<div class="loading"><div><div class="spinner"></div>جاري التحميل…</div></div>');
      try { st.data = await loadData(); render(); }
      catch (e) { console.error(e); root.innerHTML = shell('<p class="empty">تعذّر تحميل البيانات. اضغط «تحديث».</p>'); }
    }

    /* ---------- النوافذ ---------- */
    function itemFields(prefix, i, item) {
      const start = (item && item.start_date) || today(), months = (item && item.months) || 1;
      return '<div class="c-item" data-row="' + i + '"><div class="c-item-head"><b>الابن ' + (i + 1) + '</b>' + (prefix === 'add' ? '<button type="button" class="btn btn-ghost btn-sm" data-row-remove="' + i + '"' + (i === 0 ? ' hidden' : '') + '>حذف</button>' : '') + '</div>' +
        '<div class="form-grid two"><div class="field"><label>مدة الاشتراك</label><select name="months">' + [1, 2, 6, 12].map(m => '<option value="' + m + '"' + (m === months ? ' selected' : '') + '>' + MONTHS_LABEL[m] + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>قيمة الاشتراك (ريال)</label><input name="amount" type="number" min="0" max="100000" step="1" inputmode="numeric" value="' + (item && item.amount != null ? Number(item.amount) : '') + '" placeholder="مثال: 299"></div>' +
        '<div class="field"><label>البداية</label><input name="start" type="date" value="' + start + '"></div>' +
        '<div class="field"><label>النهاية</label><input name="end" type="text" readonly value="' + U.fmt(subEnd(start, months)) + '"><span class="auto">يوم آخر حصة، يتحسب تلقائيًا (12 حصة في الشهر).</span></div></div>' +
        '<p class="c-sess" data-sess aria-live="polite"></p>' +
        '<label class="c-check"><input type="checkbox" name="offer"' + (item && item.is_offer ? ' checked' : '') + '> عرض التأسيس</label></div>';
    }
    function readItem(box) {
      const months = Number(box.querySelector('[name=months]').value), start = box.querySelector('[name=start]').value;
      const amountRaw = box.querySelector('[name=amount]').value.trim();
      return { months, start, amount: amountRaw === '' ? NaN : Number(U.toDigits(amountRaw)), offer: box.querySelector('[name=offer]').checked };
    }
    // البداية من التقويم، والنهاية تتحسب تلقائيًا، وتحتهم أول حصة وعدد الحصص في الفترة حسب أيام التمرين
    function wireItem(box, groupId) {
      const days = trainDays(groupId);
      const upd = () => {
        const v = readItem(box); if (!v.start) return;
        const end = subEnd(v.start, v.months, days), info = box.querySelector('[data-sess]');
        box.querySelector('[name=end]').value = U.fmt(end);
        if (!info) return;
        info.innerHTML = 'من <b>' + esc(fullDate(v.start)) + '</b> إلى <b>' + esc(fullDate(end)) + '</b>';
        if (!days.length) return;
        const list = sessionsBetween(v.start, end, days), first = list[0];
        info.innerHTML += '<br>أول حصة: <b>' + esc(dayName(first)) + '</b> · آخر حصة: <b>' + esc(dayName(list[list.length - 1])) + '</b> · <b>' + list.length + ' حصة</b>' +
          (first !== v.start ? '<br><span class="muted">البداية مش يوم تمرين.</span> <button type="button" class="btn btn-ghost btn-sm" data-sess-snap="' + first + '">ابدأ من أول حصة</button>' : '');
      };
      box.addEventListener('click', e => { const b = e.target.closest('[data-sess-snap]'); if (b) { box.querySelector('[name=start]').value = b.dataset.sessSnap; upd(); } });
      upd();
      box.querySelector('[name=months]').addEventListener('change', upd);
      box.querySelector('[name=start]').addEventListener('change', upd);
    }

    function addModal() {
      let method = 'salla';
      const m = U.modal('<h3>إضافة مشترك جديد</h3><p class="muted">ولي الأمر هيكتب أسماء الأبناء بنفسه وقت التسجيل.</p>' +
        '<div class="c-methods" role="radiogroup" aria-label="طريقة الدفع"><button type="button" class="on" data-method-pick="salla">سرج (سلة)</button><button type="button" data-method-pick="cash">كاش</button><button type="button" data-method-pick="card">بطاقة</button></div>' +
        '<div class="form-grid" style="margin-top:12px"><div class="field" id="c-order-field"><label for="c-order">رقم طلب سلة</label><span class="paste-row"><input id="c-order" type="text" dir="ltr" autocomplete="off" placeholder="مثال: 302561636"><button type="button" class="btn btn-ghost btn-sm" data-paste-target="c-order">لصق</button></span></div>' +
        '<p class="hint" id="c-auto" hidden>المنصة هتطلع رقم الطلب تلقائيًا بعد الحفظ.</p>' +
        '<div class="field"><label for="c-phone">جوال ولي الأمر</label><input id="c-phone" type="tel" dir="ltr" placeholder="05XXXXXXXX"></div></div>' +
        '<p class="form-section" style="margin-top:14px">الأبناء</p><div id="c-rows"></div>' +
        '<button type="button" class="btn btn-ghost btn-block" id="c-add-row">+ ابن آخر</button>' +
        '<p class="c-total" id="c-total"></p><p class="form-error" id="c-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" id="c-save">حفظ الطلب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.modal-box').classList.add('c-wide');
      const rows = m.querySelector('#c-rows');
      function renumber() {
        rows.querySelectorAll('.c-item').forEach((b, i) => { b.dataset.row = i; b.querySelector('b').textContent = 'الابن ' + (i + 1); const r = b.querySelector('[data-row-remove]'); if (r) r.hidden = i === 0; });
        m.querySelector('#c-add-row').hidden = rows.children.length >= 6;
        total();
      }
      function total() {
        const sum = [...rows.querySelectorAll('.c-item')].reduce((s, b) => s + (readItem(b).amount || 0), 0);
        m.querySelector('#c-total').textContent = rows.children.length + (rows.children.length === 1 ? ' ابن' : ' أبناء') + ' · إجمالي الطلب ' + money(sum);
      }
      function addRow() { rows.insertAdjacentHTML('beforeend', itemFields('add', rows.children.length)); const b = rows.lastElementChild; wireItem(b); b.addEventListener('input', total); renumber(); }
      addRow();
      m.querySelector('#c-add-row').addEventListener('click', addRow);
      rows.addEventListener('click', e => { const r = e.target.closest('[data-row-remove]'); if (r) { r.closest('.c-item').remove(); renumber(); } });
      m.querySelectorAll('[data-method-pick]').forEach(b => b.addEventListener('click', () => {
        method = b.dataset.methodPick;
        m.querySelectorAll('[data-method-pick]').forEach(x => x.classList.toggle('on', x === b));
        m.querySelector('#c-order-field').hidden = method !== 'salla';
        m.querySelector('#c-auto').hidden = method === 'salla';
      }));
      const orderInput = m.querySelector('#c-order');
      orderInput.addEventListener('input', () => { const c = U.toDigits(orderInput.value).replace(/\D/g, ''); if (c !== orderInput.value) orderInput.value = c; });
      m.querySelector('[data-paste-target]').addEventListener('click', () => {
        if (!navigator.clipboard?.readText) { orderInput.focus(); U.toast('اضغط مطوّلًا على الخانة واختر لصق'); return; }
        navigator.clipboard.readText().then(t => { orderInput.value = U.toDigits(t).replace(/\D/g, ''); orderInput.focus(); }, () => { orderInput.focus(); U.toast('اضغط مطوّلًا على الخانة واختر لصق'); });
      });
      m.querySelector('#c-save').addEventListener('click', async function () {
        const err = m.querySelector('#c-error'); err.textContent = '';
        const order = orderInput.value.trim(), phone = U.normPhone(m.querySelector('#c-phone').value);
        if (method === 'salla' && !/^\d{3,20}$/.test(order)) { orderInput.focus(); err.textContent = 'اكتب رقم طلب سلة (أرقام فقط).'; return; }
        if (!U.validPhone(phone)) { m.querySelector('#c-phone').focus(); err.textContent = 'جوال ولي الأمر يبدأ بـ 05 ويتكون من 10 أرقام.'; return; }
        const items = [...rows.querySelectorAll('.c-item')].map(readItem);
        const bad = items.findIndex(i => !i.start || !Number.isFinite(i.amount) || i.amount < 0);
        if (bad >= 0) { err.textContent = 'اكتب قيمة الاشتراك وتاريخ البداية للابن ' + (bad + 1) + '.'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.rpc('coach_create_order', { p_method: method, p_order_no: method === 'salla' ? order : null, p_phone: phone, p_items: items });
        U.busy(this, false);
        if (res.error) { err.textContent = /exists|duplicate/.test(res.error.message) ? 'رقم الطلب ده متسجّل قبل كده.' : U.friendly(res.error); return; }
        U.closeModal();
        await reload(true);
        const sum = items.reduce((s, i) => s + i.amount, 0);
        const done = U.modal('<h3>اتسجّل الطلب</h3><div class="c-number"><span>رقم الطلب</span><b class="num">' + esc(res.data.order_no) + '</b></div>' +
          '<p class="muted">' + items.length + (items.length === 1 ? ' ابن' : ' أبناء') + ' · ' + items.map(i => MONTHS_LABEL[i.months]).join(' و') + ' · إجمالي ' + money(sum) + '</p>' +
          (isSupport ? '<p class="muted">ابعت لولي الأمر رسالة التسجيل:</p><div class="wa-preview">' + esc(welcomeText(res.data.order_no, items.length)) + '</div>' +
            '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(U.waLink(res.data.phone, welcomeText(res.data.order_no, items.length))) + '">أرسل عبر واتساب</a><button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>'
            : '<p class="muted">الطلب ظهر عند الدعم الفني، وهو اللي هيبعت لولي الأمر رسالة التسجيل.</p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-close>تمام</button></div>'));
        done.querySelector('.modal-box').classList.add('c-wide');
      });
    }

    function itemModal(o, item) {
      const m = U.modal('<h3>اشتراك ' + esc(kidLabel(item, st.data)) + '</h3><p class="muted">طلب <span class="num">' + esc(o.order_no) + '</span> · ' + esc(METHOD[o.method] || '') + '</p>' +
        itemFields('edit', item.position - 1, item) + '<p class="form-error" id="c-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" id="c-save">حفظ</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const box = m.querySelector('.c-item'); wireItem(box);
      m.querySelector('#c-save').addEventListener('click', async function () {
        const v = readItem(box), err = m.querySelector('#c-error');
        if (!v.start || !Number.isFinite(v.amount) || v.amount < 0) { err.textContent = 'اكتب قيمة الاشتراك وتاريخ البداية.'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.rpc('coach_update_item', { p_item: item.id, p_months: v.months, p_start: v.start, p_amount: v.amount, p_offer: v.offer });
        U.busy(this, false);
        if (res.error) { err.textContent = /started/.test(res.error.message) ? 'الاشتراك ده بدأ، ومينفعش يتعدّل من هنا.' : U.friendly(res.error); return; }
        U.closeModal(); U.toast('اتحفظ الاشتراك'); reload(true);
      });
    }

    function groupModal(o) {
      const d = st.data;
      const ready = (o.order_items || []).filter(i => i.player_id && !i.subscription_id && i.months != null);
      if (!d.groups.length) { U.toast('مفيش مجموعات مربوطة بحسابك. كلّم الدعم الفني.'); return; }
      const parent = (d.playerMap.get(ready[0]?.player_id) || {}).parent || {};
      const m = U.modal('<h3>اختيار المجموعة</h3><p class="muted">طلب <span class="num">' + esc(o.order_no) + '</span> · ' + esc(parent.full_name || '') + '. الاشتراك هيبدأ بالتواريخ المسجّلة.</p>' +
        ready.map((i, n) => {
          const p = d.playerMap.get(i.player_id);
          return '<div class="c-item"><div class="c-item-head"><b>' + esc(p.full_name) + '</b><span class="muted">' + esc(ageText(p.birth_date)) + '</span></div>' +
            '<p class="muted">الابن ' + i.position + ' · ' + esc(itemLine(i)) + '</p>' +
            '<div class="field"><label>المجموعة</label><select data-item="' + i.id + '">' + d.groups.map(g => '<option value="' + g.id + '"' + (g.id === suggestGroup(p.birth_date, d.groups) ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '</select></div>' +
            (n < ready.length - 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-swap="' + i.id + ':' + ready[n + 1].id + '">⇅ تبديل الاشتراك مع اللي تحته</button>' : '') + '</div>';
        }).join('') + '<p class="hint">لو ولي الأمر كتب الأبناء بترتيب مختلف، بدّل الاشتراكات قبل الحفظ.</p><p class="form-error" id="c-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" id="c-save">بدء الاشتراك</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelectorAll('[data-swap]').forEach(b => b.addEventListener('click', async () => {
        const [a, c] = b.dataset.swap.split(':');
        const res = await sb.rpc('coach_swap_items', { p_a: a, p_b: c });
        if (res.error) { m.querySelector('#c-error').textContent = U.friendly(res.error); return; }
        U.closeModal(); await reload(true); const fresh = st.data.orders.find(x => x.id === o.id); if (fresh) groupModal(fresh);
      }));
      m.querySelector('#c-save').addEventListener('click', async function () {
        const err = m.querySelector('#c-error'); U.busy(this, true, 'جاري الحفظ…');
        const chosen = [...m.querySelectorAll('select[data-item]')].map(s => ({ item: s.dataset.item, group: s.value }));
        for (const c of chosen) {
          const res = await sb.rpc('coach_start_item', { p_item: c.item, p_group: c.group });
          if (res.error) { U.busy(this, false); err.textContent = /not your group/.test(res.error.message) ? 'المجموعة دي مش مربوطة بحسابك.' : U.friendly(res.error); return; }
        }
        U.closeModal(); await reload(true);
        const lines = chosen.map(c => { const i = ready.find(x => x.id === c.item), p = d.playerMap.get(i.player_id), g = d.groups.find(x => x.id === c.group) || {}; const sl = U.slotsText(g.group_slots);
          return p.full_name + ': مجموعة ' + (g.name || '') + '، من ' + U.fmt(i.start_date) + ' إلى ' + U.fmt(i.end_date) + (sl ? '. المواعيد: ' + sl : ''); });
        waModal('بدأ الاشتراك', 'ابعت لولي الأمر تفاصيل المجموعة والمواعيد.', parent.phone || parent.username,
          'أهلًا ' + (parent.full_name || '') + '،\nتم تسجيل ' + (chosen.length > 1 ? 'أبنائك' : 'ابنك') + ' في أكاديمية عزم:\n' + lines.join('\n') + '\nالمكان: ' + U.VENUE + ' ' + U.MAP_URL + '\nتفاصيل الاشتراك في حسابك: ' + U.PORTAL_URL);
      });
    }

    function renewModal(p) {
      let method = 'salla';
      const start = p.last && p.last.end_date >= today() ? dayAfter(p.last.end_date) : today();
      const m = U.modal('<h3>تجديد اشتراك ' + esc(p.full_name) + '</h3><p class="muted">' + (p.last ? 'الاشتراك الحالي ينتهي ' + U.fmt(p.last.end_date) + '.' : '') + '</p>' +
        '<div class="c-methods"><button type="button" class="on" data-method-pick="salla">سرج (سلة)</button><button type="button" data-method-pick="cash">كاش</button><button type="button" data-method-pick="card">بطاقة</button></div>' +
        '<div class="field" id="c-order-field" style="margin-top:12px"><label for="c-order">رقم طلب سلة</label><input id="c-order" type="text" dir="ltr" autocomplete="off"></div>' +
        itemFields('edit', 0, { start_date: start, months: 1, amount: null }) + '<p class="form-error" id="c-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" id="c-save">تسجيل التجديد</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.c-item-head').remove();
      const box = m.querySelector('.c-item'); wireItem(box, p.group_id);
      m.querySelectorAll('[data-method-pick]').forEach(b => b.addEventListener('click', () => {
        method = b.dataset.methodPick; m.querySelectorAll('[data-method-pick]').forEach(x => x.classList.toggle('on', x === b));
        m.querySelector('#c-order-field').hidden = method !== 'salla';
      }));
      m.querySelector('#c-save').addEventListener('click', async function () {
        const v = readItem(box), err = m.querySelector('#c-error'), order = U.toDigits(m.querySelector('#c-order').value).replace(/\D/g, '');
        if (method === 'salla' && !/^\d{3,20}$/.test(order)) { err.textContent = 'اكتب رقم طلب سلة الجديد.'; return; }
        if (!v.start || !Number.isFinite(v.amount) || v.amount < 0) { err.textContent = 'اكتب قيمة الاشتراك وتاريخ البداية.'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.rpc('coach_renew', { p_player: p.id, p_method: method, p_order_no: method === 'salla' ? order : null, p_months: v.months, p_start: v.start, p_amount: v.amount, p_offer: v.offer });
        U.busy(this, false);
        if (res.error) { err.textContent = /exists|duplicate/.test(res.error.message) ? 'رقم الطلب ده متسجّل قبل كده.' : U.friendly(res.error); return; }
        U.closeModal(); await reload(true);
        const phone = p.parent?.phone || p.parent?.username;
        waModal('اتسجّل التجديد', 'ابعت لولي الأمر تأكيد التجديد.', phone,
          'أهلًا ' + (p.parent?.full_name || '') + '،\nتم تجديد اشتراك ' + p.full_name + ' في أكاديمية عزم (' + MONTHS_LABEL[v.months] + ') من ' + U.fmt(v.start) + ' إلى ' + U.fmt(subEnd(v.start, v.months)) + '.\nرقم الطلب: ' + res.data.order_no + '\nشكرًا لثقتك 🌟');
      });
    }

    /* ---------- الأحداث ---------- */
    function go(section) { if (section !== st.section) U.navPush({ kind: 'coach', section }); st.section = section; render(); }
    root.onclick = async e => {
      const t = e.target.closest('[data-coach-section], [data-coach-refresh], [data-coach-add], [data-coach-fix], [data-coach-filter], [data-coach-edit], [data-coach-delete], [data-coach-copy], [data-coach-renew], ' +
        '[data-uni-deliver], [data-uni-filter], [data-coach-att], [data-att-slot], [data-att-mark], [data-att-all], [data-att-save], [data-coach-month], [data-coach-report], [data-coach-report-wa], [data-coach-news-del]');
      if (!t || t.disabled) return;
      e.preventDefault();
      const d = st.data;
      if (t.dataset.uniDeliver) {
        const [id, on] = t.dataset.uniDeliver.split(':');
        if (on === '0' && !window.confirm('تلغي تسجيل التسليم؟')) return;
        U.busy(t, true, '…');
        const res = await sb.rpc('coach_uniform_deliver', { p_id: id, p_delivered: on === '1' });
        if (res.error) { U.busy(t, false); U.toast('تعذّر الحفظ'); return; }
        U.toast(on === '1' ? 'اتسجّل التسليم ✓' : 'اتلغى التسليم'); reload(true); return;
      }
      if (t.dataset.uniFilter) { st.uni = t.dataset.uniFilter; render(); return; }
      if (t.dataset.attMark) {
        // تعليم الحضور يتحدّث في مكانه من غير ما الصفحة ترجع لفوق
        const [pid, status] = t.dataset.attMark.split(':');
        st.att.marks[pid] = status;
        t.parentNode.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); });
        const c = root.querySelector('[data-att-counts]'); if (c) c.innerHTML = attCounts(attContext().roster);
        return;
      }
      if (t.hasAttribute('data-att-all')) {
        const { roster } = attContext();
        roster.forEach(p => { st.att.marks[p.id] = 'present'; });
        root.querySelectorAll('[data-att-mark]').forEach(b => { const on = b.dataset.attMark.endsWith(':present'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        const c = root.querySelector('[data-att-counts]'); if (c) c.innerHTML = attCounts(roster);
        return;
      }
      if (t.dataset.coachAtt) { const [g, date, start] = t.dataset.coachAtt.split('|'); attInit(g, date, start); if (st.section === 'attendance') render(); else go('attendance'); }
      else if (t.dataset.attSlot) { st.att.slot = t.dataset.attSlot; st.att.marks = null; render(); }
      else if (t.dataset.attSave) saveAttendance(t, t.dataset.attSave);
      else if (t.dataset.coachMonth) { st.month = t.dataset.coachMonth; render(); }
      else if (t.dataset.coachReport) { const p = d.playerMap.get(t.dataset.coachReport); if (p) reportModal(p); }
      else if (t.dataset.coachReportWa) { const r = d.reports.find(x => x.id === t.dataset.coachReportWa); if (r) reportWaModal(r); }
      else if (t.dataset.coachNewsDel) {
        if (!window.confirm('تحذف الإعلان ده؟ هيختفي من حسابات أولياء الأمور.')) return;
        const res = await sb.from('announcements').delete().eq('id', t.dataset.coachNewsDel);
        if (res.error) { U.toast('تعذّر الحذف'); return; }
        U.toast('اتحذف الإعلان'); reload(true);
      }
      else if (t.dataset.coachSection) go(t.dataset.coachSection);
      else if (t.hasAttribute('data-coach-refresh')) reload();
      else if (t.hasAttribute('data-coach-add')) addModal();
      else if (t.dataset.coachFix) { const [i, j] = t.dataset.coachFix.split('-').map(Number); fixes[i]?.actions[j]?.run?.(); }
      else if (t.dataset.coachFilter) { st.filter = t.dataset.coachFilter; render(); }
      else if (t.dataset.coachEdit) { const it = d.items.find(i => i.id === t.dataset.coachEdit); if (it) itemModal(it.order, it); }
      else if (t.dataset.coachCopy) { navigator.clipboard?.writeText(t.dataset.coachCopy).then(() => U.toast('اتنسخ الرقم'), () => {}); }
      else if (t.dataset.coachRenew) { const p = d.playerMap.get(t.dataset.coachRenew); if (p) renewModal(p); }
      else if (t.dataset.coachDelete) {
        if (!window.confirm('تحذف الطلب ده؟ هيتشال من المالية كمان.')) return;
        const res = await sb.rpc('coach_delete_order', { p_order: t.dataset.coachDelete });
        if (res.error) { U.toast(/in use/.test(res.error.message) ? 'ولي الأمر سجّل بالطلب ده، مينفعش يتحذف.' : 'تعذّر الحذف'); return; }
        U.toast('اتحذف الطلب'); reload(true);
      }
    };
    root.onchange = e => {
      const f = e.target.closest('[data-att-pick]');
      if (!f) return;
      if (!f.date.value) return;
      st.att = { group: f.group.value, date: f.date.value, slot: null, marks: null };
      render();
    };
    root.onsubmit = async e => {
      if (e.target.closest('[data-att-pick]')) { e.preventDefault(); return; }
      const news = e.target.closest('[data-coach-news-form]');
      if (news) {
        e.preventDefault();
        const el = news.elements, title = el.title.value.trim(), body = el.body.value.trim(), err = news.querySelector('#n-error'), btn = news.querySelector('button');
        err.textContent = '';
        if (!title || !body) { err.textContent = 'اكتب العنوان والتفاصيل.'; return; }
        U.busy(btn, true, 'جاري النشر…');
        const res = await sb.from('announcements').insert({ title, body, group_id: el.group.value || null, created_by: profile.id });
        U.busy(btn, false);
        if (res.error) { console.error(res.error); err.textContent = U.friendly(res.error); return; }
        U.toast('اتنشر الإعلان'); reload(true);
        return;
      }
      const f = e.target.closest('[data-coach-players-filter]');
      if (!f) return;
      e.preventDefault();
      st.search = f.search.value; st.group = f.group.value; st.pstate = f.pstate.value; render();
    };
    return reload();
  }

  window.AZM_COACH = { open, welcomeText };
})();
