/* سلوك التطبيق على الجوال: السحب لتحت للتحديث، وقفل اللوحة السفلية بالسحب.
   مستقل عن أي لوحة علشان نستخدمه في باقي اللوحات. */
(function () {
  'use strict';
  const media = window.matchMedia('(max-width: 850px)');
  const PULL = 72, MAX = 110, DISMISS = 90;

  function pull({ shell, refresh, blocked }) {
    const spin = document.createElement('div');
    spin.className = 'app-pull'; spin.setAttribute('aria-hidden', 'true'); spin.innerHTML = '<i></i>';
    shell.prepend(spin);
    let x = 0, y = 0, dist = 0, on = false, busy = false;
    const move = d => { spin.style.transform = 'translate(-50%,' + d + 'px)'; spin.style.opacity = Math.min(1, d / PULL); };
    const reset = () => { spin.classList.remove('ready', 'busy'); spin.style.transform = spin.style.opacity = ''; dist = 0; on = false; };
    shell.addEventListener('touchstart', e => {
      if (on) reset();
      if (busy || !media.matches || e.touches.length !== 1 || window.scrollY > 0 || blocked() || e.target.closest('dialog, .sup-tabs, input, textarea, select')) return;
      on = true; dist = 0; x = e.touches[0].clientX; y = e.touches[0].clientY;
    }, { passive: true });
    shell.addEventListener('touchmove', e => {
      if (!on) return;
      const dx = Math.abs(e.touches[0].clientX - x), dy = e.touches[0].clientY - y;
      if (!dist && (dy < 8 || dx > dy)) { if (dx > 12 || dy < -4) on = false; return; }
      dist = Math.max(0, Math.min(MAX, dy * .5)); // مقاومة زي تطبيقات الجوال
      move(dist); spin.classList.toggle('ready', dist >= PULL);
    }, { passive: true });
    const end = async e => {
      if (!on) return;
      if (dist < PULL || e.type !== 'touchend') { reset(); return; }
      on = false; busy = true; spin.classList.add('busy'); move(PULL - 10);
      try { await Promise.all([refresh(), window.AZM_NOTIFY && window.AZM_NOTIFY.refresh()]); } finally { busy = false; reset(); }
    };
    shell.addEventListener('touchend', end);
    shell.addEventListener('touchcancel', end);
  }

  // اللوحة اللي فيها نموذج أو رمز سري ما بتتقفلش بالسحب ولا بالضغط برّاها، علشان ما يضيعش اللي مكتوب
  function sheet({ dialog, blocked, handle = 'header', locked = 'form, [readonly]' }) {
    const free = () => media.matches && !blocked() && !dialog.querySelector(locked);
    let y = null, d = 0;
    dialog.addEventListener('click', e => {
      if (e.target === dialog && free() && e.clientY < dialog.getBoundingClientRect().top) dialog.close();
    });
    dialog.addEventListener('touchstart', e => {
      y = free() && e.target.closest(handle) && !e.target.closest('button') ? e.touches[0].clientY : null; d = 0;
    }, { passive: true });
    dialog.addEventListener('touchmove', e => {
      if (y === null) return;
      d = Math.max(0, e.touches[0].clientY - y);
      dialog.style.transition = 'none'; dialog.style.transform = 'translateY(' + d + 'px)';
    }, { passive: true });
    const end = e => {
      if (y === null) return;
      y = null; dialog.style.transition = dialog.style.transform = '';
      if (d > DISMISS && e.type === 'touchend') dialog.close();
    };
    dialog.addEventListener('touchend', end);
    dialog.addEventListener('touchcancel', end);
  }

  const svg = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  const icons = {
    back: svg('<path d="M9 5l7 7-7 7"/>'), chev: svg('<path d="M15 5l-7 7 7 7"/>').replace('<svg', '<svg class="chev"'),
    more: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), refresh: svg('<path d="M20 12a8 8 0 1 1-2.3-5.7L20 9M20 4v5h-5"/>'),
    logout: svg('<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11M17 8l4 4-4 4"/>')
  };
  const plain = text => { const n = document.createElement('i'); n.textContent = text == null ? '' : text; return n.innerHTML.replace(/"/g, '&quot;'); };

  // الشريط العلوي والسفلي وصفحة «المزيد»: attr هي السمة اللي اللوحة بتسمع لها (مثل data-coach-section)
  function bar({ title, back, refresh, extra = '' }) {
    return '<header class="sup-appbar">' + (back ? '<button type="button" ' + back + ' aria-label="رجوع">' + icons.back + '</button>' : '') +
      '<h1>' + plain(title) + '</h1>' + extra + '<button type="button" ' + refresh + ' aria-label="تحديث">' + icons.refresh + '</button></header>';
  }
  function tabs({ attr, items, current }) {
    return '<nav class="sup-tabs" aria-label="التنقل" style="grid-template-columns:repeat(' + items.length + ',minmax(0,1fr))">' + items.map(([key, label, icon, n]) =>
      '<button type="button" ' + attr + '="' + key + '" data-tab="' + key + '"' + (key === current ? ' aria-current="page"' : '') + '><span class="ic">' + icon + '<em>' + (n || '') + '</em></span>' + label + '</button>').join('') + '</nav>';
  }
  function more({ name, role, attr, items, extra = '' }) {
    return '<div class="more-me"><span class="avatar">' + plain((name || '؟').trim().charAt(0)) + '</span><div><b>' + plain(name) + '</b><span>' + plain(role) + '</span></div></div>' +
      (items.length || extra ? '<div class="more-list">' + items.map(([key, label, icon, n]) => moreRow(attr + '="' + key + '"', label, icon, n)).join('') + extra + '</div>' : '') +
      '<div class="more-list"><button type="button" class="danger" data-logout>' + icons.logout + '<span>تسجيل الخروج</span></button></div>';
  }
  const moreRow = (attrs, label, icon, n) => '<button type="button" ' + attrs + '>' + icon + '<span>' + label + '</span><em>' + (n || '') + '</em>' + icons.chev + '</button>';
  const skeleton = '<div class="sup-skel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';

  // كل كارت يبقى صف على الجوال، والضغط عليه يفتح نسخته الكاملة بأزرارها في لوحة سفلية
  function rows(host, cards, title, { single = false } = {}) {
    for (const card of cards) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'sup-open'; btn.innerHTML = icons.chev;
      btn.setAttribute('aria-label', 'تفاصيل ' + (card.querySelector('h3, .c-order')?.textContent || ''));
      btn.addEventListener('click', () => {
        const only = card.querySelectorAll('.prow-actions :is(button, a)');
        if (single && only.length === 1) only[0].click(); else cardSheet(host, card, title);
      });
      card.classList.add('app-row'); card.append(btn);
    }
  }
  function cardSheet(host, card, title) {
    const dialog = document.createElement('dialog'), body = card.cloneNode(true);
    body.querySelector('.sup-open').remove(); body.className = 'app-sheet-body';
    dialog.className = 'support-dialog app-sheet'; dialog.setAttribute('aria-label', title);
    dialog.innerHTML = '<header><h2>' + plain(title) + '</h2><button type="button" class="btn btn-ghost btn-sm" data-sheet-close>إغلاق</button></header>';
    dialog.append(body); host.append(dialog);
    // أي زر يقفل اللوحة الأول، وبعدها اللوحة الأصلية تنفّذ الإجراء زي ما هو (نوافذها تحت الـdialog لو فضل مفتوح)
    dialog.addEventListener('click', e => { if (e.target.closest('button, a')) dialog.close(); }, true);
    dialog.addEventListener('close', () => setTimeout(() => dialog.remove(), 0));
    sheet({ dialog, blocked: () => false });
    dialog.showModal();
  }

  // الجداول: كل سجل صف فيه العنوان والمبلغ (أو الحالة) فوق، والباقي سطر صغير تحتهم
  const TITLE = ['البيان', 'الابن', 'اللاعب', 'الحركة', 'الشهر', 'المؤشر'];
  const END = [/^المبلغ/, /^القيمة/, /^صافي الربح/, /^الحضور$/, /^الاشتراك$/, /^الحالة/, /^النتيجة/];
  const PLAIN = /^(التاريخ|تاريخ (الصرف|التأكيد|الدفع)|ولي الأمر|المجموعة|مجموعة|الجوال|رقم|الطريقة|طريقة|المدة|الباقة|الفئة|النوع|البيان|الشهر|الحالة|الدافع|مصدر|إجراء)/;
  function tables(root) {
    for (const table of root.querySelectorAll('table.t:not(.app-table), table.ftable:not(.app-table)')) {
      const heads = [...table.querySelectorAll('thead th')].map(th => (th.firstChild?.textContent || '').trim());
      const title = heads.indexOf(TITLE.find(name => heads.includes(name)));
      if (title < 0) continue;
      const end = END.map(test => heads.findIndex((h, i) => i !== title && test.test(h))).find(i => i >= 0) ?? -1;
      table.classList.add('app-table');
      for (const tr of table.querySelectorAll('tbody tr')) {
        if (tr.cells.length !== heads.length) continue;
        let first = true;
        [...tr.cells].forEach((td, i) => {
          // علامة السالب تفضل على شمال الرقم لما الصف يتقري من اليمين
          if (td.matches('.num') && td.firstChild?.nodeType === 3 && td.firstChild.data.startsWith('-')) td.firstChild.data = '\u200e' + td.firstChild.data;
          const text = td.textContent.trim(), buttons = td.querySelectorAll('button');
          if (i === title) td.classList.add('c-t');
          else if (i === end) td.classList.add('c-e');
          else if (!text || text === '—') td.classList.add('c-x');
          else if (buttons.length === 1 && text === buttons[0].textContent.trim() && buttons[0].matches('[data-super-player], [data-super-report]')) { td.classList.add('c-open'); tr.classList.add('has-open'); }
          else if (buttons.length) td.classList.add('c-a');
          else { td.classList.add('c-m'); td.dataset.label = (first ? '' : '· ') + (PLAIN.test(heads[i]) ? '' : heads[i] + ' '); first = false; }
        });
      }
    }
  }

  window.AZM_APP_UI = { isApp: () => media.matches, pull, sheet, icons, svg, bar, tabs, more, moreRow, skeleton, rows, tables };
})();
