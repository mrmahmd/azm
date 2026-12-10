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
      fin: { method: '', status: '', group: '', search: '' }, financeView: 'statement', exp: { q: '', cat: '', sort: 'date' }
    };

    root.innerHTML = '<div class="shell supervisor-shell"><aside class="side"><div class="side-head">' +
      '<img src="../assets/azm-logo.webp" alt=""><div><b>أكاديمية عزم</b><span>لوحة المشرف العام</span></div></div>' +
      '<nav aria-label="أقسام المشرف العام">' + granted.map(key => '<a href="#super-' + key + '" data-super-tab="' +
        key + '">' + tabs[key] + '</a>').join('') + '</nav></aside><main class="main"><div class="topbar">' +
      '<div class="who"><img src="../assets/azm-logo.webp" alt=""><div><h1>' + escape(profile.full_name) + '</h1>' +
      '<p class="muted">المشرف العام</p></div></div><div class="super-tools">' + (can('finance') ? '' : '<span class="super-mode">اطلاع فقط</span>') +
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
      // نفس حساب صفحة المالية: إيرادات التشغيل بتاريخ الاستلام (اشتراكات + زي + أخرى)
      const monthStat = data.model && data.model.byMonth.get(currentMonth);
      if (monthStat) tiles.splice(1, 0, ['إيرادات التشغيل هذا الشهر', money(monthStat.revenue / 100), colors[0]]);
      else if (fin) tiles.splice(1, 0, ['إيراد الشهر المحصّل', money(fin.collected), colors[0]]);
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
    const monthsNames = { 1: 'شهر', 2: 'شهران', 6: 'ستة أشهر', 12: 'سنة' };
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
    const finViews = [['statement', 'الملخص الشهري'], ['revenue', 'الإيرادات'], ['expenses', 'المصروفات'], ['custody', 'العُهدة']];
    function financeNav(period) {
      return title(period.label) + '<nav class="parent-tabs finance-tabs" aria-label="أقسام المالية">' +
        finViews.map(([key, label]) =>
          '<button type="button" data-super-fin-view="' + key + '" aria-pressed="' + (state.financeView === key) + '"' +
          (state.financeView === key ? ' class="on"' : '') + '>' + label + '</button>').join('') + '</nav>' + monthChips() + periodForm(false);
    }
    // أزرار الشهور بالاسم: الانتقال بين الشهور بضغطة واحدة
    function monthChips() {
      const months = F.monthsBetween(F.START_MONTH, currentMonth).reverse();
      const chip = (value, label, on) => '<button type="button" data-super-fin-month="' + value + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + escape(label) + '</button>';
      const isAll = periodSelection.mode === 'all';
      return '<div class="fin-chips" role="group" aria-label="اختيار الشهر">' +
        months.map(month => chip(month, D.monthName(month), !isAll && periodSelection.mode === 'month' && periodSelection.month === month)).join('') +
        chip('all', 'كل الشهور', isAll) + '</div>';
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
          const tone = name.includes('الإيرادات') ? 'in' : 'out';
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

    /* ---------- صافي الربح ---------- */
    function profitSection(model, list, prevList) {
      const p = F.profit(model, list);
      if (!p) return '';
      const pp = prevList.length ? F.profit(model, prevList) : null;
      const positive = p.realNet >= 0;
      const margin = p.margin == null ? null : Math.round(p.margin);
      const ring = margin == null ? 0 : Math.max(0, Math.min(100, Math.abs(margin)));
      const scale = Math.max(p.revenue, p.realExpenses, 1);
      const bar = (label, value, cls, note) => '<li class="wf ' + cls + '"><span class="wf-label">' + label + '</span>' +
        '<span class="wf-track"><i style="--w:' + (Math.abs(value) / scale * 100).toFixed(1) + '%"></i></span>' +
        '<span class="wf-val">' + amount(value) + '</span>' + (note ? '<small class="wf-note">' + escape(note) + '</small>' : '') + '</li>';
      const waterfall = '<ul class="waterfall">' +
        bar('الإيرادات', p.revenue, 'wf-in') +
        bar('المصروفات المدفوعة', -p.ordinary, 'wf-out') +
        (p.obligations ? bar('التزامات الفترة', -p.obligations, 'wf-due', p.unpaid ? 'منها ' + amountFmt.format(p.unpaid / 100) + ' لم تُدفع بعد' : 'مدفوعة') : '') +
        bar('صافي الربح', p.realNet, positive ? 'wf-net' : 'wf-loss') + '</ul>';
      // نقطة التعادل: كم اشتراكًا يغطي تكاليف الفترة بمتوسط سعر الاشتراك الحالي
      let breakEven = '';
      if (p.breakEven != null) {
        const done = Math.min(100, p.breakEven ? p.subs / p.breakEven * 100 : 100);
        const covered = p.subs >= p.breakEven;
        breakEven = '<div class="beven' + (covered ? ' ok' : '') + '"><div class="beven-head"><span>نقطة التعادل: اشتراكات تغطّي التكاليف</span><b>' + num(p.breakEven) + ' اشتراك</b></div>' +
          '<span class="beven-track"><i style="--w:' + done.toFixed(1) + '%"></i></span><p>' + (covered
            ? 'لديك <b>' + num(p.subs) + '</b> اشتراكًا، فالتكاليف مغطّاة، وكل اشتراك فوق <b>' + num(p.breakEven) + '</b> ربح صافٍ.'
            : 'لديك <b>' + num(p.subs) + '</b> اشتراكًا، وتحتاج <b>' + num(p.breakEven - p.subs) + '</b> اشتراكًا إضافيًا بمتوسط <bdi>' + amountFmt.format(Math.round(p.avgSub / 100)) + '</bdi> ر.س. لتغطية تكاليف الفترة.') + '</p></div>';
      }
      // اتجاه صافي الربح عبر الشهور
      const trendData = model.months.map(month => [month, F.profit(model, [month])]).filter(([, value]) => value);
      const peak = Math.max(1, ...trendData.map(([, value]) => Math.abs(value.realNet)));
      const hasNeg = trendData.some(([, value]) => value.realNet < 0);
      const trend = '<div class="ptrend' + (hasNeg ? ' has-neg' : '') + '" role="img" aria-label="صافي الربح لكل شهر">' + trendData.map(([month, value]) => {
        const h = Math.max(4, Math.abs(value.realNet) / peak * 100).toFixed(1);
        const neg = value.realNet < 0;
        return '<div class="ptrend-col' + (list.includes(month) ? ' on' : '') + (neg ? ' neg' : '') + '"><span class="ptrend-val">' + amount(value.realNet) + '</span>' +
          '<span class="ptrend-bar"><span class="up">' + (neg ? '' : '<i style="--h:' + h + '%"></i>') + '</span>' + (hasNeg ? '<span class="dn">' + (neg ? '<i style="--h:' + h + '%"></i>' : '') + '</span>' : '') +
          '</span><span class="ptrend-m">' + escape(D.monthName(month)) + '</span></div>';
      }).join('') + '</div>';
      const verdict = positive ? (p.realNet ? 'الأكاديمية رابحة في هذه الفترة' : 'الفترة متعادلة') : 'الفترة خاسرة، والفرق يغطّيه التمويل';
      return '<section class="card profit-card"><div class="profit-head"><div><h3>صافي الربح</h3><p class="muted">الإيرادات ناقص كل تكاليف الفترة، ومنها الالتزامات المستحقة حتى لو لم تُدفع بعد.</p></div>' +
        (pp ? changeBadge(p.realNet, pp.realNet, false) : '') + '</div>' +
        '<div class="profit-grid"><div class="profit-hero ' + (positive ? 'pos' : 'neg') + '">' +
        '<div class="ring" style="--p:' + ring + '"><div><b><bdi dir="ltr">' + (margin == null ? '—' : margin + '%') + '</bdi></b><small>هامش الربح</small></div></div>' +
        '<div class="profit-figure"><span>' + verdict + '</span><strong>' + amount(p.realNet) + '<em>ر.س.</em></strong>' +
        '<small>الربح النقدي (ما دُفع فعلًا): <bdi>' + amount(p.cashNet) + '</bdi></small></div></div>' + waterfall + '</div>' +
        '<div class="profit-foot">' + breakEven + (trendData.length > 1 ? '<div class="ptrend-wrap"><span class="ptrend-title">صافي الربح شهريًا</span>' + trend + '</div>' : '') + '</div></section>';
    }

    /* ---------- سجل المصروفات المنظّم ---------- */
    function expenseLedger(paid) {
      const f = state.exp;
      const needle = normalize(f.q);
      const used = [...new Set(paid.map(entry => entry.category))];
      let rows = paid.filter(entry => (!f.cat || entry.category === f.cat) && (!needle || normalize(entry.ref).includes(needle)));
      rows = rows.slice().sort(f.sort === 'amount' ? (a, b) => b.amount - a.amount : (a, b) => b.day.localeCompare(a.day));
      const total = rows.reduce((t, entry) => t + entry.amount, 0);
      state.output = {
        title: 'سجل المصروفات المدفوعة', moneyColumn: 5,
        columns: ['تاريخ الصرف', 'الشهر المالي', 'الفئة', 'البيان', 'مصدر الصرف', 'المبلغ (ريال)'],
        rows: rows.map(entry => [entry.day, D.monthName(entry.month), F.categoryName(entry.category), entry.ref, expenses.sources[entry.source] || expenses.sources.academy, entry.amount / 100])
      };
      const chips = '<div class="fin-chips exp-chips" role="group" aria-label="تصفية حسب الفئة">' +
        '<button type="button" data-super-exp-cat=""' + (!f.cat ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>الكل <small>' + num(paid.length) + '</small></button>' +
        used.map(key => '<button type="button" data-super-exp-cat="' + key + '" style="--cc:' + catColor(key) + '"' + (f.cat === key ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><i></i>' +
          escape(F.categoryName(key)) + ' <small>' + num(paid.filter(entry => entry.category === key).length) + '</small></button>').join('') + '</div>';
      const tools = '<form class="ftools" data-super-exp-filter><label class="fsearch"><span class="sr-only">بحث في البيان</span><input type="search" name="q" maxlength="80" value="' +
        escape(f.q) + '" placeholder="ابحث في البيان…"></label>' +
        '<label class="fsort">الترتيب<select name="sort"><option value="date"' + (f.sort !== 'amount' ? ' selected' : '') + '>الأحدث أولًا</option><option value="amount"' +
        (f.sort === 'amount' ? ' selected' : '') + '>الأعلى مبلغًا</option></select></label><button class="btn btn-gold btn-sm">بحث</button></form>';
      if (!rows.length) return chips + tools + empty(paid.length ? 'لا توجد بنود مطابقة للبحث.' : 'لا توجد مصروفات مدفوعة في الفترة.');
      const line = entry => '<tr><td>' + dayCell(entry.day) + '</td><td class="fdesc"><b>' + escape(entry.ref) + '</b>' +
        (entry.row.settled_at ? '<small>التزام سُدِّد</small>' : '') + '</td><td>' + catChip(entry.category) + '</td><td>' +
        (entry.source === 'custody' ? '<span class="fsrc custody">من العُهدة</span>' : '<span class="fsrc">الأكاديمية</span>') + '</td><td class="fnum">' + amount(entry.amount) + '</td></tr>';
      let body = '';
      if (f.sort === 'amount') body = rows.map(line).join('');
      else {
        const months = [...new Set(rows.map(entry => entry.month))];
        body = months.map(month => {
          const list = rows.filter(entry => entry.month === month);
          const subtotal = list.reduce((t, entry) => t + entry.amount, 0);
          return '<tr class="fgroup"><th colspan="4" scope="rowgroup">' + escape(D.monthName(month)) + ' <small>' + num(list.length) + ' بند</small></th><td class="fnum">' + amount(subtotal) + '</td></tr>' +
            list.map(line).join('');
        }).join('');
      }
      return chips + tools + exportButtons() +
        '<div class="ftable-wrap" role="region" aria-label="سجل المصروفات المدفوعة" tabindex="0"><table class="ftable ftable-exp"><thead><tr><th scope="col">التاريخ</th><th scope="col">البيان</th>' +
        '<th scope="col">الفئة</th><th scope="col">مصدر الصرف</th><th scope="col" class="fnum">المبلغ <small>ر.س.</small></th></tr></thead><tbody>' + body +
        '</tbody><tfoot><tr><th colspan="4" scope="row">الإجمالي <small>' + num(rows.length) + ' بند</small></th><td class="fnum">' + amount(total) + '</td></tr></tfoot></table></div>';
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

    /* ---------- الملخص الشهري: قائمة دخل برصيد متراكم ---------- */
    function financeStatement(data) {
      const model = data.model, period = data.period;
      const list = periodMonths(period);
      const cur = F.combine(model, list);
      const header = financeNav(period) + missingNote(model);
      if (!cur) { state.output = null; return header + card('الملخص الشهري', empty('لا توجد حركات مالية قبل نوفمبر 2026 (شهر التأسيس).')); }
      const prevList = previousMonths(list), prev = prevList.length ? F.combine(model, prevList) : null;
      const label = period.label + (cur.partial ? ' (حتى اليوم)' : '');
      const tiles = [
        { label: 'رصيد الصندوق بنهاية الفترة', value: cur.closing, tone: cur.closing < 0 ? 'red' : 'gold', hero: true, sub: 'رصيد أول الفترة ' + amountFmt.format(cur.opening / 100) + ' ر.س.',
          badge: prev ? changeBadge(cur.closing, prev.closing, false) : '' },
        { label: 'إيرادات التشغيل', value: cur.revenue, tone: 'green', sub: num(cur.subscriptionCount) + ' اشتراك · ' + num(cur.uniformCount) + ' قطعة زي', badge: prev ? changeBadge(cur.revenue, prev.revenue, false) : '' },
        { label: 'المصروفات المدفوعة', value: cur.expenses, tone: 'red', sub: num(cur.expenseCount) + ' بند', badge: prev ? changeBadge(cur.expenses, prev.expenses, true) : '' },
        { label: 'التمويل والدعم', value: cur.funding, tone: 'blue', sub: 'لا يدخل في الربح' },
        { label: 'مستحقات غير مدفوعة', value: cur.outstanding, tone: cur.outstanding ? 'amber' : 'green', sub: cur.outstanding ? 'الصندوق بعد سدادها ' + amountFmt.format((cur.closing - cur.outstanding) / 100) + ' ر.س.' : 'لا توجد' }
      ];
      const categoriesUsed = [...new Set([...cur.expenseByCategory.keys(), ...(prev ? prev.expenseByCategory.keys() : [])])]
        .sort((a, b) => (cur.expenseByCategory.get(b) || 0) - (cur.expenseByCategory.get(a) || 0));
      const line = (name, key, kind = '') => [name, cur[key], prev ? prev[key] : null, kind];
      const lines = [
        ['رصيد أول الفترة', cur.opening, prev ? prev.opening : null, 'muted'],
        ['الإيرادات', null, null, 'head'],
        line('اشتراكات', 'subscriptions'), line('مبيعات الزي', 'uniforms'), line('إيرادات أخرى', 'other'),
        line('إجمالي الإيرادات', 'revenue', 'total'),
        ['المصروفات المدفوعة', null, null, 'head'],
        ...categoriesUsed.map(key => [F.categoryName(key), cur.expenseByCategory.get(key) || 0, prev ? prev.expenseByCategory.get(key) || 0 : null, 'expense']),
        line('إجمالي المصروفات', 'expenses', 'total expense'),
        line('صافي التشغيل', 'net', 'total strong net'),
        line('التمويل والدعم', 'funding', 'nobadge'),
        line('رصيد آخر الفترة', 'closing', 'total strong gold'),
        line('مستحقات غير مدفوعة بنهاية الفترة', 'outstanding', 'muted')
      ];
      const prevLabel = prev ? (prevList.length === 1 ? D.monthName(prevList[0]) : D.monthName(prevList[0]) + ' – ' + D.monthName(prevList[prevList.length - 1])) : '';
      const statement = statementTable(lines, prev, label, prevLabel, cur);
      state.output = {
        title: 'الملخص المالي · ' + period.label, moneyColumn: undefined,
        columns: ['البند', label, ...(prev ? ['الفترة السابقة'] : [])],
        rows: lines.filter(item => item[3] !== 'head').map(([name, value, before, kind]) => {
          const sign = kind.includes('expense') ? -1 : 1;
          return [name, value == null ? '' : sign * value / 100, ...(prev ? [before == null ? '' : sign * before / 100] : [])];
        })
      };
      // جدول تطوّر كل الشهور مع الإقفال
      const canClose = model.missing.indexOf('إقفال الشهر') < 0;
      const monthRows = model.months.slice().reverse().map(month => {
        const s = model.byMonth.get(month), closed = model.closures.get(month);
        const finished = month < currentMonth;
        const action = !canClose ? '—' : closed
          ? '<span class="st st-ok">مُقفل</span> <button class="btn btn-ghost btn-sm" type="button" data-super-fin-reopen="' + month + '">إعادة فتح</button>'
          : finished ? '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-close="' + month + '">إقفال الشهر</button>' : '<span class="st st-info">جارٍ</span>';
        const real = F.profit(model, [month]);
        return '<tr><th scope="row">' + escape(s.label) + '</th><td class="fnum">' + amount(s.revenue) + '</td><td class="fnum">' + amount(s.expenses) + '</td><td class="fnum">' + amount(real ? real.realNet : s.net) + '</td><td class="fnum">' +
          amount(s.funding) + '</td><td class="fnum fstrong">' + amount(s.closing) + '</td><td class="fnum">' + amount(s.outstanding) + '</td><td>' + action + '</td></tr>';
      }).join('');
      const monthsTable = '<div class="ftable-wrap fin-months" role="region" aria-label="تطوّر الشهور" tabindex="0"><table class="ftable"><thead><tr><th scope="col">الشهر</th><th scope="col" class="fnum">الإيرادات</th>' +
        '<th scope="col" class="fnum">المصروفات المدفوعة</th><th scope="col" class="fnum">صافي الربح</th><th scope="col" class="fnum">التمويل</th><th scope="col" class="fnum">رصيد آخر الشهر</th><th scope="col" class="fnum">مستحقات</th><th scope="col">الحالة</th></tr></thead><tbody>' +
        monthRows + '</tbody></table></div><p class="super-note">الشهر المُقفل لا تُعدَّل حركاته (دفعات ومصروفات وعُهد) حتى يُعاد فتحه.</p>';
      const dueNow = model.obligations.filter(row => row.status === 'due');
      const reviewItems = [
        ...dueNow.map(row => ['التزام غير مدفوع', row.description + ' · ' + amountFmt.format(Number(row.amount)) + ' ر.س.', 'expenses']),
        ...model.review.map(entry => ['دفعة بلا لاعب مسجّل', entry.ref + ' · ' + entry.who + ' · ' + amountFmt.format(entry.amount / 100) + ' ر.س.', 'revenue']),
        ...model.entries.filter(entry => entry.source === 'manual' && entry.type === 'subscription' && !entry.player_id)
          .map(entry => ['اشتراك قبل المنصة غير مربوط بلاعب', entry.who + ' · ' + amountFmt.format(entry.amount / 100) + ' ر.س.', 'revenue'])
      ];
      const reviewCard = card('تحتاج مراجعة', reviewItems.length ? '<ul class="fin-review">' + reviewItems.map(([kind, text, view]) =>
        '<li><span class="st st-warn">' + kind + '</span><span>' + escape(text) + '</span><button class="btn btn-ghost btn-sm" type="button" data-super-fin-view="' + view + '">عرض</button></li>').join('') + '</ul>'
        : empty('كل الحركات مكتملة ومطابقة.'));
      return header + finCards(tiles, 'fcards-statement') + profitSection(model, list, prevList) +
        card('قائمة الدخل · ' + escape(label), exportButtons() + statement +
          '<p class="super-note">كل حركة محسوبة بتاريخها الفعلي، وما قبل 1 نوفمبر 2026 محسوب في نوفمبر (شهر التأسيس). التمويل لا يدخل في صافي التشغيل، والمستحقات غير المدفوعة لا تُخصم من الصندوق حتى تُدفع.</p>') +
        '<div class="grid grid-2 super-section">' + card('المصروفات حسب الفئة', categorySplit(model.entries.filter(entry => entry.type === 'expense' && list.includes(entry.month)))) +
        card('مصادر الأموال', sourceSplit(cur)) + '</div>' +
        '<div class="super-section">' + card('تطوّر الشهور', monthsTable) + '</div>' +
        '<div class="super-section">' + reviewCard + '</div>';
    }

    /* ---------- الإيرادات ---------- */
    function finance(data) {
      const view = state.financeView;
      const html = view === 'statement' ? financeStatement(data) : view === 'expenses' ? financeExpenses(data) : view === 'custody' ? financeCustody(data) : financeRevenue(data);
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
      const soon = data.stats.items.filter(entry => entry.row && !entry.upcoming && entry.row.end_date >= now && entry.row.end_date <= D.offsetDay(now, 30));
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
          return [paidDay(item), item.order?.order_no || '—', methodNames[item.order?.method] || '—', item.order?.kind === 'renewal' ? 'تجديد' : 'جديد',
            player?.full_name || 'الابن ' + item.position + ' (لم يُسجَّل)', parent?.full_name || item.order?.phone || '—',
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
      return financeNav(period) + missingNote(model) + finCards(tiles, 'fcards-revenue') +
        '<p class="super-note">مبالغ الاشتراكات هي التي سجّلها المدرب لكل ابن منذ إضافة الطلب، ولو لم يسجّل وليّ الأمر حسابه بعد. الإيراد يُحسب بتاريخ الاستلام الفعلي، وما قبل 1 نوفمبر 2026 محسوب في نوفمبر.</p>' +
        '<div class="grid grid-2">' + card('اشتراكات المنصة حسب طريقة الدفع', methodChart) + card('جديد وتجديد', kindChart) + '</div>' +
        '<div class="super-section">' + extraCard + '</div>' +
        '<div class="super-section super-fin-ledger">' + card(state.output.title, filters + (rows.length ? exportButtons() : '') + outputTable(state.output, 'finance') + totalRow) + '</div>' +
        '<div class="super-section">' + subscriptionValueByStart(data.items) + '</div>';
    }

    /* ---------- المصروفات والالتزامات ---------- */
    function financeExpenses(data) {
      state.output = null;
      const model = data.model, period = data.period;
      const header = financeNav(period) + missingNote(model);
      const inPeriod = entry => entry.month >= period.start.slice(0, 7) && entry.month <= period.through.slice(0, 7);
      const paid = model.entries.filter(entry => entry.type === 'expense' && inPeriod(entry));
      const list = periodMonths(period), prevList = previousMonths(list);
      const prevPaid = prevList.length ? model.entries.filter(entry => entry.type === 'expense' && prevList.includes(entry.month)) : null;
      const total = paid.reduce((t, entry) => t + entry.amount, 0);
      const prevTotal = prevPaid ? prevPaid.reduce((t, entry) => t + entry.amount, 0) : null;
      const fromCustody = paid.filter(entry => entry.source === 'custody').reduce((t, entry) => t + entry.amount, 0);
      const largest = paid.reduce((top, entry) => !top || entry.amount > top.amount ? entry : top, null);
      const byCat = [...paid.reduce((map, entry) => map.set(entry.category, (map.get(entry.category) || 0) + entry.amount), new Map())].sort((a, b) => b[1] - a[1]);
      const dueRows = model.obligations.slice().sort((a, b) => (a.status === 'due' ? 0 : 1) - (b.status === 'due' ? 0 : 1) || b.report_month.localeCompare(a.report_month));
      const dueList = dueRows.filter(row => row.status === 'due');
      const dueTotal = dueList.reduce((sum, row) => sum + F.cents(row.amount), 0);
      const days = Math.max(1, Math.round((new Date(period.through + 'T00:00Z') - new Date(period.start + 'T00:00Z')) / 864e5) + 1);
      const cards = finCards([
        { label: 'إجمالي المصروفات المدفوعة', value: total, tone: 'red', hero: true, sub: num(paid.length) + ' بند · متوسط البند ' + (paid.length ? amountFmt.format(Math.round(total / paid.length) / 100) : '0') + ' ر.س.',
          badge: prevTotal != null ? changeBadge(total, prevTotal, true) : '' },
        { label: 'أكبر فئة', text: byCat.length ? F.categoryName(byCat[0][0]) : '—', tone: 'amber', sub: byCat.length ? amountFmt.format(byCat[0][1] / 100) + ' ر.س. · ' + Math.round(byCat[0][1] / total * 100) + '% من المصروفات' : '' },
        { label: 'أكبر بند', value: largest ? largest.amount : 0, tone: 'gold', sub: largest ? largest.ref : 'لا يوجد' },
        { label: 'متوسط الصرف اليومي', value: Math.round(total / days / 100) * 100, tone: 'blue', sub: 'على ' + num(days) + ' يومًا' },
        fromCustody ? { label: 'من عُهدة المدرب', value: fromCustody, tone: 'blue', sub: Math.round(fromCustody / total * 100) + '% من المصروفات' } : null,
        { label: 'التزامات غير مدفوعة', value: dueTotal, tone: dueTotal ? 'amber' : 'green', sub: dueList.length ? num(dueList.length) + ' بند بانتظار الدفع' : 'لا توجد' }
      ], 'fcards-expenses');
      const canManage = !model.missing.includes('الالتزامات المستحقة');
      const dueTable = dueRows.length ? '<div class="ftable-wrap" role="region" aria-label="الالتزامات" tabindex="0"><table class="ftable"><thead><tr><th scope="col">عن شهر</th><th scope="col">البيان</th>' +
        '<th scope="col">الفئة</th><th scope="col">الحالة</th><th scope="col" class="fnum">المبلغ <small>ر.س.</small></th><th scope="col">إجراء</th></tr></thead><tbody>' + dueRows.map(row =>
          '<tr' + (row.status === 'due' ? ' class="frow-due"' : '') + '><td><b>' + escape(D.monthName(row.report_month.slice(0, 7))) + '</b></td><td class="fdesc"><b>' + escape(row.description) + '</b></td><td>' + catChip(row.category) +
          '</td><td>' + (row.status === 'due' ? '<span class="st st-warn">لم يُدفع</span>' : '<span class="st st-ok">مدفوع</span><small class="fsub">' + escape(fmt(row.paid_on)) + '</small>') +
          '</td><td class="fnum">' + amount(F.cents(row.amount)) + '</td><td>' + (!canManage ? '—' : row.status === 'due'
            ? '<button class="btn btn-gold btn-sm" type="button" data-super-fin-pay="' + escape(row.id) + '">تم الدفع</button>'
            : '<button class="btn btn-ghost btn-sm" type="button" data-super-fin-unpay="' + escape(row.id) + '">لم يُدفع</button>') + '</td></tr>').join('') +
        '</tbody></table></div>' : empty('لا توجد التزامات مسجّلة.');
      const obligations = '<section class="card"><div class="fcard-head"><h3>الالتزامات (الإيجار وغيره)</h3>' +
        (canManage ? '<button class="btn btn-gold btn-sm" type="button" data-super-fin-obligation>إضافة التزام</button>' : '') + '</div>' +
        dueTable + '<p class="super-note">الالتزام لا يُخصم من الصندوق حتى تضغط «تم الدفع» وتحدّد تاريخ الدفع؛ عندها يدخل في مصروفات الشهر الذي دُفع فيه.</p></section>';
      const ledger = expenseLedger(paid);
      return header + cards +
        '<div class="super-section">' + card('توزيع المصروفات', categorySplit(paid)) + '</div>' +
        '<div class="super-section">' + obligations + '</div>' +
        '<div class="super-section">' + card('سجل المصروفات المدفوعة', ledger) + '</div>';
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
    function financeForm(kind, id) {
      const today = now;
      if (kind === 'pay') {
        const row = state.dataset.model.obligations.find(item => item.id === id);
        if (!row) return;
        shellDialog('تأكيد دفع التزام', '<p>' + escape(row.description) + ' · <b><bdi>' + escape(sar(F.cents(row.amount))) + '</bdi></b></p>' +
          '<form class="super-tools fin-form" data-super-fin-form="pay" data-id="' + escape(id) + '"><label>تاريخ الدفع<input type="date" name="day" required max="' + today + '" value="' + today + '"></label>' +
          '<p class="form-error" role="alert"></p><button class="btn btn-gold btn-sm">تأكيد الدفع</button></form>');
      } else if (kind === 'obligation') {
        const options = Object.entries(expenses.categories).map(([key, label]) => [key, label]);
        shellDialog('إضافة التزام مستحق', '<form class="super-tools fin-form" data-super-fin-form="obligation">' +
          '<label>البيان<input name="description" maxlength="180" required placeholder="مثال: إيجار شهر 12/2026"></label>' +
          labelSelect('الفئة', 'category', options, 'rent') +
          '<label>المبلغ (ريال)<input name="amount" type="number" min="0.01" step="0.01" required></label>' +
          '<label>عن شهر<input name="month" type="month" required value="' + currentMonth + '"></label>' +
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
    const dbError = error => /مُقفل|المستقبل|غير موجود|غير مصرّح|إقفال/.test(error?.message || '') ? error.message : 'تعذّر الحفظ. حاول مرة أخرى.';
    async function financeAction(run, failTarget) {
      try {
        const { error } = await run();
        if (error) throw error;
        if (dialog.open) dialog.close();
        await load();
      } catch (error) {
        console.error(error);
        if (failTarget) failTarget.textContent = dbError(error); else window.alert(dbError(error));
      }
    }
    async function submitFinanceForm(form) {
      const values = new FormData(form), err = form.querySelector('[role="alert"]'), btn = form.querySelector('button');
      if (btn.disabled) return;
      btn.disabled = true;
      const kind = form.dataset.superFinForm;
      if (kind === 'pay') await financeAction(() => sb.rpc('finance_set_expense_paid', { p_id: form.dataset.id, p_paid: true, p_paid_on: values.get('day') }), err);
      if (kind === 'obligation') await financeAction(() => sb.rpc('finance_add_obligation', { p_description: String(values.get('description')).trim(),
        p_category: values.get('category'), p_amount: Number(values.get('amount')), p_month: values.get('month') + '-01' }), err);
      if (kind === 'income') await financeAction(() => sb.from('academy_income').insert({ kind: values.get('kind'), description: String(values.get('description')).trim(),
        payer_name: String(values.get('payer') || '').trim() || null, amount: Number(values.get('amount')), received_on: values.get('day'), method: values.get('method') || null }), err);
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
      if (control.hasAttribute('data-super-exp-cat') && state.tab === 'finance') {
        state.exp.cat = control.dataset.superExpCat;
        render();
        return;
      }
      if (control.dataset.superFinMonth && state.tab === 'finance') {
        const value = control.dataset.superFinMonth;
        if (value === 'all') periodSelection.mode = 'all';
        else { periodSelection.mode = 'month'; periodSelection.month = value; }
        state.page = {};
        load();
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
        if (d.superFinObligation !== undefined) financeForm('obligation');
        if (d.superFinIncome !== undefined) financeForm('income');
        if (d.superFinUnpay && window.confirm('إرجاع هذا الالتزام إلى «لم يُدفع»؟ سيُحذف من مصروفات الشهر الذي دُفع فيه.')) {
          financeAction(() => sb.rpc('finance_set_expense_paid', { p_id: d.superFinUnpay, p_paid: false }));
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
      if (form.matches('[data-super-exp-filter]')) {
        event.preventDefault();
        const values = new FormData(form);
        state.exp.q = String(values.get('q') || '').trim();
        state.exp.sort = values.get('sort') === 'amount' ? 'amount' : 'date';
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
    await load(startTab && can(startTab) ? startTab : undefined);
  }

  window.AZM_SUPERVISOR = { open };
})();
