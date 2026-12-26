/* استبيان الحصة المجانية: بياناتك ← رأيك ← الاشتراك.
   الرابط من لوحة الأكاديمية فيه كود الحجز (?k=). من غيره الرد يتحفظ ويتربط برقم الجوال. */
(function () {
  'use strict';
  const C = window.AZM_CONFIG, form = document.querySelector('form');
  const RATES = [['overall', 'تجربتك بشكل عام'], ['coach', 'المدرب وأسلوب تعامله'], ['enjoyment', 'استمتاع ابنك واستفادته'], ['organization', 'الاستقبال والتنظيم'], ['venue', 'الملعب والمرافق']];
  const WORDS = ['', 'ضعيف', 'مقبول', 'جيد', 'جيد جدًا', 'ممتاز'];
  const code = new URLSearchParams(location.search).get('k');
  let sending = false;

  async function rpc(name, args) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    try {
      const res = await fetch(C.supabaseUrl + '/rest/v1/rpc/' + name, {
        method: 'POST', signal: stop.signal, headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      return text ? JSON.parse(text) : null;
    } finally { clearTimeout(timer); }
  }
  const clean = s => s.trim().replace(/\s+/g, ' ');
  function phoneOf(s) {
    const d = s.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).replace(/\D/g, '').replace(/^00/, '').replace(/^966/, '');
    return /^5\d{8}$/.test(d) ? '0' + d : d;
  }

  form.querySelector('[data-rates]').innerHTML = RATES.map(([key, label]) =>
    '<fieldset class="rate" data-need="' + key + '"><legend>' + label + '</legend><output aria-hidden="true"></output><div class="balls">' +
    [1, 2, 3, 4, 5].map(n => '<label><input type="radio" name="' + key + '" value="' + n + '" aria-label="' + n + ' من 5، ' + WORDS[n] + '"><svg aria-hidden="true"><use href="#ball"/></svg></label>').join('') +
    '</div><p class="error" role="alert"></p></fieldset>').join('');
  document.querySelectorAll('[data-salla]').forEach(a => { a.href = C.sallaUrl; });

  function show(step) {
    document.querySelectorAll('[data-step]').forEach(el => { el.hidden = el.dataset.step !== String(step); });
    document.querySelectorAll('.steps li').forEach((li, i) => li.classList.toggle('on', !(step <= i)));
    window.scrollTo(0, 0);
    document.querySelector('[data-step="' + step + '"] h1').focus({ preventScroll: true });
  }

  const checks = {
    name: v => { v = clean(v); return v.length >= 2 && !/[0-9٠-٩<>{}@/\\]/.test(v) ? '' : 'اكتب اسمك بدون أرقام أو رموز.'; },
    phone: v => /^05\d{8}$/.test(phoneOf(v)) ? '' : 'اكتب رقم جوال يبدأ بـ 05 ويتكون من 10 أرقام.'
  };
  function check(key) {
    const input = form.elements[key], error = checks[key](input.value);
    input.setAttribute('aria-invalid', String(!!error));
    document.getElementById(key + '-error').textContent = error;
    return !error;
  }
  function valid(step) {
    if (step === 1) {
      const bad = ['name', 'phone'].filter(key => !check(key));
      if (bad.length) form.elements[bad[0]].focus();
      return !bad.length;
    }
    const missing = [...form.querySelectorAll('[data-need]')].filter(box => {
      const empty = !form.elements[box.dataset.need].value;
      box.querySelector('.error').textContent = empty ? 'اختر إجابة.' : '';
      return empty;
    });
    if (missing.length) { missing[0].scrollIntoView({ block: 'center' }); missing[0].querySelector('input').focus({ preventScroll: true }); }
    return !missing.length;
  }

  form.addEventListener('input', e => {
    const t = e.target;
    if (t.getAttribute('aria-invalid') === 'true') check(t.name);
    const box = t.closest('[data-need]');
    if (box) box.querySelector('.error').textContent = '';
    if (box && box.classList.contains('rate')) {
      box.querySelector('output').textContent = WORDS[t.value];
      box.querySelectorAll('label').forEach((l, i) => l.classList.toggle('on', i < +t.value));
    }
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-next]');
    if (!b || sending) return;
    const from = +b.closest('[data-step]').dataset.step, to = +b.dataset.next;
    if (to < from || valid(from)) show(to);
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    // Enter في خانة الاسم أو الجوال ينقل للخطوة التالية بدل الإرسال
    const now = +form.querySelector('[data-step]:not([hidden])').dataset.step;
    if (now < 3) { if (valid(now)) show(now + 1); return; }
    if (sending || !e.submitter) return;
    const f = form.elements, yes = e.submitter.value === 'yes', error = form.querySelector('[data-send-error]'), label = e.submitter.textContent, buttons = form.querySelectorAll('[data-step="3"] button');
    sending = true; error.textContent = ''; buttons.forEach(b => { b.disabled = true; }); e.submitter.textContent = 'جاري الإرسال…';
    try {
      const args = { p_code: code, p_name: clean(f.name.value), p_phone: phoneOf(f.phone.value), p_recommend: f.recommend.value, p_comment: f.comment.value.trim() || null, p_subscribe: yes,
        p_liked: [...form.querySelectorAll('[name="liked"]:checked')].map(i => i.value) };
      RATES.forEach(([key]) => { args['p_' + key] = +f[key].value; });
      await rpc('trial_survey_submit', args);
      document.querySelector('[data-thanks]').textContent = ' يا ' + args.p_name.split(' ')[0];
      show(yes ? 'yes' : 'no');
      if (yes) setTimeout(() => location.assign(C.sallaUrl), 1400);
    } catch (err) {
      console.error(err);
      error.textContent = /rate limit/.test(err.message) ? 'وصلتنا ردود كثيرة من عندك. حاول مرة أخرى لاحقًا.' : 'لم يصل ردك. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.';
    } finally { sending = false; buttons.forEach(b => { b.disabled = false; }); e.submitter.textContent = label; }
  });

  show(1);
  if (code) rpc('trial_survey_open', { p_code: code }).then(r => {
    if (!r) return;
    // لو بدأ يكتب قبل ما يوصل الرد ما نقاطعهوش
    if (r.done && !form.elements.name.value) { show('done'); return; }
    document.querySelector('[data-hello]').textContent = 'كيف كانت حصة ' + r.kids.join(' و') + ' معنا؟';
    if (r.kids.length > 1) form.querySelector('[data-need="enjoyment"] legend').textContent = 'استمتاع أبنائك واستفادتهم';
  }).catch(e => console.error(e));
})();
