(function () {
  'use strict';

  const format = new Intl.NumberFormat('ar-SA-u-nu-latn', { style: 'currency', currency: 'SAR' });
  const monthFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const START = '2026-11-01';
  const categories = {
    equipment: 'أدوات التدريب', uniforms: 'الأطقم', communications: 'الاتصالات', meetings: 'الاجتماعات',
    compensation: 'المكافآت والرواتب', marketing: 'التسويق', rent: 'الإيجار', other: 'أخرى'
  };
  const sources = { academy: 'الأكاديمية مباشرة', custody: 'من العُهدة' };
  const categoryName = key => categories[key] || categories.other;
  // الشهر المالي = شهر تاريخ الصرف الفعلي، وما قبل نوفمبر 2026 يُحسب في نوفمبر
  const financeMonth = day => (day < START ? START : day).slice(0, 7);
  const lastDay = month => new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).toISOString().slice(0, 10);

  // المصروفات المدفوعة فعليًا في الشهور من start إلى end (بتاريخ الصرف)
  async function read(sb, start, end) {
    const fields = 'id, report_month, paid_on, description, amount, category, source_note, status, paid_from, created_by, settled_at';
    const rows = [];
    for (let offset = 0; ; offset += 500) {
      const build = select => {
        let query = sb.from('academy_expenses').select(select).not('paid_on', 'is', null).lte('paid_on', lastDay(end.slice(0, 7)));
        if (start.slice(0, 7) > START.slice(0, 7)) query = query.gte('paid_on', start.slice(0, 7) + '-01');
        return query.order('paid_on', { ascending: false }).order('id').range(offset, offset + 499);
      };
      let { data, error } = await build(fields);
      if (error) ({ data, error } = await build('id, report_month, paid_on, description, amount, category, source_note, created_by'));
      if (error) throw error;
      rows.push(...data.filter(row => !row.status || row.status === 'paid'));
      if (data.length < 500) return rows;
    }
  }

  function ledger(rows, escape, editable = false, mine = null) {
    if (rows === null) return '<p class="muted" role="status">تعذّر تحميل المصروفات المدفوعة.</p>';
    if (!rows.length) return '<p class="muted">لا توجد مصروفات مدفوعة مسجّلة للفترة.</p>';
    const total = rows.reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0) / 100;
    const canEdit = item => editable && !item.settled_at && (!mine || item.created_by === mine);
    return '<div class="table-wrap" tabindex="0" role="region" aria-label="سجل المصروفات المدفوعة"><table class="t"><thead><tr>' +
      '<th scope="col">الشهر المالي</th><th scope="col">تاريخ الصرف</th><th scope="col">الفئة</th><th scope="col">البيان</th><th scope="col">مصدر الصرف</th><th scope="col">المبلغ</th>' +
      (editable ? '<th scope="col">إجراء</th>' : '') + '</tr></thead><tbody>' + rows.map(item => {
        const paid = item.paid_on ? '<bdi>' + escape(item.paid_on) + '</bdi>' : 'يحتاج تأكيدًا';
        const note = !item.paid_on && item.source_note ? '<br><small class="muted">' + escape(item.source_note) + '</small>' : '';
        const month = item.paid_on ? monthFormat.format(new Date(financeMonth(item.paid_on) + '-01T00:00Z')) : '—';
        return '<tr><td>' + escape(month) + '</td><td>' + paid + '</td><td>' + escape(categoryName(item.category)) + '</td><td>' +
          escape(item.description) + note + '</td><td>' + escape(sources[item.paid_from] || sources.academy) + '</td><td><bdi>' + escape(format.format(item.amount)) + '</bdi></td>' +
          (editable ? '<td>' + (canEdit(item) ? '<button class="btn btn-ghost btn-sm" type="button" data-coach-expense="' + escape(item.id) + '">تعديل</button>' : '—') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="5">إجمالي المدفوع</td><td><bdi>' + escape(format.format(total)) +
      '</bdi></td>' + (editable ? '<td></td>' : '') + '</tr></tfoot></table></div>';
  }

  window.AZM_EXPENSES = { read, ledger, categories, categoryName, sources, financeMonth };
})();
