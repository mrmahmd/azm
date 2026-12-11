// محرّك المالية المشترك: يجمع كل الحركات (اشتراكات المنصة، اشتراكات ما قبل المنصة، الزي، التمويل، المصروفات،
// الالتزامات المستحقة، العُهدة) ويبني قائمة شهرية برصيد متراكم.
// القاعدة: الإيراد بتاريخ استلامه. المصروف يُحسب في أرباح الشهر الذي يخصّه، ويخرج من الصندوق بتاريخ دفعه.
// وأي حركة قبل 1 نوفمبر 2026 تُحسب في نوفمبر (شهر التأسيس).
(function () {
  'use strict';

  const START = '2026-11-01';
  const START_MONTH = START.slice(0, 7);
  const dayFormat = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Riyadh' });
  const monthFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const riyadhDay = value => value ? dayFormat.format(new Date(value)) : null;
  const monthOf = day => (day < START ? START : day).slice(0, 7);
  const monthName = month => monthFormat.format(new Date(month + '-01T00:00Z'));
  const cents = value => Math.round(Number(value || 0) * 100);
  const categories = () => (window.AZM_EXPENSES && window.AZM_EXPENSES.categories) || { other: 'أخرى' };
  const categoryName = key => categories()[key] || categories().other;
  function monthAt(month, offset) {
    const [year, number] = month.split('-').map(Number);
    return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
  }
  function lastDay(month) { return new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).toISOString().slice(0, 10); }
  function monthsBetween(first, last) {
    const list = [];
    for (let month = first; month <= last; month = monthAt(month, 1)) list.push(month);
    return list;
  }

  const ITEM_FIELDS = 'id,position,months,start_date,end_date,amount,is_offer,player_id,subscription_id';
  const ITEM_JOIN = ',payment:payments(id,amount,paid_at,recorded_by,payment_method),order:salla_orders(order_no,method,kind,status,phone,created_by)';

  async function all(sb, table, fields, filter) {
    const rows = [];
    for (let offset = 0; ; offset += 500) {
      let query = sb.from(table).select(fields).order('id').range(offset, offset + 499);
      if (filter) query = filter(query);
      const { data, error } = await query;
      if (error) throw error;
      rows.push(...data);
      if (data.length < 500) return rows;
    }
  }
  async function optional(job) {
    try { return { rows: await job, ok: true }; } catch (error) { console.warn(error); return { rows: [], ok: false }; }
  }

  // تقرأ كل مصادر المالية؛ الجداول الجديدة اختيارية حتى لا تتعطل الصفحة قبل تحديث قاعدة البيانات
  async function read(sb, { custodyOnly = false } = {}) {
    // تنزيل البنود الثابتة المستحقة قبل القراءة (آمن للتكرار؛ يُتجاهل إن لم تُحدَّث القاعدة بعد)
    if (!custodyOnly) await sb.rpc('finance_apply_recurring').then(() => null, () => null);
    const expenseFields = 'id,report_month,paid_on,description,amount,category,source_note,source_ref,status,paid_from,created_by,settled_at';
    const expensesJob = all(sb, 'academy_expenses', expenseFields + ',recurring_id').then(rows => ({ rows, upgraded: true }))
      .catch(() => all(sb, 'academy_expenses', expenseFields).then(rows => ({ rows, upgraded: true })))
      .catch(() => all(sb, 'academy_expenses', 'id,report_month,paid_on,description,amount,category,source_note,source_ref,created_by')
        .then(rows => ({ rows: rows.map(row => ({ ...row, status: row.paid_on ? 'paid' : 'due', paid_from: 'academy' })), upgraded: false })));
    const custodyJob = optional(all(sb, 'custody_movements', 'id,coach_id,kind,amount,moved_on,counterparty,note,created_by,created_at,confirmed_by,confirmed_at'));
    const closuresJob = optional(sb.from('finance_closures').select('month,closed_at,closed_by').then(r => { if (r.error) throw r.error; return r.data; }));
    if (custodyOnly) {
      const [expenses, custody, closures] = await Promise.all([expensesJob, custodyJob, closuresJob]);
      return { items: [], income: { rows: [], ok: true }, expenses, uniforms: { rows: [], ok: true }, custody, closures, players: [], recurring: { rows: [], ok: false } };
    }
    const [items, income, expenses, uniforms, custody, closures, players, recurring] = await Promise.all([
      // is_free (اشتراك مجاني) جديد؛ لو قاعدة البيانات لسه ما اتحدّثتش نقرأ من غيره
      all(sb, 'order_items', ITEM_FIELDS + ',is_free' + ITEM_JOIN).catch(() => all(sb, 'order_items', ITEM_FIELDS + ITEM_JOIN)),
      optional(all(sb, 'academy_income', 'id,received_on,kind,description,payer_name,player_id,amount,method,note,source_ref,created_at')),
      expensesJob,
      optional(all(sb, 'uniform_orders', 'id,player_id,order_no,size,status,amount,confirmed_at,source,pay_method', q => q.in('status', ['confirmed', 'delivered']))),
      custodyJob, closuresJob,
      all(sb, 'players', 'id,full_name,group_id,parent_id,status'),
      optional(sb.from('recurring_expenses').select('id,name,category,amount,due_day,start_month,end_month,auto_paid,active,note,generated_through,created_at')
        .order('created_at').then(r => { if (r.error) throw r.error; return r.data; }))
    ]);
    return { items, income, expenses, uniforms, custody, closures, players, recurring };
  }

  function build(raw, now) {
    const playerName = new Map(raw.players.map(p => [p.id, p.full_name]));
    const entries = [];
    for (const item of raw.items) {
      if (!item.payment || item.amount == null) continue;
      const day = riyadhDay(item.payment.paid_at);
      if (day > now) continue;
      const registered = item.player_id && playerName.get(item.player_id);
      entries.push({
        type: 'subscription', source: 'platform', id: item.id, day, month: monthOf(day), amount: cents(item.amount ?? item.payment.amount),
        who: registered || 'الابن ' + item.position + ' (لم يُسجَّل بعد)', player_id: item.player_id, ref: item.order?.order_no || '',
        method: item.order?.method || item.payment.payment_method || '', kind: item.order?.kind === 'renewal' ? 'renewal' : item.order?.kind === 'direct' ? 'direct' : 'new',
        free: !!item.is_free,
        review: item.order?.status === 'available' ? 'مدفوع ولم يسجّل وليّ الأمر بعد' : '', item
      });
    }
    for (const row of raw.income.rows) {
      if (row.received_on > now) continue;
      entries.push({
        type: row.kind === 'funding' ? 'funding' : row.kind === 'subscription' ? 'subscription' : 'other', source: 'manual', id: row.id,
        day: row.received_on, month: monthOf(row.received_on), amount: cents(row.amount),
        who: row.payer_name || (row.player_id && playerName.get(row.player_id)) || '—', player_id: row.player_id,
        ref: row.description, method: row.method || '', kind: 'legacy', review: '', row
      });
    }
    for (const row of raw.uniforms.rows) {
      const day = riyadhDay(row.confirmed_at);
      if (!day || day > now) continue;
      entries.push({ type: 'uniform', source: 'platform', id: row.id, day, month: monthOf(day), amount: cents(row.amount),
        who: playerName.get(row.player_id) || '—', ref: row.order_no || '', method: row.pay_method || '', kind: row.size, review: '', row });
    }
    const obligations = [];
    // المصروف يُحسب في أرباح الشهر الذي يخصّه (report_month)، ويخرج من الصندوق بتاريخ دفعه (cashMonth)
    for (const row of raw.expenses.rows) {
      if (row.status === 'due' || row.settled_at) obligations.push(row);
      if (row.status !== 'paid' || !row.paid_on || row.paid_on > now) continue;
      const accrual = monthOf(row.report_month || row.paid_on);
      entries.push({ type: 'expense', source: row.paid_from || 'academy', id: row.id, day: row.paid_on, month: accrual, cashMonth: monthOf(row.paid_on),
        amount: cents(row.amount), who: '', ref: row.description, category: row.category || 'other', fixed: !!row.recurring_id, review: '', row });
    }
    const unpaid = raw.expenses.rows.filter(row => row.status === 'due');
    entries.sort((a, b) => b.day.localeCompare(a.day) || a.type.localeCompare(b.type));

    const nowMonth = now.slice(0, 7);
    const lastMonth = nowMonth < START_MONTH ? START_MONTH : nowMonth;
    const months = monthsBetween(START_MONTH, lastMonth);
    const byMonth = new Map();
    let balance = 0;
    for (const month of months) {
      const list = entries.filter(entry => entry.month === month);
      const sum = type => list.filter(entry => entry.type === type).reduce((total, entry) => total + entry.amount, 0);
      const paidExp = list.filter(e => e.type === 'expense');
      const expenseByCategory = new Map();
      for (const entry of paidExp) {
        expenseByCategory.set(entry.category, (expenseByCategory.get(entry.category) || 0) + entry.amount);
      }
      const end = lastDay(month);
      const outstanding = obligations.filter(row => row.report_month.slice(0, 7) <= month && (row.status === 'due' || row.paid_on > end))
        .reduce((total, row) => total + cents(row.amount), 0);
      const dueRows = unpaid.filter(row => monthOf(row.report_month) === month);
      const cashOut = entries.filter(entry => entry.type === 'expense' && entry.cashMonth === month).reduce((total, entry) => total + entry.amount, 0);
      const stat = {
        month, label: monthName(month), opening: balance,
        subscriptions: sum('subscription'), subscriptionCount: list.filter(e => e.type === 'subscription' && !e.free).length,
        freeCount: list.filter(e => e.type === 'subscription' && e.free).length,
        uniforms: sum('uniform'), uniformCount: list.filter(e => e.type === 'uniform').length, other: sum('other'),
        expenses: sum('expense'), expenseCount: paidExp.length, expenseByCategory,
        fixedExpenses: paidExp.filter(e => e.fixed).reduce((t, e) => t + e.amount, 0),
        due: dueRows.reduce((t, row) => t + cents(row.amount), 0), dueCount: dueRows.length,
        cashOut, funding: sum('funding'), outstanding, partial: month === nowMonth
      };
      stat.revenue = stat.subscriptions + stat.uniforms + stat.other;
      stat.net = stat.revenue - stat.expenses;
      stat.expected = stat.net - stat.due;
      stat.closing = stat.opening + stat.revenue + stat.funding - stat.cashOut;
      balance = stat.closing;
      byMonth.set(month, stat);
    }

    // العُهدة لكل مدرب: المستلم − المُعاد − المصروف من العُهدة
    const custody = new Map();
    const coachOf = id => {
      if (!custody.has(id)) custody.set(id, { coachId: id, received: 0, returned: 0, spent: 0, pending: 0, movements: [], expenses: [] });
      return custody.get(id);
    };
    for (const row of raw.custody.rows) {
      const box = coachOf(row.coach_id);
      box.movements.push(row);
      if (row.kind === 'receive') box.received += cents(row.amount); else box.returned += cents(row.amount);
      if (!row.confirmed_at) box.pending++;
    }
    for (const row of raw.expenses.rows) {
      if (row.status !== 'paid' || row.paid_from !== 'custody' || !row.created_by) continue;
      const box = coachOf(row.created_by);
      box.expenses.push(row);
      box.spent += cents(row.amount);
    }
    for (const box of custody.values()) {
      box.balance = box.received - box.returned - box.spent;
      const timeline = [
        ...box.movements.map(row => ({ day: row.moved_on, at: row.created_at || '', kind: row.kind, label: row.kind === 'receive' ? 'استلام من ' + row.counterparty : 'تسليم إلى ' + row.counterparty,
          delta: row.kind === 'receive' ? cents(row.amount) : -cents(row.amount), row })),
        ...box.expenses.map(row => ({ day: row.paid_on, at: '', kind: 'expense', label: row.description, delta: -cents(row.amount), row }))
      ].sort((a, b) => a.day.localeCompare(b.day) || (a.delta < 0) - (b.delta < 0) || a.at.localeCompare(b.at));
      let running = 0;
      for (const step of timeline) { running += step.delta; step.balance = running; }
      box.timeline = timeline.reverse();
    }

    const closures = new Map(raw.closures.rows.map(row => [row.month.slice(0, 7), row]));
    const review = entries.filter(entry => entry.review);
    const missing = [raw.income.ok ? '' : 'الإيرادات الأخرى والتمويل', raw.expenses.upgraded ? '' : 'الالتزامات المستحقة',
      raw.custody.ok ? '' : 'العهدة', raw.closures.ok ? '' : 'إقفال الشهر'].filter(Boolean);
    const recurring = raw.recurring && raw.recurring.ok ? raw.recurring.rows : null;
    return { entries, months, byMonth, obligations, unpaid, expenseRows: raw.expenses.rows, recurring, custody, closures, review, missing, now };
  }

  // تجميع عدة شهور (ربع أو سنة) في قائمة واحدة
  function combine(model, monthList) {
    const stats = monthList.map(month => model.byMonth.get(month)).filter(Boolean);
    if (!stats.length) return null;
    const total = key => stats.reduce((sum, stat) => sum + stat[key], 0);
    const expenseByCategory = new Map();
    for (const stat of stats) for (const [key, value] of stat.expenseByCategory) expenseByCategory.set(key, (expenseByCategory.get(key) || 0) + value);
    const last = stats[stats.length - 1];
    return {
      months: stats.map(stat => stat.month), opening: stats[0].opening, closing: last.closing, outstanding: last.outstanding,
      subscriptions: total('subscriptions'), subscriptionCount: total('subscriptionCount'), freeCount: total('freeCount'), uniforms: total('uniforms'), uniformCount: total('uniformCount'),
      other: total('other'), revenue: total('revenue'), expenses: total('expenses'), expenseCount: total('expenseCount'), fixedExpenses: total('fixedExpenses'),
      due: total('due'), dueCount: total('dueCount'), cashOut: total('cashOut'), expected: total('expected'),
      funding: total('funding'), net: total('net'), expenseByCategory, partial: last.partial
    };
  }

  // صافي الربح لفترة: الفعلي (ما دُفع من مصروفات الفترة) والمتوقع (بعد فواتير الفترة التي لم تُدفع بعد)
  function profit(model, monthList) {
    const cur = combine(model, monthList);
    if (!cur) return null;
    const realExpenses = cur.expenses + cur.due;
    const realNet = cur.revenue - realExpenses;
    const avgSub = cur.subscriptionCount ? cur.subscriptions / cur.subscriptionCount : 0;
    const nonSub = cur.revenue - cur.subscriptions;
    const breakEven = avgSub ? Math.max(0, Math.ceil((realExpenses - nonSub) / avgSub)) : null;
    return {
      revenue: cur.revenue, cashExpenses: cur.expenses, cashNet: cur.net, ordinary: cur.expenses, obligations: cur.due, unpaid: cur.due, realExpenses, realNet,
      actualNet: cur.net, margin: cur.revenue ? cur.net / cur.revenue * 100 : null, avgSub, breakEven, subs: cur.subscriptionCount, partial: cur.partial
    };
  }

  // البنود الثابتة الفعّالة في شهر معيّن ومجموعها
  function fixedFor(model, month) {
    if (!model.recurring) return { list: [], total: 0 };
    const list = model.recurring.filter(t => t.active && t.start_month.slice(0, 7) <= month && (!t.end_month || t.end_month.slice(0, 7) >= month));
    return { list, total: list.reduce((sum, t) => sum + cents(t.amount), 0) };
  }

  window.AZM_FINANCE = { START, START_MONTH, read, build, combine, profit, fixedFor, monthOf, monthName, monthAt, monthsBetween, riyadhDay, categoryName, cents };
})();
