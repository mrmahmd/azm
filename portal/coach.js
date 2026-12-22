/* لوحة المدرب: الرئيسية، التنبيهات، المشتركين الجدد (الطلبات)، المشتركين، مدفوعاتي
   المدرب يضيف الطلب بالمدة والمبلغ لكل ابن، وولي الأمر يكتب أسماء الأبناء وقت التسجيل،
   وبعد تفعيل الدعم الفني المدرب يختار المجموعة فيبدأ الاشتراك. */
(function () {
  'use strict';

  const MONTHS_LABEL = { 1: 'شهر', 2: 'شهران', 3: '3 أشهر', 6: '6 أشهر', 12: 'سنة' };
  const METHOD = { salla: 'سلة', cash: 'نقدًا', card: 'بطاقة' };
  const UI = window.AZM_APP_UI;
  // أقسام الشريط السفلي على الجوال، والباقي في «المزيد»
  const APP_TABS = [['home', 'الرئيسية'], ['attendance', 'الحضور'], ['reports', 'التقييم'], ['players', 'المشتركون']];
  const SECTIONS = [
    ['home', 'الرئيسية', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['alerts', 'التنبيهات والرسائل', '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'],
    ['new', 'المشتركون الجدد', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M18 8v6M15 11h6"/>'],
    ['players', 'المشتركون', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.6.1 4.6 1.8 5.3 4.5"/>'],
    ['attendance', 'الحضور', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8.5 14.5l2.5 2.5 4.5-5"/>'],
    ['reports', 'التقييمات', '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'],
    ['news', 'الإعلانات', '<path d="M3 11v3a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>'],
    ['uniforms', 'الزي', '<path d="M8 3 3.5 5.5 2 10l3 1.2V21h14v-9.8L22 10l-1.5-4.5L16 3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>'],
    ['payments', 'مدفوعاتي', '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'],
    ['trials', 'طلبات الحصة المجانية', '<path d="M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a1.5 1.5 0 0 0 0 3V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a1.5 1.5 0 0 0 0-3z"/><path d="M15 7v2M15 11v2M15 15v2"/>'],
    ['manage', 'إدارة اللاعبين', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.4 0 2.7.4 3.8 1.1"/><circle cx="18" cy="17" r="2.5"/><path d="M18 12.5v2M18 19.5v2M13.5 17h2M20.5 17h2"/>']
  ];
  const KIDS_ICON = '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><circle cx="12" cy="12" r="2.3"/><path d="M8 18c.6-2 2-3 4-3s3.4 1 4 3"/>';
  const E = window.AZM_EVAL;
  const ATT = { present: ['حاضر', 'ok'], absent: ['غائب', 'bad'], excused: ['بعذر', 'warn'] };
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const numFmt = new Intl.NumberFormat('ar-SA-u-nu-latn', { maximumFractionDigits: 2 });
  const money = n => numFmt.format(Number(n) || 0) + ' ريال';
  const SIGNUP_URL = 'https://azm.sorog.net/portal/#signup';
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';

  // رسالة الواتساب لولي الأمر بعد إضافة الطلب
  // lines: سطر لكل ابن فيه مجموعته ومدربه (لو اتحددت)
  function welcomeText(order, kids, lines) {
    return 'السلام عليكم ورحمة الله،\nمعك أكاديمية عزم لكرة القدم.\nشكرًا لاشتراكك في الأكاديمية، ونتشرف بانضمام ' + (kids > 1 ? 'أبنائك' : 'ابنك') + ' لنا 🌟\n\n' +
      (lines && lines.length ? 'تفاصيل الاشتراك:\n' + lines.map(l => '• ' + l).join('\n') + '\n\n' : '') +
      'باقي خطوة وحدة: أنشئ حسابك من الرابط:\n' + SIGNUP_URL + '\n\nاكتب رقم الطلب: ' + order + '\nوسجّل برقم جوالك هذا.\n' +
      (kids > 1 ? 'طلبك يشمل ' + kids + ' أبناء، سجّلهم كلهم في نفس الخطوة.\n' : '') +
      '\nبعد تفعيل حسابك تتابع الاشتراك ومواعيد الحصص من حسابك.';
  }

  // سطر لكل ابن: مجموعته ومدربه ومدته (للرسائل). groups: [{id,name,coach_id}], coaches: [{id,full_name}]
  const captainName = n => { n = (n || '').trim(); return !n ? '' : /^(كابتن|الكابتن)/.test(n) ? n : 'كابتن ' + n; };
  function orderLines(items, groups, coaches) {
    if (!(items || []).some(i => i.group_id || i.group)) return null;
    return items.slice().sort((a, b) => (a.position || 0) - (b.position || 0)).map((i, n) => {
      const g = groups.find(x => x.id === (i.group_id || i.group)), c = g && coaches.find(x => x.id === g.coach_id);
      return 'الابن ' + (n + 1) + ': ' + (g ? 'مجموعة ' + g.name + (c ? ' مع ' + captainName(c.full_name) : '') : 'ستُحدَّد المجموعة قريبًا') + (i.months ? '، ' + MONTHS_LABEL[i.months] : '');
    });
  }

  function open({ sb, profile, root, ui, section, preview = false }) {
    const U = ui;
    const esc = U.esc;
    const isSupport = profile.role === 'support';
    const st = { section: section === 'expenses' || section === 'custody' || (section === 'more' && UI) || SECTIONS.some(s => s[0] === section) ? section : 'home', data: null, filter: 'all', search: '', group: '', pstate: '', att: null, month: null };
    const expenses = window.AZM_EXPENSES;
    const expenseState = { month: null, rows: undefined, version: 0, custody: undefined };
    const FIN = window.AZM_FINANCE;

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
    // التجميد اللي واقع فيه اليوم ده (الولد مش بيتحسب في الحضور، والنهاية اتمدّت بعدد الحصص)
    function frozenOn(p, date) {
      for (const s of p.subscriptions || []) for (const f of s.subscription_freezes || s.freezes || []) if (f.start_date <= date && f.end_date >= date) return f;
      return null;
    }
    function badge(text, kind) { return '<span class="st st-' + kind + '">' + esc(text) + '</span>'; }
    // رسائل أولياء الأمور عند الكابتن المسؤول عن اللاعبين (شادي، إعداد player_managers)، والدعم الفني احتياطي. باقي المدربين ما يشوفوش أزرار الواتساب
    function canSend() { return isSupport || Boolean(st.data?.canManage); }
    function wa(phone, text) { return canSend() && U.validPhone(phone || '') ? U.waLink(phone, text) : null; }
    function waModal(title, intro, phone, msg) { if (canSend()) U.waModal(title, intro, phone, msg); else U.toast(title + ' ✓ والدعم الفني هيبلّغ ولي الأمر'); }

    /* ---------- البيانات ---------- */
    const PLAYER_FIELDS = 'id, full_name, birth_date, status, group_id, parent_id, created_at, parent:profiles!players_parent_id_fkey(id, full_name, username, phone, status), subscriptions(id, plan, start_date, end_date, subscription_freezes(id, start_date, end_date))';
    async function loadData() {
      const since = shiftMonth(monthStart(today()), -3);
      const [groups, orders, players, sessions, reports, news, uniforms, coaches, startSet, regSet, orderKids, expenseSet, manageSet, priceSet] = await Promise.all([
        sb.from('groups').select('id, name, color, coach_id, is_active, group_slots(weekday, start_time, end_time)').eq('is_active', true).order('name'),
        sb.from('salla_orders').select('id, order_no, method, kind, phone, status, created_at, created_by, coach_id, request_id, request:registration_requests(status), order_items(id, position, months, start_date, end_date, amount, is_offer, player_id, subscription_id, payment_id, group_id)').order('created_at', { ascending: false }),
        // guardian_name/phone للاعب اللي أضافه الكابتن مباشرة (بدون حساب)؛ قبل تحديث قاعدة البيانات نقرأ من غيرهم
        sb.from('players').select(PLAYER_FIELDS + ', guardian_name, guardian_phone').neq('status', 'archived').order('full_name')
          .then(r => r.error ? sb.from('players').select(PLAYER_FIELDS).neq('status', 'archived').order('full_name') : r),
        sb.from('sessions').select('id, group_id, date, start_time, end_time, is_cancelled, attendance(player_id, status, excuse, excuse_at)').gte('date', since).order('date', { ascending: false }),
        sb.from('player_evaluations').select(E ? E.FIELDS + ', updated_at' : 'id'),
        sb.from('announcements').select('id, title, body, group_id, created_by, created_at').order('created_at', { ascending: false }).limit(60),
        sb.from('uniform_orders').select('id, player_id, order_no, size, status, amount, confirmed_at, delivered_at, source, pay_method, note, player:players(full_name, group_id), parent:profiles!uniform_orders_parent_id_fkey(full_name, username, phone)')
          .in('status', ['confirmed', 'delivered']).order('confirmed_at', { ascending: false }),
        sb.from('profiles').select('id, full_name').eq('role', 'coach').eq('status', 'active').order('full_name'),
        sb.from('settings').select('value').eq('key', 'academy_start').maybeSingle(),
        sb.from('settings').select('value').eq('key', 'registrar_coaches').maybeSingle(),
        sb.rpc('coach_order_kids'),
        expenses && profile.role === 'coach' ? sb.from('settings').select('value').eq('key', 'expense_coaches').maybeSingle() : { data: null },
        sb.rpc('can_manage_players'),
        sb.from('settings').select('value').eq('key', 'uniform_price').maybeSingle()
      ]);
      // إدارة لاعبين الأكاديمية كلها (شادي، إعداد player_managers): القائمة من دالة بتشوف كل المجموعات
      const canManage = !manageSet.error && manageSet.data === true;
      const [manage, absences, trials] = canManage ? await Promise.all([sb.rpc('manage_players'), sb.rpc('manage_absences'), sb.rpc('trial_list')]) : [null, null, null];
      if (trials && trials.error) console.error(trials.error);
      if (absences && absences.error) console.error(absences.error);
      if (manage && manage.error) console.error(manage.error);
      if (uniforms.error) console.error(uniforms.error);
      if (reports.error) console.error(reports.error);
      for (const r of [groups, orders, players, sessions, news]) if (r.error) throw r.error;
      const t = today();
      // اللاعب المباشر: بيانات وليّ الأمر من سجل اللاعب نفسه، فكل الشاشات (الواتساب، البحث) تشتغل زي الباقي
      // ابن الكابتن المربوط بحسابه: التواصل بيفضل على الجوال المسجّل في سجل اللاعب
      for (const p of players.data) if (p.guardian_phone && !U.validPhone(p.parent?.phone || p.parent?.username || '')) p.parent = { full_name: p.guardian_name || '', phone: p.guardian_phone, status: 'direct' };
      const mine = groups.data.filter(g => isSupport || g.coach_id === profile.id);
      // أبناء الكابتن نفسه: لوحة ولي الأمر بتاعته. واللي مع مدرب تاني ما يدخلش في قائمة مشتركيه
      const myKids = isSupport ? [] : players.data.filter(p => p.parent_id === profile.id);
      players.data = players.data.filter(p => !myKids.includes(p) || !p.group_id || mine.some(g => g.id === p.group_id));
      const playerMap = new Map(players.data.map(p => [p.id, p]));
      // أسماء أبناء الطلبات اللي سجّلتها، حتى لو راحوا مجموعة مدرب تاني
      const kidNames = new Map(((orderKids && !orderKids.error && orderKids.data) || []).map(k => [k.player_id, k]));
      for (const p of players.data) {
        const subs = (p.subscriptions || []).slice().sort((a, b) => a.end_date.localeCompare(b.end_date));
        const current = subs.filter(s => s.start_date <= t && s.end_date >= t).pop();
        const upcoming = subs.find(s => s.start_date > t);
        const last = subs[subs.length - 1];
        p.current = current; p.upcoming = upcoming; p.last = last;
        p.left = last ? Math.round((new Date(last.end_date) - new Date(t)) / 864e5) : null;
        p.freeze = frozenOn(p, t);
        p.state = p.status === 'pending' ? 'waiting' : current ? (p.freeze ? 'frozen' : p.left <= 7 ? 'soon' : 'active') : upcoming ? 'upcoming' : last ? 'expired' : 'none';
      }
      const items = [];
      for (const o of orders.data) for (const i of o.order_items || []) items.push(Object.assign(i, { order: o }));
      orders.data.forEach(o => (o.order_items || []).sort((a, b) => a.position - b.position));
      const mineIds = new Set(mine.map(g => g.id));
      const mySessions = sessions.data.filter(s => mineIds.has(s.group_id))
        .sort((a, b) => b.date.localeCompare(a.date) || b.start_time.localeCompare(a.start_time));
      const myPlayers = players.data.filter(p => p.status === 'active' && mineIds.has(p.group_id));
      const myNews = news.data.filter(n => isSupport || !n.group_id || mineIds.has(n.group_id));
      // الطلب بتاع المدرب اللي اتسجّل باسمه، والقديم (من غير مدرب) يظهر للكل، واللي سجّله لمدرب تاني يفضل ظاهر له للمتابعة
      const allOrders = orders.data;
      const ordersMine = allOrders.filter(o => isSupport || o.created_by === profile.id || o.coach_id === profile.id);
      return { groups: mine, myKids, allGroups: groups.data, orders: ordersMine, allOrders, coaches: coaches.error ? [] : coaches.data,
        academyStart: startSet.data && typeof startSet.data.value === 'string' ? startSet.data.value : '',
        // تسجيل المشتركين الجدد: الدعم الفني، والمدربين اللي في إعداد registrar_coaches (شادي). لو الإعداد مش موجود، كل المدربين
        canRegister: isSupport || !(regSet.data && Array.isArray(regSet.data.value)) || regSet.data.value.includes(profile.id), players: players.data, playerMap, kidNames, items,
        canViewExpenses: Array.isArray(expenseSet.data?.value) && expenseSet.data.value.includes(profile.id),
        sessions: mySessions, evals: reports.error ? [] : reports.data, evalsOff: Boolean(reports.error), news: myNews, myPlayers, uniforms: uniforms.error ? [] : uniforms.data,
        absences: absences && !absences.error ? absences.data || [] : [],
        trials: trials && !trials.error ? trials.data : null,
        canManage, manage: canManage && manage && !manage.error ? manage.data || [] : canManage ? null : [],
        uniformPrice: Number(priceSet && !priceSet.error && priceSet.data ? priceSet.data.value : 99) || 99 };
    }

    const captain = captainName;
    function groupLabel(gid, short) {
      const g = (st.data?.allGroups || []).find(x => x.id === gid); if (!g) return '';
      const c = (st.data?.coaches || []).find(x => x.id === g.coach_id);
      return (short ? '' : 'مجموعة ') + g.name + (c ? (short ? ' · ' : ' مع ') + captain(c.full_name) : '');
    }
    function kidLines(items) { return orderLines(items, st.data?.allGroups || [], st.data?.coaches || []) || []; }
    function orderWelcome(o) { const its = o.order_items || []; return welcomeText(o.order_no, its.length, orderLines(its, st.data?.allGroups || [], st.data?.coaches || [])); }
    // اختيار المجموعة وربط المدرب عند اللي سجّل المشترك بس (شادي)، مش عند باقي المدربين ولا الدعم الفني
    function canStart(o) { return !isSupport && o.created_by === profile.id; }
    function coachName(id) { const c = (st.data?.coaches || []).find(x => x.id === id); return c ? c.full_name : 'مدرب آخر'; }
    function orderState(o) {
      const its = o.order_items || [];
      if (o.status === 'available') return ['بانتظار تسجيل ولي الأمر', 'off'];
      if (o.kind === 'renewal') return ['تجديد', 'ok'];
      if (o.request?.status === 'pending') return ['سجّل، بانتظار التفعيل', 'warn'];
      if (o.request?.status === 'rejected') return ['رُفض الطلب', 'bad'];
      if (its.some(i => !i.subscription_id)) return ['مفعّل، ناقص المجموعة', 'warn'];
      return ['ساري', 'ok'];
    }
    function kidLabel(i, d) { const p = i.player_id && (d.playerMap.get(i.player_id) || d.kidNames.get(i.player_id)); return p ? p.full_name : 'الابن ' + i.position; }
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
      const trials = trialNew(d);
      if (trials.length) add('high', trials.length === 1 ? 'طلب حصة مجانية من ' + trials[0].parent_name : trials.length + ' طلبات حصة مجانية بانتظار المراجعة',
        'أقدم طلب: ' + trials[0].kid_name + '، ' + dayName(trials[0].date) + '، سجّل ' + trialAgo(trials[0].created_at) + '.',
        [{ label: 'مراجعة الطلبات', run: () => { st.trialFilter = 'new'; go('trials'); if (trials.length === 1) trialModal(trials[0].id); }, primary: true }]);
      for (const o of d.orders) {
        if (!canStart(o)) continue;
        const waiting = (o.order_items || []).filter(i => i.player_id && !i.subscription_id);
        if (!waiting.length) continue;
        const kids = waiting.map(i => d.playerMap.get(i.player_id)).filter(Boolean);
        if (!kids.length) continue;
        const parent = kids[0].parent || {};
        const names = kids.map(k => k.full_name).join(' و');
        if (!(parent.status === 'active' && o.request?.status === 'approved')) {
          if (o.request?.status === 'pending') add('low', names + ': سجّل وبانتظار تفعيل الدعم الفني', 'طلب ' + o.order_no + '. بمجرد أن يفعّل الدعم الحساب سيظهر لك هنا لتختار المجموعة والمدرب حسب العمر.', []);
          continue;
        }
        const incomplete = waiting.filter(i => i.months == null || i.payment_id == null);
        if (incomplete.length) {
          add('high', names + ': تنقصه المدة والمبلغ والمجموعة', 'الطلب ' + o.order_no + ' سُجّل قبل نظام المدرب. اكتب المدة والمبلغ لكل ابن، ثم اختر المجموعة.',
            [{ label: 'إكمال الاشتراك', run: () => itemModal(o, incomplete[0]), primary: true }]);
        } else {
          add('high', names + ': لم تُختر المجموعة والمدرب بعد', 'الدعم الفني فعّل حساب ' + (parent.full_name || 'ولي الأمر') + '. اختر المجموعة حسب العمر، وسينتقل اللاعب إلى مدربها ويبدأ الاشتراك بالتواريخ المسجّلة.',
            [{ label: 'اختيار المجموعة والمدرب', run: () => groupModal(o), primary: true }]);
        }
      }
      for (const o of d.orders) {
        if (o.status !== 'available' || Date.now() - new Date(o.created_at).getTime() < 2 * 864e5) continue;
        const n = (o.order_items || []).length;
        add('mid', 'طلب ' + o.order_no + ' لم يسجّل وليّ الأمر بعد', 'أُضيف ' + U.fmt(o.created_at.slice(0, 10)) + '. يمكنك تذكيره برسالة التسجيل.',
          [wa(o.phone, orderWelcome(o)) ? { label: 'واتساب', href: wa(o.phone, orderWelcome(o)) } : null]);
      }
      for (const p of d.players) {
        if (p.status !== 'active' || !p.last || p.upcoming) continue;
        if (!isSupport && !d.groups.some(g => g.id === p.group_id)) continue;
        if (p.left > 7 || p.left < -30) continue;
        add(p.left < 0 ? 'high' : 'mid', p.left < 0 ? 'اشتراك ' + p.full_name + ' انتهى منذ ' + (-p.left) + ' يوم' : p.left === 0 ? 'اشتراك ' + p.full_name + ' ينتهي اليوم' : 'اشتراك ' + p.full_name + ' ينتهي بعد ' + p.left + ' يوم',
          'آخر اشتراك ينتهي ' + U.fmt(p.last.end_date) + '. لو ولي الأمر جدّد سجّل التجديد.',
          [{ label: 'تجديد', run: () => renewModal(p), primary: true },
           followUp(p.id, 'renew'),
           canWa(waPlayer(p.id)) && canRenewMsg(waPlayer(p.id)) ? { label: 'تذكير واتساب', wa: true, run: () => waMenu(p.id, 'renew') } : null]);
      }
      // الحضور: حصص فاتت من غير تسجيل، وأعذار أولياء الأمور، والغياب المتكرر
      const miss = attMissing(d);
      if (miss.length) {
        const last = miss[miss.length - 1];
        add('high', miss.length === 1 ? 'حضور حصة لم يُسجَّل بعد' : miss.length + ' حصص لم يُسجَّل حضورها بعد',
          miss.slice(-3).reverse().map(x => x.g.name + ' ' + dayName(x.date)).join('، ') + (miss.length > 3 ? '، وغيرها' : '') + '.',
          [{ label: 'سجّل الحضور', run: () => { attOpen(last.g.id, last.date, last.s.start_time); go('attendance'); }, primary: true }]);
      }
      for (const s of d.sessions) for (const r of s.attendance || []) {
        if (r.status !== 'absent' || !r.excuse) continue;
        const p = d.playerMap.get(r.player_id); if (!p) continue;
        add('mid', 'عذر غياب من ولي أمر ' + p.full_name, dayName(s.date) + ': «' + r.excuse + '»',
          [{ label: 'قبول العذر', run: () => acceptExcuse(s.id, r.player_id), primary: true }, { label: 'فتح الحصة', run: () => { attOpen(s.group_id, s.date, s.start_time); go('attendance'); } }]);
      }
      for (const p of d.myPlayers) {
        const last2 = d.sessions.filter(s => !s.is_cancelled && (s.attendance || []).some(r => r.player_id === p.id)).slice(0, 2);
        if (last2.length < 2 || !last2.every(s => s.attendance.find(r => r.player_id === p.id).status === 'absent')) continue;
        const phone = p.parent?.phone || p.parent?.username;
        const msg = 'أهلًا ' + (p.parent?.full_name || '') + '،\nمعك أكاديمية عزم. حبّينا نطمّن على ' + p.full_name.split(' ')[0] + '، لاحظنا غيابه آخر حصتين (' + dayName(last2[1].date) + ' و' + dayName(last2[0].date) + '). نتمنى يكون بخير 🌟\nلو فيه عذر تقدر تكتبه من حسابك: ' + U.PORTAL_URL;
        add('mid', p.full_name + ' غاب آخر حصتين', 'غاب ' + dayName(last2[1].date) + ' و' + dayName(last2[0].date) + '. ' + (canSend() ? 'تواصل مع وليّ الأمر للاطمئنان عليه.' : 'الدعم الفني يتابع مع وليّ الأمر.'),
          [followUp(p.id, 'absent'), wa(phone, msg) ? { label: 'واتساب', href: wa(phone, msg) } : null]);
      }
      const due = E && !d.evalsOff ? d.myPlayers.filter(p => evalState(d, p).due) : [];
      if (due.length) add('mid', due.length === 1 ? due[0].full_name + ' يحتاج إلى تقييم مبدئي' : due.length + ' لاعبين يحتاجون إلى تقييم مبدئي',
        (due.length > 1 ? due.slice(0, 4).map(p => p.full_name.split(' ').slice(0, 2).join(' ')).join('، ') + (due.length > 4 ? '، وغيرهم' : '') + '. ' : '') + 'التقييم يُكتب بعد أول حصتين أو ثلاث.',
        [{ label: 'اكتب التقييم', run: () => { if (due.length === 1) { openEval('initial|' + due[0].id); return; } st.evalTab = 'initial'; go('reports'); }, primary: true }]);
      const order = { high: 0, mid: 1, low: 2 };
      return list.sort((a, b) => order[a.level] - order[b.level]);
    }

    /* ---------- الهيكل ---------- */
    function shell(body) {
      const d = st.data;
      if (st.section === 'home' && d) body = '<ntf-card></ntf-card>' + body;
      const nNew = d ? d.orders.filter(o => o.status === 'available').length : 0;
      const shown = SECTIONS.filter(([key]) => (key !== 'manage' && key !== 'trials') || d?.canManage);
      const count = key => key === 'new' ? nNew : key === 'trials' ? trialNew(d).length : key === 'uniforms' && d ? d.uniforms.filter(u => u.status === 'confirmed').length : key === 'reports' && d && E && !d.evalsOff ? d.myPlayers.filter(p => evalState(d, p).due).length : 0;
      const name = (key, label) => key === 'payments' && d?.canViewExpenses ? 'المالية' : label;
      const here = st.section === 'expenses' || st.section === 'custody' ? 'payments' : st.section;
      const nav = shown.map(([key, label, path]) => {
        const n = count(key), active = here === key, title = name(key, label);
        return '<a href="#" data-coach-section="' + key + '"' + (active ? ' class="on" aria-current="page"' : '') + '>' + icon(path) + '<span>' + title + (n ? ' <em class="count">' + n + '</em>' : '') + (key === 'alerts' ? '<ntf-count></ntf-count>' : '') + '</span></a>';
      }).join('') + (d?.myKids?.length ? '<a href="#" data-my-kids>' + icon(KIDS_ICON) + '<span>أبنائي</span></a>' : '') + (isSupport ? '<button type="button" class="btn btn-ghost btn-sm" data-support-home>لوحة الدعم الفني</button>' : '');
      let appBar = '', appTabs = '';
      if (UI) {
        const rest = shown.filter(([key]) => key !== 'alerts' && !APP_TABS.some(t => t[0] === key)), inTabs = APP_TABS.some(t => t[0] === here), cur = shown.find(([key]) => key === here);
        appBar = UI.bar({ title: cur ? name(cur[0], cur[1]) : 'المزيد', back: inTabs || here === 'more' ? '' : 'data-coach-section="' + (here === 'alerts' ? 'home' : 'more') + '"', refresh: 'data-coach-refresh',
          extra: here === 'alerts' ? '' : '<button type="button" class="app-bell" data-coach-section="alerts" aria-label="التنبيهات والرسائل">' + icon(shown.find(s => s[0] === 'alerts')[2]) + '<ntf-count></ntf-count></button>' });
        appTabs = UI.tabs({ attr: 'data-coach-section', current: inTabs ? here : here === 'alerts' ? 'home' : 'more',
          items: APP_TABS.map(([key, label]) => [key, label, icon(shown.find(s => s[0] === key)[2]), count(key)]).concat([['more', 'المزيد', UI.icons.more, count('new') + count('uniforms') + count('trials')]]) });
        if (here === 'more') body = UI.more({ name: profile.full_name, role: (U.ROLE_NAMES[profile.role] || '') + ' · ' + profile.username, attr: 'data-coach-section',
          items: rest.map(([key, label, path]) => [key, name(key, label), icon(path), count(key)]),
          extra: (window.AZM_NOTIFY ? UI.moreRow('data-ntf-open="center"', 'إرسال تنبيه', window.AZM_NOTIFY.SEND) : '') + (d?.myKids?.length ? UI.moreRow('data-my-kids', 'أبنائي', icon(KIDS_ICON)) : '') + (isSupport ? UI.moreRow('data-support-home', 'لوحة الدعم الفني', UI.icons.back) : '') });
      }
      return '<div class="shell coach-shell app-shell" data-view="' + st.section + '">' + appBar + '<aside class="side"><div class="side-head"><img src="' + U.LOGO + '" alt=""><div><b>أكاديمية عزم</b><span>لوحة المدرب</span></div></div><nav aria-label="أقسام لوحة المدرب">' + nav + '</nav></aside>' +
        '<main class="main"><div class="topbar"><div class="who"><img src="' + U.LOGO + '" alt="أكاديمية عزم"><div><h1>' + esc(profile.full_name || '') + '<span class="role-badge">' + esc(U.ROLE_NAMES[profile.role] || '') + '</span></h1><p class="num">' + esc(profile.username) + '</p></div></div>' +
        '<div class="prow-actions"><button class="btn btn-ghost btn-sm" type="button" data-coach-refresh>تحديث</button><button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button></div></div>' + body + '</main>' + appTabs + '</div>';
    }
    function actionsHtml(actions, prefix) {
      return actions.map((a, j) => a.html ? a.html : a.href ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(a.href) + '">' + esc(a.label) + '</a>'
        : '<button type="button" class="btn ' + (a.primary ? 'btn-gold' : a.wa ? 'btn-wa' : 'btn-ghost') + ' btn-sm" data-coach-fix="' + prefix + '-' + j + '">' + esc(a.label) + '</button>').join('');
    }
    let fixes = [];
    function alertList(list, limit) {
      fixes = list;
      const lvl = { high: ['مهم', 'warn'], mid: ['متابعة', 'info'], low: ['للعلم', 'off'] };
      const shown = limit ? list.slice(0, limit) : list;
      return shown.length ? '<div class="c-list">' + shown.map((a, i) => '<article class="c-card c-' + a.level + '"><div class="c-head">' + badge(lvl[a.level][0], lvl[a.level][1]) + '<h3>' + esc(a.title) + '</h3></div><p class="muted">' + esc(a.detail) + '</p>' +
        (a.actions.length ? '<div class="prow-actions">' + actionsHtml(a.actions, i) + '</div>' : '') + '</article>').join('') + '</div>'
        : '<p class="empty">لا توجد مهام حاليًا 👌</p>';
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
        '<div class="kpi" style="--c:var(--gold)"><b>' + list.filter(a => a.level !== 'low').length + '</b><span>مهمة تحتاج إلى إجراء</span></div>' +
        '<div class="kpi" style="--c:var(--yellow)"><b>' + soon + '</b><span>اشتراك ينتهي خلال 7 أيام</span></div>' +
        '<div class="kpi" style="--c:var(--blue)"><b>' + d.orders.filter(o => o.status === 'available').length + '</b><span>طلب بانتظار تسجيل وليّ الأمر</span></div></div>' +
        '<div class="prow-actions" style="margin-bottom:18px">' + (d.canRegister ? '<button type="button" class="btn btn-gold" data-coach-add>+ إضافة مشترك جديد</button>' : '') + '<button type="button" class="btn btn-ghost" data-coach-section="alerts" data-ntf-show="todo">كل المهام</button></div>' +
        '<section class="c-block"><h3>حصص اليوم</h3>' + (sessions.length ? '<ul class="c-sessions">' + sessions.map(({ g, s }) =>
          '<li><b>' + esc(g.name) + '</b><span>' + U.t12(s.start_time) + ' إلى ' + U.t12(s.end_time) + '</span><span class="muted">' + d.players.filter(p => p.group_id === g.id && (p.state === 'active' || p.state === 'soon')).length + ' لاعب</span>' +
          '<button type="button" class="btn btn-gold btn-sm" data-coach-att="' + g.id + '|' + t + '|' + s.start_time + '">' + (sessionOf(g.id, t, s.start_time) ? 'تعديل الحضور' : 'تسجيل الحضور') + '</button></li>').join('') + '</ul>'
          : '<p class="empty">لا توجد حصص اليوم.</p>') + '</section>' + reportBanner(d) +
        '<section class="c-block"><h3>أهم المهام</h3>' + alertList(list, 3) + '</section>';
    }
    /* ---------- «المتابعة» (لشادي والدعم): تنبيه جاهز على جوال ولي الأمر للي اشتراكه بيخلص أو ابنه غاب ---------- */
    const absenceOf = id => (st.data?.absences || []).find(a => a.player === id);
    // اشتراكه يخلص خلال 7 أيام، أو خلص من أسبوعين أو أقل ولم يجدد
    const renewSoon = p => p.status === 'active' && !!p.last && !p.last.is_free && (p.state === 'soon' || (p.state === 'expired' && p.left >= -14));
    const hasAccount = p => p.parent?.status === 'active';
    function renewNote(p) {
      const end = dayName(p.last.end_date);
      return { kind: 'renew', go: 'subscription', marks: ['renew:' + remindKey(p)], ids: [p.id],
        title: p.left < 0 ? '⏳ اشتراك {اللاعب} خلص' : p.left === 0 ? '⏳ آخر يوم في اشتراك {اللاعب}' : '⏳ اشتراك {اللاعب} قرّب يخلص',
        body: p.left < 0 ? 'انتهى ' + end + '. جدّد علشان يرجع يكمّل التمرين مع مجموعته.' : 'ينتهي ' + (p.left === 0 ? 'النهارده' : end) + '. جدّد دلوقتي علشان مكانه في المجموعة يفضل محجوز.' };
    }
    function absentNote(p) {
      const a = absenceOf(p.id);
      return { kind: 'absent', go: 'alerts', marks: ['absent:' + p.id + ':' + a.date], ids: [p.id], title: '💚 افتقدنا {اللاعب} في التمرين',
        body: (a.missed > 1 ? 'غاب آخر ' + sessionsLabel(a.missed) : 'غاب عن تمرين ' + dayName(a.date)) + '. نتمنى يكون بخير، ولو فيه عذر ابعته من التطبيق.' };
    }
    // اللاعب المباشر ولي أمره من غير حساب: التنبيه مش هيوصله، والواتساب هو البديل
    function followUp(id, kind) {
      if (!window.AZM_NOTIFY || !canSend() || preview) return null;
      const p = waPlayer(id);
      if (!p || p.is_mine || !hasAccount(p) || !(kind === 'absent' ? absenceOf(id) : renewSoon(p))) return null;
      return { html: window.AZM_NOTIFY.quick(kind === 'absent' ? absentNote(p) : renewNote(p)) };
    }
    function followRows(d) {
      const rows = manageRows(d).filter(p => p.status === 'active' && !p.is_mine);
      return { renew: rows.filter(renewSoon).sort((a, b) => a.left - b.left), absent: d.absences.map(a => rows.find(p => p.id === a.player)).filter(Boolean) };
    }
    function followHtml({ renew, absent }) {
      const days = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + (n <= 10 ? ' أيام' : ' يوم');
      const line = (p, kind, tag) => '<li><div><b>' + esc(p.full_name) + '</b>' + tag + '<p>' + esc((p.group_id ? groupLabel(p.group_id, true) : 'بدون مجموعة') + (hasAccount(p) ? '' : ' · ولي الأمر بدون حساب، ابعت له واتساب')) + '</p></div><div class="prow-actions">' +
        (followUp(p.id, kind)?.html || '') + (canWa(p) ? '<button type="button" class="btn btn-wa btn-sm" data-wa-player="' + p.id + '" data-wa-open="' + kind + '">واتساب</button>' : '') + '</div></li>';
      const bulk = (list, note, text) => {
        const reach = list.filter(hasAccount);
        return reach.length < 2 || preview ? '' : window.AZM_NOTIFY.quick(Object.assign({ all: true, ids: reach.map(p => p.id), marks: reach.map(p => note(p).marks[0]) }, text));
      };
      const block = (title, list, all, rows, empty) => '<section class="ntf-follow"><header><h3>' + title + ' <small>' + list.length + '</small></h3>' + all + '</header>' + (list.length ? '<ul>' + rows.join('') + '</ul>' : '<p class="empty">' + empty + '</p>') + '</section>';
      return block('اشتراكهم قرّب يخلص', renew,
          bulk(renew, renewNote, { kind: 'renew', go: 'subscription', title: '⏳ تجديد اشتراك {اللاعب}', body: 'معاد تجديد الاشتراك وصل. جدّد دلوقتي علشان المكان في المجموعة يفضل محجوز.' }),
          renew.map(p => line(p, 'renew', p.left < 0 ? badge('خلص من ' + days(-p.left), 'bad') : badge(p.left === 0 ? 'آخر يوم' : 'باقي ' + days(p.left), 'warn'))), 'مفيش اشتراكات قرّبت تخلص 👌') +
        block('غابوا عن آخر تمرين', absent,
          bulk(absent, absentNote, { kind: 'absent', go: 'alerts', title: '💚 افتقدنا {اللاعب} في التمرين', body: 'نتمنى يكون كل شيء بخير. لو فيه عذر ابعته من التطبيق، ومستنيينكم التمرين الجاي!' }),
          absent.map(p => { const a = absenceOf(p.id); return line(p, 'absent', badge(a.missed > 1 ? 'غاب ' + sessionsLabel(a.missed) + ' ورا بعض' : 'غاب ' + dayName(a.date), a.missed > 1 ? 'bad' : 'warn')); }), 'مفيش غياب من غير عذر 👌') +
        '<p class="ntf-hint">المنصة بتنبّه ولي الأمر لوحدها بعد تسجيل الغياب، وقبل نهاية الاشتراك بـ 3 أيام. الأزرار دي لتذكير زيادة منك.</p>';
    }
    function viewAlerts(d) {
      const list = alerts(d), todo = alertList(list);
      if (!window.AZM_NOTIFY) return '<h2 class="page-title">المهام</h2>' + todo;
      const before = [['todo', 'المهام', list.filter(a => a.level !== 'low').length, todo]];
      if (canSend() && d.manage) { const f = followRows(d); before.push(['follow', 'المتابعة', f.renew.length + f.absent.length, followHtml(f)]); }
      return window.AZM_NOTIFY.page({ before });
    }
    /* ---------- «طلبات الحصة المجانية» (لشادي والدعم): الأقدم أولًا، مراجعة ثم موافقة ثم رسالة واتساب ---------- */
    const trialNew = d => (d?.trials?.rows || []).filter(r => r.status === 'new');
    const trialAge = n => n + (n <= 10 ? ' سنوات' : ' سنة');
    const trialTime = s => 'من ' + U.t12(s.start).replace(/ [صم]$/, '') + ' إلى ' + U.t12(s.end).replace(/ ص$/, ' صباحًا').replace(/ م$/, ' مساءً');
    const trialPast = r => new Date(r.date + 'T' + r.start) < new Date();
    function trialAgo(at) {
      const m = Math.max(0, Math.round((Date.now() - new Date(at)) / 6e4)), h = Math.round(m / 60), days = Math.round(h / 24);
      return m < 2 ? 'الآن' : m < 60 ? 'منذ ' + m + ' دقيقة' : h < 24 ? 'منذ ' + (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + (h <= 10 ? ' ساعات' : ' ساعة')) : 'منذ ' + (days === 1 ? 'يوم' : days === 2 ? 'يومين' : days + (days <= 10 ? ' أيام' : ' يومًا'));
    }
    function trialGroup(age) {
      let best = null;
      for (const g of st.data.allGroups) { const n = parseInt((g.name.match(/\d+/) || [])[0], 10); if (n && age < n && (!best || n < best.n)) best = { id: g.id, n }; }
      return best ? groupLabel(best.id, true) : '';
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
    function viewTrials(d) {
      const all = d.trials?.rows;
      if (!all) return '<h2 class="page-title">طلبات الحصة المجانية</h2><p class="empty">تعذّر تحميل الطلبات. اضغط «تحديث».</p>';
      const f = st.trialFilter || 'new', list = all.filter(r => r.status === f);
      const empty = { new: 'لا توجد طلبات بانتظار المراجعة 👌', approved: 'لم توافق على أي طلب بعد.', closed: 'لا توجد طلبات مغلقة.' };
      return '<h2 class="page-title">طلبات الحصة المجانية</h2><p class="muted app-intro" style="margin-bottom:12px">الطلبات من زر الحجز في الموقع، والأقدم أولًا. اضغط على الطلب لمراجعته والموافقة عليه.</p>' +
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
    function trialModal(id, change) {
      const r = st.data?.trials?.rows.find(x => x.id === id);
      if (!r) return;
      const slots = st.data.trials.slots, keyOf = s => s.date + '|' + s.start, wanted = slots.some(s => keyOf(s) === keyOf(r));
      const group = trialGroup(r.kid_age), approved = r.status === 'approved' && !change;
      const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
      const facts = '<dl class="trial-facts">' + row('الابن', esc(r.kid_name) + '، ' + trialAge(r.kid_age)) + row('ولي الأمر', esc(r.parent_name)) +
        row('الجوال', '<a class="num" href="tel:' + r.phone + '">' + r.phone + '</a>') + row(r.status === 'approved' ? 'الموعد المؤكد' : 'الموعد المطلوب', esc(dayName(r.date)) + '<br>' + trialTime(r)) +
        (group ? row('المجموعة حسب العمر', esc(group)) : '') + row('وقت التسجيل', U.fmt(U.iso(new Date(r.created_at))) + '، ' + trialAgo(r.created_at)) + '</dl>';
      const decide = r.status === 'new' || change;
      const m = U.modal('<h3>' + (approved ? 'تمت الموافقة على حصة ' + esc(r.kid_name.split(' ')[0]) : change ? 'تغيير موعد ' + esc(r.kid_name.split(' ')[0]) : 'طلب حصة مجانية') + '</h3>' + (approved ? '' : facts) +
        (decide ? (slots.length ? '<div class="field"><label for="trial-slot">' + (wanted ? 'موعد الحصة' : 'الموعد المطلوب لم يعد متاحًا، اختر موعدًا آخر') + '</label><select id="trial-slot">' + (wanted ? '' : '<option value="">اختر الموعد</option>') +
          slots.map(s => '<option value="' + keyOf(s) + '"' + (keyOf(s) === keyOf(r) ? ' selected' : '') + '>' + esc(dayName(s.date)) + '، ' + trialTime(s) + '</option>').join('') + '</select></div>' : '<p class="muted">لا توجد مواعيد متاحة خلال الأسبوعين القادمين.</p>') : '') +
        (approved ? '<p class="muted">' + (r.sent_at ? '✓ فتحت رسالة الواتساب من قبل. تقدر ترسلها مرة أخرى.' : 'باقي ترسل الموافقة لولي الأمر. عدّل الرسالة لو تحب، ثم اضغط الزر.') + '</p>' +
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
          sb.rpc('trial_sent', { p_id: r.id }).then(res => { if (res.error) { console.error(res.error); return; } r.sent_at = new Date().toISOString(); if (st.section === 'trials') render(true); });
        });
      }
      m.querySelectorAll('[data-trial-do]').forEach(b => b.addEventListener('click', async () => {
        const to = b.dataset.trialDo, err = m.querySelector('#trial-error');
        if (to === 'change') { trialModal(id, true); return; }
        if (preview) { err.textContent = 'هذه معاينة فقط.'; return; }
        const pick = to === 'approved' ? m.querySelector('#trial-slot').value : '';
        if (to === 'approved' && !pick) { err.textContent = 'اختر موعد الحصة أولًا.'; return; }
        U.busy(b, true, 'جاري الحفظ…');
        const res = await sb.rpc('trial_decide', { p_id: r.id, p_status: to, p_date: pick ? pick.split('|')[0] : null, p_start: pick ? pick.split('|')[1] : null });
        U.busy(b, false);
        if (res.error) { console.error(res.error); err.textContent = /slot unavailable/.test(res.error.message) ? 'هذا الموعد لم يعد متاحًا. اضغط «رجوع» ثم «تحديث».' : U.friendly(res.error); return; }
        if (to !== 'approved') { U.closeModal(); U.toast(to === 'closed' ? 'أُغلق الطلب' : 'رجع الطلب للمراجعة'); }
        await reload(true);
        if (to === 'approved') trialModal(id);
      }));
    }
    function viewNew(d) {
      const filters = [['all', 'الكل'], ['available', 'بانتظار التسجيل'], ['pending', 'بانتظار التفعيل'], ['group', 'ناقص المجموعة'], ['live', 'ساري']];
      const list = d.orders.filter(o => o.kind !== 'renewal' && o.kind !== 'direct').filter(o => {
        if (st.filter === 'all') return true;
        const s = orderState(o)[0];
        return (st.filter === 'available' && o.status === 'available') || (st.filter === 'pending' && s.startsWith('سجّل')) ||
          (st.filter === 'group' && s.startsWith('مفعّل')) || (st.filter === 'live' && s === 'ساري');
      });
      return '<div class="c-title"><h2 class="page-title">المشتركون الجدد</h2>' + (d.canRegister ? '<button type="button" class="btn btn-gold" data-coach-add>+ إضافة مشترك</button>' : '') + '</div>' +
        '<p class="muted app-intro" style="margin-bottom:12px">' + (d.canRegister ? 'أضف الطلب بالمدة والمبلغ لكل ابن. يكتب وليّ الأمر أسماء الأبناء عند التسجيل، وتربط المنصة كل ابن باشتراكه.' : 'المشتركون الجدد الذين سُجّلوا في مجموعاتك. تسجيل المشتركين الجدد من مهام الكابتن المسؤول عن التسجيل.') + '</p>' +
        '<div class="chips" style="margin-bottom:14px">' + filters.map(([k, l]) => '<button type="button" data-coach-filter="' + k + '"' + (st.filter === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div>' +
        (list.length ? '<div class="c-list">' + list.map(o => orderCard(o, d)).join('') + '</div>' : '<p class="empty">لا توجد طلبات هنا.</p>');
    }
    function orderCard(o, d) {
      const [label, kind] = orderState(o), its = o.order_items || [];
      const total = its.reduce((s, i) => s + (Number(i.amount) || 0), 0);
      const link = o.status === 'available' && wa(o.phone, orderWelcome(o));
      return '<article class="c-card"><div class="c-head"><b class="c-order num">' + esc(o.order_no) + '</b>' + badge(METHOD[o.method] || '', 'info') + badge(label, kind) + '</div>' +
        '<p class="muted">جوال ولي الأمر <span class="num">' + esc(o.phone || '—') + '</span> · ' + its.length + (its.length === 1 ? ' ابن' : ' أبناء') + (total ? ' · الإجمالي ' + money(total) : '') + ' · ' + U.fmt(o.created_at.slice(0, 10)) + '</p>' +
        '<ul class="c-items">' + its.map(i => '<li><b>' + esc(kidLabel(i, d)) + '</b><span>' + esc(itemLine(i)) + (i.group_id ? ' · <b class="c-grp">' + esc(groupLabel(i.group_id, true)) + '</b>' : '') + '</span>' + (i.subscription_id ? badge('بدأ', 'ok') : '<button type="button" class="btn btn-ghost btn-sm" data-coach-edit="' + i.id + '">تعديل</button>') + '</li>').join('') + '</ul>' +
        '<div class="prow-actions">' + (link ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(link) + '">رسالة التسجيل</a>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" data-coach-copy="' + esc(o.order_no) + '">نسخ الرقم</button>' +
        (o.status === 'available' ? '<button type="button" class="btn btn-danger btn-sm" data-coach-delete="' + o.id + '">حذف</button>' : '') + '</div></article>';
    }
    function viewPlayers(d) {
      const stateNames = { active: ['نشط', 'ok'], soon: ['ينتهي قريبًا', 'warn'], upcoming: ['لم يبدأ بعد', 'info'], expired: ['منتهي', 'bad'], none: ['بدون اشتراك', 'off'], waiting: ['بانتظار المجموعة', 'warn'], frozen: ['مجمَّد', 'info'] };
      const needle = st.search.trim();
      const list = d.players.filter(p => (!st.group || (p.group_id || 'none') === st.group) && (!st.pstate || p.state === st.pstate) &&
        (!needle || [p.full_name, p.parent?.full_name, p.parent?.phone, p.parent?.username].some(v => (v || '').includes(needle))));
      const groupName = id => (d.allGroups.find(g => g.id === id) || {}).name || 'بدون مجموعة';
      return '<h2 class="page-title">المشتركون <span class="muted">(' + list.length + ')</span></h2>' +
        '<form class="c-filters" data-coach-players-filter><input type="search" name="search" placeholder="اسم اللاعب أو ولي الأمر أو الجوال" value="' + esc(st.search) + '">' +
        '<select name="group"><option value="">كل المجموعات</option>' + d.groups.map(g => '<option value="' + g.id + '"' + (st.group === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '<option value="none"' + (st.group === 'none' ? ' selected' : '') + '>بدون مجموعة</option></select>' +
        '<select name="pstate"><option value="">كل الحالات</option>' + Object.entries(stateNames).map(([k, [l]]) => '<option value="' + k + '"' + (st.pstate === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
        '<button class="btn btn-ghost btn-sm">بحث</button></form>' +
        (list.length ? '<div class="c-list">' + list.map(p => {
          const [l, k] = stateNames[p.state] || ['—', 'off'];
          const phone = p.parent?.phone || p.parent?.username;
          return '<article class="c-card c-player"><div class="c-head"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3><p class="muted">' + esc(ageText(p.birth_date)) + ' · ' + esc(groupName(p.group_id)) + '</p></div>' + badge(l, k) + '</div>' +
            '<p class="muted">' + (p.last ? 'الاشتراك ' + U.fmt(p.last.start_date) + ' ← ' + U.fmt(p.last.end_date) + (p.left != null && p.left >= 0 ? ' · باقي ' + p.left + ' يوم' : '') : 'لا يوجد اشتراك بعد') +
            (p.freeze ? ' · مجمَّد حتى ' + U.fmt(p.freeze.end_date) : '') + ' · ولي الأمر ' + esc(p.parent?.full_name || '—') + ' <span class="num">' + esc(phone || '') + '</span></p>' +
            '<div class="prow-actions">' + (p.status === 'active' && p.group_id ? '<button type="button" class="btn btn-gold btn-sm" data-coach-renew="' + p.id + '">تجديد</button>' : '') +
            (E && p.status === 'active' && d.myPlayers.includes(p) ? '<button type="button" class="btn btn-ghost btn-sm" data-coach-eval="auto|' + p.id + '">التقييم</button>' : '') +
            waBtn(p.id) + '</div></article>';
        }).join('') + '</div>' : '<p class="empty">لا يوجد مشتركون بهذه التصفية.</p>');
    }
    function financeHeader(d) {
      if (!d.canViewExpenses) return '<h2 class="page-title">مدفوعاتي</h2>';
      return '<h2 class="page-title">المالية</h2><nav class="parent-tabs finance-tabs" aria-label="أقسام مالية المدرب">' +
        [['payments', 'مدفوعاتي'], ['expenses', 'المصروفات'], ...(FIN ? [['custody', 'العُهدة']] : [])].map(([key, name]) =>
          '<button type="button" data-coach-section="' + key + '" aria-pressed="' + (st.section === key) + '"' +
          (st.section === key ? ' class="on"' : '') + '>' + name + '</button>').join('') + '</nav>';
    }
    function viewPayments(d) {
      const rows = d.items.filter(i => i.payment_id && i.amount != null && (isSupport || i.order.created_by === profile.id)).sort((a, b) => b.order.created_at.localeCompare(a.order.created_at));
      const total = rows.reduce((s, i) => s + Number(i.amount), 0);
      const month = today().slice(0, 7);
      const monthTotal = rows.filter(i => i.order.created_at.slice(0, 7) === month).reduce((s, i) => s + Number(i.amount), 0);
      return financeHeader(d) + '<p class="muted" style="margin-bottom:12px">' + (isSupport ? 'كل الدفعات المسجّلة.' : 'الدفعات التي سجّلتها أنت فقط.') + '</p>' +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + money(monthTotal) + '</b><span>هذا الشهر</span></div><div class="kpi" style="--c:var(--green)"><b>' + money(total) + '</b><span>الإجمالي</span></div></div>' +
        (rows.length ? '<div class="table-wrap"><table class="t c-table"><thead><tr><th>التاريخ</th><th>رقم الطلب</th><th>الطريقة</th><th>الابن</th><th>المدة</th><th>المبلغ</th></tr></thead><tbody>' +
          rows.map(i => '<tr><td>' + U.fmt(i.order.created_at.slice(0, 10)) + '</td><td class="num">' + esc(i.order.order_no) + '</td><td>' + esc(METHOD[i.order.method] || '') + (i.order.kind === 'renewal' ? ' · تجديد' : '') + '</td><td>' + esc(kidLabel(i, d)) + '</td><td>' + esc(MONTHS_LABEL[i.months] || '—') + '</td><td class="num">' + money(i.amount) + '</td></tr>').join('') +
          '</tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="num">' + money(total) + '</td></tr></tfoot></table></div>' : '<p class="empty">لا توجد دفعات بعد.</p>') + uniFinance(d);
    }
    // مالية الزي: منفصلة عن الاشتراكات
    function uniFinance(d) {
      const rows = d.uniforms, total = rows.reduce((s, u) => s + Number(u.amount || 0), 0), month = today().slice(0, 7);
      const monthTotal = rows.filter(u => (u.confirmed_at || '').slice(0, 7) === month).reduce((s, u) => s + Number(u.amount || 0), 0);
      return '<section class="c-block"><h3>مبيعات الزي</h3><div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + money(monthTotal) + '</b><span>هذا الشهر</span></div>' +
        '<div class="kpi" style="--c:var(--green)"><b>' + money(total) + '</b><span>الإجمالي · ' + rows.length + ' قطعة</span></div></div>' +
        (rows.length ? '<div class="table-wrap"><table class="t c-table"><thead><tr><th>تاريخ التأكيد</th><th>رقم الطلب</th><th>اللاعب</th><th>المقاس</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
          rows.map(u => '<tr><td>' + (u.confirmed_at ? U.fmt(u.confirmed_at.slice(0, 10)) : '—') + '</td><td class="num">' + esc(u.order_no || 'بيع مباشر') + '</td><td>' + esc(u.player?.full_name || '') + '</td><td dir="ltr">' + esc(u.size) + '</td><td>' + (u.status === 'delivered' ? 'سُلِّم' : 'بانتظار التسليم') + '</td><td class="num">' + money(u.amount) + '</td></tr>').join('') +
          '</tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="num">' + money(total) + '</td></tr></tfoot></table></div>' : '<p class="empty">لا يوجد زي مؤكَّد بعد.</p>') + '</section>';
    }

    function expenseMonth() { return expenseState.month || monthStart(today()); }
    function viewExpenses(d) {
      const month = expenseMonth();
      const box = expenseState.custody;
      const custodyLine = box && (box.received || box.spent) ? '<p class="muted" style="margin-bottom:10px">رصيد العُهدة الحالي: <b class="num">' + money(box.balance / 100) + '</b></p>' : '';
      return financeHeader(d) + '<section class="c-block">' + custodyLine +
        '<form class="prow-actions" data-coach-expense-filter><div class="field"><label for="c-expense-month">الشهر</label>' +
        '<input id="c-expense-month" name="month" type="month" required max="' + today().slice(0, 7) + '" value="' + month.slice(0, 7) + '"></div>' +
        '<button class="btn btn-ghost btn-sm">عرض</button>' + (!preview ?
          '<button class="btn btn-gold btn-sm" type="button" data-coach-expense="new">إضافة مصروف مدفوع</button>' : '') + '</form>' +
        (expenseState.rows === undefined ? '<p class="muted" role="status">جاري تحميل المصروفات…</p>' : expenses.ledger(expenseState.rows, esc, !preview)) +
        '</section>';
    }
    async function loadExpenses() {
      const version = ++expenseState.version, month = expenseMonth();
      let rows;
      try { [rows] = await Promise.all([expenses.read(sb, month, month), loadCustodyBox()]); }
      catch (error) { console.error(error); rows = null; }
      if (version !== expenseState.version || st.section !== 'expenses' || !root.querySelector('[data-coach-expense-filter]')) return;
      expenseState.rows = rows;
      render();
    }
    function expenseModal(entry) {
      const id = entry?.id || crypto.randomUUID();
      const options = Object.entries(expenses.categories).map(([key, label]) => '<option value="' + key + '"' +
        (key === (entry?.category || 'other') ? ' selected' : '') + '>' + label + '</option>').join('');
      const m = U.modal('<h3>' + (entry ? 'تعديل مصروف مدفوع' : 'إضافة مصروف مدفوع') + '</h3>' +
        '<form class="form-grid"><div class="field"><label for="e-description">البيان</label><input id="e-description" name="description" maxlength="180" required value="' + esc(entry?.description || '') + '"></div>' +
        '<div class="field"><label for="e-category">الفئة</label><select id="e-category" name="category">' + options + '</select></div>' +
        '<div class="field"><label for="e-amount">المبلغ (ريال)</label><input id="e-amount" name="amount" type="number" min="0.01" max="1000000" step="0.01" required value="' + esc(entry?.amount ?? '') + '"></div>' +
        sourceField(entry) +
        '<div class="field"><label for="e-paid">تاريخ الصرف</label><input id="e-paid" name="paid_on" type="date" max="' + today() + '" required value="' + (entry ? entry.paid_on || '' : today()) + '"></div>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block">حفظ</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div></form>');
      m.querySelector('form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget, values = new FormData(form);
        const btn = form.querySelector('button'), err = form.querySelector('[role="alert"]');
        if (btn.disabled) return;
        const description = values.get('description').trim();
        if (!description) { err.textContent = 'اكتب بيان المصروف.'; return; }
        const row = { description, category: values.get('category'), amount: Number(values.get('amount')),
          report_month: values.get('paid_on').slice(0, 7) + '-01', paid_on: values.get('paid_on') };
        if (values.get('paid_from')) row.paid_from = values.get('paid_from');
        U.busy(btn, true, 'جاري الحفظ…');
        let result;
        try {
          const table = sb.from('academy_expenses');
          result = entry ? await table.update(row).eq('id', id).select('id').single()
            : await table.upsert({ ...row, id }, { onConflict: 'id', ignoreDuplicates: true });
        } catch (error) { result = { error }; }
        U.busy(btn, false);
        if (result.error) { err.textContent = /مُقفل/.test(result.error.message || '') ? 'هذا الشهر مُقفل ماليًا من الإدارة، ولا يمكن إضافة مصروف فيه أو تعديله.' : 'تعذّر حفظ المصروف. حاول مرة أخرى.'; return; }
        U.closeModal();
        U.toast('تم حفظ المصروف ✓');
        if (st.section !== 'expenses') return;
        expenseState.month = row.report_month < '2026-11-01' ? '2026-11-01' : row.report_month;
        expenseState.rows = undefined;
        expenseState.custody = undefined;
        render();
        await loadExpenses();
      });
    }

    /* ---------- العُهدة: المبالغ التي يستلمها المدرب ويصرف منها ---------- */
    async function loadCustodyBox() {
      if (!FIN) return null;
      try {
        const raw = await FIN.read(sb, { custodyOnly: true });
        if (!raw.custody.ok) { expenseState.custody = null; return null; }
        const model = FIN.build(raw, today());
        expenseState.custody = model.custody.get(profile.id) || { coachId: profile.id, received: 0, returned: 0, spent: 0, pending: 0, balance: 0, timeline: [], movements: [] };
        expenseState.closed = model.closures;
      } catch (error) { console.error(error); expenseState.custody = null; }
      return expenseState.custody;
    }
    function sourceField(entry) {
      const box = expenseState.custody;
      if (!box) return '';
      const current = entry?.paid_from || (box.balance > 0 ? 'custody' : 'academy');
      const opt = (key, label) => '<option value="' + key + '"' + (key === current ? ' selected' : '') + '>' + label + '</option>';
      return '<div class="field"><label for="e-source">مصدر الصرف</label><select id="e-source" name="paid_from">' +
        opt('custody', 'من العُهدة (الرصيد ' + money(box.balance / 100) + ')') + opt('academy', 'دفعته الأكاديمية مباشرة') + '</select></div>';
    }
    function viewCustody(d) {
      const box = expenseState.custody;
      if (box === undefined) return financeHeader(d) + '<p class="muted" role="status">جاري تحميل العُهدة…</p>';
      if (box === null) return financeHeader(d) + '<p class="empty">قسم العُهدة غير متاح حاليًا.</p>';
      const sar = c => money(c / 100);
      const kind = { receive: 'استلام', return: 'تسليم للإدارة', expense: 'مصروف' };
      const low = box.balance < 0 ? '<p class="c-alert bad">الرصيد بالسالب: صرفت ' + sar(-box.balance) + ' أكثر مما استلمت. سجّل المبلغ المستلم أو راجع الإدارة.</p>'
        : box.received && box.balance <= box.received * 0.1 ? '<p class="c-alert warn">رصيد العُهدة قارب على النفاد.</p>' : '';
      const rows = (box.timeline || []).map(step => {
        const status = step.kind === 'expense' ? '' : step.row.confirmed_at ? '<span class="st st-ok">أكّدته الإدارة</span>'
          : '<span class="st st-warn">بانتظار تأكيد الإدارة</span>' + (!preview ? ' <button type="button" class="btn btn-ghost btn-sm" data-coach-custody="edit:' + step.row.id + '">تعديل</button>' : '');
        return '<tr><td>' + U.fmt(step.day) + '</td><td>' + kind[step.kind] + '</td><td>' + esc(step.label) + (step.row.note ? '<br><small class="muted">' + esc(step.row.note) + '</small>' : '') +
          '</td><td class="num ' + (step.delta < 0 ? 'neg' : 'pos') + '">' + sar(step.delta) + '</td><td class="num">' + sar(step.balance) + '</td><td>' + status + '</td></tr>';
      }).join('');
      return financeHeader(d) + '<section class="c-block">' + low +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:' + (box.balance < 0 ? 'var(--red)' : 'var(--gold)') + '"><b>' + sar(box.balance) + '</b><span>الرصيد المتبقي معك</span></div>' +
        '<div class="kpi" style="--c:var(--green)"><b>' + sar(box.received) + '</b><span>إجمالي المستلم</span></div>' +
        '<div class="kpi" style="--c:var(--red)"><b>' + sar(box.spent) + '</b><span>المصروف من العُهدة</span></div>' +
        '<div class="kpi" style="--c:var(--blue)"><b>' + sar(box.returned) + '</b><span>المُسلَّم للإدارة</span></div></div>' +
        (!preview ? '<div class="prow-actions" style="margin-bottom:12px"><button type="button" class="btn btn-gold btn-sm" data-coach-custody="receive">تسجيل مبلغ مستلم</button>' +
          (box.balance > 0 ? '<button type="button" class="btn btn-ghost btn-sm" data-coach-custody="return">تسليم المتبقي للإدارة</button>' : '') +
          '<button type="button" class="btn btn-ghost btn-sm" data-coach-section="expenses">إضافة مصروف</button></div>' : '') +
        '<p class="muted" style="margin-bottom:10px">كل مصروف تسجّله «من العُهدة» يُخصم تلقائيًا من رصيدك. يمكنك تعديل الحركة حتى تؤكدها الإدارة.</p>' +
        (rows ? '<div class="table-wrap"><table class="t c-table"><thead><tr><th>التاريخ</th><th>النوع</th><th>البيان</th><th>المبلغ</th><th>الرصيد بعدها</th><th>الحالة</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<p class="empty">لا توجد حركات عُهدة بعد. عند استلام أي مبلغ من الإدارة سجّله هنا ليبدأ حساب الرصيد.</p>') + '</section>';
    }
    async function loadCustody() {
      const version = ++expenseState.version;
      await loadCustodyBox();
      if (version !== expenseState.version || st.section !== 'custody') return;
      render();
    }
    function custodyModal(kind, entry) {
      const box = expenseState.custody;
      const isReturn = (entry?.kind || kind) === 'return';
      const m = U.modal('<h3>' + (entry ? 'تعديل حركة عُهدة' : isReturn ? 'تسليم المتبقي للإدارة' : 'تسجيل مبلغ مستلم') + '</h3>' +
        '<form class="form-grid"><div class="field"><label for="k-amount">المبلغ (ريال)</label><input id="k-amount" name="amount" type="number" min="0.01" max="1000000" step="0.01" required value="' +
          esc(entry?.amount ?? (isReturn && box?.balance > 0 ? box.balance / 100 : '')) + '"></div>' +
        '<div class="field"><label for="k-who">' + (isReturn ? 'سُلِّم إلى' : 'استُلم من') + '</label><input id="k-who" name="counterparty" maxlength="120" required placeholder="مثال: معاذ" value="' + esc(entry?.counterparty || '') + '"></div>' +
        '<div class="field"><label for="k-day">التاريخ</label><input id="k-day" name="moved_on" type="date" max="' + today() + '" required value="' + esc(entry?.moved_on || today()) + '"></div>' +
        '<div class="field"><label for="k-note">ملاحظة (اختياري)</label><input id="k-note" name="note" maxlength="300" value="' + esc(entry?.note || '') + '"></div>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block">حفظ</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div></form>');
      m.querySelector('form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget, values = new FormData(form), btn = form.querySelector('button'), err = form.querySelector('[role="alert"]');
        if (btn.disabled) return;
        const row = { amount: Number(values.get('amount')), counterparty: String(values.get('counterparty')).trim(), moved_on: values.get('moved_on'), note: String(values.get('note') || '').trim() || null };
        if (!row.counterparty) { err.textContent = 'اكتب اسم من استلمت منه أو سلّمت إليه.'; return; }
        U.busy(btn, true, 'جاري الحفظ…');
        let result;
        try {
          const table = sb.from('custody_movements');
          result = entry ? await table.update(row).eq('id', entry.id).select('id').single()
            : await table.insert({ ...row, id: crypto.randomUUID(), coach_id: profile.id, kind: isReturn ? 'return' : 'receive' });
        } catch (error) { result = { error }; }
        U.busy(btn, false);
        if (result.error) { err.textContent = /مُقفل/.test(result.error.message || '') ? 'هذا الشهر مُقفل ماليًا من الإدارة.' : 'تعذّر الحفظ. حاول مرة أخرى.'; return; }
        U.closeModal();
        U.toast('تم الحفظ ✓');
        expenseState.custody = undefined;
        if (st.section === 'custody') { render(); await loadCustody(); }
      });
    }

    /* ---------- الزي: المؤكد من الدعم الفني، والمدرب يسلّمه في الملعب ---------- */
    const UNI_SIZES = ['XXXS', 'XXS', 'XS', 'S', 'M'];
    const PAY = { cash: 'نقدًا', card: 'شبكة (مدى/بطاقة)', transfer: 'تحويل بنكي', salla: 'سلة' };
    // رقم الطلب أو «بيع مباشر» لما الكابتن يسجّل الزي من غير طلب سلة
    function uniRef(u) { return u.order_no ? 'طلب ' + u.order_no : 'بيع مباشر' + (u.pay_method ? ' · ' + (PAY[u.pay_method] || '') : ''); }
    function uniText(u) {
      const kid = (u.player?.full_name || '').split(' ')[0];
      return 'السلام عليكم ' + (u.parent?.full_name || '') + '،\nمعك ' + sender() + ' من أكاديمية عزم لكرة القدم ⚽\n\n' +
        (u.status === 'delivered' ? 'تم تسليم الزي الرياضي لـ' + kid + ' ✅' : 'تم تأكيد الزي الرياضي لـ' + kid + ' ✅ ويستلمه من المدرب في الملعب.') + '\nالمقاس: ' + u.size + (u.order_no ? '\nرقم الطلب: ' + u.order_no : '');
    }
    function viewUniforms(d) {
      if (d.canManage && st.uniPick) return viewUniPick(d);
      const all = d.uniforms, waiting = all.filter(u => u.status === 'confirmed'), done = all.filter(u => u.status === 'delivered');
      const f = st.uni || 'confirmed', list = f === 'all' ? all : f === 'academy' ? all.filter(u => u.source === 'academy') : all.filter(u => u.status === f);
      const revenue = all.reduce((s, u) => s + Number(u.amount || 0), 0), direct = all.filter(u => u.source === 'academy');
      const g = id => (d.allGroups.find(x => x.id === id) || {}).name || 'بدون مجموعة';
      return '<div class="page-head"><h2 class="page-title">الزي الرياضي</h2>' + (d.canManage && !preview ? '<button type="button" class="btn btn-gold" data-uni-pick="open">＋ تسجيل زي مُباع</button>' : '') + '</div>' +
        '<p class="muted app-intro" style="margin-bottom:12px">' + (d.canManage ? 'جميع قطع الزي المؤكَّدة في الأكاديمية. سجّل من اشترى الزي مباشرة من «تسجيل زي مُباع»، فيُضاف تلقائيًا إلى إيرادات الزي.' : 'الطلبات التي أكّدها الدعم الفني. سلّم كل لاعب الزي بالمقاس المدوَّن، ثم اضغط «تم التسليم».') + '</p>' +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + waiting.length + '</b><span>بانتظار التسليم</span></div><div class="kpi" style="--c:var(--green)"><b>' + done.length + '</b><span>سُلِّم</span></div>' +
        '<div class="kpi" style="--c:var(--blue)"><b>' + money(revenue) + '</b><span>إيراد الزي (' + all.length + ' قطعة)</span></div></div>' +
        (waiting.length ? '<section class="c-block"><h3>جهّز هذه المقاسات</h3><div class="uni-prep">' + UNI_SIZES.map(sz => { const n = waiting.filter(u => u.size === sz).length; return '<span class="' + (n ? 'on' : '') + '"><b dir="ltr">' + sz + '</b><em>× ' + n + '</em></span>'; }).join('') + '</div></section>' : '') +
        '<div class="chips" style="margin:16px 0 12px">' + [['confirmed', 'بانتظار التسليم', waiting.length], ['delivered', 'سُلِّم', done.length]].concat(direct.length ? [['academy', 'بيع مباشر', direct.length]] : []).concat([['all', 'الكل', all.length]]).map(([k, l, n]) =>
          '<button type="button" data-uni-filter="' + k + '"' + (f === k ? ' class="on"' : '') + '>' + l + ' ' + n + '</button>').join('') + '</div>' +
        (list.length ? '<div class="c-list">' + list.map(u => '<article class="c-card"><div class="c-head"><span class="uni-size-big" dir="ltr">' + esc(u.size) + '</span><div><h3>' + esc(u.player?.full_name || '—') + '</h3>' +
          '<p class="muted">' + esc(g(u.player?.group_id)) + ' · ولي الأمر ' + esc(u.parent?.full_name || '—') + ' · <span class="num" dir="ltr">' + esc(u.parent?.phone || u.parent?.username || '—') + '</span></p></div>' +
          badge(u.status === 'delivered' ? 'سُلِّم' : 'مؤكد', u.status === 'delivered' ? 'ok' : 'info') + '</div>' +
          '<p class="muted">' + esc(uniRef(u)) + ' · المقاس <b>' + esc(u.size) + '</b> · ' + money(u.amount) + ' · ' + (u.source === 'academy' ? 'سُجّل في ' : 'تأكّد في ') + (u.confirmed_at ? U.fmt(u.confirmed_at.slice(0, 10)) : '—') + (u.delivered_at ? ' · سُلِّم في ' + U.fmt(u.delivered_at.slice(0, 10)) : '') + (u.note ? ' · ' + esc(u.note) : '') + '</p>' +
          '<div class="prow-actions">' + (u.status === 'confirmed' ? '<button type="button" class="btn btn-gold btn-sm" data-uni-deliver="' + u.id + ':1">✓ تم التسليم</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-uni-deliver="' + u.id + ':0">إلغاء التسليم</button>') +
          (wa(u.parent?.phone || u.parent?.username, '') ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa(u.parent?.phone || u.parent?.username, uniText(u))) + '">واتساب</a>' : '') +
          (d.canManage && u.source === 'academy' && !preview ? '<button type="button" class="btn btn-ghost btn-sm" data-uni-cancel="' + u.id + '">حذف التسجيل</button>' : '') + '</div></article>').join('') + '</div>'
          : '<p class="empty">' + (f === 'confirmed' ? 'لا يوجد زي بانتظار التسليم 👌' : 'لا توجد طلبات هنا.') + '</p>');
    }

    /* ---------- تسجيل زي مُباع (مدير اللاعبين): يختار اللاعبين والمقاس، والمنصة تسجّلها في إيرادات الزي ---------- */
    function uniPickState(d) {
      return st.uniPick || (st.uniPick = { sel: {}, q: '', group: '', hideOwned: false, day: today(), method: 'cash', amount: d.uniformPrice, delivered: true, order: '', note: '' });
    }
    function uniPickPlayers(d) {
      const owned = new Map();
      for (const u of d.uniforms) owned.set(u.player_id, (owned.get(u.player_id) || []).concat(u.size));
      const order = gid => { const g = d.allGroups.find(x => x.id === gid); return g ? (parseInt(g.name.match(/\d+/)) || 0) : 999; };
      return (d.manage || []).filter(p => p.status === 'active')
        .map(p => Object.assign({}, p, { owned: owned.get(p.id) || [] }))
        .sort((a, b) => order(a.group_id) - order(b.group_id) || a.full_name.localeCompare(b.full_name, 'ar'));
    }
    function viewUniPick(d) {
      if (!d.manage) return '<h2 class="page-title">تسجيل زي مُباع</h2><p class="empty">تعذّر تحميل قائمة اللاعبين. اضغط «تحديث».</p>';
      const s = uniPickState(d), players = uniPickPlayers(d);
      const groups = d.allGroups.slice().sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0));
      const minDay = addDaysIso(today(), -90);
      return '<div class="page-head"><h2 class="page-title">تسجيل زي مُباع</h2><button type="button" class="btn btn-ghost btn-sm" data-uni-pick="close">رجوع</button></div>' +
        '<p class="muted" style="margin-bottom:12px">حدّد كل لاعب اشترى الزي واختر مقاسه. عند الحفظ تُسجَّل كل قطعة باسم اللاعب ووليّ أمره، وتُضاف تلقائيًا إلى «مبيعات الزي» في المالية بتاريخ الشراء.</p>' +
        '<section class="c-block uni-pick-settings"><h3>بيانات البيع</h3><div class="uni-pick-grid">' +
          '<div class="field"><label for="up-day">تاريخ الشراء</label><input id="up-day" data-up="day" type="date" min="' + minDay + '" max="' + today() + '" value="' + esc(s.day) + '"></div>' +
          '<div class="field"><label for="up-method">طريقة الدفع</label><select id="up-method" data-up="method">' + Object.entries(PAY).map(([k, l]) => '<option value="' + k + '"' + (s.method === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="up-amount">سعر القطعة (ريال)</label><input id="up-amount" data-up="amount" type="number" min="0" max="10000" step="1" inputmode="numeric" value="' + esc(String(s.amount)) + '"></div>' +
          '<div class="field" data-up-orderbox' + (s.method === 'salla' ? '' : ' hidden') + '><label for="up-order">رقم طلب سلة (اختياري)</label><input id="up-order" data-up="order" inputmode="numeric" dir="ltr" maxlength="24" value="' + esc(s.order) + '"></div>' +
          '<div class="field uni-pick-note"><label for="up-note">ملاحظة (اختياري)</label><input id="up-note" data-up="note" maxlength="200" placeholder="مثال: دفع لي نقدًا في الملعب" value="' + esc(s.note) + '"></div></div>' +
          '<label class="c-check"><input type="checkbox" data-up="delivered"' + (s.delivered ? ' checked' : '') + '> سُلِّم الزي للاعبين الآن</label></section>' +
        '<div class="c-filters uni-pick-filters"><input type="search" data-up="q" placeholder="ابحث باسم اللاعب أو وليّ الأمر أو الجوال" value="' + esc(s.q) + '">' +
        '<select data-up="group" aria-label="المجموعة"><option value="">كل المجموعات</option>' + groups.map(g => '<option value="' + g.id + '"' + (s.group === g.id ? ' selected' : '') + '>' + esc(groupLabel(g.id, true)) + '</option>').join('') + '<option value="none"' + (s.group === 'none' ? ' selected' : '') + '>بدون مجموعة</option></select>' +
        '<label class="c-check"><input type="checkbox" data-up="hideOwned"' + (s.hideOwned ? ' checked' : '') + '> إخفاء من لديه زي</label></div>' +
        '<div class="uni-pick-tools"><span class="muted" data-up-count></span><button type="button" class="btn btn-ghost btn-sm" data-up-clear>إلغاء التحديد</button></div>' +
        '<div class="uni-pick-list">' + players.map(p => {
          const sz = s.sel[p.id], on = sz !== undefined;
          return '<div class="uni-pick-row' + (on ? ' on' : '') + '" data-pid="' + p.id + '" data-group="' + (p.group_id || 'none') + '" data-owned="' + (p.owned.length ? 1 : 0) + '" data-text="' + esc(norm([p.full_name, p.parent?.full_name, p.parent?.phone, p.member_no].join(' '))) + '">' +
            '<label class="uni-pick-main"><input type="checkbox"' + (on ? ' checked' : '') + ' aria-label="' + esc(p.full_name) + '"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span>' +
            '<span class="uni-pick-who"><b>' + esc(p.full_name) + '</b><small>' + esc([p.group_id ? groupLabel(p.group_id, true) : 'بدون مجموعة', ageText(p.birth_date), p.parent?.full_name].filter(Boolean).join(' · ')) + '</small></span>' +
            (p.owned.length ? '<em class="uni-owned" title="لديه زي مسجّل">لديه زي ' + esc(p.owned.join('، ')) + '</em>' : '') + '</label>' +
            '<div class="uni-pick-sizes" role="radiogroup" aria-label="مقاس ' + esc(p.full_name) + '"><span>المقاس</span>' + UNI_SIZES.map(z => '<button type="button" role="radio" dir="ltr" data-size="' + z + '" aria-checked="' + (sz === z) + '"' + (sz === z ? ' class="on"' : '') + '>' + z + '</button>').join('') + '</div></div>';
        }).join('') + '<p class="empty" data-up-empty hidden>لا يوجد لاعبون بهذا البحث.</p></div>' +
        '<div class="uni-pick-panel"><div class="uni-pick-total"><div data-up-sum aria-live="polite"></div><button type="button" class="btn btn-gold" data-uni-save>حفظ وتسجيل في الإيرادات</button></div>' +
          '<p class="form-error" role="alert" data-up-err></p></div>';
    }
    // التحديث في مكانه من غير إعادة رسم الصفحة، عشان البحث والتمرير ما يضيعوش
    function wireUniPick() {
      const s = st.uniPick, box = root.querySelector('.uni-pick-list');
      if (!s || !box) return;
      const rows = [...box.querySelectorAll('.uni-pick-row')];
      const refresh = () => {
        const needle = norm(s.q);
        let shown = 0;
        for (const r of rows) {
          const vis = r.classList.contains('on') || ((!s.group || r.dataset.group === s.group) && (!s.hideOwned || r.dataset.owned !== '1') && (!needle || r.dataset.text.includes(needle)));
          r.hidden = !vis; if (vis) shown++;
        }
        box.querySelector('[data-up-empty]').hidden = shown > 0;
        const ids = Object.keys(s.sel), price = Number(s.amount) || 0, missing = ids.filter(id => !s.sel[id]).length;
        root.querySelector('[data-up-count]').textContent = 'المحدَّد: ' + ids.length + ' لاعب' + (missing ? ' · ' + missing + ' بدون مقاس' : '');
        root.querySelector('[data-up-sum]').innerHTML = ids.length ? '<b class="num">' + ids.length + '</b> قطعة × <b class="num">' + numFmt.format(price) + '</b> = <strong class="num">' + money(ids.length * price) + '</strong>' : '<span class="muted">لم تحدّد أي لاعب بعد.</span>';
        root.querySelector('[data-up-orderbox]').hidden = s.method !== 'salla';
      };
      box.addEventListener('change', e => {
        const cb = e.target.closest('.uni-pick-main input'); if (!cb) return;
        const row = cb.closest('.uni-pick-row'), id = row.dataset.pid;
        if (cb.checked) s.sel[id] = s.sel[id] || ''; else delete s.sel[id];
        row.classList.toggle('on', cb.checked);
        if (!cb.checked) row.querySelectorAll('[data-size]').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); });
        row.classList.remove('bad'); refresh();
      });
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-size]'); if (!b) return;
        const row = b.closest('.uni-pick-row');
        s.sel[row.dataset.pid] = b.dataset.size;
        row.querySelectorAll('[data-size]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
        row.classList.remove('bad'); refresh();
      });
      root.querySelectorAll('[data-up]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
        s[el.dataset.up] = el.type === 'checkbox' ? el.checked : el.value; refresh();
      }));
      root.querySelector('[data-up-clear]').addEventListener('click', () => {
        s.sel = {}; rows.forEach(r => { r.classList.remove('on', 'bad'); r.querySelector('.uni-pick-main input').checked = false; r.querySelectorAll('[data-size]').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); });
        refresh();
      });
      refresh();
    }
    const UNI_ERR = { month_closed: 'هذا الشهر مُقفَل ماليًا. اختر تاريخًا في شهر مفتوح أو اطلب من المسؤول فتحه.', invalid_day: 'تاريخ الشراء يجب ألا يكون في المستقبل ولا أقدم من 90 يومًا.',
      invalid_amount: 'سعر القطعة غير صحيح.', invalid_order: 'رقم طلب سلة يتكوّن من أرقام فقط (3 أرقام على الأقل).', order_used: 'رقم طلب سلة هذا مسجّل لوليّ أمر آخر.',
      duplicate: 'رقم الطلب مسجّل لأحد اللاعبين المحدَّدين من قبل.', invalid_player: 'أحد اللاعبين المحدَّدين لم يعد نشطًا. حدّث الصفحة وأعد المحاولة.', invalid_size: 'اختر مقاسًا صحيحًا لكل لاعب.', invalid_items: 'راجع اللاعبين المحدَّدين.', invalid_method: 'اختر طريقة الدفع.' };
    function uniSave(btn) {
      const s = st.uniPick, d = st.data, err = root.querySelector('[data-up-err]');
      err.textContent = '';
      const ids = Object.keys(s.sel), missing = ids.filter(id => !s.sel[id]);
      if (!ids.length) { err.textContent = 'حدّد لاعبًا واحدًا على الأقل.'; return; }
      if (missing.length) {
        missing.forEach(id => { const r = root.querySelector('.uni-pick-row[data-pid="' + id + '"]'); if (r) r.classList.add('bad'); });
        const first = root.querySelector('.uni-pick-row.bad'); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        err.textContent = 'اختر المقاس لـ ' + missing.length + ' لاعب (معلَّمين بالأحمر).'; return;
      }
      const price = Number(U.toDigits(String(s.amount)));
      if (!Number.isFinite(price) || price < 0 || price > 10000 || String(s.amount).trim() === '') { err.textContent = UNI_ERR.invalid_amount; return; }
      if (!s.day || s.day > today()) { err.textContent = UNI_ERR.invalid_day; return; }
      const names = new Map((d.manage || []).map(p => [p.id, p.full_name]));
      const sizes = UNI_SIZES.map(z => [z, ids.filter(id => s.sel[id] === z).length]).filter(x => x[1]).map(x => x[0] + ' × ' + x[1]).join(' · ');
      const m = U.modal('<h3>تأكيد تسجيل الزي</h3><p class="muted">ستُسجَّل <b>' + ids.length + '</b> قطعة بإجمالي <b>' + money(ids.length * price) + '</b> في إيرادات الزي بتاريخ ' + esc(fullDate(s.day)) + ' (' + esc(PAY[s.method]) + ')' + (s.delivered ? '، ومسلَّمة للاعبين' : '، بانتظار التسليم') + '.</p>' +
        '<div class="uni-confirm-list">' + ids.map(id => '<span><b dir="ltr">' + esc(s.sel[id]) + '</b> ' + esc(names.get(id) || '') + '</span>').join('') + '</div>' +
        '<p class="hint">المقاسات: <span dir="ltr">' + esc(sizes) + '</span></p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>تأكيد وحفظ</button><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', async function () {
        const mErr = m.querySelector('.form-error');
        U.busy(this, true, 'جاري التسجيل…');
        const res = await sb.rpc('manage_uniform_record', { p_items: ids.map(id => ({ player: id, size: s.sel[id] })), p_method: s.method, p_day: s.day, p_delivered: !!s.delivered,
          p_amount: price, p_order: s.method === 'salla' && s.order.trim() ? s.order.trim() : null, p_note: s.note.trim() || null });
        U.busy(this, false);
        if (res.error) { console.error(res.error); mErr.textContent = manageError(res.error); return; }
        if (res.data !== 'ok') { mErr.textContent = UNI_ERR[res.data] || 'تعذّر الحفظ.'; return; }
        U.closeModal(); st.uniPick = null; st.uni = 'academy';
        U.toast('سُجّلت ' + ids.length + ' قطعة زي ✓ وأُضيفت ' + money(ids.length * price) + ' إلى الإيرادات');
        reload(true);
      });
    }
    function uniCancel(u) {
      const m = U.modal('<h3>حذف تسجيل الزي</h3><p class="muted">سيُحذف تسجيل زي <b>' + esc(u.player?.full_name || '') + '</b> (مقاس ' + esc(u.size) + ') ويُخصم <b>' + money(u.amount) + '</b> من إيرادات الزي. استخدم هذا للتسجيل الخاطئ فقط.</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-danger btn-block" type="button" data-ok>حذف التسجيل</button><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', async function () {
        const mErr = m.querySelector('.form-error');
        U.busy(this, true, 'جاري الحذف…');
        const res = await sb.rpc('manage_uniform_cancel', { p_id: u.id });
        U.busy(this, false);
        if (res.error) { console.error(res.error); mErr.textContent = manageError(res.error); return; }
        if (res.data !== 'ok') { mErr.textContent = UNI_ERR[res.data] || 'تعذّر الحذف.'; return; }
        U.closeModal(); U.toast('حُذف التسجيل'); reload(true);
      });
    }

    /* ---------- الحضور: الشهر ← اليوم ← المجموعة ← الطلاب ---------- */
    const WEEK = [6, 0, 1, 2, 3, 4, 5]; // الأسبوع يبدأ السبت
    const WD_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    const norm = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '').toLowerCase().trim();
    const minMonth = () => shiftMonth(monthStart(today()), -3);
    function sessionOf(gid, date, start) { return st.data.sessions.find(s => s.group_id === gid && s.date === date && s.start_time === start); }
    function slotsOn(date) {
      const dow = dowOf(date);
      return st.data.groups.flatMap(g => (g.group_slots || []).filter(s => s.weekday === dow).map(s => ({ g, s })))
        .sort((a, b) => a.s.start_time.localeCompare(b.s.start_time) || a.g.name.localeCompare(b.g.name, 'ar'));
    }
    // لاعبين الحصة: اللي في المجموعة واشتراكهم شغّال يوم الحصة، ومعاهم أي حد اتسجّل له حضور فيها قبل كده
    function rosterFor(gid, date, ses) {
      const d = st.data;
      const list = d.players.filter(p => p.group_id === gid && p.status === 'active' && (p.subscriptions || []).some(s => s.start_date <= date && s.end_date >= date) && !frozenOn(p, date));
      for (const r of (ses && ses.attendance) || []) if (!list.some(p => p.id === r.player_id) && d.playerMap.get(r.player_id)) list.push(d.playerMap.get(r.player_id));
      return list.sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'));
    }
    function slotState(g, s, date) {
      const ses = sessionOf(g.id, date, s.start_time);
      if (st.data.academyStart && date < st.data.academyStart && !(ses && (ses.attendance || []).length)) return 'empty'; // قبل بداية الأكاديمية مفيش حصص
      if (ses && ses.is_cancelled) return 'cancelled';
      if (ses && (ses.attendance || []).length) return 'done';
      if (date > today()) return 'future';
      return rosterFor(g.id, date, ses).length ? 'missing' : 'empty';
    }
    function dayState(date) {
      const states = slotsOn(date).map(({ g, s }) => slotState(g, s, date)).filter(x => x !== 'empty');
      if (!states.length) return null;
      if (states.includes('missing')) return date === today() ? 'today' : 'missing';
      if (states.every(x => x === 'cancelled')) return 'cancelled';
      if (states.includes('future')) return 'future';
      return 'done';
    }
    // الحصص اللي فاتت وحضورها لسه ما اتسجّلش (من أول الشهور المحمّلة لحد امبارح)
    function attMissing(d) {
      if (d.missing) return d.missing;
      const out = [], t = today();
      for (let day = minMonth(); day < t; day = dayAfter(day)) slotsOn(day).forEach(({ g, s }) => { if (slotState(g, s, day) === 'missing') out.push({ g, s, date: day }); });
      return (d.missing = out);
    }
    function attState() {
      if (!st.att) st.att = { month: monthStart(today()), date: null, group: null, start: null, mode: 'except', marks: null, q: '', tab: 'record', rgroup: null };
      return st.att;
    }
    function attOpen(gid, date, start) {
      const a = attState();
      Object.assign(a, { tab: 'record', month: monthStart(date), date, group: gid || null, start: start || null, marks: null, q: '' });
      if (gid && !start) { const x = slotsOn(date).find(y => y.g.id === gid); a.start = x ? x.s.start_time : null; }
      if (a.group && a.start) a.mode = defaultMode(sessionOf(a.group, date, a.start));
    }
    // الحصة المتسجّلة كلها حضور تفتح على «الكل حاضر»، وغير كده على «الكل ما عدا»
    function defaultMode(ses) { const at = (ses && ses.attendance) || []; return at.length && at.every(r => r.status === 'present') ? 'all' : 'except'; }
    function attCtx() {
      const d = st.data, a = st.att, g = a && d.groups.find(x => x.id === a.group);
      const slot = g && (g.group_slots || []).find(s => s.start_time === a.start && s.weekday === dowOf(a.date));
      if (!slot) return null;
      const ses = sessionOf(g.id, a.date, slot.start_time), roster = rosterFor(g.id, a.date, ses);
      if (!a.marks) { a.marks = {}; roster.forEach(p => { a.marks[p.id] = 'present'; }); ((ses && ses.attendance) || []).forEach(r => { a.marks[r.player_id] = r.status; }); }
      return { g, slot, ses, roster };
    }
    function attCounts(roster) {
      const a = st.att, c = { present: 0, absent: 0, excused: 0 };
      roster.forEach(p => { c[a.mode === 'all' ? 'present' : a.marks[p.id] || 'present']++; });
      return '<b class="c-ok">حاضر ' + c.present + '</b><b class="c-bad">غائب ' + c.absent + '</b>' + (c.excused ? '<b class="c-warn">بعذر ' + c.excused + '</b>' : '');
    }
    // غاب في آخر حصة متسجّلة قبل اليوم ده؟ (يظهر أول القائمة)
    function absentLast(pid, date) {
      const prev = st.data.sessions.find(s => s.date < date && !s.is_cancelled && (s.attendance || []).some(r => r.player_id === pid));
      const r = prev && prev.attendance.find(x => x.player_id === pid);
      return !!(r && r.status === 'absent');
    }
    function monthNav(m) {
      const prev = shiftMonth(m, -1), next = shiftMonth(m, 1), max = shiftMonth(monthStart(today()), 1);
      return '<div class="att-month"><button type="button" class="btn btn-ghost btn-sm" data-att-month="' + prev + '"' + (prev < minMonth() ? ' disabled' : '') + ' aria-label="الشهر السابق">→</button>' +
        '<b>' + monthName(m) + '</b><button type="button" class="btn btn-ghost btn-sm" data-att-month="' + next + '"' + (next > max ? ' disabled' : '') + ' aria-label="الشهر الجاي">←</button></div>';
    }
    const DAY_LABEL = { done: 'الحضور متسجّل', missing: 'الحضور ناقص', today: 'حصة اليوم', future: 'حصة جاية', cancelled: 'ملغية' };
    function attCalendar(d) {
      const a = st.att, m = a.month, t = today();
      const first = toDate(m), lead = WEEK.indexOf(first.getDay()), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      let cells = '', done = 0, missing = 0;
      for (let i = 0; i < lead; i++) cells += '<span class="att-cell blank" aria-hidden="true"></span>';
      for (let n = 1; n <= days; n++) {
        const date = m.slice(0, 8) + String(n).padStart(2, '0'), s = dayState(date);
        if (s === 'done') done++;
        if (s === 'missing') missing++;
        cells += s ? '<button type="button" class="att-cell is-' + s + (date === t ? ' is-now' : '') + (date === a.date ? ' on' : '') + '" data-att-day="' + date + '" aria-label="' + esc(dayName(date) + ': ' + DAY_LABEL[s]) + '"' + (date === a.date ? ' aria-current="date"' : '') + '><b>' + n + '</b><i aria-hidden="true"></i></button>'
          : '<span class="att-cell' + (date === t ? ' is-now' : '') + '"><b>' + n + '</b></span>';
      }
      const miss = attMissing(d), latest = miss[miss.length - 1];
      const todaySlots = slotsOn(t).filter(({ g, s }) => slotState(g, s, t) !== 'empty');
      return (miss.length ? '<div class="c-banner att-warn"><b>' + (miss.length === 1 ? 'حصة واحدة لم يُسجَّل حضورها بعد' : miss.length + ' حصص لم يُسجَّل حضورها بعد') + '</b><span>آخرها ' + esc(latest.g.name + ' · ' + dayName(latest.date)) + '. إن لم تُلعب الحصة، افتحها واضغط «إلغاء الحصة».</span>' +
          '<button type="button" class="btn btn-gold btn-sm" data-att-day="' + latest.date + '">افتح اليوم</button></div>' : '') +
        (todaySlots.length && a.date !== t ? '<button type="button" class="att-today" data-att-day="' + t + '"><b>حصص اليوم</b><span>' + todaySlots.map(x => esc(x.g.name)).join(' · ') + ' · ' + U.t12(todaySlots[0].s.start_time) + '</span><i aria-hidden="true">←</i></button>' : '') +
        '<section class="c-card att-cal">' + monthNav(m) +
        '<div class="att-grid"><div class="att-week" aria-hidden="true">' + WEEK.map(w => '<span>' + WD_SHORT[w] + '</span>').join('') + '</div><div class="att-days">' + cells + '</div></div>' +
        '<div class="att-legend"><span class="is-done">متسجّل</span><span class="is-missing">ناقص</span><span class="is-future">جاية</span><span class="is-cancelled">ملغية</span></div>' +
        '<p class="muted att-msum">' + monthName(m) + ': ' + done + (done === 1 ? ' يوم متسجّل' : ' أيام متسجّلة') + (missing ? ' · <b class="c-bad">' + missing + ' ناقص</b>' : '') + '</p></section>' +
        (a.date ? '' : '<p class="hint att-hint">اضغط على يوم ملوّن في التقويم لتسجيل حضوره.</p>');
    }
    function attDay(d) {
      const a = st.att, list = slotsOn(a.date).filter(({ g, s }) => slotState(g, s, a.date) !== 'empty');
      const LBL = { missing: ['لم يُسجَّل بعد', 'warn'], future: ['لم يحِن موعدها', 'off'], cancelled: ['ملغية', 'bad'], empty: ['لا يوجد لاعبون', 'off'] };
      return '<section class="c-block att-day" id="att-day"><h3>' + esc(fullDate(a.date)) + '</h3>' + (list.length ? '<div class="att-groups">' + list.map(({ g, s }) => {
        const ses = sessionOf(g.id, a.date, s.start_time), state = slotState(g, s, a.date), n = rosterFor(g.id, a.date, ses).length;
        const at = (ses && ses.attendance) || [], pres = at.filter(x => x.status === 'present').length;
        return '<button type="button" class="att-group is-' + state + '" data-att-open="' + g.id + '|' + s.start_time + '" style="--gc:rgb(' + esc(g.color || '213,166,62') + ')"><span class="att-gname"><b>' + esc(g.name) + '</b><span class="muted">' + U.t12(s.start_time) + ' · ' + n + ' لاعب</span></span>' +
          (state === 'done' ? badge('حضر ' + pres + ' من ' + at.length, 'ok') : badge(LBL[state][0], LBL[state][1])) + '<i aria-hidden="true">←</i></button>';
      }).join('') + '</div>' : '<p class="empty">لا توجد حصص لمجموعاتك في هذا اليوم.</p>') + '</section>';
    }
    function trayHtml(roster) {
      const m = st.att.marks, out = roster.filter(p => m[p.id] !== 'present');
      if (!out.length) return '<p class="muted att-tray-empty">لا يوجد غياب حتى الآن. اكتب أول حروف اسم الغائب أو اضغط عليه من القائمة.</p>';
      return '<span class="att-tray-h">الغائبون (' + out.length + ')</span>' + out.map(p => '<span class="att-chip is-' + m[p.id] + '"><button type="button" data-att-cycle="' + p.id + '" title="اضغط للتبديل بين غائب وبعذر">' + esc(p.full_name.split(' ').slice(0, 2).join(' ')) + ' <em>' + (m[p.id] === 'excused' ? 'بعذر' : 'غائب') + '</em></button>' +
        '<button type="button" class="x" data-att-x="' + p.id + '" aria-label="رجّع ' + esc(p.full_name) + ' حاضر">✕</button></span>').join('');
    }
    function namesHtml(roster) {
      const a = st.att, m = a.marks, q = norm(a.q);
      // مع البحث: اللي اسمه بيبدأ بالحروف الأول، بعده اللي أي كلمة في اسمه بتبدأ بيها، بعده اللي فيه الحروف
      const score = p => { if (!q) return 0; const n = norm(p.full_name); return n.startsWith(q) ? 3 : n.split(' ').some(w => w.startsWith(q)) ? 2 : n.includes(q) ? 1 : -1; };
      const list = roster.map(p => ({ p, sc: score(p), last: absentLast(p.id, a.date) })).filter(x => x.sc >= 0)
        .sort((x, y) => (y.sc - x.sc) || (y.last - x.last) || x.p.full_name.localeCompare(y.p.full_name, 'ar'));
      if (!list.length) return '<p class="empty">لا يوجد لاعب بهذا الاسم في المجموعة.</p>';
      return list.map(({ p, last }) => '<button type="button" class="att-name' + (m[p.id] !== 'present' ? ' is-' + m[p.id] : '') + '" data-att-toggle="' + p.id + '" aria-pressed="' + (m[p.id] !== 'present') + '">' +
        '<span>' + esc(p.full_name) + '</span>' + (last ? '<small>غاب في المرة السابقة</small>' : '') + '</button>').join('');
    }
    function attBody(roster) {
      const a = st.att, m = a.marks;
      if (a.mode === 'all') return '<section class="c-card att-allcard"><b>✓ ' + (roster.length === 1 ? 'اللاعب حاضر' : roster.length === 2 ? 'اللاعبين الاتنين حاضرين' : 'كل الـ' + roster.length + ' لاعب حاضرين') + '</b><p class="muted">اضغط «حفظ الحضور» فقط. وإن كان هناك غائب فاختر «الكل حاضر ما عدا…».</p>' +
        '<p class="att-allnames">' + roster.map(p => esc(p.full_name.split(' ')[0])).join(' · ') + '</p></section>';
      if (a.mode === 'each') return '<ul class="att-rows">' + roster.map(p => '<li><span>' + esc(p.full_name) + '</span><div class="att-dots" role="group" aria-label="حضور ' + esc(p.full_name) + '">' +
        [['present', '✓', 'حاضر'], ['absent', '✗', 'غائب'], ['excused', 'ع', 'بعذر']].map(([k, sym, l]) => '<button type="button" class="d-' + k + (m[p.id] === k ? ' on' : '') + '" aria-pressed="' + (m[p.id] === k) + '" title="' + l + '" aria-label="' + l + '" data-att-mark="' + p.id + ':' + k + '">' + sym + '</button>').join('') + '</div></li>').join('') + '</ul>';
      return '<div class="att-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-att-q placeholder="اكتب أول حروف اسم الغائب…" value="' + esc(a.q) + '" aria-label="بحث عن لاعب غائب" autocomplete="off" enterkeyhint="done"></div>' +
        '<div class="att-tray" data-att-tray aria-live="polite">' + trayHtml(roster) + '</div><div class="att-names" data-att-names>' + namesHtml(roster) + '</div>';
    }
    function attSession(d) {
      const a = st.att, ctx = attCtx();
      if (!ctx) { a.group = a.start = null; return attCalendar(d) + (a.date ? attDay(d) : ''); }
      const { g, slot, ses, roster } = ctx, future = a.date > today(), at = (ses && ses.attendance) || [];
      const head = '<div class="att-sess-head"><button type="button" class="btn btn-ghost btn-sm" data-att-back>→ رجوع</button><div><h3>' + esc(g.name) + '</h3><p class="muted">' + esc(fullDate(a.date)) + ' · ' + U.t12(slot.start_time) + ' · ' + roster.length + ' لاعب</p></div>' +
        (ses && ses.is_cancelled ? badge('الحصة ملغية', 'bad') : at.length ? badge('مسجَّل · يمكنك التعديل', 'ok') : future ? badge('لم يحِن موعدها', 'off') : badge('لم يُسجَّل بعد', 'warn')) + '</div>';
      if (ses && ses.is_cancelled) return head + '<section class="c-card"><p class="muted">أُلغيت هذه الحصة، ولا تُحتسب في نسبة حضور اللاعبين.</p><div class="prow-actions"><button type="button" class="btn btn-gold btn-sm" data-att-save="restore">إرجاع الحصة</button></div></section>';
      if (future) return head + '<section class="c-card"><p class="muted">يُسجَّل الحضور يوم الحصة. وإن كانت هذه الحصة لن تُلعب فيمكنك إلغاؤها الآن.</p><div class="prow-actions"><button type="button" class="btn btn-danger btn-sm" data-att-save="cancel">إلغاء الحصة</button></div></section>';
      if (!roster.length) return head + '<p class="empty">لا يوجد لاعبون باشتراك ساري في يوم هذه الحصة.</p>';
      const excuses = at.filter(r => r.status === 'absent' && r.excuse);
      const modes = [['all', 'الكل حاضر', '✓'], ['except', 'الكل حاضر ما عدا…', '−'], ['each', 'تسجيل فردي', '☰']];
      return head + (excuses.length ? '<section class="att-excuses">' + excuses.map(r => {
          const p = d.playerMap.get(r.player_id);
          return '<div class="att-excuse"><div><b>عذر من ولي أمر ' + esc(p ? p.full_name : '') + '</b><p>«' + esc(r.excuse) + '»</p></div><button type="button" class="btn btn-gold btn-sm" data-att-accept="' + ses.id + '|' + r.player_id + '">قبول العذر</button></div>';
        }).join('') + '</section>' : '') +
        '<div class="att-modes" role="radiogroup" aria-label="طريقة التسجيل">' + modes.map(([k, l, ic]) => '<button type="button" role="radio" aria-checked="' + (a.mode === k) + '" data-att-mode="' + k + '"' + (a.mode === k ? ' class="on"' : '') + '><i aria-hidden="true">' + ic + '</i>' + l + '</button>').join('') + '</div>' +
        '<div data-att-body>' + attBody(roster) + '</div>' +
        '<div class="att-bar"><span class="att-counts" data-att-counts>' + attCounts(roster) + '</span><button type="button" class="btn btn-gold" data-att-save="save">حفظ الحضور</button></div>' +
        '<div class="prow-actions att-more"><button type="button" class="btn btn-ghost btn-sm" data-att-save="cancel">لم تُلعب الحصة؟ إلغاء الحصة</button></div>';
    }
    // تحديث الغايبين والقائمة والعدّاد في مكانهم (من غير ما الصفحة ترجع لفوق أو خانة البحث تقفل)
    function attRefresh(list) {
      const ctx = attCtx(); if (!ctx) return;
      const set = (sel, html) => { const el = root.querySelector(sel); if (el) el.innerHTML = html; };
      set('[data-att-tray]', trayHtml(ctx.roster));
      if (list !== false) set('[data-att-names]', namesHtml(ctx.roster));
      set('[data-att-counts]', attCounts(ctx.roster));
    }
    function attReport(d) {
      const a = st.att;
      if (!a.rgroup || !d.groups.some(g => g.id === a.rgroup)) a.rgroup = d.groups[0].id;
      const m = a.month, end = shiftMonth(m, 1), g = d.groups.find(x => x.id === a.rgroup);
      const sess = d.sessions.filter(s => s.group_id === g.id && s.date >= m && s.date < end && !s.is_cancelled && (s.attendance || []).length)
        .sort((x, y) => (x.date + x.start_time).localeCompare(y.date + y.start_time));
      const ids = new Set();
      sess.forEach(s => s.attendance.forEach(r => ids.add(r.player_id)));
      d.players.forEach(p => { if (p.group_id === g.id && p.status === 'active' && (p.subscriptions || []).some(s => s.start_date < end && s.end_date >= m)) ids.add(p.id); });
      const SYM = { present: '✓', absent: '✗', excused: 'ع' };
      const rows = [...ids].map(id => d.playerMap.get(id)).filter(Boolean).sort((x, y) => x.full_name.localeCompare(y.full_name, 'ar')).map(p => {
        const cells = sess.map(s => { const r = s.attendance.find(x => x.player_id === p.id); return r ? r.status : null; });
        const total = cells.filter(Boolean).length, pres = cells.filter(c => c === 'present').length;
        return { p, cells, total, pres, pct: total ? Math.round(pres / total * 100) : null };
      });
      const tone = pct => pct == null ? '' : pct >= 75 ? 'ok' : pct >= 50 ? 'warn' : 'bad';
      const withPct = rows.filter(r => r.pct != null), avg = withPct.length ? Math.round(withPct.reduce((s, r) => s + r.pct, 0) / withPct.length) : null;
      const low = withPct.filter(r => r.pct < 50).length;
      st.attOut = { title: 'حضور ' + g.name + ' · ' + monthName(m), columns: ['اللاعب', ...sess.map(s => U.fmt(s.date)), 'حضر', 'من', 'النسبة'],
        rows: rows.map(r => [r.p.full_name, ...r.cells.map(c => c ? ATT[c][0] : '—'), r.pres, r.total, r.pct == null ? '—' : r.pct + '%']) };
      const exp = window.AZM_SUPERVISOR_EXPORT && rows.length && sess.length;
      return monthNav(m) + '<div class="chips att-rgroups">' + d.groups.map(x => '<button type="button" data-att-rgroup="' + x.id + '"' + (x.id === g.id ? ' class="on"' : '') + '>' + esc(x.name) + '</button>').join('') + '</div>' +
        '<div class="kpis coach-kpis att-kpis"><div class="kpi" style="--c:var(--gold)"><b>' + sess.length + '</b><span>حصة متسجّلة</span></div>' +
        '<div class="kpi" style="--c:var(--' + (avg == null ? 'blue' : avg >= 75 ? 'green' : avg >= 50 ? 'yellow' : 'red') + ')"><b>' + (avg == null ? '—' : avg + '%') + '</b><span>متوسط الحضور</span></div>' +
        '<div class="kpi" style="--c:var(--red)"><b>' + low + '</b><span>حضوره أقل من النص</span></div></div>' +
        (!sess.length ? '<p class="empty">لا توجد حصص مسجّلة بعد لمجموعة ' + esc(g.name) + ' في ' + monthName(m) + '.</p>'
          : '<div class="att-matrix-wrap"><table class="att-matrix"><thead><tr><th scope="col">اللاعب</th>' + sess.map(s => '<th scope="col"><span>' + WD_SHORT[dowOf(s.date)] + '</span>' + +s.date.slice(8) + '</th>').join('') + '<th scope="col">النسبة</th></tr></thead><tbody>' +
            rows.map(r => '<tr><th scope="row">' + esc(r.p.full_name) + '</th>' + r.cells.map(c => '<td class="m-' + (c || 'none') + '"' + (c ? ' title="' + ATT[c][0] + '"' : '') + '>' + (c ? SYM[c] : '·') + '</td>').join('') +
              '<td class="m-pct ' + tone(r.pct) + '">' + (r.pct == null ? '—' : r.pct + '%') + '</td></tr>').join('') + '</tbody></table></div>' +
            '<p class="muted att-key">✓ حاضر · ✗ غائب · ع بعذر · النسبة = الحضور من الحصص المسجّلة للاعب</p>') +
        (exp ? '<div class="prow-actions"><button type="button" class="btn btn-ghost btn-sm" data-att-export="xlsx">تنزيل Excel</button><button type="button" class="btn btn-ghost btn-sm" data-att-export="pdf">طباعة أو PDF</button></div>' : '');
    }
    function viewAttendance(d) {
      const a = attState();
      if (!d.groups.length) return '<h2 class="page-title">الحضور</h2><p class="empty">لا توجد مجموعات مرتبطة بحسابك.</p>';
      const tabs = '<div class="att-tabs" role="tablist">' + [['record', 'تسجيل الحضور'], ['report', 'تقرير الشهر']].map(([k, l]) =>
        '<button type="button" role="tab" aria-selected="' + (a.tab === k) + '" data-att-tab="' + k + '"' + (a.tab === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div>';
      let body;
      if (a.tab === 'report') body = attReport(d);
      else if (a.date && a.group && a.start) body = attSession(d);
      else body = attCalendar(d) + (a.date ? attDay(d) : '');
      return '<h2 class="page-title">الحضور</h2>' + tabs + body;
    }
    async function saveAttendance(btn, mode) {
      const a = st.att, ctx = attCtx(); if (!ctx) return;
      const { g, slot, roster } = ctx;
      if (mode === 'cancel' && !window.confirm('تلغي حصة ' + g.name + ' يوم ' + dayName(a.date) + '؟ لن تُحتسب في نسبة الحضور.')) return;
      U.busy(btn, true, 'جاري الحفظ…');
      let absent = 0;
      if (mode === 'save') {
        const marks = {};
        roster.forEach(p => { marks[p.id] = a.mode === 'all' ? 'present' : a.marks[p.id] || 'present'; if (marks[p.id] === 'absent') absent++; });
        const r = await sb.rpc('coach_save_attendance', { p_group: g.id, p_date: a.date, p_start: slot.start_time, p_marks: marks });
        if (r.error) { U.busy(btn, false); console.error(r.error); U.toast(/future/.test(r.error.message) ? 'الحضور يتسجّل يوم الحصة.' : /not your group/.test(r.error.message) ? 'هذه المجموعة غير مرتبطة بحسابك.' : U.friendly(r.error)); return; }
      } else {
        const s = await sb.from('sessions').upsert({ group_id: g.id, date: a.date, start_time: slot.start_time, end_time: slot.end_time, is_cancelled: mode === 'cancel' }, { onConflict: 'group_id,date,start_time' }).select('id').single();
        if (s.error) { U.busy(btn, false); console.error(s.error); U.toast(U.friendly(s.error)); return; }
      }
      U.toast(mode === 'save' ? 'حُفظ حضور ' + g.name + ' ✓' + (absent ? ' · ' + (absent === 1 ? 'غائب واحد، وسيصل تنبيه إلى وليّ أمره' : absent + ' غائبين، وسيصل تنبيه إلى أولياء أمورهم') : '') : mode === 'cancel' ? 'أُلغيت الحصة' : 'أُعيدت الحصة');
      a.group = a.start = null; a.marks = null; a.q = '';
      await reload(true);
      const day = root.querySelector('#att-day'); if (day) day.scrollIntoView({ block: 'start' });
    }
    async function acceptExcuse(sid, pid) {
      const r = await sb.rpc('coach_accept_excuse', { p_session: sid, p_player: pid });
      if (r.error) { console.error(r.error); U.toast(U.friendly(r.error)); return; }
      U.toast('قُبل العذر، وأصبح الغياب «بعذر»'); if (st.att) st.att.marks = null; reload(true);
    }

    /* ---------- التقييمات: المبدئي والشهري ---------- */
    function monthAtt(d, pid, month) {
      const end = shiftMonth(month, 1), c = { present: 0, absent: 0, excused: 0, total: 0 };
      for (const s of d.sessions) {
        if (s.is_cancelled || s.date < month || s.date >= end) continue;
        const r = (s.attendance || []).find(x => x.player_id === pid);
        if (r) { c[r.status]++; c.total++; }
      }
      return c;
    }
    function attLine(c) { return c.total ? 'حضر ' + c.present + ' من ' + c.total + ' حصة' + (c.excused ? ' (بعذر ' + c.excused + ')' : '') : 'لا يوجد حضور مسجَّل'; }
    const subsIn = (p, from, to) => (p.subscriptions || []).some(s => s.start_date <= to && s.end_date >= from);
    const running = p => subsIn(p, today(), today());
    // لاعبو المدرب، ومعهم باقي لاعبي الأكاديمية عند مدير اللاعبين (شادي)
    function evalPlayers(d) {
      const own = new Set(d.myPlayers.map(p => p.id));
      return d.myPlayers.concat((d.manage || []).filter(p => p.status === 'active' && p.group_id && !own.has(p.id)).map(p => Object.assign({}, p, { other: true })));
    }
    const evalPlayer = (d, id) => evalPlayers(d).find(p => p.id === id);
    function evalState(d, p) {
      const list = d.evals.filter(e => e.player_id === p.id), band = E.bandFor(U.ageOf(p.birth_date));
      const initial = list.find(e => e.kind === 'initial' && e.band === band) || null;
      // حضور مجموعات المدربين التانيين مش ظاهر هنا، فنعتمد على مرور أسبوع من بداية الاشتراك
      const attended = p.other ? null : d.sessions.filter(s => !s.is_cancelled && (s.attendance || []).some(r => r.player_id === p.id && r.status === 'present')).length;
      const since = (p.subscriptions || []).map(s => s.start_date).sort()[0];
      const ready = attended != null ? attended >= 2 : Boolean(since) && since <= U.iso(new Date(Date.now() - 7 * 864e5));
      const done = Boolean(initial && initial.status === 'published');
      return { list, band, initial, attended, done, due: Boolean(band) && running(p) && !done && ready };
    }
    const monthlyOf = (x, month) => x.list.find(e => e.kind === 'monthly' && e.month === month) || null;
    // الشهري مطلوب من الشهر اللي بعد المبدئي
    function monthlyMissing(d, p, month) {
      const x = evalState(d, p), m = monthlyOf(x, month);
      return x.done && x.initial.month < month && subsIn(p, month, shiftMonth(month, 1)) && !(m && m.status === 'published');
    }
    function reportBanner(d) {
      const t = today(), m = monthStart(t);
      if (!E || +t.slice(8) < 25) return '';
      const missing = d.myPlayers.filter(p => monthlyMissing(d, p, m)).length;
      if (!missing) return '';
      return '<div class="c-banner"><b>باقي ' + missing + (missing === 1 ? ' تقييم' : ' تقييمات') + ' لشهر ' + monthName(m) + '</b><span>قارب الشهر على الانتهاء، اكتب التقييم الشهري وانشره لأولياء الأمور.</span>' +
        (st.section !== 'reports' ? '<button type="button" class="btn btn-gold btn-sm" data-coach-evaltab="monthly">اكتب التقييمات</button>' : '') + '</div>';
    }
    function viewReports(d) {
      if (!E || d.evalsOff) return '<h2 class="page-title">التقييمات</h2><p class="empty">التقييمات غير متاحة حاليًا. اضغط «تحديث» بعد قليل.</p>';
      const cur = monthStart(today()), tab = st.evalTab || 'initial', monthly = tab === 'monthly', m = monthly ? st.month || cur : cur;
      const all = evalPlayers(d), hasOthers = all.some(p => p.other), scoped = all.filter(p => st.evalAll || !p.other);
      const nDue = scoped.filter(p => evalState(d, p).due).length, nMonthly = scoped.filter(p => monthlyMissing(d, p, m)).length;
      const rows = scoped.filter(p => monthly ? subsIn(p, m, shiftMonth(m, 1)) : running(p) || d.evals.some(e => e.player_id === p.id)).map(p => {
        const x = evalState(d, p), e = monthly ? monthlyOf(x, m) : x.initial, key = kind => kind + '|' + p.id + '|' + m;
        let label, tone, rank, btn = monthly ? ['monthly', 'كتابة التقييم الشهري'] : ['initial', 'كتابة التقييم المبدئي'];
        if (!x.band) [label, tone, rank, btn] = ['ينقصه تاريخ الميلاد', 'bad', 4, null];
        else if (e && e.status === 'published') [label, tone, rank, btn] = [E.index(e) + '% · ' + E.LEVELS[E.level(E.index(e))], 'ok', 5, [btn[0], 'تعديل التقييم']];
        else if (e) [label, tone, rank, btn] = ['مسودة', 'warn', 1, [btn[0], 'إكمال التقييم']];
        else if (monthly && !x.done) [label, tone, rank, btn] = ['يبدأ بالمبدئي', 'off', 3, ['initial', 'كتابة التقييم المبدئي']];
        else if (monthly && x.initial.month >= m) [label, tone, rank] = ['المبدئي هذا الشهر', 'off', 4];
        else if (monthly) [label, tone, rank] = ['لم يُكتب بعد', 'warn', 0];
        else if (x.due) [label, tone, rank] = ['يحتاج إلى تقييم', 'warn', 0];
        else [label, tone, rank] = [x.attended == null ? 'بدأ حديثًا' : 'حضر ' + x.attended + ' من 2', 'off', 2];
        return { p, e, label, tone, rank, btn, key };
      }).sort((a, b) => a.rank - b.rank || a.p.full_name.localeCompare(b.p.full_name, 'ar'));
      const seg = (k, l, n) => '<button type="button" data-coach-evaltab="' + k + '" aria-pressed="' + (tab === k) + '"' + (tab === k ? ' class="on"' : '') + '>' + l + (n ? ' <em>' + n + '</em>' : '') + '</button>';
      return '<h2 class="page-title">التقييمات</h2>' + (monthly && m === cur ? reportBanner(d) : '') +
        '<div class="ev-seg" role="group" aria-label="نوع التقييم">' + seg('initial', 'المبدئي', nDue) + seg('monthly', 'الشهري', nMonthly) + '</div>' +
        (monthly ? '<div class="chips ev-chips">' + [shiftMonth(cur, -2), shiftMonth(cur, -1), cur].map(x => '<button type="button" data-coach-month="' + x + '"' + (x === m ? ' class="on"' : '') + '>' + monthName(x).split(' ')[0] + '</button>').join('') + '</div>' : '') +
        (hasOthers ? '<div class="chips ev-chips"><button type="button" data-coach-evalall="0"' + (st.evalAll ? '' : ' class="on"') + '>مجموعاتي</button><button type="button" data-coach-evalall="1"' + (st.evalAll ? ' class="on"' : '') + '>كل الأكاديمية</button></div>' : '') +
        '<p class="muted ev-intro">' + (monthly ? 'نفس بنود المبدئي، ومعها الالتزام. تقارن المنصة كل بند بالمبدئي وبالشهر السابق.' : 'يُكتب بعد أول حصتين أو ثلاث، وتُقاس عليه كل التقييمات الشهرية.') + ' يرى وليّ الأمر التقييم بعد نشره فقط.</p>' +
        (rows.length ? '<div class="c-list">' + rows.map(({ p, e, label, tone, btn, key }) =>
          '<article class="c-card c-player"><div class="c-head"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) + '</h3><p class="muted">' + esc(ageText(p.birth_date).replace('العمر ', '')) + ' · ' + esc(groupLabel(p.group_id, !p.other).replace(/^مجموعة /, '').split(p.other ? '\n' : ' · ')[0]) + '</p></div>' + badge(label, tone) + '</div>' +
          (e && e.status === 'published' && canSend() ? '<p class="muted">' + (e.notified_at ? '✓ أُرسل إلى وليّ الأمر' : 'لم يُرسل إلى وليّ الأمر بعد') + '</p>' : '') +
          '<div class="prow-actions">' + (btn ? '<button type="button" class="btn ' + (e && e.status === 'published' ? 'btn-ghost' : 'btn-gold') + ' btn-sm" data-coach-eval="' + key(btn[0]) + '">' + btn[1] + '</button>' : '') +
          (canSend() && e && e.status === 'published' ? '<button type="button" class="btn btn-wa btn-sm" data-coach-report-wa="' + e.id + '">إرسال لولي الأمر</button>' : '') + '</div></article>').join('') + '</div>'
          : '<p class="empty">لا يوجد لاعبون نشطون هنا.</p>');
    }
    function reportText(p, e) {
      const parent = p.parent || {}, first = p.full_name.split(' ')[0], pct = E.index(e), names = keys => keys.map(k => E.itemName(e.band, k)).join('، ');
      return 'أهلًا ' + (parent.full_name || '') + '،\n' + E.title(e) + ' لـ' + first + ' من أكاديمية عزم جاهز 🌟\n' +
        'المؤشر العام: ' + pct + '% (' + E.LEVELS[E.level(pct)] + ')\n' + (e.strengths.length ? 'أقوى ما عنده: ' + names(e.strengths) + '\n' : '') + (e.focus.length ? 'نركّز معه على: ' + names(e.focus) + '\n' : '') + (e.goal ? 'هدف الشهر الجاي: ' + e.goal + '\n' : '') +
        (parent.status === 'active' ? '\nالتقييم كامل بكل البنود في حسابك: ' + U.PORTAL_URL : '\nأي سؤال عن التقييم أنا في الخدمة.');
    }
    function reportWaModal(e) {
      const p = evalPlayer(st.data, e.player_id); if (!p) return;
      const phone = p.parent?.phone || p.parent?.username, msg = reportText(p, e), link = wa(phone, msg);
      const m = U.modal('<h3>إرسال التقييم لولي الأمر</h3><p class="muted">ملخص التقييم في رسالة واتساب.</p><div class="wa-preview">' + esc(msg) + '</div>' +
        '<div class="actions">' + (link ? '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(link) + '" data-report-sent>أرسل عبر واتساب</a>' : '<p class="muted">لا يوجد جوال مسجّل لولي الأمر.</p>') +
        '<button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>');
      const a = m.querySelector('[data-report-sent]');
      if (a) a.addEventListener('click', () => {
        sb.from('player_evaluations').update({ notified_at: new Date().toISOString() }).eq('id', e.id).then(res => { if (!res.error) { const row = st.data.evals.find(x => x.id === e.id); if (row) row.notified_at = new Date().toISOString(); if (st.section === 'reports') render(true); } });
      });
    }
    // نافذة التقييم: أزرار 1 إلى 5 لكل بند، والنسبة والنقاط تتحسب قدام المدرب
    function evalModal(p, kind, month) {
      const d = st.data, x = evalState(d, p); if (!x.band) { U.toast('أضف تاريخ ميلاد اللاعب أولًا'); return; }
      const monthly = kind === 'monthly', saved = monthly ? monthlyOf(x, month) : x.initial, band = saved ? saved.band : x.band;
      const rec = { id: saved ? saved.id : null, kind, band, month: saved ? saved.month : month };
      const { first, prev } = E.baseline(rec, x.list), att = p.other ? null : monthAtt(d, p.id, month), list = E.items(band);
      const draftKey = 'azm-eval-' + p.id + '-' + kind + '-' + band + '-' + rec.month;
      let v = saved ? { scores: { ...saved.scores }, extra: { ...saved.extra }, notes: { ...saved.notes }, strengths: saved.strengths.slice(), focus: saved.focus.slice(), goal: saved.goal || '', coach_note: saved.coach_note || '' }
        : { scores: {}, extra: {}, notes: {}, strengths: [], focus: [], goal: '', coach_note: '' };
      let restored = false;
      try { const raw = JSON.parse(sessionStorage.getItem(draftKey)); if (raw && raw.base === (saved ? saved.updated_at || saved.published_at || saved.id : '')) { v = raw.v; restored = true; } } catch (err) { /* مفيش نسخة محفوظة */ }
      const auto = monthly ? E.attendanceScore(att) : null;
      if (monthly && v.extra.attendance == null && auto) v.extra.attendance = auto;
      // لو المدرب غيّر النقاط بنفسه ما نبدّلهاش تلقائيًا
      const same = (a, b) => a.join() === b.join();
      let manual = v.manual || Boolean(saved && !(same(saved.strengths, E.points(band, saved.scores).strengths) && same(saved.focus, E.points(band, saved.scores).focus)));
      const before = prev || first, hist = k => before && before.scores[k] ? '<small>' + (before.kind === 'initial' ? 'المبدئي ' : 'الشهر السابق ') + before.scores[k] + '</small>' : '';
      const row = (set, k, name, extra) => '<li data-ev="' + set + ':' + k + '"><div class="ev-name"><b>' + name + '</b><em data-word></em>' + extra + '</div><div class="ev-pick" role="group" aria-label="' + esc(name) + '">' +
        [1, 2, 3, 4, 5].map(n => '<button type="button" data-v="' + n + '" aria-label="' + n + ' ' + E.LEVELS[n] + '">' + n + '</button>').join('') + '</div>' +
        '<button type="button" class="ev-note-btn" data-note-open>+ ملاحظة</button><input type="text" data-note="' + k + '" maxlength="200" placeholder="ملاحظة قصيرة (اختيارية)" value="' + esc(v.notes[k] || '') + '" aria-label="ملاحظة على ' + esc(name) + '"' + (v.notes[k] ? '' : ' hidden') + '></li>';
      const m = U.modal('<div class="ev-head"><div><h3>' + esc(p.full_name) + '</h3><p>' + (monthly ? 'التقييم الشهري · ' + monthName(month) : 'التقييم المبدئي') + '</p></div><div class="ev-live" aria-live="polite"></div><button type="button" class="ev-x" data-close aria-label="إغلاق">✕</button></div>' +
        '<p class="ev-key"><span>بنود سن ' + E.BANDS[band].label + ' · الدرجات:</span><span>1 بداية الطريق</span><span>2 في طور التطور</span><span>3 جيد</span><span>4 متقدم</span><span>5 متميز</span></p>' +
        '<ol class="ev-form">' + list.map(([k, name]) => row('scores', k, name, hist(k))).join('') + '</ol>' +
        (monthly ? '<p class="form-section">التقدم والالتزام</p><p class="muted ev-sub">لا يدخل في المؤشر العام.</p><ol class="ev-form">' + E.EXTRA.map(([k, name]) => row('extra', k, name, k === 'attendance' && auto ? '<small>من سجل الحضور: ' + esc(attLine(att)) + '</small>' : '')).join('') + '</ol>' : '') +
        '<p class="form-section">نقاط التقييم</p><div class="ev-auto"></div>' +
        '<div class="form-grid"><div class="field"><label for="ev-goal">هدف الشهر القادم (اختياري)</label><textarea id="ev-goal" maxlength="600" placeholder="مثال: يمرر بالقدم الشمال 10 مرات صحيحة">' + esc(v.goal) + '</textarea></div>' +
        '<div class="field"><label for="ev-cn">ملاحظة لولي الأمر (اختيارية)</label><textarea id="ev-cn" maxlength="600" placeholder="كلمة قصيرة عن أداء اللاعب">' + esc(v.coach_note) + '</textarea></div></div>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ev-save="published">' + (saved && saved.status === 'published' ? 'حفظ التعديلات' : 'نشر لولي الأمر') + '</button>' +
        '<button class="btn btn-ghost btn-block" type="button" data-ev-save="draft">' + (saved && saved.status === 'published' ? 'إخفاء عن ولي الأمر وحفظ كمسودة' : 'حفظ كمسودة') + '</button></div>');
      const box = m.querySelector('.modal-box'), err = m.querySelector('.form-error'); box.classList.add('c-wide', 'ev-modal');
      const keep = () => { v.manual = manual; try { sessionStorage.setItem(draftKey, JSON.stringify({ base: saved ? saved.updated_at || saved.published_at || saved.id : '', v })); } catch (e2) { /* التخزين مقفول */ } };
      function paintScores() {
        m.querySelectorAll('[data-ev]').forEach(li => {
          const [set, k] = li.dataset.ev.split(':'), val = v[set][k] || 0;
          li.classList.toggle('done', Boolean(val)); li.querySelector('[data-word]').textContent = E.LEVELS[val];
          li.querySelectorAll('[data-v]').forEach(b => { const on = Number(b.dataset.v) === val; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        });
        const n = list.filter(([k]) => v.scores[k]).length, pct = E.index({ band, scores: v.scores });
        m.querySelector('.ev-live').innerHTML = n === list.length ? E.dial(pct, 58) : '<span class="ev-count"><b>' + n + '</b> من ' + list.length + '</span>';
        if (!manual) Object.assign(v, E.points(band, v.scores));
        const group = (key, title) => '<div class="ev-point ' + (key === 'focus' ? 'work' : 'good') + '"><small>' + title + '</small>' + (v[key].length ? v[key].map(k => '<b>' + esc(E.itemName(band, k)) + '</b>').join('') : '<span class="muted">—</span>') +
          '<details' + (open[key] ? ' open' : '') + ' data-points="' + key + '"><summary>تغيير</summary><div class="chips">' + list.map(([k, name]) => '<button type="button" data-point="' + key + ':' + k + '" aria-pressed="' + v[key].includes(k) + '"' + (v[key].includes(k) ? ' class="on"' : '') + '>' + esc(name) + '</button>').join('') + '</div></details></div>';
        const auto2 = m.querySelector('.ev-auto');
        auto2.innerHTML = n < list.length ? '<p class="muted">تظهر أقوى نقطتين وأهم نقطتين للتطوير تلقائيًا بعد إكمال الدرجات.</p>' : '<div class="ev-points">' + group('strengths', 'أقوى نقطتين') + group('focus', 'أهم نقطتين للتطوير') + '</div>';
        auto2.querySelectorAll('details').forEach(x2 => x2.addEventListener('toggle', () => { open[x2.dataset.points] = x2.open; }));
      }
      const open = {};
      paintScores(); if (restored) U.toast('رجّعنا لك آخر درجات اخترتها ولم تُحفظ');
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.v) { const [set, k] = b.closest('[data-ev]').dataset.ev.split(':'); v[set][k] = Number(b.dataset.v); err.textContent = ''; b.closest('[data-ev]').classList.remove('miss'); paintScores(); keep(); }
        else if (b.hasAttribute('data-note-open')) { const i = b.nextElementSibling; i.hidden = false; i.focus(); }
        else if (b.dataset.point) {
          const [key, k] = b.dataset.point.split(':'), other = key === 'focus' ? 'strengths' : 'focus'; manual = true;
          v[other] = v[other].filter(q => q !== k); v[key] = v[key].includes(k) ? v[key].filter(q => q !== k) : v[key].concat(k).slice(-2);
          paintScores(); keep();
        }
      });
      box.addEventListener('input', e => {
        if (e.target.dataset.note) { const t = e.target.value.trim(); if (t) v.notes[e.target.dataset.note] = t; else delete v.notes[e.target.dataset.note]; }
        if (e.target.id === 'ev-goal') v.goal = e.target.value; if (e.target.id === 'ev-cn') v.coach_note = e.target.value;
        keep();
      });
      m.querySelectorAll('[data-ev-save]').forEach(btn => btn.addEventListener('click', async function () {
        const status = this.dataset.evSave; err.textContent = '';
        if (status === 'published') {
          const miss = [...m.querySelectorAll('[data-ev]:not(.done)')]; miss.forEach(li => li.classList.add('miss'));
          if (miss.length) { err.textContent = 'باقي ' + miss.length + (miss.length === 1 ? ' بند' : miss.length > 10 ? ' بندًا' : ' بنود') + ' من غير درجة.'; miss[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        }
        const vals = { scores: v.scores, extra: monthly ? v.extra : {}, notes: v.notes, strengths: v.strengths, focus: v.focus, goal: v.goal.trim() || null, coach_note: v.coach_note.trim() || null, status };
        U.busy(this, true, 'جاري الحفظ…');
        const q = saved ? sb.from('player_evaluations').update(vals).eq('id', saved.id) : sb.from('player_evaluations').insert({ player_id: p.id, kind, band, month: rec.month, ...vals });
        const res = await q.select(E.FIELDS).single();
        U.busy(this, false);
        if (res.error) { console.error(res.error); err.textContent = res.error.code === '23505' ? 'التقييم ده اتكتب بالفعل. اقفل النافذة واضغط «تحديث».' : U.friendly(res.error); return; }
        try { sessionStorage.removeItem(draftKey); } catch (e2) { /* التخزين مقفول */ }
        U.closeModal(); await reload(true);
        if (status === 'published' && !(saved && saved.status === 'published') && canSend()) reportWaModal(res.data);
        else U.toast(status === 'published' ? 'نُشر التقييم لولي الأمر' : 'حُفظ كمسودة');
      }));
    }
    function openEval(value) {
      const d = st.data, [kind, id, month] = value.split('|'), p = evalPlayer(d, id); if (!p || !E) return;
      if (d.evalsOff) { U.toast('التقييمات غير متاحة حاليًا'); return; }
      const cur = monthStart(today()), x = evalState(d, p);
      evalModal(p, kind === 'auto' ? (x.done && x.initial.month < cur ? 'monthly' : 'initial') : kind, month || cur);
    }

    /* ---------- الإعلانات ---------- */
    function viewNews(d) {
      const gName = id => id ? 'مجموعة ' + ((d.allGroups.find(g => g.id === id) || {}).name || '') : 'كل الأكاديمية';
      return '<h2 class="page-title">الإعلانات</h2><p class="muted" style="margin-bottom:12px">يظهر الإعلان في حساب كل وليّ أمر في المجموعة التي تختارها.</p>' +
        '<form class="c-card" data-coach-news-form><div class="form-grid"><div class="field"><label for="n-title">العنوان</label><input id="n-title" name="title" maxlength="120" required placeholder="مثال: تغيير موعد حصة الخميس"></div>' +
        '<div class="field"><label for="n-body">التفاصيل</label><textarea id="n-body" name="body" maxlength="1500" required></textarea></div>' +
        '<div class="field"><label for="n-group">لمن؟</label><select id="n-group" name="group"><option value="">كل الأكاديمية</option>' + d.groups.map(g => '<option value="' + g.id + '">مجموعة ' + esc(g.name) + '</option>').join('') + '</select></div></div>' +
        '<p class="form-error" id="n-error" role="alert"></p><div class="prow-actions"><button class="btn btn-gold btn-sm">نشر الإعلان</button></div></form>' +
        '<section class="c-block"><h3>الإعلانات المنشورة</h3>' + (d.news.length ? '<div class="c-list">' + d.news.map(n =>
          '<article class="c-card"><div class="c-head"><h3>' + esc(n.title) + '</h3>' + badge(gName(n.group_id), n.group_id ? 'info' : 'ok') + '</div><p class="c-body">' + esc(n.body) + '</p>' +
          '<p class="muted">' + U.fmt(n.created_at.slice(0, 10)) + '</p>' + (isSupport || n.created_by === profile.id ? '<div class="prow-actions"><button type="button" class="btn btn-danger btn-sm" data-coach-news-del="' + n.id + '">حذف</button></div>' : '') + '</article>').join('') + '</div>'
          : '<p class="empty">لا توجد إعلانات بعد.</p>') + '</section>';
    }

    /* ---------- إدارة اللاعبين (شادي): نقل، تجميد، أرشفة ---------- */
    const MANAGE_STATES = { active: ['نشط', 'ok'], soon: ['ينتهي قريبًا', 'warn'], frozen: ['مجمَّد', 'info'], upcoming: ['لم يبدأ بعد', 'info'],
      expired: ['منتهي', 'bad'], none: ['بدون اشتراك', 'off'], waiting: ['بانتظار المجموعة', 'warn'], archived: ['مؤرشف', 'off'] };
    const ARCHIVE_REASONS = ['انقطع عن التدريب', 'سافر', 'إصابة طويلة', 'طلب ولي الأمر'];
    const MANAGE_ERRORS = [
      [/duplicate player/, 'هذا اللاعب مسجّل بالفعل بنفس الاسم والجوال.'],
      [/invalid name/, 'اكتب اسم اللاعب (3 أحرف على الأقل).'],
      [/invalid birth/, 'تاريخ الميلاد غير صحيح.'],
      [/invalid phone/, 'جوال وليّ الأمر يبدأ بـ 05 ويتكون من 10 أرقام.'],
      [/invalid amount/, 'قيمة الاشتراك غير صحيحة.'],
      [/invalid item/, 'راجع المدة والمبلغ وتاريخ البداية.'],
      [/has freeze/, 'على الاشتراك تجميد، فكّه أولًا لتعديل التواريخ.'],
      [/subscription overlap/, 'التواريخ متداخلة مع اشتراك آخر للاعب نفسه.'],
      [/مُقفل/, 'هذا الشهر مُقفل ماليًا عند الإدارة، فلا يمكن تعديل مبلغه.'],
      [/Could not find the function|does not exist/, 'هذه الخاصية لم تُفعَّل على قاعدة البيانات بعد.'],
      [/later subscription/, 'يوجد تجديد مسجّل بعد هذا الاشتراك، فلا يمكن تجميده.'],
      [/freeze limit/, 'الحد الأقصى للتجميد 30 يومًا في الاشتراك الواحد.'],
      [/overlap/, 'فيه تجميد متسجّل في نفس الفترة أو بعدها.'],
      [/outside subscription/, 'يجب أن تقع بداية التجميد داخل الاشتراك، وألا تتجاوز أسبوعًا مضى.'],
      [/invalid dates/, 'راجع التواريخ: يجب أن تكون النهاية بعد البداية.'],
      [/player not active/, 'اللاعب غير نشط.'],
      [/same group/, 'اللاعب في هذه المجموعة بالفعل.'],
      [/invalid group/, 'هذه المجموعة غير متاحة.'],
      [/has history/, 'للاعب حضور أو اشتراكات، فأرشفه بدلًا من حذفه.'],
      [/reason required/, 'اكتب السبب.'],
      [/freeze over|not latest/, 'لا يمكن فكّ هذا التجميد من هنا.'],
      [/not allowed/, 'هذا الحساب لا يملك صلاحية هذه العملية.']
    ];
    function manageError(err) { const m = MANAGE_ERRORS.find(([re]) => re.test(err.message || '')); return m ? m[1] : U.friendly(err); }
    // نفس حساب قاعدة البيانات: أيام تدريب كل المجموعات النشطة
    function allTrainDays() { return [...new Set((st.data?.allGroups || []).flatMap(g => (g.group_slots || []).map(s => s.weekday)))]; }
    function addTrainDays(d, n, days) {
      if (n <= 0) return d;
      let x = d;
      for (let k = 0, found = 0; k < n * 7 + 7; k++) { x = dayAfter(x); if (days.includes(dowOf(x)) && ++found === n) return x; }
      return addDaysIso(d, n);
    }
    function addDaysIso(s, n) { const d = toDate(s); d.setDate(d.getDate() + n); return U.iso(d); }
    function daysBetween(a, b) { return Math.round((toDate(b) - toDate(a)) / 864e5); }
    function sessionsLabel(n) { return n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتين' : n >= 3 && n <= 10 ? n + ' حصص' : n + ' حصة'; }
    function coachOfGroup(gid) { const g = (st.data?.allGroups || []).find(x => x.id === gid); return g ? g.coach_id : null; }

    function manageRows(d) {
      const t = today();
      return (d.manage || []).map(p => {
        const subs = (p.subscriptions || []).slice().sort((a, b) => a.start_date.localeCompare(b.start_date));
        const current = subs.filter(s => s.start_date <= t && s.end_date >= t).pop();
        const last = subs[subs.length - 1];
        const freeze = frozenOn(p, t);
        const nextFreeze = last && (last.freezes || []).find(f => f.end_date >= t);
        const left = last ? daysBetween(t, last.end_date) : null;
        const state = p.status === 'archived' ? 'archived' : p.status === 'pending' ? 'waiting'
          : current ? (freeze ? 'frozen' : left <= 7 ? 'soon' : 'active') : subs.some(s => s.start_date > t) ? 'upcoming' : last ? 'expired' : 'none';
        return Object.assign({}, p, { subs, current, last, freeze, nextFreeze, left, state, coach_id: coachOfGroup(p.group_id) });
      });
    }
    /* تذكير التجديد بالواتساب (لشادي): اللي اشتراكه باقي عليه 7 أيام أو أقل، أو انتهى من أسبوعين أو أقل ولم يجدد */
    const REMIND_KEY = 'azm-renew-reminded';
    function remindedMap() { try { return JSON.parse(localStorage.getItem(REMIND_KEY) || '{}'); } catch { return {}; } }
    function remindKey(p) { return p.id + ':' + p.last.end_date; }
    function renewDue(p) {
      return p.status === 'active' && p.last && !p.last.is_free && U.validPhone(p.parent?.phone || '') &&
        (p.state === 'soon' || (p.state === 'expired' && p.left >= -14));
    }
    function renewText(p) {
      const kid = p.full_name.split(' ')[0], end = U.fmt(p.last.end_date);
      const when = p.left > 1 ? 'ينتهي يوم ' + end + ' (باقي ' + p.left + (p.left <= 10 ? ' أيام)' : ' يومًا)') : p.left === 1 ? 'ينتهي بكرة ' + end : p.left === 0 ? 'ينتهي اليوم ' + end : 'انتهى يوم ' + end;
      return 'السلام عليكم ' + (p.parent?.full_name || '') + '،\n' +
        'معك ' + sender() + ' من أكاديمية عزم لكرة القدم ⚽\n\n' +
        'نحب نذكّرك إن اشتراك ' + kid + ' ' + when + '.\n' +
        'ودّنا ' + kid + ' يكمّل معنا ويواصل تطوّره 💚\n\n' +
        'للتجديد عبر المتجر: ' + window.AZM_CONFIG.sallaUrl + '\n' +
        'أو رد على هذه الرسالة ونرتّب لك التجديد كاش أو بطاقة.';
    }
    function remindBtn(p, sent) {
      return '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" data-remind="' + esc(remindKey(p)) + '" href="' + esc(U.waLink(p.parent.phone, renewText(p))) + '">' +
        (sent ? 'أُرسل التذكير ✓ · إعادة' : 'تذكير بالتجديد') + '</a>';
    }
    function markReminded(key) {
      const m = remindedMap(); m[key] = new Date().toISOString();
      try { localStorage.setItem(REMIND_KEY, JSON.stringify(m)); } catch {}
    }

    /* زر الواتساب عند كل مشترك: يختار نوع الرسالة، يعدّلها لو حب، ويفتح واتساب */
    function sender() { return isSupport ? 'الدعم الفني' : captain(profile.full_name); }
    // إدارة اللاعبين فيها «مجاني» وكل المجموعات، ولو مش متاحة نستخدم قائمة المدرب
    function waPlayer(id) { return manageRows(st.data).find(p => p.id === id) || st.data.playerMap.get(id); }
    function waPhone(p) { return p?.parent?.phone || p?.parent?.username || ''; }
    function canWa(p) { return canSend() && !!p && !p.is_mine && p.status !== 'archived' && U.validPhone(waPhone(p)); }
    function canRenewMsg(p) { return p.status === 'active' && !!p.last && !p.last.is_free && p.last.start_date <= today(); }
    function waBtn(id) { return canWa(waPlayer(id)) ? '<button type="button" class="btn btn-wa btn-sm" data-wa-player="' + id + '">واتساب</button>' : ''; }
    function waTemplates(p) {
      const kid = p.full_name.split(' ')[0], hello = 'السلام عليكم ' + (p.parent?.full_name || '') + '،\nمعك ' + sender() + ' من أكاديمية عزم لكرة القدم ⚽\n\n';
      const g = st.data.allGroups.find(x => x.id === p.group_id), list = [];
      const away = absenceOf(p.id);
      if (away) list.push(['absent', 'اطمئنان على الغياب', hello + 'حبّينا نطمّن على ' + kid + '، لاحظنا غيابه ' + (away.missed > 1 ? 'آخر ' + sessionsLabel(away.missed) : 'عن حصة ' + dayName(away.date)) + '. نتمنى يكون بخير 🌟' + (hasAccount(p) ? '\nلو فيه عذر تقدر تكتبه من حسابك: https://' + U.PORTAL_URL : '')]);
      if (canRenewMsg(p)) list.push(['renew', 'تذكير بالتجديد', renewText(p)]);
      if (p.last && p.last.end_date >= today() && g) {
        const slots = U.slotsText(g.group_slots);
        list.push(['details', 'تفاصيل الاشتراك', hello + 'تفاصيل اشتراك ' + kid + ':\n• ' + groupLabel(g.id) + '\n• من ' + U.fmt(p.last.start_date) + ' إلى ' + U.fmt(p.last.end_date) +
          (slots ? '\n• المواعيد: ' + slots : '') + '\n• المكان: ' + U.VENUE + ' ' + U.MAP_URL + '\n\nنشوفكم في التدريب 💚']);
      }
      // رابط الحساب للي عنده حساب بس، واللاعب المباشر ولي أمره من غير حساب
      if (p.parent?.status === 'active' && !p.direct) list.push(['account', 'رابط الحساب', hello + 'تقدر تتابع مواعيد ' + kid + ' وحضوره واشتراكه من حسابك في الأكاديمية:\nhttps://' + U.PORTAL_URL + '\nالدخول برقم جوالك المسجّل.']);
      list.push(['free', 'رسالة حرة', hello]);
      return list;
    }
    function waMenu(id, kind) {
      const p = waPlayer(id); if (!canWa(p)) return;
      const list = waTemplates(p);
      let on = list.find(t => t[0] === kind) || list[0];
      const m = U.modal('<h3>واتساب · ' + esc(p.full_name) + '</h3><p class="muted">إلى ' + esc(p.parent?.full_name || 'وليّ الأمر') + ' <span class="num">' + esc(waPhone(p)) + '</span></p>' +
        '<div class="chips" style="margin-top:12px">' + list.map(([k, l]) => '<button type="button" data-wa-kind="' + k + '">' + l + '</button>').join('') + '</div>' +
        '<div class="field" style="margin-top:12px"><label for="wa-text">نص الرسالة (يمكنك تعديله)</label><textarea id="wa-text" rows="10"></textarea></div>' +
        '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" data-wa-send>فتح واتساب</a><button class="btn btn-ghost btn-block" type="button" data-close>إغلاق</button></div>');
      const text = m.querySelector('#wa-text'), send = m.querySelector('[data-wa-send]');
      const link = () => { send.href = U.waLink(waPhone(p), text.value); };
      const pick = () => { text.value = on[2]; m.querySelectorAll('[data-wa-kind]').forEach(b => { b.classList.toggle('on', b.dataset.waKind === on[0]); b.setAttribute('aria-pressed', b.dataset.waKind === on[0]); }); link(); };
      m.querySelectorAll('[data-wa-kind]').forEach(b => b.addEventListener('click', () => { on = list.find(t => t[0] === b.dataset.waKind); pick(); }));
      text.addEventListener('input', link);
      send.addEventListener('click', () => { if (on[0] === 'renew') markReminded(remindKey(p)); setTimeout(() => { U.closeModal(); if (st.section === 'manage') render(); }, 400); });
      pick();
    }
    function renewPanel(rows) {
      const due = rows.filter(renewDue).sort((a, b) => a.left - b.left);
      if (!due.length) return '';
      const sent = remindedMap(), waiting = due.filter(p => !sent[remindKey(p)]).length;
      return '<section class="c-card c-high" style="margin-bottom:14px"><h3>📲 اشتراكات تحتاج تذكير بالتجديد <span class="muted">(' + due.length + (waiting < due.length ? ' · باقي ' + waiting : '') + ')</span></h3>' +
        '<p class="muted">' + (canSend() ? '«تنبيه» يوصل على جوال وليّ الأمر من التطبيق، و«تذكير بالتجديد»' : 'اضغط «تذكير بالتجديد»') + ' يفتح واتساب برسالة جاهزة باسمك. اللي ينتهي خلال أسبوع أو انتهى من أقل من أسبوعين ولم يجدد.</p>' +
        due.map(p => {
          const tag = p.left < 0 ? badge('انتهى من ' + (-p.left) + ' يوم', 'bad') : badge(p.left === 0 ? 'ينتهي اليوم' : 'باقي ' + p.left + ' يوم', 'warn');
          return '<div class="prow" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)">' +
            '<div><b>' + esc(p.full_name) + '</b> ' + tag + '<p class="muted">' + esc(p.group_id ? groupLabel(p.group_id, true) : 'بدون مجموعة') + ' · ولي الأمر ' + esc(p.parent?.full_name || '—') + ' <span class="num">' + esc(p.parent.phone) + '</span></p></div>' +
            '<div class="prow-actions ntf-pair">' + (followUp(p.id, 'renew')?.html || '') + remindBtn(p, sent[remindKey(p)]) + '</div></div>';
        }).join('') + '</section>';
    }
    function viewManage(d) {
      if (!d.manage) return '<h2 class="page-title">إدارة اللاعبين</h2><p class="empty">تعذّر تحميل قائمة اللاعبين. اضغط «تحديث».</p>';
      const m = st.m || (st.m = { q: '', coach: '', group: '', state: 'live' });
      const rows = manageRows(d), needle = m.q.trim();
      const list = rows.filter(p => (m.state === 'live' ? p.state !== 'archived' : !m.state || p.state === m.state) &&
        (!m.coach || p.coach_id === m.coach) && (!m.group || (p.group_id || 'none') === m.group) &&
        (!needle || [p.full_name, String(p.member_no || ''), p.parent?.full_name, p.parent?.phone].some(v => (v || '').includes(needle))));
      const live = rows.filter(p => p.status === 'active');
      const groups = d.allGroups.slice().sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0));
      const kpis = d.coaches.map(c => '<div class="kpi" style="--c:var(--blue)"><b>' + live.filter(p => p.coach_id === c.id).length + '</b><span>مع ' + esc(captain(c.full_name)) + '</span></div>').join('');
      const freeNow = live.filter(p => p.current && p.current.is_free).length;
      return '<div class="c-title-row"><h2 class="page-title">إدارة اللاعبين <span class="muted">(' + list.length + ')</span></h2>' +
        (preview ? '' : '<button type="button" class="btn btn-gold" data-manage="add:">＋ إضافة لاعب مباشر</button>') + '</div>' +
        '<p class="muted app-intro" style="margin-bottom:12px">جميع لاعبي الأكاديمية. أضف لاعبًا مباشرة بدون حساب، وعدّل بياناته واشتراكه ومبلغه (أو اجعله مجانيًا)، وانقله أو جمّده أو أرشفه. كل عملية تُسجَّل باسمك، والمبالغ تظهر في المالية فورًا.</p>' +
        '<div class="kpis coach-kpis"><div class="kpi" style="--c:var(--green)"><b>' + live.length + '</b><span>لاعب نشط</span></div>' + kpis +
        '<div class="kpi" style="--c:var(--gold)"><b>' + rows.filter(p => p.state === 'frozen').length + '</b><span>مجمَّد</span></div>' +
        (freeNow ? '<div class="kpi" style="--c:var(--gold)"><b>' + freeNow + '</b><span>مجاني</span></div>' : '') +
        '<div class="kpi" style="--c:var(--text-soft)"><b>' + rows.filter(p => p.state === 'archived').length + '</b><span>مؤرشف</span></div></div>' +
        renewPanel(rows) +
        '<form class="c-filters" data-coach-manage-filter><input type="search" name="q" placeholder="اسم اللاعب أو رقم العضوية أو ولي الأمر أو الجوال" value="' + esc(m.q) + '">' +
        '<select name="coach" aria-label="المدرب"><option value="">كل المدربين</option>' + d.coaches.map(c => '<option value="' + c.id + '"' + (m.coach === c.id ? ' selected' : '') + '>' + esc(captain(c.full_name)) + '</option>').join('') + '</select>' +
        '<select name="group" aria-label="المجموعة"><option value="">كل المجموعات</option>' + groups.map(g => '<option value="' + g.id + '"' + (m.group === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') + '<option value="none"' + (m.group === 'none' ? ' selected' : '') + '>بدون مجموعة</option></select>' +
        '<select name="state" aria-label="الحالة"><option value="live"' + (m.state === 'live' ? ' selected' : '') + '>كل غير المؤرشفين</option><option value=""' + (m.state === '' ? ' selected' : '') + '>الكل (ومعهم المؤرشفون)</option>' +
          Object.entries(MANAGE_STATES).map(([k, [l]]) => '<option value="' + k + '"' + (m.state === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
        '<button class="btn btn-ghost btn-sm">بحث</button></form>' +
        (list.length ? '<div class="c-list">' + list.map(manageCard).join('') + '</div>' : '<p class="empty">لا يوجد لاعبون بهذه التصفية.</p>');
    }
    function manageCard(p) {
      const [l, k] = MANAGE_STATES[p.state] || ['—', 'off'];
      const s = p.last, t = today();
      const subLine = s ? 'الاشتراك ' + U.fmt(s.start_date) + ' ← ' + U.fmt(s.end_date) + (p.left != null && p.left >= 0 ? ' · باقي ' + p.left + ' يوم' : '') +
        (s.is_free ? ' · مجاني' : s.amount != null ? ' · ' + money(s.amount) : '') : 'لا يوجد اشتراك';
      const fz = p.nextFreeze;
      const fzLine = fz ? (fz.start_date <= t ? 'مجمَّد حتى ' : 'تجميد من ' + U.fmt(fz.start_date) + ' حتى ') + U.fmt(fz.end_date) + ' (' + sessionsLabel(fz.sessions) + ') · ' + fz.reason : '';
      const a = [];
      if (p.status !== 'archived') a.push('<button type="button" class="btn btn-gold btn-sm" data-manage="edit:' + p.id + '">تعديل</button>');
      if (p.status === 'active' && p.group_id) a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="renew:' + p.id + '">تجديد</button>');
      if (p.status === 'active') a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="move:' + p.id + '">نقل</button>');
      if (p.status === 'active' && fz) a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="unfreeze:' + p.id + '">' + (fz.start_date <= t ? 'فك التجميد' : 'إلغاء التجميد') + '</button>');
      else if (p.status === 'active' && s && s.end_date >= t) a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="freeze:' + p.id + '">تجميد الاشتراك</button>');
      if (p.status === 'archived') a.push('<button type="button" class="btn btn-gold btn-sm" data-manage="restore:' + p.id + '">استرجاع</button>');
      else a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="archive:' + p.id + '">أرشفة</button>');
      const nudge = followUp(p.id, absenceOf(p.id) ? 'absent' : 'renew');
      if (nudge) a.push(nudge.html);
      if (canWa(p)) a.push(waBtn(p.id));
      // is_mine ييجي من قاعدة البيانات بعد التحديث، وقبله الزر ما يظهرش
      if (!isSupport && p.direct && p.status !== 'archived' && typeof p.is_mine === 'boolean') a.push('<button type="button" class="btn btn-ghost btn-sm" data-manage="' + (p.is_mine ? 'unmine:' : 'mine:') + p.id + '">' + (p.is_mine ? 'إلغاء ربطه كابني' : 'هذا ابني') + '</button>');
      if (isSupport && !p.has_history) a.push('<button type="button" class="btn btn-danger btn-sm" data-manage="delete:' + p.id + '">حذف نهائي</button>');
      return '<article class="c-card c-player"><div class="c-head"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h3>' + esc(p.full_name) +
        (p.member_no ? ' <span class="muted num">#' + p.member_no + '</span>' : '') + (p.is_mine ? ' <span class="st st-ok">ابني</span>' : p.direct ? ' <span class="st st-info">أضافه الكابتن</span>' : '') + (s && s.is_free ? ' <span class="st st-warn">مجاني</span>' : '') + '</h3><p class="muted">' + esc([ageText(p.birth_date), p.group_id ? groupLabel(p.group_id, true) : 'بدون مجموعة'].filter(Boolean).join(' · ')) + '</p></div>' + badge(l, k) + '</div>' +
        '<p class="muted">' + esc(subLine) + ' · ولي الأمر ' + esc(p.parent?.full_name || '—') + ' <span class="num">' + esc(p.parent?.phone || '') + '</span></p>' +
        (fzLine ? '<p class="muted">❄ ' + esc(fzLine) + '</p>' : '') +
        (p.status === 'archived' ? '<p class="muted">أُرشف ' + (p.archived_at ? U.fmt(p.archived_at.slice(0, 10)) : '') + (p.archived_reason ? ' · ' + esc(p.archived_reason) : '') + '</p>' : '') +
        '<div class="prow-actions">' + a.join('') + '</div></article>';
    }
    function manageAction(kind, id) {
      if (kind === 'add') { directModal(); return; }
      const p = manageRows(st.data).find(x => x.id === id);
      if (!p) return;
      ({ edit: editModal, renew: manageRenewModal, move: moveModal, freeze: freezeModal, unfreeze: unfreezeModal, archive: archiveModal, restore: restoreModal, delete: deleteModal, mine: mineModal, unmine: mineModal })[kind]?.(p);
    }
    async function manageRun(btn, err, call, done) {
      U.busy(btn, true, 'جاري الحفظ…');
      const res = await call();
      U.busy(btn, false);
      if (res.error) { console.error(res.error); err.textContent = manageError(res.error); return; }
      U.closeModal(); U.toast(done); reload(true);
    }
    function moveModal(p) {
      const gs = st.data.allGroups.filter(g => g.id !== p.group_id).sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0));
      if (!gs.length) { U.toast('لا توجد مجموعة أخرى'); return; }
      const sug = suggestGroup(p.birth_date, gs);
      const m = U.modal('<h3>نقل ' + esc(p.full_name) + '</h3><p class="muted">حاليًا في ' + esc(p.group_id ? groupLabel(p.group_id) : 'بدون مجموعة') + (ageText(p.birth_date) ? ' · ' + esc(ageText(p.birth_date)) : '') + '.</p>' +
        '<div class="field"><label for="mv-group">المجموعة الجديدة والمدرب</label><select id="mv-group">' + gs.map(g => '<option value="' + g.id + '"' + (g.id === sug ? ' selected' : '') + '>' + esc(groupLabel(g.id, true)) + '</option>').join('') + '</select></div>' +
        '<p class="hint" id="mv-slots"></p>' +
        '<p class="muted">يبقى الحضور السابق والمدفوعات كما هي، ويستمر الاشتراك بالتواريخ نفسها مع المدرب الجديد. وسيصل وليَّ الأمر تنبيه في حسابه.</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>نقل اللاعب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const sel = m.querySelector('#mv-group'), slots = () => { const g = gs.find(x => x.id === sel.value); m.querySelector('#mv-slots').textContent = g && U.slotsText(g.group_slots) ? 'المواعيد: ' + U.slotsText(g.group_slots) : ''; };
      sel.addEventListener('change', slots); slots();
      m.querySelector('[data-ok]').addEventListener('click', function () {
        const name = groupLabel(sel.value, true);
        manageRun(this, m.querySelector('.form-error'), () => sb.rpc('manage_move_player', { p_player: p.id, p_group: sel.value }), 'نُقل ' + p.full_name.split(' ')[0] + ' إلى ' + name);
      });
    }
    function freezeModal(p) {
      const s = p.last, t = today(), days = allTrainDays();
      const used = (s.freezes || []).reduce((n, f) => n + daysBetween(f.start_date, f.end_date) + 1, 0), room = 30 - used;
      if (room <= 0) { U.toast('استهلك هذا الاشتراك الحد الأقصى للتجميد (30 يومًا)'); return; }
      const minFrom = [s.start_date, addDaysIso(t, -7)].sort().pop(), from0 = [t, s.start_date].sort().pop();
      const m = U.modal('<h3>تجميد اشتراك ' + esc(p.full_name) + '</h3><p class="muted">الاشتراك ' + U.fmt(s.start_date) + ' ← ' + U.fmt(s.end_date) + '. تُضاف الحصص الواقعة في فترة التجميد إلى نهاية الاشتراك، فلا يخسر اللاعب أي حصة.</p>' +
        '<div class="form-grid two"><div class="field"><label for="fz-from">من</label><input id="fz-from" type="date" min="' + minFrom + '" max="' + s.end_date + '" value="' + from0 + '"></div>' +
        '<div class="field"><label for="fz-to">إلى</label><input id="fz-to" type="date" value="' + addDaysIso(from0, Math.min(6, room - 1)) + '"></div></div>' +
        '<p class="c-sess" id="fz-info" aria-live="polite"></p>' +
        '<div class="field"><label for="fz-reason">السبب</label><input id="fz-reason" maxlength="300" placeholder="مثال: سفر، إصابة، امتحانات"></div>' +
        '<p class="hint">الحد الأقصى 30 يومًا في الاشتراك' + (used ? ' (متبقي ' + room + ' يوم)' : '') + '. ولي الأمر هيوصله تنبيه في حسابه بالنهاية الجديدة.</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>تجميد</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const fromI = m.querySelector('#fz-from'), toI = m.querySelector('#fz-to'), info = m.querySelector('#fz-info'), err = m.querySelector('.form-error');
      const calc = () => {
        const from = fromI.value, to = toI.value;
        toI.min = from || minFrom; toI.max = from ? addDaysIso(from, room - 1) : '';
        if (!from || !to || to < from) { info.textContent = ''; return null; }
        const n = sessionsBetween(from, to < s.end_date ? to : s.end_date, days).length;
        const end = addTrainDays(to > s.end_date ? to : s.end_date, n, days);
        const len = daysBetween(from, to) + 1;
        info.innerHTML = 'مدة التجميد <b>' + (len === 1 ? 'يوم واحد' : len === 2 ? 'يومين' : len <= 10 ? len + ' أيام' : len + ' يوم') + '</b> · يفوته <b>' + sessionsLabel(n) + '</b><br>النهاية الجديدة: <b>' + esc(fullDate(end)) + '</b> بدل ' + esc(U.fmt(s.end_date));
        return { from, to, n, end };
      };
      fromI.addEventListener('change', calc); toI.addEventListener('change', calc); calc();
      m.querySelector('[data-ok]').addEventListener('click', function () {
        err.textContent = '';
        const v = calc(), reason = m.querySelector('#fz-reason').value.trim();
        if (!v) { err.textContent = 'اختر تاريخ البداية والنهاية.'; return; }
        if (daysBetween(v.from, v.to) + 1 > room) { err.textContent = 'الحد الأقصى ' + room + ' يوم.'; return; }
        if (reason.length < 2) { m.querySelector('#fz-reason').focus(); err.textContent = 'اكتب سبب التجميد.'; return; }
        manageRun(this, err, () => sb.rpc('manage_freeze', { p_sub: s.id, p_from: v.from, p_to: v.to, p_reason: reason }), 'جُمِّد الاشتراك ✓ النهاية الجديدة ' + U.fmt(v.end));
      });
    }
    function unfreezeModal(p) {
      const f = p.nextFreeze, started = f.start_date <= today();
      const m = U.modal('<h3>' + (started ? 'فك تجميد ' : 'إلغاء تجميد ') + esc(p.full_name) + '</h3><p class="muted">' +
        (started ? 'يُستأنف التدريب من اليوم، وتُحسب نهاية الاشتراك على الحصص التي فاتت فعلًا فقط.' : 'التجميد (' + U.fmt(f.start_date) + ' ← ' + U.fmt(f.end_date) + ') سيُلغى، وتعود نهاية الاشتراك إلى ' + U.fmt(f.base_end) + ' كما كانت.') + '</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>' + (started ? 'فك التجميد' : 'إلغاء التجميد') + '</button><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', function () {
        manageRun(this, m.querySelector('.form-error'), () => sb.rpc('manage_unfreeze', { p_freeze: f.id }), started ? 'فُكّ التجميد ✓' : 'أُلغي التجميد ✓');
      });
    }
    function archiveModal(p) {
      const m = U.modal('<h3>أرشفة ' + esc(p.full_name) + '</h3><p class="muted">سيختفي اللاعب من الحضور وقوائم المدربين، وتبقى بياناته وحضوره ومدفوعاته محفوظة. ويمكنك استرجاعه في أي وقت من هنا.</p>' +
        '<div class="chips" style="margin-bottom:10px">' + ARCHIVE_REASONS.map(r => '<button type="button" data-reason="' + esc(r) + '">' + esc(r) + '</button>').join('') + '</div>' +
        '<div class="field"><label for="ar-reason">السبب</label><input id="ar-reason" maxlength="300" placeholder="اختر سببًا أو اكتبه"></div>' +
        (p.current ? '<p class="hint">⚠ لدى اللاعب اشتراك ساري حتى ' + U.fmt(p.last.end_date) + '. إن كان مسافرًا مدة ثم سيعود، فالتجميد أنسب.</p>' : '') +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-danger btn-block" type="button" data-ok>أرشفة</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const input = m.querySelector('#ar-reason');
      m.querySelectorAll('[data-reason]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.reason; m.querySelectorAll('[data-reason]').forEach(x => x.classList.toggle('on', x === b)); }));
      m.querySelector('[data-ok]').addEventListener('click', function () {
        const err = m.querySelector('.form-error'), reason = input.value.trim();
        if (reason.length < 2) { input.focus(); err.textContent = 'اختر سبب الأرشفة أو اكتبه.'; return; }
        manageRun(this, err, () => sb.rpc('manage_archive_player', { p_player: p.id, p_reason: reason }), 'أُرشف ' + p.full_name.split(' ')[0]);
      });
    }
    function restoreModal(p) {
      const m = U.modal('<h3>استرجاع ' + esc(p.full_name) + '</h3><p class="muted">سيعود ' + (p.group_id ? 'لمجموعة ' + esc(groupLabel(p.group_id, true)) : 'بلا مجموعة') + '. وإن انتهى اشتراكه فسجّل له تجديدًا بعد الاسترجاع.</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>استرجاع</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', function () {
        manageRun(this, m.querySelector('.form-error'), () => sb.rpc('manage_restore_player', { p_player: p.id }), 'رجع ' + p.full_name.split(' ')[0] + ' ✓');
      });
    }
    // ربط ابن الكابتن بحسابه: يظهر في «أبنائي» بلوحة ولي الأمر كاملة
    function mineModal(p) {
      const on = !p.is_mine, first = p.full_name.split(' ')[0];
      const m = U.modal('<h3>' + (on ? 'ربط ' : 'إلغاء ربط ') + esc(p.full_name) + '</h3><p class="muted">' + (on ? 'سيظهر ' + esc(first) + ' في قسم «أبنائي» بحسابك، وتتابع مواعيده وحضوره وتقاريره واشتراكه كوليّ أمر. اربط أبناءك أنت فقط.' : 'لن يظهر ' + esc(first) + ' في «أبنائي»، ويبقى اشتراكه وحضوره كما هما.') + '</p>' +
        '<p class="form-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>' + (on ? 'نعم، هذا ابني' : 'إلغاء الربط') + '</button><button class="btn btn-ghost btn-block" type="button" data-close>رجوع</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', function () {
        manageRun(this, m.querySelector('.form-error'), () => sb.rpc('manage_link_my_kid', { p_player: p.id, p_on: on }), on ? 'ظهر ' + first + ' في «أبنائي» ✓' : 'أُلغي الربط');
      });
    }
    function deleteModal(p) {
      if (!isSupport) return;
      const m = U.modal('<h3>حذف نهائي</h3><p class="muted">هذا للتسجيل الخاطئ فقط، ولا يمكن التراجع عن الحذف. اكتب اسم اللاعب <b>' + esc(p.full_name) + '</b> للتأكيد.</p>' +
        '<div class="field"><input id="dl-name" autocomplete="off"></div><p class="form-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-danger btn-block" type="button" data-ok>حذف نهائي</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('[data-ok]').addEventListener('click', function () {
        const err = m.querySelector('.form-error');
        if (m.querySelector('#dl-name').value.trim() !== p.full_name.trim()) { err.textContent = 'الاسم غير مطابق.'; return; }
        manageRun(this, err, () => sb.rpc('manage_delete_player', { p_player: p.id }), 'حُذف اللاعب');
      });
    }

    /* ---------- إضافة لاعب مباشر وتعديل كامل (مدير اللاعبين) ---------- */
    // الإضافة بتمر بنفس مسار الطلبات، فالمبلغ بيدخل المالية وعدد المشتركين فورًا. «مجاني» = اشتراك كامل بمبلغ صفر
    const PAY_CHIPS = [['cash', 'نقدًا'], ['card', 'تحويل / بطاقة'], ['free', 'مجاني']];
    function sortedGroups() { return st.data.allGroups.slice().sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0)); }
    function groupOptions(selected) { return sortedGroups().map(g => '<option value="' + g.id + '"' + (g.id === selected ? ' selected' : '') + '>' + esc(groupLabel(g.id, true)) + '</option>').join(''); }
    function chips(list, on) { return '<div class="c-methods' + (list.length === 4 ? ' four' : '') + '" role="radiogroup">' + list.map(([k, l]) => '<button type="button" data-pay="' + k + '"' + (k === on ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div>'; }
    function wireChips(m, onPick) {
      m.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', () => {
        m.querySelectorAll('[data-pay]').forEach(x => x.classList.toggle('on', x === b)); onPick(b.dataset.pay);
      }));
    }
    // «مجاني» يخفي خانة المبلغ ويخليها صفر
    function freeAmount(box, free) {
      const f = box.querySelector('[name=amount]').closest('.field');
      f.hidden = free;
      let note = box.querySelector('[data-free-note]');
      if (free && !note) { f.insertAdjacentHTML('afterend', '<p class="c-free-note" data-free-note>🎁 اشتراك مجاني: حصص وحضور كاملين، والمبلغ صفر في المالية.</p>'); }
      else if (!free && note) note.remove();
    }

    function directModal() {
      let pay = 'cash', touched = false;
      const m = U.modal('<h3>إضافة لاعب مباشر</h3><p class="muted">يدخل اللاعب مجموعته عند مدربها فورًا، ويُضاف مبلغه للمالية وعدد المشتركين. لا يحتاج وليّ الأمر لإنشاء حساب.</p>' +
        '<p class="form-section">بيانات اللاعب</p><div class="form-grid two">' +
        '<div class="field"><label for="dp-name">اسم اللاعب الثلاثي</label><input id="dp-name" autocomplete="off" maxlength="80"></div>' +
        '<div class="field"><label for="dp-birth">تاريخ الميلاد</label><input id="dp-birth" type="date"></div>' +
        '<div class="field"><label for="dp-guardian">اسم وليّ الأمر</label><input id="dp-guardian" autocomplete="off" maxlength="80"></div>' +
        '<div class="field"><label for="dp-phone">جوال وليّ الأمر</label><input id="dp-phone" type="tel" dir="ltr" placeholder="05XXXXXXXX"></div></div>' +
        '<p class="form-section">الاشتراك</p>' + chips(PAY_CHIPS, pay) +
        itemFields('renew', 0, { months: 1, amount: null }) +
        '<p class="form-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>إضافة اللاعب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.modal-box').classList.add('c-wide');
      m.querySelector('.c-item-head').remove();
      const box = m.querySelector('.c-item');
      box.insertAdjacentHTML('afterbegin', '<div class="field"><label>المجموعة والمدرب</label><select name="group">' + groupOptions(sortedGroups()[0]?.id) + '</select><span class="auto" data-group-hint></span></div>');
      wireItem(box);
      const gsel = box.querySelector('[name=group]'), birth = m.querySelector('#dp-birth');
      gsel.addEventListener('change', () => { touched = true; });
      birth.addEventListener('change', () => {
        const hint = box.querySelector('[data-group-hint]');
        if (!birth.value) { hint.textContent = ''; return; }
        const g = suggestGroup(birth.value, sortedGroups());
        hint.textContent = ageText(birth.value) + (g ? ' · المقترحة: ' + groupLabel(g, true) : '');
        if (g && !touched) { gsel.value = g; gsel.dispatchEvent(new Event('change')); touched = false; }
      });
      wireChips(m, k => { pay = k; freeAmount(box, k === 'free'); });
      m.querySelector('[data-ok]').addEventListener('click', async function () {
        const err = m.querySelector('.form-error'); err.textContent = '';
        const name = m.querySelector('#dp-name').value.trim().replace(/\s+/g, ' '), phone = U.normPhone(m.querySelector('#dp-phone').value);
        const v = readItem(box), free = pay === 'free';
        if (name.length < 3) { m.querySelector('#dp-name').focus(); err.textContent = 'اكتب اسم اللاعب.'; return; }
        if (!U.validPhone(phone)) { m.querySelector('#dp-phone').focus(); err.textContent = 'جوال وليّ الأمر يبدأ بـ 05 ويتكون من 10 أرقام.'; return; }
        if (!v.start) { err.textContent = 'اختر تاريخ البداية.'; return; }
        if (!free && (!Number.isFinite(v.amount) || v.amount < 0)) { box.querySelector('[name=amount]').focus(); err.textContent = 'اكتب قيمة الاشتراك، أو اختر «مجاني».'; return; }
        U.busy(this, true, 'جاري الإضافة…');
        const res = await sb.rpc('manage_add_player', { p_name: name, p_birth: birth.value || null, p_guardian: m.querySelector('#dp-guardian').value.trim(), p_phone: phone,
          p_group: v.group, p_months: v.months, p_start: v.start, p_amount: free ? 0 : v.amount, p_free: free, p_method: free ? 'cash' : pay, p_offer: v.offer });
        U.busy(this, false);
        if (res.error) { console.error(res.error); err.textContent = manageError(res.error); return; }
        U.closeModal(); await reload(true);
        const r = res.data || {};
        const done = U.modal('<h3>أُضيف ' + esc(name.split(' ')[0]) + ' ✓</h3><div class="c-number"><span>رقم العملية</span><b class="num">' + esc(r.order_no || '') + '</b></div>' +
          '<p class="muted">' + esc(groupLabel(v.group)) + ' · ' + MONTHS_LABEL[v.months] + ' من ' + U.fmt(r.start_date || v.start) + ' إلى ' + U.fmt(r.end_date || v.start) + ' · ' +
          (free ? 'مجاني' : money(v.amount) + ' دخلت المالية') + '.</p>' +
          '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-again>إضافة لاعب آخر</button><button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>');
        done.querySelector('[data-again]').addEventListener('click', () => { U.closeModal(); directModal(); });
      });
    }

    function editModal(p) {
      const subs = p.subs || [];
      let sub = p.last, free = !!(sub && sub.is_free);
      const subLabel = s => U.fmt(s.start_date) + ' ← ' + U.fmt(s.end_date) + (s.is_free ? ' · مجاني' : s.amount != null ? ' · ' + money(s.amount) : '');
      const m = U.modal('<h3>تعديل ' + esc(p.full_name) + '</h3>' +
        '<p class="form-section">بيانات اللاعب</p><div class="form-grid two">' +
        '<div class="field"><label for="ed-name">اسم اللاعب</label><input id="ed-name" maxlength="80" value="' + esc(p.full_name) + '"></div>' +
        '<div class="field"><label for="ed-birth">تاريخ الميلاد</label><input id="ed-birth" type="date" value="' + esc(p.birth_date || '') + '"></div>' +
        (p.direct ? '<div class="field"><label for="ed-guardian">اسم وليّ الأمر</label><input id="ed-guardian" maxlength="80" value="' + esc(p.guardian_name || '') + '"></div>' +
          '<div class="field"><label for="ed-phone">جوال وليّ الأمر</label><input id="ed-phone" type="tel" dir="ltr" value="' + esc(p.guardian_phone || '') + '"></div>'
          : '<p class="muted" style="grid-column:1/-1">وليّ الأمر له حساب في المنصة: ' + esc(p.parent?.full_name || '—') + ' <span class="num">' + esc(p.parent?.phone || '') + '</span></p>') + '</div>' +
        (sub ? '<p class="form-section">الاشتراك</p>' +
          (subs.length > 1 ? '<div class="field"><label>أي اشتراك؟</label><select id="ed-sub">' + subs.map(s => '<option value="' + s.id + '"' + (s.id === sub.id ? ' selected' : '') + '>' + esc(subLabel(s)) + '</option>').join('') + '</select></div>' : '') +
          '<div id="ed-sub-box"></div>' : '<p class="muted">لا يوجد اشتراك. سجّل له تجديدًا من زر «تجديد».</p>') +
        '<p class="form-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>حفظ التعديلات</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.modal-box').classList.add('c-wide');
      const holder = m.querySelector('#ed-sub-box');
      function drawSub() {
        if (!holder) return;
        free = !!sub.is_free;
        const locked = (sub.freezes || []).length > 0, noAmount = !sub.item_id;
        holder.innerHTML = chips([['paid', 'مدفوع'], ['free', 'مجاني']], free ? 'free' : 'paid') +
          '<div class="c-item"><div class="form-grid two">' +
          '<div class="field"><label>المدة</label><select name="months">' + [1, 2, 3, 6, 12].map(n => '<option value="' + n + '"' + (n === (sub.months || 1) ? ' selected' : '') + '>' + MONTHS_LABEL[n] + '</option>').join('') + '</select></div>' +
          '<div class="field"' + (noAmount ? ' hidden' : '') + '><label>قيمة الاشتراك (ريال)</label><input name="amount" type="number" min="0" max="100000" step="1" inputmode="numeric" value="' + (sub.amount != null ? Number(sub.amount) : '') + '"></div>' +
          '<div class="field"><label>البداية</label><input name="start" type="date" value="' + sub.start_date + '"' + (locked ? ' disabled' : '') + '></div>' +
          '<div class="field"><label>النهاية</label><input name="end" type="date" value="' + sub.end_date + '"' + (locked ? ' disabled' : '') + '><span class="auto">تتحسب من البداية والمدة، ويمكنك تعديلها بيدك.</span></div></div>' +
          '<label class="c-check"><input type="checkbox" name="offer"' + (sub.plan === 'offer' ? ' checked' : '') + '> عرض التأسيس</label>' +
          (locked ? '<p class="muted">❄ على هذا الاشتراك تجميد، فالتواريخ مقفولة. فكّ التجميد أولًا لتعديلها.</p>' : '') +
          (noAmount ? '<p class="muted">هذا الاشتراك سُجّل قبل المنصة، ومبلغه في سجل المالية القديم.</p>' : '') + '</div>';
        const box = holder.querySelector('.c-item');
        if (!noAmount) freeAmount(box, free);
        const recalc = () => { const st0 = box.querySelector('[name=start]').value; if (st0 && !locked) box.querySelector('[name=end]').value = subEnd(st0, Number(box.querySelector('[name=months]').value), trainDays(p.group_id)); };
        box.querySelector('[name=months]').addEventListener('change', recalc);
        box.querySelector('[name=start]').addEventListener('change', recalc);
        wireChips(holder, k => { free = k === 'free'; if (!noAmount) freeAmount(box, free); });
      }
      if (sub) drawSub();
      const pick = m.querySelector('#ed-sub');
      if (pick) pick.addEventListener('change', () => { sub = subs.find(s => s.id === pick.value); drawSub(); });
      m.querySelector('[data-ok]').addEventListener('click', async function () {
        const err = m.querySelector('.form-error'); err.textContent = '';
        const name = m.querySelector('#ed-name').value.trim().replace(/\s+/g, ' '), birth = m.querySelector('#ed-birth').value || null;
        const gName = p.direct ? m.querySelector('#ed-guardian').value.trim() : (p.guardian_name || ''), phone = p.direct ? U.normPhone(m.querySelector('#ed-phone').value) : (p.guardian_phone || '');
        if (name.length < 3) { err.textContent = 'اكتب اسم اللاعب.'; return; }
        if (p.direct && !U.validPhone(phone)) { err.textContent = 'جوال وليّ الأمر يبدأ بـ 05 ويتكون من 10 أرقام.'; return; }
        const playerChanged = name !== p.full_name || birth !== (p.birth_date || null) || (p.direct && (gName !== (p.guardian_name || '') || phone !== (p.guardian_phone || '')));
        let subCall = null;
        if (sub) {
          const box = holder.querySelector('.c-item');
          const months = Number(box.querySelector('[name=months]').value), start = box.querySelector('[name=start]').value, end = box.querySelector('[name=end]').value;
          const raw = box.querySelector('[name=amount]').value.trim(), amount = free ? 0 : raw === '' ? null : Number(U.toDigits(raw));
          const offer = box.querySelector('[name=offer]').checked;
          if (!start || !end || end < start) { err.textContent = 'راجع التواريخ: النهاية بعد البداية.'; return; }
          if (sub.item_id && !free && (!Number.isFinite(amount) || amount < 0)) { err.textContent = 'اكتب قيمة الاشتراك، أو اختر «مجاني».'; return; }
          const changed = start !== sub.start_date || end !== sub.end_date || offer !== (sub.plan === 'offer') ||
            (sub.item_id && (months !== (sub.months || months) || free !== !!sub.is_free || (!free && Number(amount) !== Number(sub.amount))));
          if (changed) subCall = { p_sub: sub.id, p_months: months, p_start: start, p_end: end, p_amount: sub.item_id ? amount : null, p_free: free, p_offer: offer };
        }
        if (!playerChanged && !subCall) { U.closeModal(); U.toast('لا توجد تعديلات'); return; }
        U.busy(this, true, 'جاري الحفظ…');
        let res = playerChanged ? await sb.rpc('manage_update_player', { p_player: p.id, p_name: name, p_birth: birth, p_guardian: gName, p_phone: phone }) : { error: null };
        if (!res.error && subCall) res = await sb.rpc('manage_update_subscription', subCall);
        U.busy(this, false);
        if (res.error) { console.error(res.error); err.textContent = manageError(res.error); return; }
        U.closeModal(); U.toast('حُفظت التعديلات ✓' + (subCall ? ' والمالية اتحدّثت' : '')); reload(true);
      });
    }

    function manageRenewModal(p) {
      let pay = 'cash';
      const start = p.last && p.last.end_date >= today() ? dayAfter(p.last.end_date) : today();
      const m = U.modal('<h3>تجديد اشتراك ' + esc(p.full_name) + '</h3><p class="muted">' + (p.last ? 'آخر اشتراك ينتهي ' + U.fmt(p.last.end_date) + '. ' : '') + 'يدخل المبلغ المالية فورًا.</p>' +
        chips([['salla', 'سرج (سلة)'], ...PAY_CHIPS], pay) +
        '<div class="field" id="rn-order-field" hidden style="margin-top:12px"><label for="rn-order">رقم طلب سلة</label><input id="rn-order" type="text" dir="ltr" autocomplete="off"></div>' +
        itemFields('renew', 0, { start_date: start, months: (p.last && p.last.months) || 1, amount: p.last && !p.last.is_free ? p.last.amount : null }) +
        '<p class="form-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" data-ok>تسجيل التجديد</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      m.querySelector('.modal-box').classList.add('c-wide');
      m.querySelector('.c-item-head').remove();
      const box = m.querySelector('.c-item'); wireItem(box, p.group_id);
      wireChips(m, k => { pay = k; m.querySelector('#rn-order-field').hidden = k !== 'salla'; freeAmount(box, k === 'free'); });
      m.querySelector('[data-ok]').addEventListener('click', async function () {
        const err = m.querySelector('.form-error'); err.textContent = '';
        const v = readItem(box), free = pay === 'free', order = U.toDigits(m.querySelector('#rn-order').value).replace(/\D/g, '');
        if (pay === 'salla' && !/^\d{3,20}$/.test(order)) { err.textContent = 'اكتب رقم طلب سلة.'; return; }
        if (!v.start) { err.textContent = 'اختر تاريخ البداية.'; return; }
        if (!free && (!Number.isFinite(v.amount) || v.amount < 0)) { err.textContent = 'اكتب قيمة الاشتراك، أو اختر «مجاني».'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.rpc('manage_renew', { p_player: p.id, p_method: free ? 'cash' : pay, p_order_no: pay === 'salla' ? order : null, p_months: v.months, p_start: v.start,
          p_amount: free ? 0 : v.amount, p_free: free, p_offer: v.offer });
        U.busy(this, false);
        if (res.error) { console.error(res.error); err.textContent = /exists|duplicate/.test(res.error.message) ? 'رقم الطلب هذا مسجّل من قبل.' : manageError(res.error); return; }
        U.closeModal(); U.toast('سُجّل التجديد ✓ ' + (free ? 'مجاني' : money(v.amount) + ' في المالية')); await reload(true);
        if (canWa(p)) waModal('سُجّل التجديد', 'أرسل إلى وليّ الأمر تأكيد التجديد.', waPhone(p),
          'أهلًا ' + (p.parent?.full_name || '') + '،\nتم تجديد اشتراك ' + p.full_name + ' في أكاديمية عزم (' + MONTHS_LABEL[v.months] + ') من ' + U.fmt(res.data.start_date) + ' إلى ' + U.fmt(res.data.end_date) + '.\nرقم الطلب: ' + res.data.order_no + '\nشكرًا لثقتك 🌟');
      });
    }

    const views = { more: () => '', home: viewHome, alerts: viewAlerts, new: viewNew, players: viewPlayers, attendance: viewAttendance, reports: viewReports, news: viewNews, uniforms: viewUniforms, payments: viewPayments, expenses: viewExpenses, custody: viewCustody, manage: viewManage, trials: viewTrials };
    // كل رسم للوحة يمر من هنا، علشان سلوك التطبيق على الجوال يتركّب على الشاشة الجديدة
    let painted = '';
    function paint(body) {
      root.innerHTML = shell(body);
      if (!UI) return;
      const box = root.querySelector('.coach-shell');
      if (painted !== st.section && UI.isApp()) box.classList.add('app-enter');
      painted = st.section;
      const rowTitle = { players: 'ملف المشترك', new: 'طلب الاشتراك', reports: 'تقييم اللاعب', uniforms: 'طلب الزي', manage: 'ملف اللاعب' }[st.section];
      if (rowTitle) UI.rows(root, box.querySelectorAll('.main > .c-list > .c-card'), rowTitle, { single: st.section === 'reports' });
      UI.tables(box);
      UI.pull({ shell: box, refresh: () => reload(true), blocked: () => !!st.uniPick || !!(st.section === 'attendance' && st.att?.marks) || !!document.querySelector('#modal-root > *') });
    }
    function render(keepScroll) {
      if (!st.data && st.section !== 'more') return; // لسه بتحمّل، وهترسم القسم المطلوب أول ما تخلص
      const y = window.scrollY;
      paint(views[st.section](st.data));
      if (st.section === 'uniforms' && st.uniPick && st.data?.canManage) wireUniPick();
      window.scrollTo(0, keepScroll === true && UI?.isApp() ? y : 0);
    }
    async function reload(silent) {
      if (!silent) paint('<div class="loading"><div><div class="spinner"></div>جاري التحميل…</div></div>' + (UI ? UI.skeleton : ''));
      try {
        st.data = await loadData();
        if (((st.section === 'expenses' || st.section === 'custody') && !st.data.canViewExpenses) || ((st.section === 'manage' || st.section === 'trials') && !st.data.canManage)) st.section = 'home';
        expenseState.custody = undefined;
        render(silent === true);
        if (st.section === 'expenses') await loadExpenses();
        if (st.section === 'custody') await loadCustody();
      }
      catch (e) { console.error(e); paint('<p class="empty">تعذّر تحميل البيانات. اضغط «تحديث».</p>'); }
    }

    /* ---------- النوافذ ---------- */
    function groupOptions(sel) {
      const gs = (st.data?.allGroups || []).slice().sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0));
      return '<option value="">اختر المجموعة</option>' + gs.map(g => '<option value="' + g.id + '"' + (g.id === sel ? ' selected' : '') + '>' + esc(groupLabel(g.id, true)) + '</option>').join('');
    }
    function itemFields(prefix, i, item) {
      const first = st.data?.academyStart && st.data.academyStart > today() ? st.data.academyStart : today();
      const start = (item && item.start_date) || first, months = (item && item.months) || 1;
      return '<div class="c-item" data-row="' + i + '"><div class="c-item-head"><b>الابن ' + (i + 1) + '</b>' + (prefix === 'add' ? '<button type="button" class="btn btn-ghost btn-sm" data-row-remove="' + i + '"' + (i === 0 ? ' hidden' : '') + '>حذف</button>' : '') + '</div>' +
        '<div class="form-grid two"><div class="field"><label>مدة الاشتراك</label><select name="months">' + [1, 2, 3, 6, 12].map(m => '<option value="' + m + '"' + (m === months ? ' selected' : '') + '>' + MONTHS_LABEL[m] + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>قيمة الاشتراك (ريال)</label><input name="amount" type="number" min="0" max="100000" step="1" inputmode="numeric" value="' + (item && item.amount != null ? Number(item.amount) : '') + '" placeholder="مثال: 299"></div>' +
        '<div class="field"><label>البداية</label><input name="start" type="date" value="' + start + '"></div>' +
        '<div class="field"><label>النهاية</label><input name="end" type="text" readonly value="' + U.fmt(subEnd(start, months)) + '"><span class="auto">يوم آخر حصة، يتحسب تلقائيًا (12 حصة في الشهر).</span></div></div>' +
        '<p class="c-sess" data-sess aria-live="polite"></p>' +
        '<label class="c-check"><input type="checkbox" name="offer"' + (item && item.is_offer ? ' checked' : '') + '> عرض التأسيس</label></div>';
    }
    function readItem(box) {
      const months = Number(box.querySelector('[name=months]').value), start = box.querySelector('[name=start]').value;
      const amountRaw = box.querySelector('[name=amount]').value.trim();
      const g = box.querySelector('[name=group]');
      return { months, start, amount: amountRaw === '' ? NaN : Number(U.toDigits(amountRaw)), offer: box.querySelector('[name=offer]').checked, group: g ? g.value : undefined };
    }
    // البداية من التقويم، والنهاية تتحسب تلقائيًا، وتحتهم أول حصة وعدد الحصص في الفترة حسب أيام التمرين
    function wireItem(box, groupId) {
      const upd = () => {
        const v = readItem(box); if (!v.start) return;
        const days = trainDays(v.group || groupId);
        const end = subEnd(v.start, v.months, days), info = box.querySelector('[data-sess]');
        box.querySelector('[name=end]').value = U.fmt(end);
        if (!info) return;
        info.innerHTML = 'من <b>' + esc(fullDate(v.start)) + '</b> إلى <b>' + esc(fullDate(end)) + '</b>';
        if (!days.length) return;
        const list = sessionsBetween(v.start, end, days), first = list[0];
        info.innerHTML += '<br>أول حصة: <b>' + esc(dayName(first)) + '</b> · آخر حصة: <b>' + esc(dayName(list[list.length - 1])) + '</b> · <b>' + list.length + ' حصة</b>' +
          (first !== v.start ? '<br><span class="muted">البداية ليست يوم تمرين.</span> <button type="button" class="btn btn-ghost btn-sm" data-sess-snap="' + first + '">ابدأ من أول حصة</button>' : '');
      };
      box.addEventListener('click', e => { const b = e.target.closest('[data-sess-snap]'); if (b) { box.querySelector('[name=start]').value = b.dataset.sessSnap; upd(); } });
      upd();
      box.querySelector('[name=months]').addEventListener('change', upd);
      box.querySelector('[name=start]').addEventListener('change', upd);
      const gs = box.querySelector('[name=group]'); if (gs) gs.addEventListener('change', upd);
    }

    function addModal() {
      let method = 'salla';
      const m = U.modal('<h3>إضافة مشترك جديد</h3><p class="muted">اكتب المدة والمبلغ لكل ابن. سيرسل الدعم الفني إلى وليّ الأمر رسالة التسجيل، ويكتب وليّ الأمر اسم كل ابن وتاريخ ميلاده. وبعد التفعيل يظهر لك لتختار المجموعة والمدرب حسب العمر.</p>' +
        '<div class="c-methods" role="radiogroup" aria-label="طريقة الدفع"><button type="button" class="on" data-method-pick="salla">سرج (سلة)</button><button type="button" data-method-pick="cash">نقدًا</button><button type="button" data-method-pick="card">بطاقة</button></div>' +
        '<div class="form-grid" style="margin-top:12px"><div class="field" id="c-order-field"><label for="c-order">رقم طلب سلة</label><span class="paste-row"><input id="c-order" type="text" dir="ltr" autocomplete="off" placeholder="مثال: 302561636"><button type="button" class="btn btn-ghost btn-sm" data-paste-target="c-order">لصق</button></span></div>' +
        '<p class="hint" id="c-auto" hidden>ستُصدر المنصة رقم الطلب تلقائيًا بعد الحفظ.</p>' +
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
        if (res.error) { err.textContent = /exists|duplicate/.test(res.error.message) ? 'رقم الطلب هذا مسجّل من قبل.' : /invalid group/.test(res.error.message) ? 'هذه المجموعة غير متاحة، اختر مجموعة أخرى.' : U.friendly(res.error); return; }
        U.closeModal();
        await reload(true);
        const lines = kidLines(items), welcome = welcomeText(res.data.order_no, items.length, lines);
        const sum = items.reduce((s, i) => s + i.amount, 0);
        const done = U.modal('<h3>سُجّل الطلب</h3><div class="c-number"><span>رقم الطلب</span><b class="num">' + esc(res.data.order_no) + '</b></div>' +
          '<p class="muted">' + items.length + (items.length === 1 ? ' ابن' : ' أبناء') + ' · ' + items.map(i => MONTHS_LABEL[i.months]).join(' و') + ' · إجمالي ' + money(sum) + '</p>' +
          '<ul class="c-items">' + lines.map(l => '<li><span>' + esc(l) + '</span></li>').join('') + '</ul>' +
          (canSend() ? '<p class="muted">أرسل إلى وليّ الأمر رسالة التسجيل:</p><div class="wa-preview">' + esc(welcome) + '</div>' +
            '<div class="actions"><a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(U.waLink(res.data.phone, welcome)) + '">أرسل عبر واتساب</a><button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>'
            : '<p class="muted">ظهر الطلب لدى الدعم الفني، وهو من سيرسل إلى وليّ الأمر رسالة التسجيل.</p><div class="actions"><button class="btn btn-gold btn-block" type="button" data-close>حسنًا</button></div>'));
        done.querySelector('.modal-box').classList.add('c-wide');
      });
    }

    function itemModal(o, item) {
      const m = U.modal('<h3>اشتراك ' + esc(kidLabel(item, st.data)) + '</h3><p class="muted">طلب <span class="num">' + esc(o.order_no) + '</span> · ' + esc(METHOD[o.method] || '') + '</p>' +
        itemFields('edit', item.position - 1, item) + '<p class="form-error" id="c-error" role="alert"></p>' +
        '<div class="actions"><button class="btn btn-gold btn-block" type="button" id="c-save">حفظ</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
      const box = m.querySelector('.c-item'); wireItem(box, item.group_id);
      m.querySelector('#c-save').addEventListener('click', async function () {
        const v = readItem(box), err = m.querySelector('#c-error');
        if (!v.start || !Number.isFinite(v.amount) || v.amount < 0) { err.textContent = 'اكتب قيمة الاشتراك وتاريخ البداية.'; return; }
        U.busy(this, true, 'جاري الحفظ…');
        const res = await sb.rpc('coach_update_item', { p_item: item.id, p_months: v.months, p_start: v.start, p_amount: v.amount, p_offer: v.offer });
        if (!res.error && v.group !== undefined && (v.group || null) !== (item.group_id || null)) {
          const g = await sb.rpc('staff_set_item_group', { p_item: item.id, p_group: v.group || null });
          if (g.error) res.error = g.error;
        }
        U.busy(this, false);
        if (res.error) { err.textContent = /started/.test(res.error.message) ? 'بدأ هذا الاشتراك، ولا يمكن تعديله من هنا.' : U.friendly(res.error); return; }
        U.closeModal(); U.toast('حُفظ الاشتراك'); reload(true);
      });
    }

    function groupModal(o) {
      const d = st.data;
      const ready = (o.order_items || []).filter(i => i.player_id && !i.subscription_id && i.months != null);
      const gs = d.allGroups.slice().sort((a, b) => (parseInt(a.name.match(/\d+/)) || 0) - (parseInt(b.name.match(/\d+/)) || 0));
      if (!gs.length) { U.toast('لا توجد مجموعات. تواصل مع الدعم الفني.'); return; }
      const parent = (d.playerMap.get(ready[0]?.player_id) || {}).parent || {};
      const m = U.modal('<h3>اختيار المجموعة والمدرب</h3><p class="muted">طلب <span class="num">' + esc(o.order_no) + '</span> · ' + esc(parent.full_name || '') + '. المجموعة المقترحة حسب العمر، والولد هيروح لمدربها. الاشتراك هيبدأ بالتواريخ المسجّلة.</p>' +
        ready.map((i, n) => {
          const p = d.playerMap.get(i.player_id);
          return '<div class="c-item"><div class="c-item-head"><b>' + esc(p.full_name) + '</b><span class="muted">' + esc(ageText(p.birth_date)) + '</span></div>' +
            '<p class="muted">الابن ' + i.position + ' · ' + esc(itemLine(i)) + '</p>' +
            '<div class="field"><label>المجموعة والمدرب</label><select data-item="' + i.id + '">' + gs.map(g => '<option value="' + g.id + '"' + (g.id === (gs.some(x => x.id === i.group_id) ? i.group_id : suggestGroup(p.birth_date, gs)) ? ' selected' : '') + '>' + esc(groupLabel(g.id, true)) + '</option>').join('') + '</select></div>' +
            (n < ready.length - 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-swap="' + i.id + ':' + ready[n + 1].id + '">⇅ تبديل الاشتراك مع الذي يليه</button>' : '') + '</div>';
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
          if (res.error) { U.busy(this, false); err.textContent = /not your order/.test(res.error.message) ? 'هذا الطلب مسجّل مع مدرب آخر.' : /not your group/.test(res.error.message) ? 'هذه المجموعة غير مرتبطة بحسابك.' : U.friendly(res.error); return; }
        }
        U.closeModal(); await reload(true);
        const lines = chosen.map(c => { const i = ready.find(x => x.id === c.item), p = d.playerMap.get(i.player_id), g = d.allGroups.find(x => x.id === c.group) || {}; const sl = U.slotsText(g.group_slots);
          return p.full_name + ': ' + groupLabel(c.group) + '، من ' + U.fmt(i.start_date) + ' إلى ' + U.fmt(i.end_date) + (sl ? '. المواعيد: ' + sl : ''); });
        waModal('بدأ الاشتراك', 'أرسل إلى وليّ الأمر تفاصيل المجموعة والمواعيد.', parent.phone || parent.username,
          'أهلًا ' + (parent.full_name || '') + '،\nتم تسجيل ' + (chosen.length > 1 ? 'أبنائك' : 'ابنك') + ' في أكاديمية عزم:\n' + lines.join('\n') + '\nالمكان: ' + U.VENUE + ' ' + U.MAP_URL + '\nتفاصيل الاشتراك في حسابك: ' + U.PORTAL_URL);
      });
    }

    function renewModal(p) {
      let method = 'salla';
      const start = p.last && p.last.end_date >= today() ? dayAfter(p.last.end_date) : today();
      const m = U.modal('<h3>تجديد اشتراك ' + esc(p.full_name) + '</h3><p class="muted">' + (p.last ? 'الاشتراك الحالي ينتهي ' + U.fmt(p.last.end_date) + '.' : '') + '</p>' +
        '<div class="c-methods"><button type="button" class="on" data-method-pick="salla">سرج (سلة)</button><button type="button" data-method-pick="cash">نقدًا</button><button type="button" data-method-pick="card">بطاقة</button></div>' +
        '<div class="field" id="c-order-field" style="margin-top:12px"><label for="c-order">رقم طلب سلة</label><input id="c-order" type="text" dir="ltr" autocomplete="off"></div>' +
        itemFields('renew', 0, { start_date: start, months: 1, amount: null }) + '<p class="form-error" id="c-error" role="alert"></p>' +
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
        if (res.error) { err.textContent = /exists|duplicate/.test(res.error.message) ? 'رقم الطلب هذا مسجّل من قبل.' : U.friendly(res.error); return; }
        U.closeModal(); await reload(true);
        const phone = p.parent?.phone || p.parent?.username;
        waModal('سُجّل التجديد', 'أرسل إلى وليّ الأمر تأكيد التجديد.', phone,
          'أهلًا ' + (p.parent?.full_name || '') + '،\nتم تجديد اشتراك ' + p.full_name + ' في أكاديمية عزم (' + MONTHS_LABEL[v.months] + ') من ' + U.fmt(v.start) + ' إلى ' + U.fmt(subEnd(v.start, v.months)) + '.\nرقم الطلب: ' + res.data.order_no + '\nشكرًا لثقتك 🌟');
      });
    }

    /* ---------- الأحداث ---------- */
    function go(section) {
      if ((section === 'expenses' || section === 'custody') && !st.data?.canViewExpenses) return;
      if ((section === 'manage' || section === 'trials') && !st.data?.canManage) return;
      if (section !== st.section) U.navPush({ kind: 'coach', section });
      st.section = section;
      if (section !== 'uniforms') st.uniPick = null;
      render();
      if (section === 'expenses') loadExpenses();
      if (section === 'custody') loadCustody();
    }
    root.onclick = async e => {
      const remind = e.target.closest('[data-remind]');
      if (remind) {
        markReminded(remind.dataset.remind);
        setTimeout(() => { if (st.section === 'manage') render(); }, 400);
        return;
      }
      const t = e.target.closest('[data-trial-open], [data-trial-filter], [data-coach-section], [data-coach-refresh], [data-coach-add], [data-coach-fix], [data-coach-filter], [data-coach-edit], [data-coach-delete], [data-coach-copy], [data-coach-renew], ' +
        '[data-uni-deliver], [data-uni-filter], [data-uni-pick], [data-uni-save], [data-uni-cancel], [data-coach-att], [data-att-mark], [data-att-save], [data-att-tab], [data-att-month], [data-att-day], [data-att-open], [data-att-back], ' +
        '[data-att-mode], [data-att-toggle], [data-att-cycle], [data-att-x], [data-att-accept], [data-att-rgroup], [data-att-export], [data-coach-month], [data-coach-eval], [data-coach-evaltab], [data-coach-evalall], [data-coach-report-wa], [data-coach-news-del], [data-coach-expense], [data-coach-custody], [data-manage], [data-wa-player], [data-my-kids]');
      if (!t || t.disabled) return;
      e.preventDefault();
      const d = st.data;
      if (t.dataset.coachExpense) {
        if (!d?.canViewExpenses || preview) return;
        const row = expenseState.rows?.find(item => item.id === t.dataset.coachExpense);
        if (row || t.dataset.coachExpense === 'new') expenseModal(row);
        return;
      }
      if (t.dataset.coachCustody) {
        if (!d?.canViewExpenses || preview) return;
        const [kind, id] = t.dataset.coachCustody.split(':');
        const entry = id ? (expenseState.custody?.movements || []).find(row => row.id === id && !row.confirmed_at) : null;
        if (!id || entry) custodyModal(kind, entry);
        return;
      }
      if (t.dataset.trialOpen) { trialModal(t.dataset.trialOpen); return; }
      if (t.dataset.trialFilter) { st.trialFilter = t.dataset.trialFilter; render(); return; }
      if (t.dataset.waPlayer) { waMenu(t.dataset.waPlayer, t.dataset.waOpen); return; }
      if (t.hasAttribute('data-my-kids')) { U.openMyKids(); return; }
      if (t.dataset.manage) {
        if (!d?.canManage || preview) return;
        const [kind, id] = t.dataset.manage.split(':');
        manageAction(kind, id);
        return;
      }
      if (t.dataset.uniDeliver) {
        const [id, on] = t.dataset.uniDeliver.split(':');
        if (on === '0' && !window.confirm('تلغي تسجيل التسليم؟')) return;
        U.busy(t, true, '…');
        const res = await sb.rpc('coach_uniform_deliver', { p_id: id, p_delivered: on === '1' });
        if (res.error) { U.busy(t, false); U.toast('تعذّر الحفظ'); return; }
        U.toast(on === '1' ? 'سُجّل التسليم ✓' : 'أُلغي التسليم'); reload(true); return;
      }
      if (t.dataset.uniFilter) { st.uni = t.dataset.uniFilter; render(); return; }
      if (t.dataset.uniPick) {
        if (!d?.canManage || preview) return;
        if (t.dataset.uniPick === 'close' && st.uniPick && Object.keys(st.uniPick.sel).length && !window.confirm('تخرج بدون حفظ اللاعبين المحدَّدين؟')) return;
        st.uniPick = t.dataset.uniPick === 'open' ? null : undefined;
        if (t.dataset.uniPick === 'open') uniPickState(d);
        render(); return;
      }
      if (t.hasAttribute('data-uni-save')) { if (d?.canManage && st.uniPick && !preview) uniSave(t); return; }
      if (t.dataset.uniCancel) {
        const u = d?.canManage && !preview && d.uniforms.find(x => x.id === t.dataset.uniCancel && x.source === 'academy');
        if (u) uniCancel(u);
        return;
      }
      if (t.dataset.attMark) {
        // التسجيل الفردي يتحدّث في مكانه من غير ما الصفحة ترجع لفوق
        const [pid, status] = t.dataset.attMark.split(':');
        st.att.marks[pid] = status;
        t.parentNode.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); });
        attRefresh(false); return;
      }
      if (t.dataset.attToggle || t.dataset.attCycle || t.dataset.attX) {
        const m = st.att.marks, input = root.querySelector('[data-att-q]');
        if (t.dataset.attToggle) {
          const pid = t.dataset.attToggle; m[pid] = m[pid] === 'present' ? 'absent' : 'present';
          // بعد ما يختار من البحث تفضى الخانة علشان يكتب اسم الغايب اللي بعده
          if (st.att.q) { st.att.q = ''; if (input) { input.value = ''; input.focus(); } }
        } else if (t.dataset.attCycle) { const pid = t.dataset.attCycle; m[pid] = m[pid] === 'absent' ? 'excused' : 'absent'; }
        else m[t.dataset.attX] = 'present';
        attRefresh(); return;
      }
      if (t.dataset.coachAtt) { const [g, date, start] = t.dataset.coachAtt.split('|'); attOpen(g, date, start); if (st.section === 'attendance') render(); else go('attendance'); }
      else if (t.dataset.attTab) { attState().tab = t.dataset.attTab; render(); }
      else if (t.dataset.attMonth) { const a = attState(); a.month = t.dataset.attMonth; a.date = a.group = a.start = null; render(); }
      else if (t.dataset.attDay) {
        const a = attState(); Object.assign(a, { tab: 'record', month: monthStart(t.dataset.attDay), date: t.dataset.attDay, group: null, start: null, marks: null });
        // يوم فيه حصة واحدة بس يفتح على طول
        const list = slotsOn(a.date).filter(({ g, s }) => slotState(g, s, a.date) !== 'empty');
        if (list.length === 1) attOpen(list[0].g.id, a.date, list[0].s.start_time);
        render(); const day = root.querySelector('#att-day'); if (day) day.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
      else if (t.dataset.attOpen) { const [g, start] = t.dataset.attOpen.split('|'); attOpen(g, st.att.date, start); render(); }
      else if (t.hasAttribute('data-att-back')) { const a = st.att; a.group = a.start = null; a.marks = null; a.q = ''; render(); const day = root.querySelector('#att-day'); if (day) day.scrollIntoView({ block: 'start' }); }
      else if (t.dataset.attMode) {
        st.att.mode = t.dataset.attMode;
        root.querySelectorAll('[data-att-mode]').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
        const ctx = attCtx(), box = root.querySelector('[data-att-body]');
        if (ctx && box) { box.innerHTML = attBody(ctx.roster); attRefresh(false); if (st.att.mode === 'except') { const q = box.querySelector('[data-att-q]'); if (q && window.matchMedia('(min-width: 960px)').matches) q.focus(); } }
      }
      else if (t.dataset.attAccept) { const [sid, pid] = t.dataset.attAccept.split('|'); acceptExcuse(sid, pid); }
      else if (t.dataset.attRgroup) { st.att.rgroup = t.dataset.attRgroup; render(); }
      else if (t.dataset.attExport) {
        const out = st.attOut, X = window.AZM_SUPERVISOR_EXPORT; if (!out || !X) return;
        if (t.dataset.attExport === 'xlsx') X.excel(out, 'azm-attendance-' + st.att.month.slice(0, 7));
        else X.print(out.title, monthName(st.att.month), '<table><thead><tr>' + out.columns.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
          out.rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
      }
      else if (t.dataset.attSave) saveAttendance(t, t.dataset.attSave);
      else if (t.dataset.coachMonth) { st.month = t.dataset.coachMonth; render(); }
      else if (t.dataset.coachEval) openEval(t.dataset.coachEval);
      else if (t.dataset.coachEvaltab) { st.evalTab = t.dataset.coachEvaltab; if (st.section === 'reports') render(); else go('reports'); }
      else if (t.dataset.coachEvalall) { st.evalAll = t.dataset.coachEvalall === '1'; render(); }
      else if (t.dataset.coachReportWa) { const r = d.evals.find(x => x.id === t.dataset.coachReportWa); if (r) reportWaModal(r); }
      else if (t.dataset.coachNewsDel) {
        if (!window.confirm('هل تريد حذف هذا الإعلان؟ سيختفي من حسابات أولياء الأمور.')) return;
        const res = await sb.from('announcements').delete().eq('id', t.dataset.coachNewsDel);
        if (res.error) { U.toast('تعذّر الحذف'); return; }
        U.toast('حُذف الإعلان'); reload(true);
      }
      else if (t.dataset.coachSection) go(t.dataset.coachSection);
      else if (t.hasAttribute('data-coach-refresh')) reload();
      else if (t.hasAttribute('data-coach-add')) { if (d.canRegister) addModal(); }
      else if (t.dataset.coachFix) { const [i, j] = t.dataset.coachFix.split('-').map(Number); fixes[i]?.actions[j]?.run?.(); }
      else if (t.dataset.coachFilter) { st.filter = t.dataset.coachFilter; render(); }
      else if (t.dataset.coachEdit) { const it = d.items.find(i => i.id === t.dataset.coachEdit); if (it) itemModal(it.order, it); }
      else if (t.dataset.coachCopy) { navigator.clipboard?.writeText(t.dataset.coachCopy).then(() => U.toast('نُسخ الرقم'), () => {}); }
      else if (t.dataset.coachRenew) { const p = d.playerMap.get(t.dataset.coachRenew), row = d.canManage && manageRows(d).find(x => x.id === t.dataset.coachRenew && x.direct); if (row) manageRenewModal(row); else if (p) renewModal(p); }
      else if (t.dataset.coachDelete) {
        if (!window.confirm('هل تريد حذف هذا الطلب؟ سيُحذف من المالية أيضًا.')) return;
        const res = await sb.rpc('coach_delete_order', { p_order: t.dataset.coachDelete });
        if (res.error) { U.toast(/in use/.test(res.error.message) ? 'سجّل وليّ الأمر بهذا الطلب، فلا يمكن حذفه.' : 'تعذّر الحذف'); return; }
        U.toast('حُذف الطلب'); reload(true);
      }
    };
    // البحث عن الغايب: القائمة تتصفّى مع الكتابة، وEnter يختار أول اسم
    root.oninput = e => {
      if (!e.target.matches('[data-att-q]') || !st.att) return;
      st.att.q = e.target.value;
      const ctx = attCtx(), box = root.querySelector('[data-att-names]');
      if (ctx && box) box.innerHTML = namesHtml(ctx.roster);
    };
    root.onkeydown = e => {
      if (e.key !== 'Enter' || !e.target.matches('[data-att-q]')) return;
      e.preventDefault();
      // Enter يختار أول اسم في النتيجة (الأقرب للحروف المكتوبة)
      const first = root.querySelector('[data-att-names] [data-att-toggle]');
      if (first && st.att.q.trim()) first.click();
    };
    root.onsubmit = async e => {
      const expenseFilter = e.target.closest('[data-coach-expense-filter]');
      if (expenseFilter) {
        e.preventDefault();
        if (!st.data?.canViewExpenses) return;
        expenseState.month = expenseFilter.elements.month.value + '-01';
        expenseState.rows = undefined;
        render();
        await loadExpenses();
        return;
      }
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
        U.toast('نُشر الإعلان'); reload(true);
        return;
      }
      const mf = e.target.closest('[data-coach-manage-filter]');
      if (mf) { e.preventDefault(); st.m = { q: mf.q.value, coach: mf.coach.value, group: mf.group.value, state: mf.state.value }; render(); return; }
      const f = e.target.closest('[data-coach-players-filter]');
      if (!f) return;
      e.preventDefault();
      st.search = f.search.value; st.group = f.group.value; st.pstate = f.pstate.value; render();
    };
    return reload();
  }

  window.AZM_COACH = { open, welcomeText, orderLines };
})();
