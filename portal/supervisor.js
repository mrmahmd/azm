(function () {
  'use strict';

  const D = window.AZM_SUPERVISOR_DATA;
  const expenses = window.AZM_EXPENSES;
  const tabs = {
    overview: 'نظرة عامة', players: 'المشتركون', subscriptions: 'الاشتراكات',
    finance: 'المالية', uniforms: 'مبيعات الزي', reports: 'التقارير'
  };
  const statuses = {
    active: ['نشط', 'ok'], soon: ['ينتهي خلال 7 أيام', 'warn'], upcoming: ['لم يبدأ', 'info'],
    expired: ['منتهي', 'bad'], none: ['بدون اشتراك', 'off'], archived: ['مؤرشف', 'off'],
    pending: ['قيد المراجعة', 'warn'], rejected: ['مرفوض', 'bad'], disabled: ['موقوف', 'off'],
    published: ['منشور', 'ok'], draft: ['مسودة', 'warn'], missing: ['لم يُكتب', 'off']
  };
  const reportTypes = {
    summary: 'ملخص الفترة', members: 'تقرير المشتركين', attendance: 'تقرير الحضور',
    renewal: 'تقرير التجديد والانقطاع', finance: 'التقرير المالي'
  };
  const entities = {
    players: 'المشتركون', groups: 'المجموعات', subscriptions: 'الاشتراكات',
    sessions: 'الحصص', attendance: 'الحضور', monthly_reports: 'التقارير الشهرية', player_evaluations: 'التقييمات'
  };
  const actions = { insert: 'إضافة', update: 'تحديث', delete: 'حذف' };
  const E = window.AZM_EVAL;
  const colors = ['var(--gold)', 'var(--green)', 'var(--blue)', 'var(--yellow)', 'var(--red)'];
  const openingDay = '2026-12-05';
  const openingMonth = openingDay.slice(0, 7);
  const openingMonthStart = openingMonth + '-01';
  const pageSize = 20;
  const numberFormat = new Intl.NumberFormat('ar-SA-u-nu-latn');
  const currency = new Intl.NumberFormat('ar-SA-u-nu-latn', { style: 'currency', currency: 'SAR', maximumFractionDigits: 2 });
  const dateDisplay = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'medium', timeZone: 'Asia/Riyadh' });
  const dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const num = value => value == null ? '—' : numberFormat.format(value);
  const money = value => value == null ? '—' : currency.format(value);
  const pct = value => value == null ? '—' : num(value) + '%';
  const fmt = value => value ? dateDisplay.format(new Date(value.length === 10 ? value + 'T00:00Z' : value)) : '—';
  const plan = value => ({ offer: 'عرض التأسيس', monthly: 'شهري' })[value] || '—';
  const person = value => value?.full_name || '—';

  function badge(key) {
    const [title, color] = statuses[key] || ['—', 'off'];
    return '<span class="st st-' + color + '">' + title + '</span>';
  }
  function empty(text = 'لا توجد سجلات في هذا القسم.') { return '<p class="super-empty">' + text + '</p>'; }
  function card(title, body) { return '<section class="card"><h3>' + title + '</h3>' + body + '</section>'; }
  function kpis(stats, layout = '') {
    return '<div class="kpis super-kpis ' + layout + '">' + stats.map(([label, value, color, detail]) =>
      '<div class="kpi" style="--c:' + color + '"><strong><bdi>' + escape(value) + '</bdi></strong>' +
      '<span>' + label + '</span>' + (detail ? '<small>' + escape(detail) + '</small>' : '') + '</div>'
    ).join('') + '</div>';
  }
  function chart(items, isPercent = false, currencyMode = false) {
    if (!items.length || items.every(item => item[1] == null)) return empty('لا توجد بيانات كافية.');
    const ceiling = isPercent ? 100 : Math.max(1, ...items.map(item => item[1] || 0));
    return '<ul class="super-chart">' + items.map(([label, value, color], index) => {
      const size = Math.max(0, Math.min(100, (value || 0) / ceiling * 100));
      const formatted = isPercent ? pct(value) : currencyMode ? money(value) : num(value);
      return '<li style="--c:' + (color || colors[index % colors.length]) + '"><span>' + escape(label) +
        '</span><span class="bar" aria-hidden="true"><i style="width:' + size + '%"></i></span><span>' + escape(formatted) + '</span></li>';
    }).join('') + '</ul>';
  }
  function table(head, rows, label = '') {
    if (!rows.length) return empty();
    const region = label ? ' role="region" aria-label="' + escape(label) + '" tabindex="0"' : '';
    return '<div class="table-wrap super-table"' + region + '><table class="t"><thead><tr>' +
      head.map(text => '<th scope="col">' + escape(text) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function normalize(value) {
    return String(value || '').toLocaleLowerCase('ar').replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[إأآٱ]/g, 'ا');
  }
  function labelSelect(title, name, options, value) {
    return '<label>' + title + '<select name="' + name + '">' + options.map(([key, label]) =>
      '<option value="' + escape(key) + '"' + (key === value ? ' selected' : '') + '>' + escape(label) + '</option>'
    ).join('') + '</select></label>';
  }
  function rowButton(kind, id, label) {
    return '<button class="btn btn-ghost btn-sm" type="button" data-super-' + kind + '="' + escape(id) + '">' + label + '</button>';
  }

  async function open({ sb, profile, root, tab: startTab }) {
    if (profile.role !== 'super_admin' || profile.status !== 'active') return;
    const read = D.readers(sb);
    const { data, error } = await sb.from('staff_permissions').select('section').eq('user_id', profile.id);
    if (error) throw error;
    // «مبيعات الزي» قسم مالي منفصل: يظهر لكل من عنده صلاحية المالية
    const granted = Object.keys(tabs).filter(key => data.some(entry => entry.section === (key === 'uniforms' ? 'finance' : key)));
    const can = section => granted.includes(section);
    const now = D.today();
    const currentMonth = now.slice(0, 7);
    const periodSelection = { month: currentMonth, mode: 'month' };
    const state = {
      tab: granted[0], sequence: 0, detail: 0, dataset: null, output: null,
      page: {}, group: '', search: '', filter: '', reportKind: 'summary',
      fin: { method: '', status: '', group: '', search: '' }, financeView: 'statement', mv: { kind: '', q: '' }
    };

    // الجوال: أهم 4 أقسام في الشريط السفلي والباقي في «المزيد»
    const UI = window.AZM_APP_UI, ic = UI ? UI.svg : () => '';
    const appIcons = { overview: ic('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'), finance: ic('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'),
      players: ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.6.1 4.6 1.8 5.3 4.5"/>'),
      subscriptions: ic('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8.5 14.5l2.5 2.5 4.5-5"/>'), reports: ic('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'),
      uniforms: ic('<path d="M8 3 3.5 5.5 2 10l3 1.2V21h14v-9.8L22 10l-1.5-4.5L16 3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>') };
    const appTabs = ['overview', 'finance', 'players', 'subscriptions', 'reports', 'uniforms'].filter(key => granted.includes(key)).slice(0, 4);
    const appRest = granted.filter(key => !appTabs.includes(key));
    const appName = key => key === 'overview' ? 'الرئيسية' : tabs[key];
    const N = window.AZM_NOTIFY;
    root.innerHTML = '<div class="shell supervisor-shell app-shell">' + (UI ? UI.bar({ title: '', back: 'data-super-back data-super-tab="more"', refresh: 'data-super-refresh', extra: N ? '<button type="button" class="app-bell ntf-bell" data-super-tab="inbox" aria-label="التنبيهات">' + N.BELL + '<ntf-count></ntf-count></button>' : '' }) : '') + '<aside class="side"><div class="side-head">' +
      '<img src="../assets/azm-logo.webp" alt=""><div><b>أكاديمية عزم</b><span>لوحة المشرف العام</span></div></div>' +
      '<nav aria-label="أقسام المشرف العام">' + granted.map(key => '<a href="#super-' + key + '" data-super-tab="' +
        key + '">' + tabs[key] + '</a>').join('') + '</nav></aside><main class="main"><div class="topbar">' +
      '<div class="who"><img src="../assets/azm-logo.webp" alt=""><div><h1>' + escape(profile.full_name) + '</h1>' +
      '<p class="muted">المشرف العام</p></div></div><div class="super-tools">' + (can('finance') ? '' : '<span class="super-mode">اطلاع فقط</span>') +
      '<button class="btn btn-ghost btn-sm ntf-bell" type="button" data-super-tab="inbox">التنبيهات<ntf-count></ntf-count></button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-super-refresh>تحديث</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button></div></div>' +
      '<p class="super-note" role="status" data-super-fin-update hidden></p><ntf-card></ntf-card>' +
      '<div class="super-content"></div></main>' + (UI ? UI.tabs({ attr: 'data-super-tab', current: '', items: appTabs.map(key => [key, appName(key), appIcons[key]]).concat([['more', 'المزيد', UI.icons.more]]) }) : '') +
      '<dialog class="super-dialog" aria-labelledby="super-detail-title"></dialog></div>';

    const shell = root.querySelector('.supervisor-shell');
    const content = shell.querySelector('.super-content');
    const financeUpdate = shell.querySelector('[data-super-fin-update]');
    const dialog = shell.querySelector('.super-dialog');
    if (!granted.length) {
      content.innerHTML = card('صلاحيات المشرف', empty('لا توجد أقسام مخصّصة لهذا الحساب. تواصل مع الدعم الفني.'));
      return;
    }

    function groupName(data, groupId) { return data.groupIndex.get(groupId)?.name || 'بدون مجموعة'; }
    function title(extra = '') {
      return '<div class="super-title"><h2 class="page-title">' + tabs[state.tab] + '</h2>' +
        (extra ? '<span class="muted">' + escape(extra) + '</span>' : '') + '</div>';
    }
    function pagination(key, rows, render) {
      const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
      const page = Math.min(state.page[key] || 0, lastPage);
      state.page[key] = page;
      const results = render(rows.slice(page * pageSize, (page + 1) * pageSize));
      if (rows.length <= pageSize) return results;
      return results + '<div class="super-pager"><button type="button" class="btn btn-ghost btn-sm" data-super-page="' +
        key + '" data-step="-1" ' + (page ? '' : 'disabled') + '>السابق</button><span>صفحة ' + (page + 1) +
        ' من ' + (lastPage + 1) + ' · ' + num(rows.length) + ' سجل</span><button type="button" class="btn btn-ghost btn-sm" data-super-page="' +
        key + '" data-step="1" ' + (page < lastPage ? '' : 'disabled') + '>التالي</button></div>';
    }
    async function base() {
      const [roster, groups, subscriptionRows, waiting] = await Promise.all([read.roster(), read.groups(), read.subscriptions(),
        read.waiting().catch(error => { console.error(error); return []; })]);
      // المالية تفضل على الاشتراكات الفعلية، والأعداد والحالات على كل اللي أضافهم الكابتن
      const { players, rows } = D.addWaiting(roster, subscriptionRows, waiting);
      return {
        players, groups, subscriptionRows, playerIndex: D.index(players), groupIndex: D.index(groups),
        subscriptionIndex: D.index(subscriptionRows), stats: D.subscriptionStats(rows, players, now)
      };
    }
    async function fetchData(tab) {
      const allMonths = tab === 'finance' && periodSelection.mode === 'all';
      const periodMode = tab === 'overview' || periodSelection.mode === 'all' ? 'month' : periodSelection.mode;
      // «كل الشهور» في المالية: من شهر التأسيس حتى اليوم
      const period = allMonths ? { start: window.AZM_FINANCE.START, end: now, through: now, label: 'كل الشهور منذ التأسيس', all: true }
        : D.periodFor(tab === 'overview' ? currentMonth : periodSelection.month, periodMode, now);
      const jobs = { first: base() };
      if (tab === 'players' || tab === 'finance') jobs.parents = read.parents();
      if (tab === 'finance' || tab === 'subscriptions' || tab === 'overview') jobs.settings = read.settings(['offer_seats']);
      if (tab === 'finance' || (tab === 'overview' && can('finance'))) jobs.ledger = window.AZM_FINANCE.read(sb).catch(() => null);
      if (tab === 'overview' && can('finance')) jobs.items = read.financeItems().catch(() => null);
      if (tab === 'reports' || tab === 'overview') jobs.attendance = read.attendance(period);
      if (tab === 'reports') jobs.reports = read.reports(period);
      if (tab === 'overview') jobs.activity = read.activity().catch(() => null);
      if (tab === 'uniforms') jobs.uniforms = sb.from('uniform_orders').select('id, player_id, parent_id, order_no, size, status, amount, created_at, confirmed_at, delivered_at, ' +
        'parent:profiles!uniform_orders_parent_id_fkey(full_name, username, phone)').order('created_at', { ascending: false }).then(r => { if (r.error) throw r.error; return r.data; });
      if (can('finance') && (tab === 'overview' || (tab === 'reports' && state.reportKind === 'finance'))) {
        jobs.finance = read.financeInputs(period.through);
      }
      const { first: shared, parents, ...result } = Object.fromEntries(await Promise.all(
        Object.entries(jobs).map(async ([key, job]) => [key, await job])));
      if (result.ledger) {
        result.items = result.ledger.items;
        result.model = window.AZM_FINANCE.build(result.ledger, now);
      }
      const actorIds = [...(result.finance ? result.finance.payments.map(row => row.recorded_by) : []), ...(result.items || []).map(row => row.payment?.recorded_by),
        ...(result.model ? [...result.model.custody.keys()] : [])];
      const actors = tab !== 'overview' && actorIds.some(Boolean) ? await read.paymentActors([...new Set(actorIds.filter(Boolean))]) : [];
      return { ...shared, ...result, period, periodMode, actors: D.index(actors), parents: D.index(parents || []) };
    }
    function appPlace(tab) {
      if (!UI) return;
      const inTabs = appTabs.includes(tab);
      shell.dataset.view = tab;
      shell.querySelector('.sup-appbar h1').textContent = tab === 'more' ? 'المزيد' : tab === 'inbox' ? 'التنبيهات والرسائل' : appName(tab);
      const back = shell.querySelector('.sup-appbar [data-super-back]');
      back.hidden = inTabs || tab === 'more'; back.dataset.superTab = tab === 'inbox' ? granted[0] : 'more';
      for (const button of shell.querySelectorAll('.sup-tabs button')) {
        if (button.dataset.tab === (inTabs ? tab : tab === 'inbox' ? granted[0] : 'more')) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
      }
    }
    function showMore() {
      state.sequence++; state.tab = 'more'; state.dataset = state.output = null; financeUpdate.hidden = true;
      for (const link of shell.querySelectorAll('.side [data-super-tab]')) { link.classList.remove('on'); link.removeAttribute('aria-current'); }
      appPlace('more');
      content.innerHTML = UI.more({ name: profile.full_name, role: 'المشرف العام', attr: 'data-super-tab', items: appRest.map(key => [key, tabs[key], appIcons[key]]), extra: N ? UI.moreRow('data-ntf-open="settings"', 'إعدادات التنبيهات', N.BELL) : '' });
      window.scrollTo(0, 0);
    }
    // صفحة «التنبيهات والرسائل» مشتركة بين كل اللوحات (notify.js)
    function showInbox() {
      state.sequence++; state.tab = 'inbox'; state.dataset = state.output = null; financeUpdate.hidden = true;
      for (const link of shell.querySelectorAll('.side [data-super-tab]')) { link.classList.remove('on'); link.removeAttribute('aria-current'); }
      appPlace('inbox');
      content.innerHTML = N.page();
      window.scrollTo(0, 0);
    }
    async function load(tab = state.tab) {
      if (tab === 'inbox' && N) { showInbox(); return; }
      if (tab === 'more' && UI) { showMore(); return; }
      if (!can(tab)) return;
      if (tab !== state.tab && UI?.isApp()) window.scrollTo(0, 0);
      const version = ++state.sequence;
      const keepFinance = tab === 'finance' && state.tab === tab && state.dataset;
      state.tab = tab;
      for (const link of shell.querySelectorAll('[data-super-tab]')) {
        const selected = link.dataset.superTab === tab;
        link.classList.toggle('on', selected);
        if (selected) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      appPlace(tab);
      financeUpdate.hidden = !keepFinance;
      financeUpdate.textContent = keepFinance ? 'جاري تحديث بيانات المالية…' : '';
      if (!keepFinance) {
        state.output = null;
        state.dataset = null;
        content.innerHTML = title() + '<p class="super-note app-wait" role="status">جاري تحديث البيانات…</p>' + (UI ? UI.skeleton : '');
      }
      try {
        const dataset = await fetchData(tab);
        if (version !== state.sequence || !shell.isConnected) return;
        state.dataset = dataset;
        render();
        financeUpdate.hidden = true;
      } catch {
        if (version !== state.sequence || !shell.isConnected) return;
        if (keepFinance) {
          financeUpdate.textContent = 'تعذّر تحديث المالية. البيانات المعروضة من آخر تحميل ناجح.';
        } else {
          content.innerHTML = title() + empty('تعذّر تحميل القسم. اضغط تحديث للمحاولة مرة أخرى.');
        }
      }
    }

    function overview(data) {
      const { stats, period, attendance, settings, activity } = data;
      const totalAttendance = D.attendanceStats(attendance);
      const renewals = D.renewalStats(stats.history, period, now);
      const seatLimit = settings.offer_seats;
      const seatCount = seatLimit == null ? null : Math.max(0, seatLimit - stats.offerUsed);
      const fin = data.finance && D.financeStats(data.finance, data.subscriptionRows, period, openingMonthStart);
      const tiles = [
        ['مشترك نشط', num(stats.statuses.active + stats.statuses.soon), colors[1]],
        ['الحضور خلال الشهر', pct(D.ratio(totalAttendance.present, totalAttendance.total)), colors[2]],
        ['نسبة التجديد', pct(D.ratio(renewals.renewed, renewals.total)), colors[0]],
        ['ينتهي خلال 7 أيام', num(stats.statuses.soon), colors[3]],
        ['مقاعد العرض المتبقية', num(seatCount), colors[0]]
      ];
      // نفس حساب صفحة المالية: إيرادات التشغيل بتاريخ الاستلام (اشتراكات + زي + أخرى)
      const monthStat = data.model && data.model.byMonth.get(currentMonth);
      if (monthStat) tiles.splice(1, 0, ['إيرادات التشغيل هذا الشهر', money(monthStat.revenue / 100), colors[0]]);
      else if (fin) tiles.splice(1, 0, ['إيراد الشهر المحصّل', money(fin.collected), colors[0]]);
      const trend = D.monthSeries(currentMonth).filter(month => month >= openingMonth && now >= openingDay).map(month => [
        D.monthName(month), D.newPlayers(stats.history, D.periodFor(month, 'month', now)).length
      ]);
      const assigned = D.groupBy(stats.items.filter(item => item.player.status === 'active' || item.player.waiting), item => item.player.group_id);
      const distribution = [...assigned.entries()].map(([id, items]) => [groupName(data, id), items.length]);
      const dayData = D.groupBy(attendance, row => new Date(row.session.date + 'T00:00Z').getUTCDay());
      const days = dayNames.map((name, index) => {
        const value = D.attendanceStats(dayData.get(index) || []);
        return [name, D.ratio(value.present, value.total)];
      });
      const recent = activity ? activity.map(item => '<li><span>' + escape(actions[item.action] || item.action) + ' · ' +
        escape(entities[item.entity] || item.entity) + '</span><time datetime="' + escape(item.at) + '">' + fmt(item.at) + '</time></li>').join('') : '';
      const status = ['active', 'soon', 'upcoming', 'expired', 'none'].map((key, index) => [statuses[key][0], stats.statuses[key], colors[index]]);
      const revenue = fin ? subscriptionValueByStart(data.items) : '';
      return title(period.label) + kpis(tiles) + '<div class="grid grid-2">' +
        card('المشتركون الجدد حسب الشهر', chart(trend)) + card('توزيع اللاعبين النشطين على المجموعات', chart(distribution)) +
        card('حالة الاشتراكات', chart(status)) + card('الحضور حسب يوم الحصة', chart(days, true)) + revenue +
        card('آخر العمليات', recent ? '<ul class="super-activity">' + recent + '</ul>' :
          empty(activity ? 'لا توجد عمليات حديثة.' : 'تعذّر تحميل سجل العمليات.')) + '</div>';
    }

    function players(data) {
      const needle = normalize(state.search);
      const roster = state.filter === 'archived'
        ? data.players.filter(player => player.status === 'archived').map(player => ({ player, state: 'archived' }))
        : data.stats.items;
      const available = roster.filter(item => (!state.group || (item.player.group_id || 'unassigned') === state.group)
        && (!state.filter || item.state === state.filter) && (!needle || [item.player.full_name, item.player.member_no,
          data.parents.get(item.player.parent_id)?.full_name, data.parents.get(item.player.parent_id)?.username]
          .some(value => normalize(value).includes(needle))));
      available.sort((a, b) => a.player.full_name.localeCompare(b.player.full_name, 'ar'));
      const groups = [['', 'كل المجموعات'], ...data.groups.map(row => [row.id, row.name]), ['unassigned', 'بدون مجموعة']];
      const filters = [['', 'الحالات الحالية'], ...['active', 'soon', 'upcoming', 'expired', 'none', 'archived'].map(key => [key, statuses[key][0]])];
      const form = '<form class="super-tools" data-super-player-filter><label>بحث<input type="search" name="search" maxlength="80" value="' +
        escape(state.search) + '" placeholder="اسم اللاعب أو ولي الأمر"></label>' + labelSelect('المجموعة', 'group', groups, state.group) +
        labelSelect('الاشتراك', 'filter', filters, state.filter) + '<button class="btn btn-gold btn-sm">بحث</button></form>';
      return title(num(available.length) + ' مشترك') + form + pagination('players', available, rows => table(
        ['اللاعب', 'ولي الأمر', 'المجموعة', 'الاشتراك', 'الملف'],
        rows.map(({ player, state: subscriptionState }) => [
          escape(player.full_name), escape(person(data.parents.get(player.parent_id) || (player.guardian_name ? { full_name: player.guardian_name + ' (بدون حساب)' } : null))), escape(groupName(data, player.group_id)),
          badge(subscriptionState) + (player.waiting ? ' <span class="st st-off">' + (player.unnamed ? 'بانتظار تسجيل ولي الأمر' : 'بانتظار التفعيل') + '</span>' : ''),
          player.unnamed ? '—' : rowButton('player', player.id, 'عرض الملف')
        ])));
    }

    function subscriptions(data) {
      const { items, statuses: count, history, offerUsed } = data.stats;
      const renewal = D.renewalStats(history, D.periodFor(currentMonth, 'month', now), now);
      const seatLimit = data.settings.offer_seats;
      const seats = seatLimit == null ? null : Math.max(0, seatLimit - offerUsed);
      const rollup = kpis([
        ['نشط', num(count.active + count.soon), colors[1]], ['ينتهي خلال 7 أيام', num(count.soon), colors[3]],
        ['منتهي بدون اشتراك قادم', num(count.expired), colors[4]], ['نسبة التجديد للشهر', pct(D.ratio(renewal.renewed, renewal.total)), colors[2]],
        ['مقاعد العرض المتبقية', num(seats), colors[0]]
      ]);
      const list = items.filter(item => item.row).sort((a, b) => a.row.end_date.localeCompare(b.row.end_date));
      const timeline = pagination('subscriptions', list, rows => table(['تاريخ الانتهاء', 'اللاعب', 'الباقة', 'الحالة', 'اشتراك قادم'],
        rows.map(item => [fmt(item.row.end_date), escape(item.player.full_name), plan(item.row.plan),
          badge(item.state), item.upcoming && item.upcoming.id !== item.row.id ? fmt(item.upcoming.start_date) : '—'])));
      const usage = seatLimit == null ? empty('حد مقاعد العرض غير متوفر.') :
        chart([['المقاعد المستخدمة', D.ratio(offerUsed, seatLimit), colors[0]]], true) +
        '<p class="super-note">' + num(offerUsed) + ' لاعبًا استفادوا من العرض · الحد ' + num(seatLimit) + '</p>';
      return title() + rollup + '<div class="grid grid-2">' + card('تقويم الانتهاءات', timeline) + card('عرض التأسيس', usage) + '</div>';
    }

    function periodForm(withReportKind) {
      const kinds = Object.entries(reportTypes).filter(([key]) => key !== 'finance' || can('finance'));
      return '<form class="super-tools" data-super-period>' +
        (withReportKind ? labelSelect('التقرير', 'kind', kinds, state.reportKind) : '') +
        labelSelect('الفترة', 'mode', [['month', 'شهر'], ['quarter', 'ربع سنة'], ['year', 'سنة'], ...(withReportKind ? [] : [['all', 'كل الشهور']])], withReportKind && periodSelection.mode === 'all' ? 'month' : periodSelection.mode) +
        '<label>الشهر<input type="month" name="month" value="' + escape(periodSelection.month) + '" max="' + currentMonth + '" required></label>' +
        '<button class="btn btn-gold btn-sm">عرض</button></form>';
    }
    function ledger(data, finance) {
      const rows = finance.within.slice().sort((a, b) => b.paid_at.localeCompare(a.paid_at)).map(payment => {
        const sub = data.subscriptionIndex.get(payment.subscription_id);
        const actor = data.actors.get(payment.recorded_by);
        return [fmt(payment.paid_at), person(data.playerIndex.get(sub?.player_id)), plan(sub?.plan),
          D.number(payment.amount), payment.salla_order_no || '—', actor?.full_name || actor?.username || '—'];
      });
      return { columns: ['تاريخ الدفع', 'اللاعب', 'الباقة', 'المبلغ (ريال)', 'طلب سلة', 'سجّله'], rows, title: 'سجل المدفوعات', moneyColumn: 3 };
    }
    function exportButtons(pdf = true) {
      return '<div class="super-tools"><button class="btn btn-ghost btn-sm" type="button" data-super-export="xlsx">تنزيل Excel</button>' +
        (pdf ? '<button class="btn btn-ghost btn-sm" type="button" data-super-export="pdf">طباعة أو حفظ PDF</button>' : '') + '</div>';
    }
    function outputTable(output, key) {
      return pagination(key, output.rows, rows => {
        const formatted = rows.map(row => row.map((cell, index) => escape(index === output.moneyColumn ? money(cell) : cell ?? '—')));
        return table(output.columns, formatted, key === 'finance' ? output.title : '');
      });
    }

    const methodNames = { salla: 'سلة', cash: 'نقدًا', card: 'بطاقة', transfer: 'تحويل' };
    const monthsNames = { 1: 'شهر', 2: 'شهران', 3: 'ثلاثة أشهر', 6: 'ستة أشهر', 12: 'سنة' };
    const finStates = { unregistered: ['مدفوع ولم يسجّل وليّ الأمر', 'warn'], waiting: ['بانتظار التفعيل أو المجموعة', 'info'], upcoming: ['لم يبدأ بعد', 'info'], live: ['ساري', 'ok'], ended: ['منتهٍ', 'off'] };
    const incomeKinds = { funding: 'تمويل ودعم', subscription: 'اشتراك (قبل المنصة)', other: 'إيراد آخر' };
    const F = window.AZM_FINANCE;
    const sar = value => money(value / 100);
    function finState(item) {
      if (item.order?.status === 'available') return 'unregistered';
      if (!item.subscription_id) return 'waiting';
      if (item.start_date > now) return 'upcoming';
      return item.end_date >= now ? 'live' : 'ended';
    }
    function subscriptionValueByStart(items) {
      const heading = 'قيمة الاشتراكات حسب شهر البداية';
      if (!items) return card(heading, empty('تعذّر تحميل قيمة الاشتراكات.'));
      const byMonth = new Map();
      for (const item of items) {
        if (!item.payment || item.amount == null || !item.start_date || item.start_date < openingDay ||
            D.today(new Date(item.payment.paid_at)) > now) continue;
        const month = item.start_date.slice(0, 7);
        byMonth.set(month, (byMonth.get(month) || 0) + (Number(item.amount) || 0));
      }
      const rows = [...byMonth.keys()].sort().slice(-6).map(month => [D.monthName(month), byMonth.get(month)]);
      return card(heading, rows.length ? chart(rows, false, true) : empty('لا توجد اشتراكات مدفوعة للعرض.'));
    }
    // المالية: 4 أقسام واضحة. «الإيرادات» التفصيلية تُفتح من داخل «الحركات»
    const finViews = [['statement', 'الرئيسية'], ['moves', 'الحركات'], ['fixed', 'المصروفات الثابتة'], ['custody', 'العُهدة']];
    function financeNav(period) {
      const active = state.financeView === 'revenue' ? 'moves' : state.financeView;
      return '<div class="fin-top">' + title() + '<div class="fin-top-tools">' + monthSwitch() +
        '<button class="btn btn-gold btn-sm fin-report-btn" type="button" data-super-fin-report><span aria-hidden="true">⬇</span> <span><span class="app-long">التقرير المالي </span>PDF</span></button></div></div>' +
        '<nav class="parent-tabs finance-tabs" aria-label="أقسام المالية">' +
        finViews.map(([key, label]) =>
          '<button type="button" data-super-fin-view="' + key + '" aria-pressed="' + (active === key) + '"' +
          (active === key ? ' class="on"' : '') + '>' + label.replace('المصروفات ', '<span class="app-long">المصروفات </span>') + '</button>').join('') + '</nav>' +
        '<p class="fin-period-label">' + escape(period.label) + (period.all ? '' : periodSelection.month === currentMonth ? ' · الشهر الحالي حتى اليوم' : '') + '</p>';
    }
    // اختيار الشهر بأسهم + قائمة (بدل الشرائح ونموذج الفترة)
    function monthSwitch() {
      const months = F.monthsBetween(F.START_MONTH, currentMonth);
      const isAll = periodSelection.mode === 'all';
      const at = months.indexOf(periodSelection.month);
      const older = !isAll && at > 0 ? months[at - 1] : '';
      const newer = !isAll && at >= 0 && at < months.length - 1 ? months[at + 1] : '';
      const arrow = (value, label, glyph) => '<button type="button" class="fin-arrow" data-super-fin-month="' + value + '" aria-label="' + label + '"' +
        (value ? '' : ' disabled') + '><span aria-hidden="true">' + glyph + '</span></button>';
      return '<div class="fin-switch" role="group" aria-label="اختيار الشهر">' + arrow(older, 'الشهر السابق', '›') +
        '<label><span class="sr-only">الشهر</span><select data-super-fin-pick>' +
        months.slice().reverse().map(month => '<option value="' + month + '"' + (!isAll && periodSelection.month === month ? ' selected' : '') + '>' + escape(D.monthName(month)) + '</option>').join('') +
        '<option value="all"' + (isAll ? ' selected' : '') + '>كل الشهور منذ التأسيس</option></select></label>' + arrow(newer, 'الشهر التالي', '‹') + '</div>';
    }
    function periodMonths(period) {
      return F.monthsBetween(period.start.slice(0, 7), period.through.slice(0, 7)).filter(month => month >= F.START_MONTH);
    }
    function previousMonths(list) {
      const prior = list.map(month => F.monthAt(month, -list.length)).filter(month => month >= F.START_MONTH);
      return prior.length === list.length ? prior : [];
    }
    const signed = (value, className = '') => { const v = Object.is(value, -0) || Math.abs(value) < 0.005 ? 0 : value; return '<bdi class="' + (v < 0 ? 'fin-neg ' : '') + className + '">' + escape(sar(v)) + '</bdi>'; };
    function missingNote(model) {
      return model.missing.length ? '<p class="super-note fin-warn" role="status">بعض الأقسام (' + escape(model.missing.join('، ')) +
        ') ستظهر بعد تحديث قاعدة البيانات.</p>' : '';
    }

    // مبلغ بلا عملة بأرقام متراصفة: 3,645 أو −1,588 (العملة مذكورة مرة واحدة في رأس الجدول)
    const amountFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
    function amount(cents, { zero = '—', sign = true } = {}) {
      const value = Math.round(Number(cents) || 0) / 100;
      if (!value) return '<bdi class="amt amt-zero">' + zero + '</bdi>';
      const abs = Math.abs(value);
      const text = Number.isInteger(abs) ? amountFmt.format(abs) : abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return '<bdi class="amt' + (value < 0 ? ' amt-neg' : '') + '" dir="ltr">' + (value < 0 && sign ? '−' : '') + text + '</bdi>';
    }
    // شارة التغيّر: الأخضر دائمًا «تحسّن» (زيادة إيراد أو نقص مصروف)، والأحمر «تراجع»
    function changeBadge(value, before, isExpense) {
      if (before == null || value == null) return '';
      if (!before && !value) return '';
      if (!before) return '<span class="chg chg-new">جديد</span>';
      const pct = Math.round((value - before) / Math.abs(before) * 100);
      if (!pct) return '<span class="chg chg-flat">ثابت</span>';
      const good = isExpense ? pct < 0 : pct > 0;
      return '<span class="chg ' + (good ? 'chg-good' : 'chg-bad') + '" title="' + (good ? 'تحسّن' : 'تراجع') + '"><b aria-hidden="true">' + (pct > 0 ? '▲' : '▼') + '</b><bdi dir="ltr">' + num(Math.abs(pct)) + '%</bdi></span>';
    }
    function statementTable(lines, prev, label, prevLabel, cur) {
      const cols = prev ? 4 : 2;
      const expenseTotal = cur.expenses || 0;
      const rows = lines.map(([name, value, before, kind]) => {
        if (kind === 'head') {
          const tone = name.includes('الإيرادات') ? 'in' : name.includes('الصندوق') ? 'cash' : 'out';
          return '<tr class="stmt-section stmt-' + tone + '"><th scope="rowgroup" colspan="' + cols + '"><span>' + name + '</span></th></tr>';
        }
        const isExpense = kind.includes('expense');
        const classes = ['stmt-row', ...kind.split(' ').filter(Boolean).map(k => 'stmt-' + k)];
        let title = escape(name);
        if (kind === 'expense' && expenseTotal && value) {
          const share = Math.max(1, Math.round(value / expenseTotal * 100));
          title += '<span class="stmt-share"><i style="--w:' + share + '%"></i><small><bdi dir="ltr">' + share + '%</bdi> من المصروفات</small></span>';
        }
        if (kind.includes('net')) {
          title += value < 0 ? ' <span class="st st-bad">عجز</span>' : value > 0 ? ' <span class="st st-ok">فائض</span>' : '';
        }
        const showSign = !isExpense;
        return '<tr class="' + classes.join(' ') + '"><th scope="row">' + title + '</th><td>' + amount(value, { sign: showSign }) + '</td>' +
          (prev ? '<td class="stmt-prev">' + amount(before, { sign: showSign }) + '</td><td class="stmt-chg">' + (kind.includes('muted') || kind.includes('nobadge') ? '' : changeBadge(value, before, isExpense)) + '</td>' : '') + '</tr>';
      }).join('');
      return '<div class="stmt-wrap' + (prev ? ' has-prev' : '') + '" role="region" aria-label="قائمة الدخل" tabindex="0"><table class="stmt"><thead><tr><th scope="col">البند</th>' +
        '<th scope="col">' + escape(label) + '<small>ريال سعودي</small></th>' +
        (prev ? '<th scope="col" class="stmt-prev">' + escape(prevLabel) + '<small>للمقارنة</small></th><th scope="col" class="stmt-chg">التغيّر</th>' : '') +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    }

    /* ---------- مكوّنات المالية المشتركة ---------- */
    const catColors = { equipment: '#5aa0ff', uniforms: '#d5a63e', communications: '#a48cff', meetings: '#2fd37a',
      compensation: '#ff8a73', marketing: '#ff6fb1', rent: '#f2c14e', other: '#9aa4ae' };
    const catColor = key => catColors[key] || catColors.other;
    const dayFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const weekdayFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', timeZone: 'UTC' });
    const dayCell = day => '<span class="fday"><b>' + escape(dayFormat.format(new Date(day + 'T00:00Z'))) + '</b><small>' +
      escape(weekdayFormat.format(new Date(day + 'T00:00Z'))) + '</small></span>';
    // بطاقات ملخص: قيمة بالهللات (cents) أو نص جاهز
    function finCards(items, layout = '') {
      return '<div class="fcards ' + layout + '">' + items.filter(Boolean).map(item =>
        '<article class="fcard tone-' + (item.tone || 'gold') + (item.hero ? ' hero' : '') + '">' +
        '<span class="fcard-label">' + escape(item.label) + '</span>' +
        '<strong>' + (item.text != null ? '<bdi class="amt">' + escape(item.text) + '</bdi>' : amount(item.value, { zero: '0' })) +
        (item.text == null && item.unit !== false ? '<em>ر.س.</em>' : '') + '</strong>' +
        (item.sub || item.badge ? '<small>' + (item.badge || '') + (item.sub ? '<span>' + escape(item.sub) + '</span>' : '') + '</small>' : '') +
        '</article>').join('') + '</div>';
    }
    function catChip(key) {
      return '<span class="fchip" style="--cc:' + catColor(key) + '">' + escape(F.categoryName(key)) + '</span>';
    }

    /* ---------- الرئيسية: ثلاثة أسئلة (كم دخل؟ كم صرفنا؟ كم تبقّى؟) ---------- */
    const riyals = cents => '<b class="fin-money"><bdi dir="ltr">' + (cents < 0 ? '−' : '') + amountFmt.format(Math.abs(Math.round(cents / 100))) + '</bdi> ر.س.</b>';
    // جملة تلخيص تُكتب تلقائيًا من الأرقام
    function finStory(cur, prev, label, prevLabel) {
      let text = 'في ' + escape(label) + ' دخل الأكاديمية ' + riyals(cur.revenue) + '، وصُرف من مصروفات الفترة ' + riyals(cur.expenses) + '، ';
      text += cur.net >= 0 ? 'فتبقّى ' + riyals(cur.net) + ' ربحًا صافيًا' : 'فكان هناك عجز ' + riyals(-cur.net);
      if (cur.revenue && cur.net > 0) text += ' بهامش ربح <b><bdi dir="ltr">' + Math.round(cur.net / cur.revenue * 100) + '%</bdi></b>';
      text += '.';
      if (prev && prev.net !== cur.net) {
        text += ' وهذا ' + (cur.net > prev.net ? 'أفضل' : 'أقل') + ' من ' + escape(prevLabel) + ' بفارق ' + riyals(Math.abs(cur.net - prev.net)) + '.';
      }
      if (cur.due) text += ' وما زالت هناك فواتير تخص الفترة بقيمة ' + riyals(cur.due) + ' لم تُدفع بعد، وبعد دفعها يصبح الصافي ' + riyals(cur.expected) + '.';
      return text;
    }
    function heroStat(label, value, tone, sub, badge) {
      return '<article class="fhero-stat tone-' + tone + '"><span class="fhero-label">' + label + '</span><strong>' + amount(value, { zero: '0' }) + '<em>ر.س.</em></strong>' +
        (sub || badge ? '<small>' + (badge || '') + (sub ? '<span>' + escape(sub) + '</span>' : '') + '</small>' : '') + '</article>';
    }
    // «يحتاج انتباهك»: يظهر فقط ما يحتاج تصرّفًا، مع زر التصرف في نفس السطر
    function attentionCard(model, list) {
      const last = list[list.length - 1];
      const rows = [];
      for (const row of (model.unpaid || []).filter(item => item.report_month.slice(0, 7) <= last).sort((a, b) => a.report_month.localeCompare(b.report_month))) {
        rows.push('<li><span class="att-dot due" aria-hidden="true"></span><span class="att-text"><b>' + escape(row.description) + '</b><small>فاتورة لم تُدفع · تخص ' +
          escape(D.monthName(row.report_month.slice(0, 7))) + '</small></span><span class="att-amt">' + amount(F.cents(row.amount)) + '</span>' +
          '<button class="btn btn-gold btn-sm" type="button" data-super-fin-pay="' + escape(row.id) + '">تم الدفع</button></li>');
      }
      const pending = [...model.custody.values()].reduce((t, box) => t + box.pending, 0);
      if (pending) rows.push('<li><span class="att-dot info" aria-hidden="true"></span><span class="att-text"><b>' + num(pending) + ' حركة عُهدة بانتظار تأكيدك</b><small>استلام أو تسليم سجّله المدرب</small></span>' +
        '<span></span><button class="btn btn-ghost btn-sm" type="button" data-super-fin-view="custody">مراجعة</button></li>');
      if (model.review.length) rows.push('<li><span class="att-dot soft" aria-hidden="true"></span><span class="att-text"><b>' + num(model.review.length) + ' اشتراك مدفوع ولم يسجّل وليّ الأمر بعد</b><small>المبلغ محسوب في الإيرادات، والدعم يتابع التسجيل</small></span>' +
        '<span></span><button class="btn btn-ghost btn-sm" type="button" data-super-fin-view="moves">عرض</button></li>');
      if (!rows.length) return '<section class="card fin-attn ok"><p><span aria-hidden="true">✓</span> كل شيء مرتّب: لا فواتير متأخرة ولا حركات بانتظار مراجعتك.</p></section>';
      return '<section class="card fin-attn"><h3>يحتاج انتباهك <span class="att-count">' + num(rows.length) + '</span></h3><ul>' + rows.join('') + '</ul></section>';
    }
    // أين ذهب المال؟ شريط واحد: ثابت + متغيّر + ربح (أو عجز)
    function moneyFlow(cur) {
      if (!cur.revenue && !cur.expenses) return empty('لا توجد حركات في الفترة.');
      const fixed = cur.fixedExpenses || 0, other = cur.expenses - fixed;
      const parts = [
        [fixed ? 'مصروفات ثابتة' : '', fixed, '#f2c14e'],
        [fixed ? 'مصروفات متغيّرة' : 'المصروفات', other, '#ff8a73'],
        [cur.net >= 0 ? 'صافي الربح' : 'العجز', Math.abs(cur.net), cur.net >= 0 ? '#2fd37a' : '#e0644f']
      ].filter(part => part[0] && part[1] > 0);
      const base = parts.reduce((t, part) => t + part[1], 0) || 1;
      const per100 = value => Math.round(value / Math.max(cur.revenue, 1) * 100);
      const note = cur.revenue && cur.net >= 0
        ? 'من كل 100 ريال دخلت: ' + (fixed ? '<b>' + per100(fixed) + '</b> للمصروفات الثابتة، و<b>' + per100(other) + '</b> للمتغيّرة' : '<b>' + per100(cur.expenses) + '</b> للمصروفات') + '، وبقي <b>' + per100(cur.net) + '</b> ربحًا.'
        : cur.revenue ? 'المصروفات أكبر من الإيرادات بـ ' + riyals(-cur.net) + '.' : 'لا توجد إيرادات في الفترة بعد.';
      return '<div class="csplit fin-flow" role="img" aria-label="توزيع الإيرادات">' + parts.map(([label, value, color]) => '<i style="--cc:' + color + ';flex:' + value + '" title="' + label + '"></i>').join('') + '</div>' +
        '<ul class="clegend">' + parts.map(([label, value, color]) => '<li style="--cc:' + color + '"><span><i></i>' + label + '</span><b>' + amount(value) +
          '</b><small><bdi dir="ltr">' + Math.round(value / base * 100) + '%</bdi></small></li>').join('') + '</ul><p class="fin-flow-note">' + note + '</p>';
    }
    // مؤشرات المحاسب: نقطة التعادل + صافي الربح عبر الشهور
    function indicators(model, list, cur) {
      const p = F.profit(model, list);
      const last = list[list.length - 1];
      const fixed = F.fixedFor(model, last);
      let breakEven = '';
      if (p && p.avgSub) {
        const useFixed = fixed.total > 0;
        const need = useFixed ? Math.ceil(fixed.total / p.avgSub) : p.breakEven;
        const covered = p.subs >= need;
        breakEven = '<div class="beven' + (covered ? ' ok' : '') + '"><div class="beven-head"><span>نقطة التعادل: ' + (useFixed ? 'اشتراكات تغطّي المصروفات الثابتة' : 'اشتراكات تغطّي تكاليف الفترة') +
          '</span><b>' + num(need) + ' اشتراك</b></div><span class="beven-track"><i style="--w:' + Math.min(100, need ? p.subs / need * 100 : 100).toFixed(1) + '%"></i></span><p>' + (covered
            ? 'لديك <b>' + num(p.subs) + '</b> اشتراكًا في الفترة، فالتكاليف مغطّاة، وكل اشتراك فوق <b>' + num(need) + '</b> ربح.'
            : 'لديك <b>' + num(p.subs) + '</b> اشتراكًا، وتحتاج <b>' + num(need - p.subs) + '</b> اشتراكًا إضافيًا بمتوسط <bdi>' + amountFmt.format(Math.round(p.avgSub / 100)) + '</bdi> ر.س.') + '</p></div>';
      }
      const trendData = model.months.map(month => [month, model.byMonth.get(month)]).filter(([, value]) => value);
      let trend = '';
      if (trendData.length > 1) {
        const peak = Math.max(1, ...trendData.map(([, value]) => Math.abs(value.net)));
        const hasNeg = trendData.some(([, value]) => value.net < 0);
        trend = '<div class="ptrend-wrap"><span class="ptrend-title">صافي الربح شهريًا</span><div class="ptrend' + (hasNeg ? ' has-neg' : '') + '" role="img" aria-label="صافي الربح لكل شهر">' + trendData.map(([month, value]) => {
          const h = Math.max(4, Math.abs(value.net) / peak * 100).toFixed(1), neg = value.net < 0;
          return '<div class="ptrend-col' + (list.includes(month) ? ' on' : '') + (neg ? ' neg' : '') + '"><span class="ptrend-val">' + amount(value.net) + '</span>' +
            '<span class="ptrend-bar"><span class="up">' + (neg ? '' : '<i style="--h:' + h + '%"></i>') + '</span>' + (hasNeg ? '<span class="dn">' + (neg ? '<i style="--h:' + h + '%"></i>' : '') + '</span>' : '') +
            '</span><span class="ptrend-m">' + escape(D.monthName(month)) + '</span></div>';
        }).join('') + '</div></div>';
      }
      if (!breakEven && !trend) return '';
      return card('مؤشرات', '<div class="profit-foot">' + breakEven + trend + '</div>');
    }

    function sourceSplit(cur) {
      const parts = [['اشتراكات', cur.subscriptions, '#2fd37a'], ['مبيعات الزي', cur.uniforms, '#d5a63e'], ['إيرادات أخرى', cur.other, '#a48cff'], ['التمويل والدعم', cur.funding, '#6fb0ff']].filter(part => part[1]);
      const total = parts.reduce((t, part) => t + part[1], 0);
      if (!total) return empty('لا توجد أموال واردة في الفترة.');
      return '<div class="csplit" role="img" aria-label="مصادر الأموال">' + parts.map(([label, value, color]) => '<i style="--cc:' + color + ';flex:' + value + '" title="' + label + '"></i>').join('') + '</div>' +
        '<ul class="clegend">' + parts.map(([label, value, color]) => '<li style="--cc:' + color + '"><span><i></i>' + label + '</span><b>' + amount(value) +
          '</b><small><bdi dir="ltr">' + Math.round(value / total * 100) + '%</bdi></small></li>').join('') + '</ul>';
    }
    // توزيع المصروفات على الفئات: شريط واحد مقسّم + مفتاح
    function categorySplit(paid) {
      const total = paid.reduce((t, entry) => t + entry.amount, 0);
      if (!total) return empty('لا توجد مصروفات مدفوعة في الفترة.');
      const byCat = [...paid.reduce((map, entry) => map.set(entry.category, (map.get(entry.category) || 0) + entry.amount), new Map())].sort((a, b) => b[1] - a[1]);
      return '<div class="csplit" role="img" aria-label="توزيع المصروفات على الفئات">' + byCat.map(([key, value]) =>
        '<i style="--cc:' + catColor(key) + ';flex:' + value + '" title="' + escape(F.categoryName(key)) + '"></i>').join('') + '</div>' +
        '<ul class="clegend">' + byCat.map(([key, value]) => '<li style="--cc:' + catColor(key) + '"><span><i></i>' + escape(F.categoryName(key)) + '</span><b>' + amount(value) +
          '</b><small><bdi dir="ltr">' + Math.round(value / total * 100) + '%</bdi></small></li>').join('') + '</ul>';
    }
    const periodTitle = list => list.length === 1 ? D.monthName(list[0]) : D.monthName(list[0]) + ' – ' + D.monthName(list[list.length - 1]);

    /* ---------- الرئيسية ---------- */
    function financeStatement(data) {
      const model = data.model, period = data.period;
      const list = periodMonths(period);
      const cur = F.combine(model, list);
      const header = financeNav(period) + missingNote(model);
      if (!cur) { state.output = null; return header + card('الرئيسية', empty('لا توجد حركات مالية قبل نوفمبر 2026 (شهر التأسيس).')); }
      const prevList = previousMonths(list), prev = prevList.length ? F.combine(model, prevList) : null;
      const label = period.label + (cur.partial ? ' (حتى اليوم)' : '');
      const prevLabel = prev ? periodTitle(prevList) : '';
      const margin = cur.revenue ? Math.round(cur.net / cur.revenue * 100) : null;
      const hero = '<section class="fhero">' +
        heroStat('كم دخل؟', cur.revenue, 'in', num(cur.subscriptionCount) + ' اشتراك' + (cur.freeCount ? ' + ' + num(cur.freeCount) + ' مجاني' : '') + ' · ' + num(cur.uniformCount) + ' قطعة زي', prev ? changeBadge(cur.revenue, prev.revenue, false) : '') +
        heroStat('كم صرفنا؟', cur.expenses, 'out', num(cur.expenseCount) + ' بند' + (cur.due ? ' · وفواتير لم تُدفع ' + amountFmt.format(cur.due / 100) : ''), prev ? changeBadge(cur.expenses, prev.expenses, true) : '') +
        heroStat('كم تبقّى؟', cur.net, cur.net >= 0 ? 'net' : 'loss', cur.net < 0 ? 'عجز في هذه الفترة' : margin == null ? 'صافي الربح' : 'صافي الربح · هامش ' + margin + '%', prev ? changeBadge(cur.net, prev.net, false) : '') +
        '</section>' +
        '<div class="fin-story"><p>' + finStory(cur, prev, label, prevLabel) + '</p><div class="fin-cash"><span>في الصندوق بنهاية الفترة</span>' + amount(cur.closing, { zero: '0' }) + '<em>ر.س.</em>' +
        (cur.funding ? '<small>يشمل تمويلًا ودعمًا بـ ' + amountFmt.format(cur.funding / 100) + ' ر.س. (لا يُحسب ربحًا)</small>' : '') + '</div></div>';

      const categoriesUsed = [...new Set([...cur.expenseByCategory.keys(), ...(prev ? prev.expenseByCategory.keys() : [])])]
        .sort((a, b) => (cur.expenseByCategory.get(b) || 0) - (cur.expenseByCategory.get(a) || 0));
      const line = (name, key, kind = '') => [name, cur[key], prev ? prev[key] : null, kind];
      const lines = [
        ['الإيرادات', null, null, 'head'],
        line('اشتراكات', 'subscriptions'), line('مبيعات الزي', 'uniforms'), line('إيرادات أخرى', 'other'),
        line('إجمالي الإيرادات', 'revenue', 'total'),
        ['المصروفات (تخص الفترة)', null, null, 'head'],
        ...categoriesUsed.map(key => [F.categoryName(key), cur.expenseByCategory.get(key) || 0, prev ? prev.expenseByCategory.get(key) || 0 : null, 'expense']),
        line('إجمالي المصروفات المدفوعة', 'expenses', 'total expense'),
        line('صافي الربح', 'net', 'total strong net'),
        line('فواتير تخص الفترة لم تُدفع بعد', 'due', 'muted expense'),
        line('الصافي المتوقع بعد دفعها', 'expected', 'total net nobadge'),
        ['الصندوق', null, null, 'head'],
        line('رصيد أول الفترة', 'opening', 'muted nobadge'),
        line('الإيرادات المحصّلة', 'revenue', 'nobadge'),
        line('التمويل والدعم', 'funding', 'nobadge'),
        line('المدفوعات الفعلية (بتاريخ الدفع)', 'cashOut', 'expense nobadge'),
        line('رصيد آخر الفترة', 'closing', 'total strong gold')
      ];
      const statement = statementTable(lines, prev, label, prevLabel, cur);
      state.output = {
        title: 'الملخص المالي · ' + period.label, moneyColumn: undefined,
        columns: ['البند', label, ...(prev ? ['الفترة السابقة'] : [])],
        rows: lines.filter(item => item[3] !== 'head').map(([name, value, before, kind]) => {
          const sign = kind.includes('expense') ? -1 : 1;
          return [name, value == null ? '' : sign * value / 100, ...(prev ? [before == null ? '' : sign * before / 100] : [])];
        })
      };
      const canClose = model.missing.indexOf('إقفال الشهر') < 0;
      const monthRows = model.months.slice().reverse().map(month => {
        const s = model.byMonth.get(month), closed = model.closures.get(month);
        const action = !canClose ? '—' : closed
          ? '<span class="st st-ok">مُقفل</span> <button class="btn btn-ghost btn-sm" type="button" data-super-fin-reopen="' + month + '">إعادة فتح</button>'
          : month < currentMonth ? '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-close="' + month + '">إقفال الشهر</button>' : '<span class="st st-info">جارٍ</span>';
        return '<tr><th scope="row">' + escape(s.label) + '</th><td class="fnum">' + amount(s.revenue) + '</td><td class="fnum">' + amount(s.expenses) + '</td><td class="fnum fstrong">' + amount(s.net) +
          '</td><td class="fnum">' + amount(s.due) + '</td><td class="fnum">' + amount(s.closing) + '</td><td>' + action + '</td></tr>';
      }).join('');
      const monthsTable = '<div class="ftable-wrap fin-months" role="region" aria-label="تطوّر الشهور" tabindex="0"><table class="ftable"><thead><tr><th scope="col">الشهر</th><th scope="col" class="fnum">الإيرادات</th>' +
        '<th scope="col" class="fnum">المصروفات</th><th scope="col" class="fnum">صافي الربح</th><th scope="col" class="fnum">لم يُدفع</th><th scope="col" class="fnum">رصيد الصندوق</th><th scope="col">الحالة</th></tr></thead><tbody>' +
        monthRows + '</tbody></table></div><p class="super-note">الشهر المُقفل لا تُعدَّل حركاته حتى يُعاد فتحه.</p>';
      const paidInPeriod = model.entries.filter(entry => entry.type === 'expense' && list.includes(entry.month));
      return header + hero + attentionCard(model, list) +
        '<div class="grid grid-2 super-section">' + card('أين ذهب المال؟', moneyFlow(cur)) + card('المصروفات حسب الفئة', categorySplit(paidInPeriod)) + '</div>' +
        '<div class="super-section">' + indicators(model, list, cur) + '</div>' +
        '<details class="card fin-more"><summary>قائمة الدخل التفصيلية <small>للمحاسب: كل بند مع المقارنة بالفترة السابقة</small></summary>' + exportButtons() + statement +
        '<p class="super-note">الإيراد يُحسب بتاريخ استلامه. المصروف يُحسب في أرباح الشهر الذي يخصّه حتى لو دُفع لاحقًا، ويخرج من الصندوق بتاريخ دفعه الفعلي. التمويل يدخل الصندوق ولا يُحسب ربحًا. ما قبل 1 نوفمبر 2026 محسوب في نوفمبر.</p></details>' +
        '<details class="card fin-more"><summary>تطوّر الشهور وإقفال الشهر</summary>' + monthsTable + '</details>';
    }

    /* ---------- الحركات: كل الداخل والخارج في قائمة واحدة ---------- */
    const moveKinds = { in: 'الإيرادات', out: 'المصروفات', fund: 'التمويل', due: 'لم يُدفع' };
    const moveTags = { in: 'دخل', out: 'مصروف', fund: 'تمويل', due: 'لم يُدفع' };
    function financeMoves(data) {
      const model = data.model, period = data.period, list = periodMonths(period), set = new Set(list);
      const header = financeNav(period) + missingNote(model);
      const shortDay = day => dayFormat.format(new Date(day + 'T00:00Z'));
      const describe = entry => {
        if (entry.type === 'subscription') return [entry.who, (entry.source === 'manual' ? 'اشتراك قبل المنصة' : entry.free ? 'اشتراك مجاني' : 'اشتراك ' + (entry.kind === 'renewal' ? 'تجديد' : entry.kind === 'direct' ? 'جديد · أضافه الكابتن' : 'جديد')) +
          (entry.ref && entry.source !== 'manual' ? ' · طلب ' + entry.ref : '') + (!entry.free && methodNames[entry.method] ? ' · ' + methodNames[entry.method] : '')];
        if (entry.type === 'uniform') return [entry.who, 'زي مقاس ' + entry.kind + (entry.ref ? ' · طلب ' + entry.ref : ' · بيع مباشر')];
        if (entry.type === 'expense') return [entry.ref, F.categoryName(entry.category) + (entry.fixed ? ' · بند ثابت' : '') + (entry.source === 'custody' ? ' · من العُهدة' : '') +
          (entry.cashMonth !== entry.month ? ' · يخص ' + D.monthName(entry.month) + ' ودُفع ' + shortDay(entry.day) : '')];
        return [entry.ref, (entry.type === 'funding' ? 'تمويل ودعم' : 'إيراد آخر') + (entry.who && entry.who !== '—' ? ' · ' + entry.who : '')];
      };
      const all = [
        ...model.entries.filter(entry => set.has(entry.month)).map(entry => {
          const [title, sub] = describe(entry);
          return { kind: entry.type === 'expense' ? 'out' : entry.type === 'funding' ? 'fund' : 'in', day: entry.day, amount: entry.type === 'expense' ? -entry.amount : entry.amount, title, sub, id: '' };
        }),
        ...(model.unpaid || []).filter(row => set.has(F.monthOf(row.report_month))).map(row => ({
          kind: 'due', day: row.report_month, amount: -F.cents(row.amount), title: row.description,
          sub: F.categoryName(row.category) + (row.recurring_id ? ' · بند ثابت' : '') + ' · يخص ' + D.monthName(row.report_month.slice(0, 7)), id: row.id
        }))
      ].sort((a, b) => b.day.localeCompare(a.day));
      const f = state.mv, needle = normalize(f.q);
      const rows = all.filter(row => (!f.kind || row.kind === f.kind) && (!needle || normalize(row.title + ' ' + row.sub).includes(needle)));
      const count = kind => all.filter(row => row.kind === kind).length;
      const sumOf = kind => all.filter(row => row.kind === kind).reduce((t, row) => t + row.amount, 0);
      state.output = {
        title: 'حركات المالية · ' + period.label, moneyColumn: undefined,
        columns: ['التاريخ', 'البيان', 'التفاصيل', 'النوع', 'المبلغ (ريال)'],
        rows: rows.map(row => [row.day, row.title, row.sub, moveTags[row.kind], row.amount / 100])
      };
      const chips = '<div class="fin-chips" role="group" aria-label="تصفية الحركات">' +
        [['', 'الكل', all.length], ...Object.entries(moveKinds).map(([key, label]) => [key, label, count(key)]).filter(([, , n]) => n)].map(([key, label, n]) =>
          '<button type="button" data-super-mv-kind="' + key + '" class="mv-' + (key || 'all') + (f.kind === key ? ' on' : '') + '" aria-pressed="' + (f.kind === key) + '">' + label + ' <small>' + num(n) + '</small></button>').join('') + '</div>';
      const tools = '<form class="ftools" data-super-mv-filter><label class="fsearch"><span class="sr-only">بحث في الحركات</span><input type="search" name="q" maxlength="80" value="' +
        escape(f.q) + '" placeholder="ابحث بالاسم أو البيان أو رقم الطلب…"></label><button class="btn btn-gold btn-sm">بحث</button></form>';
      const actions = '<div class="fin-actions"><button class="btn btn-gold btn-sm" type="button" data-super-fin-add>+ إضافة مصروف</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-income>+ تسجيل إيراد أو تمويل</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-view="revenue">تفاصيل اشتراكات المنصة</button></div>';
      const totals = '<div class="mv-totals"><span class="mv-in">دخل ' + amount(sumOf('in')) + '</span><span class="mv-out">صرف ' + amount(-sumOf('out')) + '</span>' +
        (sumOf('fund') ? '<span class="mv-fund">تمويل ' + amount(sumOf('fund')) + '</span>' : '') + (sumOf('due') ? '<span class="mv-due">لم يُدفع ' + amount(-sumOf('due')) + '</span>' : '') + '</div>';
      const tableOf = slice => '<div class="ftable-wrap" role="region" aria-label="الحركات" tabindex="0"><table class="ftable mv-table"><thead><tr><th scope="col">التاريخ</th><th scope="col">البيان</th><th scope="col">النوع</th>' +
        '<th scope="col" class="fnum">المبلغ <small>ر.س.</small></th></tr></thead><tbody>' + slice.map(row =>
          '<tr class="mv-row mv-' + row.kind + '"><td>' + (row.kind === 'due' ? '<span class="fday"><b>' + escape(D.monthName(row.day.slice(0, 7))) + '</b><small>يخص الشهر</small></span>' : dayCell(row.day)) +
          '</td><td class="fdesc"><b>' + escape(row.title) + '</b><small>' + escape(row.sub) + '</small></td><td><span class="mv-tag">' + moveTags[row.kind] + '</span>' +
          (row.kind === 'due' ? ' <button class="btn btn-gold btn-sm" type="button" data-super-fin-pay="' + escape(row.id) + '">تم الدفع</button>' : '') +
          '</td><td class="fnum mv-amt">' + (row.amount > 0 ? '<span class="mv-plus">+</span>' : '') + amount(row.amount) + '</td></tr>').join('') + '</tbody></table></div>';
      return header + '<section class="card">' + actions + totals + chips + tools + (rows.length ? exportButtons() + pagination('moves', rows, tableOf)
        : empty(all.length ? 'لا توجد حركات مطابقة.' : 'لا توجد حركات في الفترة.')) +
        '<p class="super-note">المصروف يظهر في الشهر الذي يخصّه؛ وإن دُفع في شهر آخر يُذكر تاريخ دفعه تحت البيان.</p></section>';
    }

    /* ---------- المصروفات الشهرية الثابتة ---------- */
    function financeFixed(data) {
      state.output = null;
      const model = data.model, period = data.period;
      const header = financeNav(period) + missingNote(model);
      if (!model.recurring) return header + card('المصروفات الشهرية الثابتة', empty('هذا القسم يعمل بعد تحديث قاعدة البيانات.'));
      const month = period.all ? currentMonth : periodMonths(period).slice(-1)[0] || currentMonth;
      const stat = model.byMonth.get(month);
      const fixed = F.fixedFor(model, month), next = F.fixedFor(model, F.monthAt(currentMonth, 1));
      const p = F.profit(model, [month]);
      const need = p && p.avgSub && fixed.total ? Math.ceil(fixed.total / p.avgSub) : null;
      const cards = finCards([
        { label: 'المصروفات الثابتة شهريًا', value: fixed.total, tone: 'gold', hero: true, sub: num(fixed.list.length) + ' بند فعّال في ' + D.monthName(month) },
        { label: 'مدفوع من مصروفات ' + D.monthName(month), value: stat ? stat.expenses : 0, tone: 'red', sub: stat && stat.fixedExpenses ? 'منها ثابتة ' + amountFmt.format(stat.fixedExpenses / 100) + ' ر.س.' : '' },
        { label: 'لم يُدفع بعد', value: stat ? stat.due : 0, tone: stat && stat.due ? 'amber' : 'green', sub: stat && stat.dueCount ? num(stat.dueCount) + ' فاتورة' : 'لا توجد' },
        { label: 'نقطة التعادل', text: need == null ? '—' : num(need) + ' اشتراك', tone: 'blue', sub: need == null ? 'تظهر بعد تسجيل اشتراكات وبنود ثابتة' : 'لتغطية الثابت بمتوسط ' + amountFmt.format(Math.round(p.avgSub / 100)) + ' ر.س.' },
        { label: 'المتوقع للشهر القادم', value: next.total, tone: 'blue', sub: 'مصروفات ثابتة · ' + D.monthName(F.monthAt(currentMonth, 1)) }
      ], 'fcards-fixed');
      // فواتير ومصروفات الشهر
      const order = row => row.status === 'due' ? 0 : row.recurring_id ? 1 : 2;
      const monthRows = model.expenseRows.filter(row => F.monthOf(row.report_month) === month).sort((a, b) => order(a) - order(b) || Number(b.amount) - Number(a.amount));
      const bills = monthRows.length ? '<div class="ftable-wrap" role="region" aria-label="مصروفات الشهر" tabindex="0"><table class="ftable"><thead><tr><th scope="col">البيان</th><th scope="col">الفئة</th>' +
        '<th scope="col">الحالة</th><th scope="col" class="fnum">المبلغ <small>ر.س.</small></th><th scope="col">إجراء</th></tr></thead><tbody>' + monthRows.map(row => {
          const due = row.status === 'due';
          const status = due ? '<span class="st st-warn">لم يُدفع</span>' : '<span class="st st-ok">مدفوع</span><small class="fsub">' + escape(fmt(row.paid_on)) + '</small>';
          const act = due ? '<button class="btn btn-gold btn-sm" type="button" data-super-fin-pay="' + escape(row.id) + '">تم الدفع</button> ' +
            '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-edit="' + escape(row.id) + '">تعديل</button> ' +
            '<button class="btn btn-ghost btn-sm fin-danger" type="button" data-super-fin-del="' + escape(row.id) + '">حذف</button>'
            : row.settled_at ? '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-unpay="' + escape(row.id) + '">لم يُدفع</button>' : '<small class="muted">سجّله المدرب</small>';
          return '<tr' + (due ? ' class="frow-due"' : '') + '><td class="fdesc"><b>' + escape(row.description) + '</b>' + (row.recurring_id ? '<small><span class="fx-tag">ثابت</span></small>' : '') + '</td><td>' + catChip(row.category || 'other') +
            '</td><td>' + status + '</td><td class="fnum">' + amount(F.cents(row.amount)) + '</td><td class="fact">' + act + '</td></tr>';
        }).join('') + '</tbody></table></div>' : empty('لا توجد مصروفات تخص ' + D.monthName(month) + ' بعد.');
      const billsCard = '<section class="card"><div class="fcard-head"><h3>مصروفات ' + escape(D.monthName(month)) + '</h3>' +
        '<button class="btn btn-gold btn-sm" type="button" data-super-fin-add>+ إضافة بند لهذا الشهر</button></div>' + bills +
        '<p class="super-note">البند الثابت ينزل تلقائيًا أول كل شهر كـ«لم يُدفع». يُخصم من أرباح الشهر الذي يخصّه حين تضغط «تم الدفع»، ويخرج من الصندوق بتاريخ الدفع.</p></section>';
      // البنود الثابتة (القوالب)
      const templates = model.recurring.slice().sort((a, b) => (b.active - a.active) || Number(b.amount) - Number(a.amount));
      const list = templates.length ? '<ul class="fixed-list">' + templates.map(t => '<li class="fixed-item' + (t.active ? '' : ' off') + '" style="--cc:' + catColor(t.category) + '">' +
        '<div class="fi-main"><b>' + escape(t.name) + '</b><div class="fi-meta">' + catChip(t.category) + '<span>يستحق يوم ' + num(t.due_day) + ' من كل شهر</span><span>من ' + escape(D.monthName(t.start_month.slice(0, 7))) +
        (t.end_month ? ' حتى ' + escape(D.monthName(t.end_month.slice(0, 7))) : ' · مستمر') + '</span>' + (t.auto_paid ? '<span class="fx-tag auto">يُدفع تلقائيًا</span>' : '') +
        (t.active ? '' : '<span class="st st-off">موقوف</span>') + '</div>' + (t.note ? '<small class="muted">' + escape(t.note) + '</small>' : '') + '</div>' +
        '<div class="fi-amt">' + amount(F.cents(t.amount)) + '<em>ر.س. / شهر</em></div>' +
        '<div class="fi-act"><button class="btn btn-ghost btn-sm" type="button" data-super-rec-edit="' + escape(t.id) + '">تعديل</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-super-rec-toggle="' + escape(t.id) + '" data-on="' + (t.active ? '0' : '1') + '">' + (t.active ? 'إيقاف' : 'تشغيل') + '</button></div></li>').join('') + '</ul>'
        : '<div class="fixed-empty"><p>لا توجد بنود ثابتة بعد. أضف المصروفات التي تتكرر كل شهر (الإيجار، الاتصالات، الرواتب…) مرة واحدة، والمنصة تحسبها تلقائيًا كل شهر.</p></div>';
      const templatesCard = '<section class="card"><div class="fcard-head"><h3>البنود الثابتة</h3><button class="btn btn-gold btn-sm" type="button" data-super-rec-new>+ بند ثابت جديد</button></div>' + list +
        '<p class="super-note">تعديل مبلغ بند ثابت يسري من الشهر القادم، ولا يغيّر الشهور السابقة. لتغيير مبلغ هذا الشهر فقط استخدم «تعديل» في جدول مصروفات الشهر.</p></section>';
      return header + cards + '<div class="super-section">' + billsCard + '</div><div class="super-section">' + templatesCard + '</div>';
    }

    /* ---------- الإيرادات ---------- */
    function finance(data) {
      const view = state.financeView;
      const views = { statement: financeStatement, moves: financeMoves, fixed: financeFixed, custody: financeCustody, revenue: financeRevenue };
      if (!views[view]) state.financeView = 'statement';
      const html = (views[view] || financeStatement)(data);
      return '<div class="fin-scope">' + html + '</div>';
    }
    function financeRevenue(data) {
      const period = data.period, model = data.model;
      const sum = list => list.reduce((total, item) => total + (Number(item.amount) || 0), 0);
      const paidDay = item => D.today(new Date(item.payment.paid_at));
      const items = (data.items || []).filter(item => item.payment && item.amount != null);
      const revenueDay = item => { const day = paidDay(item); return day < F.START ? F.START : day; };
      const within = (list, p) => list.filter(item => { const day = revenueDay(item); return day >= p.start && day <= p.through; });
      const inPeriod = entry => entry.month >= period.start.slice(0, 7) && entry.month <= period.through.slice(0, 7) && entry.day <= period.through;
      const current = within(items, period);
      const extras = model.entries.filter(entry => inPeriod(entry) && (entry.source === 'manual' || entry.type === 'uniform') && entry.type !== 'expense');
      const extraRevenue = extras.filter(entry => entry.type !== 'funding').reduce((total, entry) => total + entry.amount, 0) / 100;
      const funding = extras.filter(entry => entry.type === 'funding').reduce((total, entry) => total + entry.amount, 0) / 100;
      const revenue = sum(current);
      const partSum = test => extras.filter(test).reduce((total, entry) => total + entry.amount, 0) / 100;
      const parts = [['قبل المنصة', partSum(e => e.type === 'subscription')], ['الزي', partSum(e => e.type === 'uniform')], ['أخرى', partSum(e => e.type === 'other')]];
      const extraParts = parts.filter(([, value]) => value).map(([label, value]) => ' · ' + label + ' ' + amountFmt.format(value)).join('');
      const unregistered = items.filter(item => item.order?.status === 'available');
      const amountBySub = new Map(items.filter(item => item.subscription_id).map(item => [item.subscription_id, Number(item.amount)]));
      const soon = data.stats.items.filter(entry => entry.row && !entry.row.waiting && !entry.upcoming && entry.row.end_date >= now && entry.row.end_date <= D.offsetDay(now, 30));
      const expected = soon.reduce((total, entry) => total + (amountBySub.get(entry.row.id) || 0), 0);
      const seatLimit = data.settings?.offer_seats;
      const offerUsed = items.filter(item => item.is_offer).length;
      const c100 = value => Math.round((value || 0) * 100);
      const tiles = [
        { label: 'إجمالي إيرادات التشغيل', value: c100(revenue + extraRevenue), tone: 'green', hero: true, sub: 'اشتراكات المنصة ' + amountFmt.format(revenue) + extraParts + ' (ر.س.)' },
        { label: 'التمويل والدعم', value: c100(funding), tone: 'blue', sub: 'لا يدخل في الربح' },
        { label: 'اشتراكات مدفوعة عبر المنصة', text: num(current.length), tone: 'gold', sub: 'متوسط الاشتراك ' + (current.length ? amountFmt.format(Math.round(revenue / current.length)) : '—') + ' ر.س.' },
        { label: 'مدفوع ولم يسجّل وليّ الأمر', value: c100(sum(unregistered)), tone: unregistered.length ? 'amber' : 'green', sub: num(unregistered.length) + ' اشتراك' },
        { label: 'متوقَّع تجديده خلال 30 يومًا', value: c100(expected), tone: 'gold', sub: num(soon.length) + ' اشتراك' },
        { label: 'مقاعد عرض التأسيس المتبقية', text: seatLimit == null ? '—' : num(Math.max(0, seatLimit - offerUsed)), tone: 'blue' }
      ];
      const f = state.fin, needle = normalize(f.search);
      const rows = current.filter(item => {
        const player = data.playerIndex.get(item.player_id);
        const parent = player && data.parents.get(player.parent_id);
        return (!f.method || item.order?.method === f.method) && (!f.status || finState(item) === f.status) &&
          (!f.group || (player?.group_id || 'none') === f.group) &&
          (!needle || [item.order?.order_no, item.order?.phone, player?.full_name, parent?.full_name].some(value => normalize(value).includes(needle)));
      }).sort((x, y) => y.payment.paid_at.localeCompare(x.payment.paid_at));
      state.output = {
        title: 'سجل اشتراكات المنصة', moneyColumn: 10,
        columns: ['تاريخ الاستلام', 'رقم الطلب', 'الطريقة', 'النوع', 'الابن', 'وليّ الأمر', 'المجموعة', 'المدة', 'من', 'إلى', 'المبلغ (ريال)', 'الحالة', 'سجّله'],
        rows: rows.map(item => {
          const player = data.playerIndex.get(item.player_id), parent = player && data.parents.get(player.parent_id), actor = data.actors.get(item.payment.recorded_by);
          return [paidDay(item), item.order?.order_no || '—', item.is_free ? 'مجاني' : methodNames[item.order?.method] || '—', item.order?.kind === 'renewal' ? 'تجديد' : item.order?.kind === 'direct' ? 'جديد (مباشر)' : 'جديد',
            player?.full_name || 'الابن ' + item.position + ' (لم يُسجَّل)', parent?.full_name || player?.guardian_name || item.order?.phone || '—',
            player ? groupName(data, player.group_id) : '—', monthsNames[item.months] || '—', item.start_date || '—', item.end_date || '—',
            D.number(item.amount), finStates[finState(item)][0], actor?.full_name || actor?.username || '—'];
        })
      };
      const groups = [['', 'كل المجموعات'], ...data.groups.map(row => [row.id, row.name]), ['none', 'بدون مجموعة']];
      const filters = '<form class="super-tools" data-super-fin-filter><label>بحث<input type="search" name="search" maxlength="80" value="' + escape(f.search) + '" placeholder="رقم الطلب أو الاسم أو الجوال"></label>' +
        labelSelect('الطريقة', 'method', [['', 'الكل'], ['salla', 'سلة'], ['cash', 'نقدًا'], ['card', 'بطاقة']], f.method) +
        labelSelect('الحالة', 'status', [['', 'الكل'], ...Object.entries(finStates).map(([key, [label]]) => [key, label])], f.status) +
        labelSelect('المجموعة', 'group', groups, f.group) + '<button class="btn btn-gold btn-sm">تصفية</button></form>';
      const methodChart = chart(['salla', 'cash', 'card'].map((key, index) => [methodNames[key], sum(current.filter(item => item.order?.method === key)), colors[index]]), false, true);
      const kindChart = chart([['اشتراكات جديدة', sum(current.filter(item => item.order?.kind !== 'renewal')), colors[1]], ['تجديدات', sum(current.filter(item => item.order?.kind === 'renewal')), colors[0]]], false, true);
      const totalRow = rows.length ? '<p class="super-total">الإجمالي <b>' + money(sum(rows)) + '</b> · ' + num(rows.length) + ' اشتراك</p>' : '';
      const extraRows = extras.sort((a, b) => b.day.localeCompare(a.day)).map(entry => {
        const kind = entry.type === 'uniform' ? 'مبيعات الزي' : incomeKinds[entry.row.kind] || '—';
        return '<tr><td><bdi>' + escape(entry.day) + '</bdi></td><td>' + escape(kind) + '</td><td>' + escape(entry.type === 'uniform' ? (entry.ref ? 'طلب ' + entry.ref : 'بيع مباشر') + ' · مقاس ' + entry.kind : entry.ref) +
          '</td><td>' + escape(entry.who) + (entry.source === 'manual' && entry.type === 'subscription' && !entry.player_id ? ' <span class="st st-warn">غير مربوط</span>' : '') +
          '</td><td><bdi class="' + (entry.type === 'funding' ? 'fin-info' : '') + '">' + escape(sar(entry.amount)) + '</bdi></td></tr>';
      }).join('');
      const extraCard = card('إيرادات أخرى وتمويل',
        '<div class="super-tools"><button class="btn btn-gold btn-sm" type="button" data-super-fin-income>تسجيل إيراد أو تمويل</button></div>' +
        (extraRows ? '<div class="table-wrap super-table" role="region" aria-label="إيرادات أخرى وتمويل" tabindex="0"><table class="t"><thead><tr><th scope="col">التاريخ</th><th scope="col">النوع</th>' +
          '<th scope="col">البيان</th><th scope="col">الدافع</th><th scope="col">المبلغ</th></tr></thead><tbody>' + extraRows + '</tbody></table></div>' : empty('لا توجد إيرادات أخرى أو تمويل في الفترة.')) +
        '<p class="super-note">التمويل (مثل دعم سرج) يُضاف لرصيد الصندوق لكنه لا يُحسب إيراد تشغيل. اشتراكات ما قبل المنصة مسجّلة من الشيت الأصلي.</p>');
      return financeNav(period) + missingNote(model) + '<p class="fin-back"><button class="btn btn-ghost btn-sm" type="button" data-super-fin-view="moves">→ رجوع إلى الحركات</button></p>' + finCards(tiles, 'fcards-revenue') +
        '<p class="super-note">مبالغ الاشتراكات هي التي سجّلها المدرب لكل ابن منذ إضافة الطلب، ولو لم يسجّل وليّ الأمر حسابه بعد. الإيراد يُحسب بتاريخ الاستلام الفعلي، وما قبل 1 نوفمبر 2026 محسوب في نوفمبر.</p>' +
        '<div class="grid grid-2">' + card('اشتراكات المنصة حسب طريقة الدفع', methodChart) + card('جديد وتجديد', kindChart) + '</div>' +
        '<div class="super-section">' + extraCard + '</div>' +
        '<div class="super-section super-fin-ledger">' + card(state.output.title, filters + (rows.length ? exportButtons() : '') + outputTable(state.output, 'finance') + totalRow) + '</div>' +
        '<div class="super-section">' + subscriptionValueByStart(data.items) + '</div>';
    }

    function financeCustody(data) {
      state.output = null;
      const model = data.model;
      const header = financeNav(data.period) + missingNote(model);
      if (model.missing.includes('العهدة')) return header;
      const boxes = [...model.custody.values()];
      if (!boxes.length) return header + card('عُهد المدربين', empty('لا توجد عُهد نقدية مسجّلة حاليًا. حين يستلم المدرب مبلغًا ويسجّله من لوحته، يظهر هنا رصيده وكل حركة.'));
      return header + boxes.map(box => {
        const coach = data.actors.get(box.coachId);
        const rows = box.timeline.map(step => {
          const confirm = step.kind === 'expense' ? '<span class="st st-off">مصروف</span>' : step.row.confirmed_at
            ? '<span class="st st-ok">مؤكَّد</span>' : '<button class="btn btn-gold btn-sm" type="button" data-super-fin-confirm="' + escape(step.row.id) + '">تأكيد الاستلام</button>';
          return '<tr><td>' + dayCell(step.day) + '</td><td class="fdesc"><b>' + escape(step.label) + '</b>' + (step.row.note ? '<small>' + escape(step.row.note) + '</small>' : '') +
            '</td><td class="fnum">' + amount(step.delta) + '</td><td class="fnum fstrong">' + amount(step.balance) + '</td><td>' + confirm + '</td></tr>';
        }).join('');
        return '<div class="super-section">' + card('عُهدة ' + escape(coach?.full_name || 'المدرب'),
          finCards([{ label: 'الرصيد المتبقي مع المدرب', value: box.balance, tone: box.balance < 0 ? 'red' : 'gold', hero: true, sub: box.balance < 0 ? 'صرف أكثر مما استلم' : '' },
            { label: 'إجمالي المستلم', value: box.received, tone: 'green' }, { label: 'المصروف من العُهدة', value: box.spent, tone: 'red' },
            { label: 'المُعاد للإدارة', value: box.returned, tone: 'blue', sub: box.pending ? num(box.pending) + ' حركة بانتظار التأكيد' : '' }]) +
          '<div class="ftable-wrap" role="region" aria-label="حركات العهدة" tabindex="0"><table class="ftable"><thead><tr><th scope="col">التاريخ</th><th scope="col">الحركة</th>' +
          '<th scope="col" class="fnum">المبلغ</th><th scope="col" class="fnum">الرصيد بعدها</th><th scope="col">الحالة</th></tr></thead><tbody>' + rows + '</tbody></table></div>') + '</div>';
      }).join('');
    }

    /* ---------- نوافذ إجراءات المالية ---------- */
    const catOptions = () => Object.entries(expenses.categories).map(([key, label]) => [key, label]);
    const selectedMonth = () => periodSelection.mode === 'all' ? currentMonth : periodSelection.month;
    function financeForm(kind, id) {
      const today = now;
      const model = state.dataset.model;
      if (kind === 'pay') {
        const row = model.obligations.find(item => item.id === id);
        if (!row) return;
        const month = D.monthName(row.report_month.slice(0, 7));
        shellDialog('تأكيد دفع فاتورة', '<p class="fin-dialog-lead"><b>' + escape(row.description) + '</b> · <bdi>' + escape(sar(F.cents(row.amount))) + '</bdi></p>' +
          '<p class="super-note">يُخصم من أرباح <b>' + escape(month) + '</b> (الشهر الذي يخصّه)، ويخرج من الصندوق بتاريخ الدفع الذي تختاره.</p>' +
          '<form class="super-tools fin-form" data-super-fin-form="pay" data-id="' + escape(id) + '" data-month="' + escape(month) + '"><label>تاريخ الدفع<input type="date" name="day" required max="' + today + '" value="' + today + '"></label>' +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">تأكيد الدفع</button></form>');
      } else if (kind === 'add') {
        shellDialog('إضافة مصروف', '<form class="super-tools fin-form" data-super-fin-form="add">' +
          '<label>البيان<input name="description" maxlength="180" required placeholder="مثال: صيانة شبكة الملعب"></label>' +
          labelSelect('الفئة', 'category', catOptions(), 'other') +
          '<label>المبلغ (ريال)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal"></label>' +
          '<label>يخص شهر<input name="month" type="month" required value="' + selectedMonth() + '" min="' + F.START_MONTH + '"></label>' +
          '<fieldset class="fin-radio"><legend>الحالة</legend><label><input type="radio" name="status" value="paid" checked> مدفوع</label>' +
          '<label><input type="radio" name="status" value="due"> لم يُدفع بعد</label></fieldset>' +
          '<label data-paid-day>تاريخ الدفع<input name="day" type="date" max="' + today + '" value="' + today + '"></label>' +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">حفظ</button></form>');
      } else if (kind === 'edit') {
        const row = model.unpaid.find(item => item.id === id);
        if (!row) return;
        shellDialog('تعديل فاتورة لم تُدفع', '<form class="super-tools fin-form" data-super-fin-form="edit" data-id="' + escape(id) + '">' +
          '<label>البيان<input name="description" maxlength="180" required value="' + escape(row.description) + '"></label>' +
          labelSelect('الفئة', 'category', catOptions(), row.category || 'other') +
          '<label>المبلغ (ريال)<input name="amount" type="number" min="0.01" step="0.01" required value="' + escape(row.amount) + '"></label>' +
          '<p class="super-note">التعديل على ' + escape(D.monthName(row.report_month.slice(0, 7))) + ' فقط، ولا يغيّر البند الثابت.</p>' +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">حفظ</button></form>');
      } else if (kind === 'rec') {
        const t = id ? (model.recurring || []).find(item => item.id === id) : null;
        if (id && !t) return;
        shellDialog(t ? 'تعديل بند ثابت' : 'بند ثابت جديد', '<form class="super-tools fin-form" data-super-fin-form="rec"' + (t ? ' data-id="' + escape(t.id) + '"' : '') + '>' +
          '<label>اسم البند<input name="name" maxlength="120" required placeholder="مثال: إيجار الملعب" value="' + escape(t ? t.name : '') + '"></label>' +
          labelSelect('الفئة', 'category', catOptions(), t ? t.category : 'rent') +
          '<label>المبلغ الشهري (ريال)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal" value="' + escape(t ? t.amount : '') + '"></label>' +
          '<label>يستحق يوم<input name="due_day" type="number" min="1" max="28" required value="' + escape(t ? t.due_day : 1) + '"></label>' +
          '<label>يبدأ من شهر<input name="start" type="month" required min="' + F.START_MONTH + '" value="' + (t ? t.start_month.slice(0, 7) : currentMonth) + '"' + (t && t.generated_through ? ' readonly' : '') + '></label>' +
          '<label>ينتهي في شهر <small>(اختياري)</small><input name="end" type="month" value="' + (t && t.end_month ? t.end_month.slice(0, 7) : '') + '"></label>' +
          '<label class="fin-check"><input type="checkbox" name="auto"' + (t && t.auto_paid ? ' checked' : '') + '> يُعتبر مدفوعًا تلقائيًا في يوم استحقاقه <small>(للاشتراكات التي تُسحب تلقائيًا)</small></label>' +
          '<label>ملاحظة <small>(اختياري)</small><input name="note" maxlength="300" value="' + escape(t && t.note ? t.note : '') + '"></label>' +
          (t ? '<p class="super-note">تعديل المبلغ يسري من الشهر القادم؛ الشهور السابقة لا تتغيّر.</p>'
            : '<p class="super-note">إذا اخترت شهرًا سابقًا، ينزل البند في كل شهر منذ ذلك الشهر. تأكّد أنه غير مسجّل يدويًا في تلك الشهور حتى لا يتكرر.</p>') +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">حفظ</button></form>');
      } else if (kind === 'income') {
        shellDialog('تسجيل إيراد أو تمويل', '<form class="super-tools fin-form" data-super-fin-form="income">' +
          labelSelect('النوع', 'kind', Object.entries(incomeKinds), 'funding') +
          '<label>البيان<input name="description" maxlength="180" required placeholder="مثال: دعم من سرج"></label>' +
          '<label>الجهة أو الدافع<input name="payer" maxlength="120"></label>' +
          '<label>المبلغ (ريال)<input name="amount" type="number" min="0.01" step="0.01" required></label>' +
          '<label>تاريخ الاستلام<input name="day" type="date" required max="' + today + '" value="' + today + '"></label>' +
          labelSelect('طريقة الاستلام', 'method', [['', 'غير محدد'], ['cash', 'نقدًا'], ['transfer', 'تحويل'], ['card', 'بطاقة']], '') +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">حفظ</button></form>');
      }
    }
    const dbError = error => /مُقفل|المستقبل|غير موجود|غير مصرّح|إقفال|مدفوع بالفعل/.test(error?.message || '') ? error.message : 'تعذّر الحفظ. حاول مرة أخرى.';
    function notify(text) {
      const box = document.getElementById('toast');
      if (!box || !text) return;
      box.textContent = text; box.classList.add('show');
      clearTimeout(notify.timer); notify.timer = setTimeout(() => box.classList.remove('show'), 4200);
    }
    async function financeAction(run, failTarget, message) {
      try {
        const { error } = await run();
        if (error) throw error;
        if (dialog.open) dialog.close();
        await load();
        notify(message);
      } catch (error) {
        console.error(error);
        if (failTarget) failTarget.textContent = dbError(error); else window.alert(dbError(error));
      }
    }
    const missingFn = error => error && (error.code === 'PGRST202' || /function .* does not exist|Could not find the function/i.test(error.message || ''));
    async function submitFinanceForm(form) {
      const values = new FormData(form), err = form.querySelector('[role="alert"]'), btn = form.querySelector('button:not([type="button"])');
      if (btn.disabled) return;
      btn.disabled = true;
      const kind = form.dataset.superFinForm;
      const text = name => String(values.get(name) || '').trim();
      if (kind === 'pay') {
        const day = values.get('day');
        await financeAction(() => sb.rpc('finance_set_expense_paid', { p_id: form.dataset.id, p_paid: true, p_paid_on: day }), err,
          'تم الدفع ✓ خُصم من أرباح ' + form.dataset.month + '، وخرج من الصندوق بتاريخ ' + fmt(day));
      }
      if (kind === 'add') {
        const paid = values.get('status') === 'paid';
        const args = { p_description: text('description'), p_category: values.get('category'), p_amount: Number(values.get('amount')), p_month: values.get('month') + '-01' };
        const day = paid ? values.get('day') || now : null;
        await financeAction(async () => {
          const result = await sb.rpc('finance_add_expense', { ...args, p_paid_on: day });
          if (!missingFn(result.error)) return result;
          // قبل تحديث القاعدة: التزام ثم دفعه
          const added = await sb.rpc('finance_add_obligation', args);
          if (added.error || !paid) return added;
          return sb.rpc('finance_set_expense_paid', { p_id: added.data, p_paid: true, p_paid_on: day });
        }, err, 'أُضيف المصروف إلى ' + D.monthName(values.get('month')) + (paid ? '' : ' كفاتورة لم تُدفع'));
      }
      if (kind === 'edit') await financeAction(() => sb.rpc('finance_update_due', { p_id: form.dataset.id, p_description: text('description'),
        p_category: values.get('category'), p_amount: Number(values.get('amount')) }), err, 'تم تعديل الفاتورة');
      if (kind === 'rec') {
        const end = values.get('end');
        await financeAction(() => sb.rpc('finance_save_recurring', { p_id: form.dataset.id || null, p_name: text('name'), p_category: values.get('category'),
          p_amount: Number(values.get('amount')), p_due_day: Number(values.get('due_day')), p_start_month: values.get('start') + '-01',
          p_end_month: end ? end + '-01' : null, p_auto_paid: values.get('auto') === 'on', p_note: text('note') || null }), err,
          form.dataset.id ? 'حُفظ البند الثابت ✓' : 'أُضيف البند الثابت ✓ وسينزل تلقائيًا كل شهر');
      }
      if (kind === 'income') await financeAction(() => sb.from('academy_income').insert({ kind: values.get('kind'), description: text('description'),
        payer_name: text('payer') || null, amount: Number(values.get('amount')), received_on: values.get('day'), method: values.get('method') || null }), err, 'سُجّل الإيراد ✓');
      btn.disabled = false;
    }

    function reportOutput(data) {
      const period = data.period;
      const stats = D.attendanceStats(data.attendance);
      const history = data.stats.history;
      const renewal = D.renewalStats(history, period, now);
      const newRows = D.newPlayers(history, period);
      const activeAtEnd = [...history.values()].filter(list => list.some(row => row.start_date <= period.through && row.end_date >= period.through)).length;
      const selected = reportTypes[state.reportKind];
      if (state.reportKind === 'summary') return { title: selected, columns: ['المؤشر', 'القيمة'], rows: [
        ['المشتركون الجدد', newRows.length], ['اشتراك نشط بنهاية الفترة', activeAtEnd], ['حاضر', stats.present], ['غائب', stats.absent],
        ['بعذر', stats.excused], ['نسبة الحضور', pct(D.ratio(stats.present, stats.total))], ['التجديدات المسجّلة', renewal.renewed],
        ['نسبة التجديد', pct(D.ratio(renewal.renewed, renewal.total))], ['التقييمات المنشورة', data.reports.filter(row => row.status === 'published' && row.month >= period.start).length]
      ] };
      if (state.reportKind === 'members') {
        const rows = [...history.entries()].flatMap(([playerId, list]) => {
          const relevant = list.filter(row => row.start_date <= period.through && row.end_date >= period.start);
          if (!relevant.length) return [];
          const item = data.playerIndex.get(playerId);
          const isNew = list[0].start_date >= period.start;
          const remains = relevant.some(row => row.end_date >= period.through);
          return [[person(item), groupName(data, item?.group_id), fmt(list[0].start_date),
            isNew ? 'جديد' : remains ? 'مستمر' : 'انتهى خلال الفترة']];
        });
        return { title: selected, columns: ['اللاعب', 'المجموعة الحالية', 'أول اشتراك', 'الحالة خلال الفترة'], rows };
      }
      if (state.reportKind === 'attendance') {
        const groups = D.groupBy(data.attendance, row => row.player_id + ':' + (row.session.group_id || ''));
        const rows = [...groups.values()].map(items => {
          const score = D.attendanceStats(items);
          return [person(data.playerIndex.get(items[0].player_id)), groupName(data, items[0].session.group_id),
            score.present, score.absent, score.excused, pct(D.ratio(score.present, score.total))];
        });
        return { title: selected, columns: ['اللاعب', 'مجموعة الحصة', 'حاضر', 'غائب', 'بعذر', 'الحضور'], rows };
      }
      if (state.reportKind === 'renewal') return { title: selected, columns: ['اللاعب', 'انتهاء الاشتراك', 'النتيجة', 'بداية الاشتراك التالي'],
        rows: renewal.items.map(({ current, next }) => [person(data.playerIndex.get(current.player_id)), fmt(current.end_date),
          next ? 'جدّد' : 'لم يجدّد خلال 30 يومًا', fmt(next?.start_date)]) };
      if (state.reportKind === 'finance' && can('finance')) return { ...ledger(data, D.financeStats(data.finance, data.subscriptionRows, period, openingMonthStart)), title: selected };
      return { title: selected, columns: [], rows: [] };
    }
    function coachReports(data) {
      const source = new Map(data.reports.filter(row => row.month >= data.period.start).map(row => [row.player_id + '|' + row.month.slice(0, 7) + (row.kind === 'initial' ? '|' + row.band : ''), row]));
      const firstEval = new Map();
      for (const row of data.reports) if (row.kind === 'initial' && row.status === 'published' && !(firstEval.get(row.player_id) <= row.month)) firstEval.set(row.player_id, row.month);
      const periodStart = data.period.start.slice(0, 7);
      const periodEnd = data.period.through.slice(0, 7);
      const months = D.monthSeries(periodEnd, 12).filter(month => month >= periodStart);
      for (const [playerId, list] of data.stats.history) {
        for (const month of months) {
          const period = D.periodFor(month, 'month', now);
          const key = playerId + '|' + month;
          if (!source.has(key) && firstEval.get(playerId)?.slice(0, 7) < month && list.some(row => row.start_date <= period.through && row.end_date >= period.start)) {
            source.set(key, { player_id: playerId, month: period.start, status: 'missing' });
          }
        }
      }
      return [...source.values()].sort((a, b) => b.month.localeCompare(a.month));
    }
    function reports(data) {
      state.output = reportOutput(data);
      const monthly = coachReports(data);
      return title(data.period.label) + periodForm(true) + '<div class="super-reports">' +
        card(state.output.title, (state.output.rows.length ? exportButtons() : '') + outputTable(state.output, 'report')) +
        card('تقييمات المدربين',
          pagination('monthly', monthly, rows => table(['اللاعب', 'المجموعة الحالية', 'التقييم', 'المؤشر العام', 'الحالة', 'عرض'],
            rows.map(row => {
              const player = data.playerIndex.get(row.player_id);
              return [escape(person(player)), escape(groupName(data, player?.group_id)), row.kind === 'initial' ? 'مبدئي' : escape(D.monthName(row.month.slice(0, 7))), row.status === 'published' ? E.index(row) + '%' : '—',
                badge(row.status), row.id ? rowButton('report', row.id, 'عرض التقييم') : '—'];
            })))) + '</div>';
    }

    /* ---------- مبيعات الزي: مالية منفصلة عن الاشتراكات ---------- */
    const uniStates = { pending: ['بانتظار تأكيد الدعم', 'warn'], confirmed: ['مؤكَّد · بانتظار التسليم', 'info'], delivered: ['سُلِّم', 'ok'], rejected: ['مرفوض', 'bad'] };
    const uniSizes = ['XXXS', 'XXS', 'XS', 'S', 'M'];
    function uniforms(data) {
      const all = data.uniforms || [], sold = all.filter(u => u.status === 'confirmed' || u.status === 'delivered');
      const revenue = sold.reduce((t, u) => t + Number(u.amount || 0), 0);
      const monthKey = u => (u.confirmed_at || u.created_at).slice(0, 7);
      const thisMonth = sold.filter(u => monthKey(u) === currentMonth).reduce((t, u) => t + Number(u.amount || 0), 0);
      const months = [];
      for (let i = 5; i >= 0; i--) { const d = new Date(+currentMonth.slice(0, 4), +currentMonth.slice(5) - 1 - i, 1); months.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
      const f = state.uni || { status: '', size: '', search: '' }; state.uni = f;
      const q = normalize(f.search);
      const list = all.filter(u => (!f.status || u.status === f.status) && (!f.size || u.size === f.size) &&
        (!q || [u.order_no, person(data.playerIndex.get(u.player_id)), u.parent?.full_name, u.parent?.phone].some(v => normalize(v).includes(q))));
      const rows = list.map(u => {
        const player = data.playerIndex.get(u.player_id);
        return [fmt(u.confirmed_at || u.created_at), u.order_no || 'بيع مباشر', person(player), groupName(data, player?.group_id), u.parent?.full_name || '—', u.parent?.phone || u.parent?.username || '—', u.size, (uniStates[u.status] || ['—'])[0], u.status === 'confirmed' || u.status === 'delivered' ? D.number(u.amount) : 0];
      });
      state.output = { title: 'مبيعات الزي', columns: ['التاريخ', 'رقم طلب سلة', 'اللاعب', 'المجموعة', 'ولي الأمر', 'الجوال', 'المقاس', 'الحالة', 'المبلغ (ريال)'], rows, moneyColumn: 8 };
      return title('الزي 99 ريالًا ويشمل الجوارب والحقيبة') +
        kpis([['إيراد الزي', money(revenue), 'var(--gold)', num(sold.length) + ' قطعة مؤكدة'], ['إيراد الشهر', money(thisMonth), 'var(--green)', D.monthName(currentMonth)],
          ['بانتظار التسليم', num(all.filter(u => u.status === 'confirmed').length), 'var(--blue)', 'لدى المدرب'], ['بانتظار تأكيد الدعم', num(all.filter(u => u.status === 'pending').length), 'var(--yellow)', '']]) +
        '<div class="grid grid-2">' + card('الإيراد في آخر 6 أشهر', chart(months.map(m => [D.monthName(m), sold.filter(u => monthKey(u) === m).reduce((t, u) => t + Number(u.amount || 0), 0), 'var(--gold)']), false, true)) +
        card('المقاسات المباعة', chart(uniSizes.map((sz, i) => [sz, sold.filter(u => u.size === sz).length, colors[i % colors.length]]))) + '</div>' +
        '<section class="card super-fin-ledger"><h3>سجل مبيعات الزي</h3><form class="super-tools" data-super-uni-filter>' +
        '<label>بحث<input type="search" name="search" value="' + escape(f.search) + '" placeholder="رقم الطلب أو الاسم أو الجوال"></label>' +
        labelSelect('الحالة', 'status', [['', 'الكل'], ...Object.entries(uniStates).map(([k, [l]]) => [k, l])], f.status) +
        labelSelect('المقاس', 'size', [['', 'الكل'], ...uniSizes.map(x => [x, x])], f.size) +
        '<button class="btn btn-gold btn-sm">تطبيق</button></form>' + exportButtons() +
        '<p class="muted">' + num(rows.length) + ' طلب · الإجمالي ' + money(rows.reduce((t, r) => t + (r[8] || 0), 0)) + '</p>' + outputTable(state.output, 'uniforms') + '</section>';
    }

    const pages = { overview, players, subscriptions, finance, uniforms, reports };
    function render() {
      if (!state.dataset) return;
      const previousTable = content.querySelector('.super-fin-ledger .super-table');
      const scrollLeft = previousTable?.scrollLeft || 0;
      const tableFocused = previousTable && previousTable === document.activeElement;
      content.innerHTML = pages[state.tab](state.dataset);
      UI?.tables(content);
      const nextTable = content.querySelector('.super-fin-ledger .super-table');
      if (nextTable) {
        nextTable.scrollLeft = scrollLeft;
        if (tableFocused) nextTable.focus({ preventScroll: true });
      }
    }
    function shellDialog(title, body) {
      dialog.innerHTML = '<form method="dialog"><button type="submit" class="btn btn-ghost btn-sm super-close">إغلاق</button></form>' +
        '<h2 id="super-detail-title">' + escape(title) + '</h2><div class="super-profile">' + body + '</div>';
      UI?.tables(dialog);
      if (!dialog.open) dialog.showModal();
    }
    function detailsGrid(fields) {
      return '<div class="profile-grid">' + fields.map(([label, value]) =>
        '<div><span>' + label + '</span><b>' + escape(value ?? '—') + '</b></div>').join('') + '</div>';
    }
    async function showPlayer(id) {
      if (!can('players') || state.tab !== 'players') return;
      const ticket = ++state.detail;
      const data = state.dataset;
      shellDialog('ملف المشترك', '<p class="super-note" role="status">جاري التحميل…</p>');
      try {
        const loadedPlayer = read.player(id);
        const [player, subs, recorded, records, payments, parent] = await Promise.all([
          loadedPlayer, read.subscriptions(id), read.attendance(null, id), can('reports') ? read.reports(null, id) : [],
          can('finance') ? read.playerPayments(id, now) : [],
          loadedPlayer.then(row => row?.parent_id ? read.parent(row.parent_id) : null)
        ]);
        if (ticket !== state.detail || !dialog.open) return;
        if (!player) { shellDialog('ملف المشترك', empty('الملف غير متاح.')); return; }
        const sub = D.subscriptionStats(subs, [{ ...player, status: 'active' }], now).items[0];
        const counts = D.attendanceStats(recorded.filter(row => row.session.date <= now));
        const fields = [
          ['رقم العضوية', player.member_no], ['المجموعة', groupName(data, player.group_id)], ['تاريخ الميلاد', fmt(player.birth_date)],
          ['ولي الأمر', person(parent)], ['رقم التواصل', parent?.phone], ['حالة حساب ولي الأمر', statuses[parent?.status]?.[0]],
          ['آخر دخول لولي الأمر', fmt(parent?.last_login_at)],
          ['حالة الاشتراك', statuses[player.status === 'archived' ? 'archived' : sub?.state]?.[0]], ['الباقة', plan(sub?.row?.plan)],
          ['بداية الاشتراك', fmt(sub?.row?.start_date)], ['نهاية الاشتراك', fmt(sub?.row?.end_date)],
          ['الحضور المسجّل', pct(D.ratio(counts.present, counts.total)) + ' · ' + num(counts.present) + ' من ' + num(counts.total)],
          ['ملاحظات صحية', player.health_notes || '—']
        ];
        if (can('finance') && sub?.row) {
          const currentPayments = payments.filter(payment => payment.subscription_id === sub.row.id);
          const paid = currentPayments.reduce((sum, payment) => sum + (D.number(payment.amount) || 0), 0);
          fields.push(['مدفوعات الاشتراك المعروض', currentPayments.length ? money(paid) : 'لا يوجد دفع مسجّل'],
            ['طلبات سلة المرتبطة', [...new Set(currentPayments.map(payment => payment.salla_order_no).filter(Boolean))].join('، ') || '—']);
        }
        const monthly = can('reports') ? '<h3>التقييمات</h3>' + (records.length
          ? '<div class="chips">' + records.slice().reverse().map(row =>
              rowButton('report', row.id, escape(row.kind === 'initial' ? 'المبدئي' : D.monthName(row.month.slice(0, 7))) + ' · ' + statuses[row.status]?.[0])).join('') + '</div>'
          : empty('لا توجد تقييمات.')) : '';
        shellDialog(player.full_name, detailsGrid(fields) + monthly);
      } catch {
        if (ticket === state.detail && dialog.open) shellDialog('ملف المشترك', empty('تعذّر تحميل ملف المشترك.'));
      }
    }
    async function showReport(id) {
      if (!can('reports')) return;
      const ticket = ++state.detail;
      shellDialog('تقييم اللاعب', '<p class="super-note" role="status">جاري التحميل…</p>');
      try {
        const row = await read.report(id);
        if (ticket !== state.detail || !dialog.open) return;
        if (!row) { shellDialog('تقييم اللاعب', empty('التقييم غير متاح.')); return; }
        // للمقارنة بالمبدئي وبالشهر السابق نحتاج باقي تقييمات اللاعب
        const others = await read.reports(null, row.player_id);
        if (ticket !== state.detail || !dialog.open) return;
        shellDialog(E.title(row), '<div class="ev-view">' + badge(row.status) + E.body(row, others) + '</div>');
      } catch {
        if (ticket === state.detail && dialog.open) shellDialog('تقييم اللاعب', empty('تعذّر تحميل التقييم.'));
      }
    }
    dialog.addEventListener('close', () => { state.detail++; dialog.replaceChildren(); });
    if (UI) {
      UI.pull({ shell, blocked: () => dialog.open || state.tab === 'more', refresh: () => load() });
      UI.sheet({ dialog, blocked: () => false, handle: 'h2', locked: 'form:not([method="dialog"])' });
    }
    shell.addEventListener('click', event => {
      const control = event.target.closest('button, a');
      if (!control) return;
      if (control.dataset.superTab) {
        event.preventDefault();
        // خطوة في سجل المتصفح، فزر الرجوع يرجّع للقسم اللي قبله
        if (control.dataset.superTab !== state.tab) window.AZM_NAV?.push({ kind: 'super', tab: control.dataset.superTab });
        load(control.dataset.superTab);
      }
      if (control.hasAttribute('data-super-refresh')) load();
      if (control.hasAttribute('data-super-mv-kind') && state.tab === 'finance') {
        state.mv.kind = control.dataset.superMvKind;
        state.page.moves = 0;
        render();
        return;
      }
      if (control.dataset.superFinMonth && state.tab === 'finance') {
        pickFinanceMonth(control.dataset.superFinMonth);
        return;
      }
      if (control.hasAttribute('data-super-fin-report') && state.tab === 'finance' && state.dataset?.model) {
        openFinanceReport();
        return;
      }
      if (control.dataset.superFinView && state.tab === 'finance' && can('finance')) {
        state.financeView = control.dataset.superFinView;
        if (dialog.open) dialog.close();
        render();
        content.querySelector('.finance-tabs')?.scrollIntoView({ block: 'nearest' });
      }
      if (state.tab === 'finance' && can('finance')) {
        const d = control.dataset;
        if (d.superFinPay) financeForm('pay', d.superFinPay);
        if (d.superFinAdd !== undefined) financeForm('add');
        if (d.superFinIncome !== undefined) financeForm('income');
        if (d.superFinEdit) financeForm('edit', d.superFinEdit);
        if (d.superRecNew !== undefined) financeForm('rec');
        if (d.superRecEdit) financeForm('rec', d.superRecEdit);
        if (d.superRecToggle) {
          const on = d.on === '1';
          if (window.confirm(on ? 'تشغيل هذا البند الثابت من جديد؟ سينزل من الشهر الحالي.' : 'إيقاف هذا البند الثابت؟ لن ينزل في الشهور القادمة، والشهور السابقة تبقى كما هي.')) {
            financeAction(() => sb.rpc('finance_toggle_recurring', { p_id: d.superRecToggle, p_active: on }), null, on ? 'تم تشغيل البند' : 'تم إيقاف البند');
          }
        }
        if (d.superFinDel && window.confirm('حذف هذه الفاتورة غير المدفوعة من هذا الشهر؟')) {
          financeAction(() => sb.rpc('finance_delete_due', { p_id: d.superFinDel }), null, 'حُذفت الفاتورة');
        }
        if (d.superFinUnpay && window.confirm('إرجاع هذا البند إلى «لم يُدفع»؟ سيُحذف من الأرباح والصندوق حتى يُدفع من جديد.')) {
          financeAction(() => sb.rpc('finance_set_expense_paid', { p_id: d.superFinUnpay, p_paid: false }), null, 'أُعيد البند إلى «لم يُدفع»');
        }
        if (d.superFinConfirm && window.confirm('تأكيد أن هذه الحركة تمت فعلًا؟ لا يستطيع المدرب تعديلها بعد التأكيد.')) {
          financeAction(() => sb.rpc('finance_confirm_custody', { p_id: d.superFinConfirm }));
        }
        if (d.superFinClose && window.confirm('إقفال ' + D.monthName(d.superFinClose) + '؟ لن تُعدَّل حركات هذا الشهر حتى يُعاد فتحه.')) {
          financeAction(() => sb.rpc('finance_close_month', { p_month: d.superFinClose + '-01' }));
        }
        if (d.superFinReopen && window.confirm('إعادة فتح ' + D.monthName(d.superFinReopen) + ' للتعديل؟')) {
          financeAction(() => sb.rpc('finance_reopen_month', { p_month: d.superFinReopen + '-01' }));
        }
      }
      if (control.dataset.superPlayer) showPlayer(control.dataset.superPlayer);
      if (control.dataset.superReport) showReport(control.dataset.superReport);
      if (control.dataset.superPage) {
        const key = control.dataset.superPage;
        state.page[key] = Math.max(0, (state.page[key] || 0) + Number(control.dataset.step));
        render();
      }
      if (control.dataset.superExport && state.output?.rows.length) {
        if (state.output.moneyColumn !== undefined && !can('finance')) return;
        const out = state.output;
        if (control.dataset.superExport === 'xlsx') {
          window.AZM_SUPERVISOR_EXPORT.excel(out, 'azm-' + state.dataset.period.start);
        } else {
          const body = table(out.columns, out.rows.map(row => row.map((cell, index) =>
            escape(index === out.moneyColumn ? money(cell) : cell ?? '—'))));
          window.AZM_SUPERVISOR_EXPORT.print(out.title, state.dataset.period.label, body);
        }
      }
    });
    function pickFinanceMonth(value) {
      if (value === 'all') periodSelection.mode = 'all';
      else { periodSelection.mode = 'month'; periodSelection.month = value; }
      state.page = {};
      load();
    }
    shell.addEventListener('change', event => {
      const target = event.target;
      if (target.matches('[data-super-fin-pick]') && state.tab === 'finance') pickFinanceMonth(target.value);
      if (target.matches('[data-super-fin-form="add"] [name="status"]')) {
        const day = target.form.querySelector('[data-paid-day]');
        day.hidden = target.value !== 'paid';
      }
    });
    // التقرير المالي المنسّق (صفحة A4 جاهزة للحفظ PDF)
    function openFinanceReport() {
      const data = state.dataset, model = data.model, period = data.period;
      const list = periodMonths(period);
      if (!list.length) return;
      const prevList = previousMonths(list);
      const actorName = id => { const a = data.actors.get(id); return a?.full_name || a?.username || 'المدرب'; };
      window.AZM_FINANCE_REPORT.open({ model, list, prevList, label: period.label, prevLabel: prevList.length ? periodTitle(prevList) : '',
        partial: list.includes(currentMonth), today: now, actorName, logo: new URL('../assets/azm-logo.png', location.href).href });
    }
    shell.addEventListener('submit', event => {
      const form = event.target;
      if (form.matches('[data-super-fin-form]')) { event.preventDefault(); submitFinanceForm(form); return; }
      if (form.matches('[data-super-uni-filter]')) {
        event.preventDefault();
        const v = new FormData(form);
        state.uni = { search: String(v.get('search') || '').trim(), status: String(v.get('status') || ''), size: String(v.get('size') || '') };
        state.page.uniforms = 0; render(); return;
      }
      if (form.matches('[data-super-player-filter]')) {
        event.preventDefault();
        const values = new FormData(form);
        state.search = String(values.get('search') || '').trim();
        state.group = String(values.get('group') || '');
        state.filter = String(values.get('filter') || '');
        state.page.players = 0;
        render();
      }
      if (form.matches('[data-super-fin-filter]')) {
        event.preventDefault();
        const values = new FormData(form);
        state.fin = { search: String(values.get('search') || '').trim(), method: String(values.get('method') || ''),
          status: String(values.get('status') || ''), group: String(values.get('group') || '') };
        state.page.finance = 0;
        render();
      }
      if (form.matches('[data-super-mv-filter]')) {
        event.preventDefault();
        state.mv.q = String(new FormData(form).get('q') || '').trim();
        state.page.moves = 0;
        render();
        return;
      }
      if (form.matches('[data-super-period]')) {
        event.preventDefault();
        const values = new FormData(form);
        periodSelection.month = String(values.get('month') || currentMonth);
        periodSelection.mode = String(values.get('mode') || 'month');
        const kind = values.get('kind');
        if (Object.hasOwn(reportTypes, kind) && (kind !== 'finance' || can('finance'))) state.reportKind = kind;
        state.page = {};
        load();
      }
    });
    await load(startTab && (can(startTab) || startTab === 'more' || startTab === 'inbox') ? startTab : undefined);
  }

  window.AZM_SUPERVISOR = { open };
})();
