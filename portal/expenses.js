(function () {
  'use strict';

  const format = new Intl.NumberFormat('ar-SA-u-nu-latn', { style: 'currency', currency: 'SAR' });
  const categories = {
    equipment: 'أدوات التدريب', uniforms: 'الأطقم', communications: 'الاتصالات', meetings: 'الاجتماعات',
    compensation: 'المكافآت', marketing: 'التسويق', rent: 'الإيجار', other: 'أخرى'
  };
  const categoryName = key => categories[key] || categories.other;

  async function read(sb, start, end) {
    const rows = [];
    const batch = 500;
    for (let offset = 0; ; offset += batch) {
      const { data, error } = await sb.from('academy_expenses')
        .select('id, report_month, paid_on, description, amount, category, source_note')
        .gte('report_month', start).lte('report_month', end)
        .order('report_month', { ascending: false }).order('paid_on', { ascending: false, nullsFirst: false }).order('id')
        .range(offset, offset + batch - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < batch) return rows;
    }
  }

  function ledger(rows, escape, editable = false) {
    if (rows === null) return '<p class="muted" role="status">تعذّر تحميل المصروفات المدفوعة.</p>';
    if (!rows.length) return '<p class="muted">لا توجد مصروفات مدفوعة مسجّلة للفترة.</p>';
    const total = rows.reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0) / 100;
    return '<div class="table-wrap" tabindex="0" role="region" aria-label="سجل المصروفات المدفوعة"><table class="t"><thead><tr>' +
      '<th scope="col">شهر التقرير</th><th scope="col">تاريخ الصرف</th><th scope="col">الفئة</th><th scope="col">البيان</th><th scope="col">المبلغ</th>' +
      (editable ? '<th scope="col">إجراء</th>' : '') + '</tr></thead><tbody>' + rows.map(item => {
        const paid = item.paid_on ? '<bdi>' + escape(item.paid_on) + '</bdi>' : 'يحتاج تأكيد';
        const note = !item.paid_on && item.source_note ? '<br><small class="muted">' + escape(item.source_note) + '</small>' : '';
        return '<tr><td><bdi>' + escape(item.report_month.slice(0, 7)) + '</bdi></td><td>' + paid + '</td><td>' + escape(categoryName(item.category)) + '</td><td>' +
          escape(item.description) + note + '</td><td><bdi>' + escape(format.format(item.amount)) + '</bdi></td>' +
          (editable ? '<td><button class="btn btn-ghost btn-sm" type="button" data-coach-expense="' + escape(item.id) + '">تعديل</button></td>' : '') + '</tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="4">إجمالي المدفوع</td><td><bdi>' + escape(format.format(total)) +
      '</bdi></td>' + (editable ? '<td></td>' : '') + '</tr></tfoot></table></div>';
  }

  window.AZM_EXPENSES = { read, ledger, categories, categoryName };
})();
