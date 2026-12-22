/* حجز الحصة الأولى المجانية: بيانات ← مراجعة ← تأكيد وإرسال ← تم الاستلام.
   المواعيد من قاعدة البيانات (trial_slots) والإرسال بدالة trial_submit. من غير هذا الملف الأزرار تفتح واتساب. */
(function () {
  'use strict';
  const box = document.querySelector('.trial'), C = window.AZM_CONFIG;
  if (!box || !C || typeof box.showModal !== 'function') return;

  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const $ = s => box.querySelector(s);
  const form = $('form'), slotSelect = form.elements.slot, submit = $('[data-trial-send]'), sendError = $('.trial-send-error');
  let slots = null, loading = false, data = null, sending = false;

  async function rpc(name, args) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    try {
      const res = await fetch(C.supabaseUrl + '/rest/v1/rpc/' + name, {
        method: 'POST', signal: stop.signal, headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {})
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      return text ? JSON.parse(text) : null;
    } finally { clearTimeout(timer); }
  }
  const digits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0).replace(/\D/g, '');
  function phoneOf(s) {
    const d = digits(s).replace(/^00/, '').replace(/^966/, '');
    return /^5\d{8}$/.test(d) ? '0' + d : d;
  }
  const clean = s => s.trim().replace(/\s+/g, ' ');
  function dateOf(s) { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dayText(s) { const d = dateOf(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  const clock = t => (+t.slice(0, 2) % 12 || 12) + t.slice(2, 5);
  const part = t => +t.slice(0, 2) < 12 ? 'صباحًا' : 'مساءً';
  const timeText = s => 'من ' + clock(s.start) + ' إلى ' + clock(s.end) + ' ' + part(s.end);
  const ageText = n => n + (n <= 10 ? ' سنوات' : ' سنة');

  /* ---------- المواعيد ---------- */
  function slotNote(text, retry) {
    const note = $('.trial-slots-note');
    note.hidden = !text; note.querySelector('span').textContent = text || ''; note.querySelector('button').hidden = !retry;
  }
  async function loadSlots() {
    if (loading) return;
    loading = true; slotNote('');
    const keep = slotSelect.value;
    slotSelect.replaceChildren(new Option('جاري تحميل المواعيد…', '')); slotSelect.disabled = true;
    try {
      slots = await rpc('trial_slots');
      slotSelect.replaceChildren(new Option(slots.length ? 'اختر الموعد المناسب' : 'لا توجد مواعيد متاحة الآن', ''),
        ...slots.map(s => new Option(dayText(s.date) + '، ' + timeText(s), s.date + '|' + s.start)));
      slotSelect.disabled = !slots.length;
      if (slots.some(s => s.date + '|' + s.start === keep)) slotSelect.value = keep;
      if (!slots.length) slotNote('راسلنا على واتساب وننسّق معك موعدًا.');
    } catch (e) {
      console.error(e); slots = null;
      slotSelect.replaceChildren(new Option('تعذّر تحميل المواعيد', ''));
      slotNote('تأكد من اتصالك بالإنترنت.', true);
    } finally { loading = false; }
  }

  /* ---------- الخطوات ---------- */
  function step(name) {
    box.dataset.step = name;
    box.querySelectorAll('[data-trial-step]').forEach(el => { el.hidden = el.dataset.trialStep !== name; });
    const title = $('[data-trial-step="' + name + '"] h2');
    box.setAttribute('aria-labelledby', title.id);
    box.scrollTop = 0; title.focus({ preventScroll: true });
  }
  function open() {
    if (box.open) return;
    if (box.dataset.step === 'done') { form.reset(); data = null; }
    box.showModal(); document.documentElement.classList.add('trial-open');
    step('form');
    loadSlots();
  }
  const close = () => { if (!sending) box.close(); };
  box.addEventListener('close', () => {
    document.documentElement.classList.remove('trial-open');
    if (location.hash === '#trial') history.replaceState(null, '', location.pathname + location.search);
  });
  box.addEventListener('cancel', e => { if (sending) e.preventDefault(); });

  const name = text => { const v = clean(text); return v.length >= 2 && v.length <= 60 && !/[0-9٠-٩<>{}@/\\]/.test(v); };
  const checks = {
    parent: v => name(v) ? '' : 'اكتب اسمك بدون أرقام أو رموز.',
    phone: v => /^05\d{8}$/.test(phoneOf(v)) ? '' : 'اكتب رقم جوال يبدأ بـ 05 ويتكون من 10 أرقام.',
    kid: v => name(v) ? '' : 'اكتب اسم ابنك بدون أرقام أو رموز.',
    age: v => v ? '' : 'اختر عمر ابنك.',
    slot: v => v ? '' : 'اختر موعد الحصة.'
  };
  function check(key) {
    const input = form.elements[key], error = checks[key](input.value);
    input.setAttribute('aria-invalid', String(!!error));
    document.getElementById('trial-' + key + '-error').textContent = error;
    return !error;
  }
  // الخطأ يختفي أول ما يتصلّح، ومايظهرش قبل ما يخلّص كتابة
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); });
  form.addEventListener('change', e => { if (checks[e.target.name] && e.target.value) check(e.target.name); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(checks).filter(key => !check(key));
    if (bad.length) { form.elements[bad[0]].focus(); return; }
    const el = form.elements, slot = slots.find(s => s.date + '|' + s.start === el.slot.value);
    data = { parent: clean(el.parent.value), phone: phoneOf(el.phone.value), kid: clean(el.kid.value), age: +el.age.value, slot };
    const d = dateOf(slot.date);
    const fill = {
      day: DAYS[d.getDay()], num: d.getDate(), month: MONTHS[d.getMonth()], time: timeText(slot),
      kid: data.kid, age: ageText(data.age), parent: data.parent, phone: data.phone
    };
    box.querySelectorAll('[data-fill]').forEach(node => { node.textContent = fill[node.dataset.fill]; });
    sendError.textContent = '';
    step('review');
  });

  submit.addEventListener('click', async () => {
    if (sending) return;
    sending = true; sendError.textContent = '';
    const label = submit.textContent;
    submit.disabled = true; submit.textContent = 'جاري الإرسال…';
    try {
      await rpc('trial_submit', { p_parent: data.parent, p_phone: data.phone, p_kid: data.kid, p_age: data.age, p_date: data.slot.date, p_start: data.slot.start });
      step('done');
    } catch (e) {
      console.error(e);
      if (/slot unavailable/.test(e.message)) {
        step('form'); await loadSlots(); slotSelect.value = '';
        document.getElementById('trial-slot-error').textContent = 'هذا الموعد لم يعد متاحًا. اختر موعدًا آخر.';
        slotSelect.setAttribute('aria-invalid', 'true'); slotSelect.focus();
      } else sendError.textContent = /rate limit/.test(e.message) ? 'وصلتنا طلبات كثيرة من عندك. راسلنا على واتساب ونحجز لك مباشرة.'
        : 'لم يصل طلبك. تأكد من اتصالك بالإنترنت ثم اضغط «تأكيد وإرسال» مرة أخرى.';
    } finally { sending = false; submit.disabled = false; submit.textContent = label; }
  });

  box.addEventListener('click', e => {
    if (e.target === box || e.target.closest('[data-trial-close]')) close();
    else if (e.target.closest('[data-trial-edit]')) { if (!sending) step('form'); }
    else if (e.target.closest('[data-trial-retry]')) loadSlots();
  });
  document.querySelectorAll('[data-trial]').forEach(link => {
    link.setAttribute('role', 'button'); link.removeAttribute('target');
    link.addEventListener('click', e => { e.preventDefault(); open(); });
    link.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); open(); } });
  });
  // رابط مباشر للإعلانات: azm.sorog.net/#trial
  const fromHash = () => { if (location.hash === '#trial') open(); };
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
