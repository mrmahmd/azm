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
    sessions: 'الحصص', attendance: 'الحضور', monthly_reports: 'التقارير الشهرية'
  };
  const actions = { insert: 'إضافة', update: 'تحديث', delete: 'حذف' };
  const scoreLabels = { ball: 'التحكم بالكرة', pass: 'التمرير', shot: 'التسديد', fitness: 'اللياقة', discipline: 'الانضباط' };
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
      fin: { method: '', status: '', group: '', search: '' }, financeView: 'subscriptions'
    };

    root.innerHTML = '<div class="shell supervisor-shell"><aside class="side"><div class="side-head">' +
      '<img src="../assets/azm-logo.webp" alt=""><div><b>أكاديمية عزم</b><span>لوحة المشرف العام</span></div></div>' +
      '<nav aria-label="أقسام المشرف العام">' + granted.map(key => '<a href="#super-' + key + '" data-super-tab="' +
        key + '">' + tabs[key] + '</a>').join('') + '</nav></aside><main class="main"><div class="topbar">' +
      '<div class="who"><img src="../assets/azm-logo.webp" alt=""><div><h1>' + escape(profile.full_name) + '</h1>' +
      '<p class="muted">المشرف العام</p></div></div><div class="super-tools"><span class="super-mode">اطلاع فقط</span>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-super-refresh>تحديث</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button></div></div>' +
      '<p class="super-note" role="status" data-super-fin-update hidden></p>' +
      '<div class="super-content"></div></main><dialog class="super-dialog" aria-labelledby="super-detail-title"></dialog></div>';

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
      const [players, groups, subscriptionRows] = await Promise.all([read.roster(), read.groups(), read.subscriptions()]);
      return {
        players, groups, subscriptionRows, playerIndex: D.index(players), groupIndex: D.index(groups),
        subscriptionIndex: D.index(subscriptionRows), stats: D.subscriptionStats(subscriptionRows, players, now)
      };
    }
    async function fetchData(tab) {
      const periodMode = tab === 'overview' ? 'month' : periodSelection.mode;
      const period = D.periodFor(tab === 'overview' ? currentMonth : periodSelection.month, periodMode, now);
      const jobs = { first: base() };
      if (tab === 'players' || tab === 'finance') jobs.parents = read.parents();
      if (tab === 'finance' || tab === 'subscriptions' || tab === 'overview') jobs.settings = read.settings(['offer_seats']);
      if (tab === 'finance') {
        jobs.items = read.financeItems();
        if (expenses) jobs.expenses = expenses.read(sb, period.start, period.through).catch(() => null);
      }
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
      const actorIds = [...(result.finance ? result.finance.payments.map(row => row.recorded_by) : []), ...(result.items || []).map(row => row.payment?.recorded_by)];
      const actors = tab !== 'overview' && actorIds.some(Boolean) ? await read.paymentActors([...new Set(actorIds.filter(Boolean))]) : [];
      return { ...shared, ...result, period, periodMode, actors: D.index(actors), parents: D.index(parents || []) };
    }
    async function load(tab = state.tab) {
      if (!can(tab)) return;
      const version = ++state.sequence;
      const keepFinance = tab === 'finance' && state.tab === tab && state.dataset;
      state.tab = tab;
      for (const link of shell.querySelectorAll('[data-super-tab]')) {
        const selected = link.dataset.superTab === tab;
        link.classList.toggle('on', selected);
        if (selected) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      financeUpdate.hidden = !keepFinance;
      financeUpdate.textContent = keepFinance ? 'جاري تحديث بيانات المالية…' : '';
      if (!keepFinance) {
        state.output = null;
        state.dataset = null;
        content.innerHTML = title() + '<p class="super-note" role="status">جاري تحديث البيانات…</p>';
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
      if (fin) tiles.splice(1, 0, ['إيراد الشهر المحصّل', money(fin.collected), colors[0]]);
      const trend = D.monthSeries(currentMonth).filter(month => month >= openingMonth && now >= openingDay).map(month => [
        D.monthName(month), D.newPlayers(stats.history, D.periodFor(month, 'month', now)).length
      ]);
      const assigned = D.groupBy(stats.items.filter(item => item.player.status === 'active'), item => item.player.group_id);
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
          escape(player.full_name), escape(person(data.parents.get(player.parent_id))), escape(groupName(data, player.group_id)),
          badge(subscriptionState), rowButton('player', player.id, 'عرض الملف')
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
        labelSelect('الفترة', 'mode', [['month', 'شهر'], ['quarter', 'ربع سنة'], ['year', 'سنة']], periodSelection.mode) +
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

    const methodNames = { salla: 'سلة', cash: 'كاش', card: 'بطاقة' };
    const monthsNames = { 1: 'شهر', 2: 'شهرين', 6: '6 شهور', 12: 'سنة' };
    const finStates = { unregistered: ['مدفوع، ولي الأمر ما سجّلش', 'warn'], waiting: ['مستني التفعيل أو المجموعة', 'info'], upcoming: ['لسه ما بدأش', 'info'], live: ['شغّال', 'ok'], ended: ['خلص', 'off'] };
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
    function financeNav(period) {
      return title(period.label) + (expenses ? '<nav class="parent-tabs finance-tabs" aria-label="أقسام المالية">' +
        [['subscriptions', 'الاشتراكات'], ['expenses', 'المصروفات']].map(([key, label]) =>
          '<button type="button" data-super-fin-view="' + key + '" aria-pressed="' + (state.financeView === key) + '"' +
          (state.financeView === key ? ' class="on"' : '') + '>' + label + '</button>').join('') + '</nav>' : '') + periodForm(false);
    }
    function financeExpenses(data) {
      state.output = null;
      const rows = data.expenses;
      const header = financeNav(data.period);
      const ledger = card('تفاصيل المصروفات المدفوعة', expenses.ledger(rows, escape));
      if (rows === null) return header + ledger;
      const categories = new Map();
      let total = 0, largest = null;
      for (const item of rows) {
        const cents = Math.round(Number(item.amount) * 100);
        total += cents;
        const category = expenses.categoryName(item.category);
        categories.set(category, (categories.get(category) || 0) + cents);
        if (!largest || Number(item.amount) > Number(largest.amount)) largest = item;
      }
      const chartRows = [...categories].sort((a, b) => b[1] - a[1]).map(([category, cents]) => [category, cents / 100]);
      const metrics = [
        ['إجمالي المصروفات المدفوعة', money(total / 100), colors[0]],
        ['عدد المصروفات', num(rows.length), colors[2]],
        ['أكبر مصروف', money(largest ? Number(largest.amount) : null), colors[1], largest?.description]
      ];
      return header + '<div class="super-fin-summary">' + kpis(metrics, 'super-fin-kpis') + '</div>' +
        (chartRows.length ? card('المصروفات حسب الفئة', chart(chartRows, false, true)) : '') +
        '<div class="super-section">' + ledger + '</div>';
    }
    function finance(data) {
      if (expenses && state.financeView === 'expenses') return financeExpenses(data);
      const period = data.period;
      const sum = list => list.reduce((total, item) => total + (Number(item.amount) || 0), 0);
      const paidDay = item => D.today(new Date(item.payment.paid_at));
      const items = (data.items || []).filter(item => item.payment && item.amount != null);
      // الإيراد بتاريخ الدفع، والدفعات اللي قبل الافتتاح (حجوزات مقدّمة) تتحسب في شهر الافتتاح
      const revenueDay = item => { const day = paidDay(item); return day < openingMonthStart ? openingMonthStart : day; };
      const within = (list, p) => list.filter(item => { const day = revenueDay(item); return day >= p.start && day <= p.through; });
      const current = within(items, period);
      const revenue = sum(current);
      const previousMonth = D.monthSeries(period.start.slice(0, 7), 2)[0];
      const previous = data.periodMode === 'month' && previousMonth >= openingMonth
        ? sum(within(items, D.periodFor(previousMonth, 'month', now))) : 0;
      const change = previous ? Math.round((revenue - previous) / previous * 100) : null;
      const unregistered = items.filter(item => item.order?.status === 'available');
      const amountBySub = new Map(items.filter(item => item.subscription_id).map(item => [item.subscription_id, Number(item.amount)]));
      const soon = data.stats.items.filter(entry => entry.row && !entry.upcoming && entry.row.end_date >= now && entry.row.end_date <= D.offsetDay(now, 30));
      const expected = soon.reduce((total, entry) => total + (amountBySub.get(entry.row.id) || 0), 0);
      const seatLimit = data.settings?.offer_seats;
      const offerUsed = items.filter(item => item.is_offer).length;
      const tiles = [
        ['إيراد الفترة', money(revenue), colors[0]],
        ['مقارنة بالشهر اللي فات', change == null ? '—' : (change > 0 ? '+' : '') + num(change) + '%', change != null && change < 0 ? colors[4] : colors[1]],
        ['اشتراكات مدفوعة', num(current.length), colors[2]],
        ['متوسط الاشتراك', money(current.length ? revenue / current.length : null), colors[3]],
        ['مدفوع وولي الأمر ما سجّلش', money(sum(unregistered)), colors[4], num(unregistered.length) + ' اشتراك'],
        ['متوقع تجديده خلال 30 يوم', money(expected), colors[1], num(soon.length) + ' اشتراك'],
        ['مقاعد عرض التأسيس الباقية', seatLimit == null ? '—' : num(Math.max(0, seatLimit - offerUsed)), colors[0]]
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
        title: 'سجل الاشتراكات المالية', moneyColumn: 10,
        columns: ['تاريخ الدفع', 'رقم الطلب', 'الطريقة', 'النوع', 'الابن', 'ولي الأمر', 'المجموعة', 'المدة', 'من', 'إلى', 'المبلغ (ريال)', 'الحالة', 'سجّله'],
        rows: rows.map(item => {
          const player = data.playerIndex.get(item.player_id), parent = player && data.parents.get(player.parent_id), actor = data.actors.get(item.payment.recorded_by);
          return [paidDay(item), item.order?.order_no || '—', methodNames[item.order?.method] || '—', item.order?.kind === 'renewal' ? 'تجديد' : 'جديد',
            player?.full_name || 'الابن ' + item.position + ' (لم يسجّل)', parent?.full_name || item.order?.phone || '—',
            player ? groupName(data, player.group_id) : '—', monthsNames[item.months] || '—', item.start_date || '—', item.end_date || '—',
            D.number(item.amount), finStates[finState(item)][0], actor?.full_name || actor?.username || '—'];
        })
      };
      const groups = [['', 'كل المجموعات'], ...data.groups.map(row => [row.id, row.name]), ['none', 'بدون مجموعة']];
      const filters = '<form class="super-tools" data-super-fin-filter><label>بحث<input type="search" name="search" maxlength="80" value="' + escape(f.search) + '" placeholder="رقم الطلب أو الاسم أو الجوال"></label>' +
        labelSelect('الطريقة', 'method', [['', 'الكل'], ['salla', 'سلة'], ['cash', 'كاش'], ['card', 'بطاقة']], f.method) +
        labelSelect('الحالة', 'status', [['', 'الكل'], ...Object.entries(finStates).map(([key, [label]]) => [key, label])], f.status) +
        labelSelect('المجموعة', 'group', groups, f.group) + '<button class="btn btn-gold btn-sm">تصفية</button></form>';
      const methodChart = chart(['salla', 'cash', 'card'].map((key, index) => [methodNames[key], sum(current.filter(item => item.order?.method === key)), colors[index]]), false, true);
      const kindChart = chart([['اشتراكات جديدة', sum(current.filter(item => item.order?.kind !== 'renewal')), colors[1]], ['تجديدات', sum(current.filter(item => item.order?.kind === 'renewal')), colors[0]]], false, true);
      const totalRow = rows.length ? '<p class="super-total">الإجمالي <b>' + money(sum(rows)) + '</b> · ' + num(rows.length) + ' اشتراك</p>' : '';
      return financeNav(period) + '<div class="super-fin-summary">' + kpis(tiles, 'super-fin-kpis') + '</div>' +
        '<p class="super-note">المبالغ هي اللي المدرب سجّلها فعلًا لكل ابن، من لحظة إضافة الطلب، حتى لو ولي الأمر لسه ما سجّلش حسابه. الدفعات اللي قبل الافتتاح (' + fmt(openingDay) + ') محسوبة في شهر الافتتاح، وتاريخ دفعها الحقيقي ظاهر في الجدول.</p>' +
        '<div class="grid grid-2">' + card('الإيراد حسب طريقة الدفع', methodChart) + card('جديد وتجديد', kindChart) + '</div>' +
        '<div class="super-section">' + subscriptionValueByStart(data.items) + '</div>' +
        '<div class="super-section super-fin-ledger">' + card(state.output.title, filters + (rows.length ? exportButtons() : '') + outputTable(state.output, 'finance') + totalRow) + '</div>';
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
        ['نسبة التجديد', pct(D.ratio(renewal.renewed, renewal.total))], ['التقارير المنشورة', data.reports.filter(row => row.status === 'published').length]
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
      const source = new Map(data.reports.map(row => [row.player_id + '|' + row.month.slice(0, 7), row]));
      const periodStart = data.period.start.slice(0, 7);
      const periodEnd = data.period.through.slice(0, 7);
      const months = D.monthSeries(periodEnd, 12).filter(month => month >= periodStart);
      for (const [playerId, list] of data.stats.history) {
        for (const month of months) {
          const period = D.periodFor(month, 'month', now);
          const key = playerId + '|' + month;
          if (!source.has(key) && list.some(row => row.start_date <= period.through && row.end_date >= period.start)) {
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
        card('التقارير الشهرية من المدرب',
          pagination('monthly', monthly, rows => table(['اللاعب', 'المجموعة الحالية', 'الشهر', 'الحالة', 'عرض'],
            rows.map(row => {
              const player = data.playerIndex.get(row.player_id);
              return [escape(person(player)), escape(groupName(data, player?.group_id)), escape(D.monthName(row.month.slice(0, 7))),
                badge(row.status), row.id ? rowButton('report', row.id, 'عرض التقرير') : '—'];
            })))) + '</div>';
    }

    /* ---------- مبيعات الزي: مالية منفصلة عن الاشتراكات ---------- */
    const uniStates = { pending: ['مستني تأكيد الدعم', 'warn'], confirmed: ['مؤكد · مستني التسليم', 'info'], delivered: ['اتسلّم', 'ok'], rejected: ['مرفوض', 'bad'] };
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
        return [fmt(u.confirmed_at || u.created_at), u.order_no, person(player), groupName(data, player?.group_id), u.parent?.full_name || '—', u.parent?.phone || u.parent?.username || '—', u.size, (uniStates[u.status] || ['—'])[0], u.status === 'confirmed' || u.status === 'delivered' ? D.number(u.amount) : 0];
      });
      state.output = { title: 'مبيعات الزي', columns: ['التاريخ', 'رقم طلب سلة', 'اللاعب', 'المجموعة', 'ولي الأمر', 'الجوال', 'المقاس', 'الحالة', 'المبلغ (ريال)'], rows, moneyColumn: 8 };
      return title('الزي 99 ريال شامل الشراريب والشنطة') +
        kpis([['إيراد الزي', money(revenue), 'var(--gold)', num(sold.length) + ' قطعة مؤكدة'], ['إيراد الشهر', money(thisMonth), 'var(--green)', D.monthName(currentMonth)],
          ['مستني التسليم', num(all.filter(u => u.status === 'confirmed').length), 'var(--blue)', 'عند المدرب'], ['مستني تأكيد الدعم', num(all.filter(u => u.status === 'pending').length), 'var(--yellow)', '']]) +
        '<div class="grid grid-2">' + card('الإيراد آخر 6 شهور', chart(months.map(m => [D.monthName(m), sold.filter(u => monthKey(u) === m).reduce((t, u) => t + Number(u.amount || 0), 0), 'var(--gold)']), false, true)) +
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
      const nextTable = content.querySelector('.super-fin-ledger .super-table');
      if (nextTable) {
        nextTable.scrollLeft = scrollLeft;
        if (tableFocused) nextTable.focus({ preventScroll: true });
      }
    }
    function shellDialog(title, body) {
      dialog.innerHTML = '<form method="dialog"><button type="submit" class="btn btn-ghost btn-sm super-close">إغلاق</button></form>' +
        '<h2 id="super-detail-title">' + escape(title) + '</h2><div class="super-profile">' + body + '</div>';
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
        const monthly = can('reports') ? '<h3>التقارير الشهرية</h3>' + (records.length
          ? '<div class="chips">' + records.slice().reverse().map(row =>
              rowButton('report', row.id, escape(D.monthName(row.month.slice(0, 7))) + ' · ' + statuses[row.status]?.[0])).join('') + '</div>'
          : empty('لا توجد تقارير شهرية.')) : '';
        shellDialog(player.full_name, detailsGrid(fields) + monthly);
      } catch {
        if (ticket === state.detail && dialog.open) shellDialog('ملف المشترك', empty('تعذّر تحميل ملف المشترك.'));
      }
    }
    async function showReport(id) {
      if (!can('reports')) return;
      const ticket = ++state.detail;
      shellDialog('تقرير المدرب', '<p class="super-note" role="status">جاري التحميل…</p>');
      try {
        const row = await read.report(id);
        if (ticket !== state.detail || !dialog.open) return;
        if (!row) { shellDialog('تقرير المدرب', empty('التقرير غير متاح.')); return; }
        const values = Object.entries(scoreLabels).map(([key, label]) => [label, row[key] == null ? '—' : num(row[key]) + ' / 5']);
        values.push(['نقاط القوة', row.strength], ['جوانب التحسين', row.to_improve], ['الهدف القادم', row.next_goal]);
        shellDialog('تقرير المدرب · ' + D.monthName(row.month.slice(0, 7)), badge(row.status) + detailsGrid(values));
      } catch {
        if (ticket === state.detail && dialog.open) shellDialog('تقرير المدرب', empty('تعذّر تحميل التقرير.'));
      }
    }
    dialog.addEventListener('close', () => { state.detail++; dialog.replaceChildren(); });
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
      if (control.dataset.superFinView && state.tab === 'finance' && can('finance')) {
        state.financeView = control.dataset.superFinView;
        render();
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
    shell.addEventListener('submit', event => {
      const form = event.target;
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
    await load(startTab && can(startTab) ? startTab : undefined);
  }

  window.AZM_SUPERVISOR = { open };
})();
