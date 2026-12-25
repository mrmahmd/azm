/* التنقل والأحداث */
{
  const app = document.getElementById('app'), bar = document.getElementById('bar'), toastEl = document.getElementById('toast');
  const LIST = [['home', 'الموقع'], ['trial', 'حصة مجانية'], ['join', 'التسجيل'], ['login', 'الدخول'], ['parent', 'ولي الأمر'], ['coach', 'المدرب'], ['admin', 'المشرف العام'], ['support', 'الدعم الفني']];
  let timer;
  window.toast = t => { toastEl.textContent = t; toastEl.className = 'on'; clearTimeout(timer); timer = setTimeout(() => toastEl.className = '', 3200); };
  window.draw = (keep = true) => {
    const y = scrollY, f = document.activeElement, id = f && f.id, pos = id && 'selectionStart' in f ? f.selectionStart : null;
    const sc = [...app.querySelectorAll('[data-keep]')].map(e => [e.dataset.keep, e.scrollTop, e.scrollLeft]);
    app.innerHTML = VIEWS[S.view]();
    bar.innerHTML = '<span>نموذج للعرض</span>' + LIST.map(([k, t]) => `<a href="#${k}" ${k === S.view ? 'aria-current="page"' : ''}>${t}</a>`).join('');
    app.classList.toggle('still', keep);
    if (!keep) { scrollTo({ top: 0, behavior: 'instant' }); const c = bar.querySelector('[aria-current]'); if (c) bar.scrollLeft = c.offsetLeft - bar.clientWidth / 2; return; }
    scrollTo({ top: y, behavior: 'instant' });
    sc.forEach(([k, a, b]) => { const e = app.querySelector(`[data-keep="${k}"]`); if (e) { e.scrollTop = a; e.scrollLeft = b; } });
    if (id) { const e = document.getElementById(id); if (e) { e.focus({ preventScroll: true }); try { if (pos !== null) e.setSelectionRange(pos, pos); } catch (_) { } } }
  };
  const dock = () => { const d = document.querySelector('.dock'), h = document.querySelector('.hero'); if (d) d.classList.toggle('off', h.getBoundingClientRect().bottom > 60); };
  addEventListener('scroll', dock, { passive: true });
  const go = () => { const v = location.hash.slice(1); S.view = VIEWS[v] ? v : 'home'; S.sheet = null; S.menu = false; S.err = ''; S.q = ''; toastEl.className = ''; draw(false); dock(); };
  const shirt = () => {
    document.querySelectorAll('[data-nm]').forEach(e => e.textContent = e.dataset.nm.replace('*', kid()));
    ['heroJersey', 'phoneJersey'].forEach(i => { const e = document.getElementById(i); if (e) { e.innerHTML = jersey({ name: S.name || 'ابنك', num: S.num, big: true }); e.classList.remove('kick'); void e.offsetWidth; e.classList.add('kick'); } });
    const t = document.querySelector('.tj'); if (t) t.innerHTML = jersey({ name: S.name || 'ابنك', num: S.num, big: true });
  };
  const phoneOk = p => /^05\d{8}$/.test(p.replace(/\s/g, ''));
  const fail = m => { S.err = m; draw(); };
  const J = S.join;
  Object.assign(ACT, {
    num: v => { S.num = +v; document.querySelectorAll('.shirt .nums button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); shirt(); },
    plan: v => { S.plan = +v; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); document.getElementById('planBox').innerHTML = plan(); },
    slot: v => { S.trial.slot = +v; draw(); }, trialStep: v => { S.trial.step = +v; S.err = ''; draw(); },
    trialNext: () => { if (!S.name.trim()) return fail('اكتب اسم ابنك.'); if (!(+S.trial.age >= 4 && +S.trial.age <= 16)) return fail('اكتب عمره بالسنوات، من 4 إلى 16.'); S.err = ''; S.trial.step = 2; draw(false); },
    trialSend: () => { const t = S.trial; if (!t.parent.trim()) return fail('اكتب اسمك.'); if (!phoneOk(t.phone)) return fail('رقم الجوال 10 أرقام ويبدأ بـ 05.'); S.err = ''; S.trials.unshift({ id: 'n' + Date.now(), name: S.name.trim(), age: +t.age, slot: t.slot, st: 'new' }); t.step = 3; draw(false); },
    kidAt: v => { J.at = +v; if (J.step === 2) draw(); }, kidNum: v => { J.kids[J.at].num = +v; draw(); },
    addKid: () => { if (!J.kids[J.at].name) return fail('اكتب اسم هذا اللاعب أولًا.'); if (J.kids.length === 3) return fail('للتسجيل بأكثر من 3 أبناء راسلنا على واتساب.'); S.err = ''; J.kids.push({ name: '', num: 9, birth: '' }); J.at = J.kids.length - 1; draw(); },
    joinBack: () => { J.step--; S.err = ''; draw(false); },
    joinNext: () => {
      S.err = '';
      if (J.step === 1) { if (!J.order.trim()) return fail('اكتب رقم الطلب.'); if (!phoneOk(J.phone)) return fail('رقم الجوال 10 أرقام ويبدأ بـ 05.'); if (S.name.trim() && !J.kids[0].name) Object.assign(J.kids[0], { name: S.name.trim(), full: S.name.trim(), num: S.num }); }
      if (J.step === 2) { const m = J.kids.findIndex(k => !k.name || !k.birth); if (m >= 0) { J.at = m; return fail(J.kids[m].name ? 'اختر تاريخ الميلاد.' : 'اكتب اسم اللاعب.'); } }
      if (J.step === 3) { const a = document.getElementById('jP1').value, b = document.getElementById('jP2').value; if (!J.me.trim()) return fail('اكتب اسمك.'); if (a.length < 8) return fail('كلمة المرور 8 أحرف على الأقل.'); if (a !== b) return fail('كلمتا المرور غير متطابقتين.'); S.reqs.unshift({ id: 'r' + Date.now(), kids: J.kids.map(k => k.name), nums: J.kids.map(k => k.num), months: 1, ord: J.order, st: 'review' }); }
      J.step++; draw(false);
    },
    role: v => { S.login.role = v; document.querySelectorAll('.demo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); },
    login: () => { location.hash = S.login.role; }, forgot: () => toast('اكتب رقم جوالك، ويرسل لك الدعم الفني رابط الاستعادة.')
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); const run = () => document.getElementById(g.dataset.go).scrollIntoView(); if (S.view !== 'home') { location.hash = 'home'; setTimeout(run, 80); } else run(); return; }
    const b = e.target.closest('[data-act]');
    if (b && ACT[b.dataset.act]) { if (b.dataset.self && e.target !== b) return; ACT[b.dataset.act](b.dataset.v, b); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && (S.sheet || S.menu)) { S.sheet = null; S.menu = false; draw(); } });
  document.addEventListener('input', e => {
    const k = e.target.dataset.in, v = e.target.value; if (!k || k === 'x') return;
    if (k === 'name') { S.name = v; return shirt(); }
    if (k.startsWith('trial.')) return void (S.trial[k.slice(6)] = v);
    if (k.startsWith('join.')) return void (J[k.slice(5)] = v);
    if (k.startsWith('kid.')) { const o = J.kids[J.at]; o[k.slice(4)] = v; if (k === 'kid.full') { o.name = v.trim().split(/\s+/)[0].slice(0, 10); const b = document.querySelectorAll('.rackj button')[J.at]; b.innerHTML = jersey({ name: o.name || 'الاسم', num: o.num, big: true, kind: o.name ? 'home' : 'new' }); } return; }
    if (INPUT[k]) INPUT[k](v, e.target);
  });
  addEventListener('hashchange', go);
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ name: S.name, num: S.num, trial: S.trial, join: S.join }));
  const boot = d => { if (d && d.join) { S.name = d.name; S.num = d.num; Object.assign(S.trial, d.trial); Object.assign(J, d.join); } go(); };
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
