/* تنبيهات عزم: التفعيل على الجهاز، صفحة «التنبيهات والرسائل»، وشاشة الإرسال للدعم الفني والكابتن المسؤول.
   لو النظام مش متشغّل لصاحب الحساب (push_state.on = false) كل أجزائه تفضل مخفية. */
(function () {
  'use strict';
  const staff = window.AZM_MODE === 'staff', app = staff ? 'staff' : 'portal', root = document.documentElement;
  const LATER = 'azm-ntf-later-' + app;
  const svg = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  const BELL = svg('<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'), SEND = svg('<path d="M21 4L3 11l7 2.5L13 21z"/><path d="M21 4L10 13.5"/>');
  const CHEV = svg('<path d="M15 5l-7 7 7 7"/>'), BACK = svg('<path d="M9 5l7 7-7 7"/>'), X = svg('<path d="M6 6l12 12M18 6L6 18"/>');
  const GEAR = svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'), MAIL = svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 6 8-6"/>');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const off = { on: false, can_send: false, muted: [], inbox: [], auto: [] };
  let sb = null, me = null, go = null, st = off, device = 'none', pending = null, dialog = null, view = null, busy = false, C = null, toast = null;
  let ready = false, checked = false; // الرسائل اتحمّلت، وحالة الجهاز اتعرفت

  const params = new URLSearchParams(location.search);
  if (params.has('go') || params.has('n')) {
    pending = { go: params.get('go'), kid: params.get('kid'), n: params.get('n') };
    history.replaceState(history.state, '', location.pathname + location.hash);
  }

  /* ---------- الوقت والعدد ---------- */
  const timeFmt = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { hour: 'numeric', minute: '2-digit' });
  const dayFmt = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'numeric' });
  function when(iso) {
    const d = new Date(iso), mins = Math.round((Date.now() - d) / 6e4);
    if (mins >= 0 && mins < 1) return 'دلوقتي';
    if (mins > 0 && mins < 60) return mins === 1 ? 'من دقيقة' : mins === 2 ? 'من دقيقتين' : 'من ' + mins + (mins < 11 ? ' دقايق' : ' دقيقة');
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return (days === 0 ? 'النهارده' : days === 1 ? 'إمبارح' : days === -1 ? 'بكرة' : dayFmt.format(d)) + ' ' + timeFmt.format(d);
  }
  const people = (n, to) => to === 'staff' ? (n === 1 ? 'شخص واحد' : n === 2 ? 'شخصين' : n + (n < 11 ? ' أشخاص' : ' شخص')) : n === 1 ? 'ولي أمر واحد' : n === 2 ? 'اتنين أولياء أمور' : n + (n < 11 ? ' أولياء أمور' : ' ولي أمر');

  /* ---------- الجهاز ---------- */
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bytes = key => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function rpc(name, args) { const { data, error } = await sb.rpc(name, args); if (error) throw error; return data; }
  async function subscription() {
    // ready لا ترجع أبدًا لو التطبيق مش متسجّل (تصفح خاص مثلًا)
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(ok, 6000))]);
    return { reg, sub: reg ? await reg.pushManager.getSubscription() : null };
  }
  async function register(sub) {
    const k = sub.toJSON().keys;
    await rpc('push_register', { p_endpoint: sub.endpoint, p_p256dh: k.p256dh, p_auth: k.auth, p_app: app });
  }
  const offKey = () => 'azm-ntf-off-' + app;
  async function checkDevice() {
    if (!st.on) return 'none';
    if (ios && !installed()) return 'install';
    if (!supported()) return 'none';
    if (Notification.permission === 'denied') return 'blocked';
    if (Notification.permission !== 'granted') return 'off';
    let stopped = false; try { stopped = !!localStorage.getItem(offKey()); } catch (e) { /* التخزين مقفول */ }
    if (stopped) return 'off';
    const { reg, sub } = await subscription();
    if (!reg || (!sub && !st.key)) return 'off';
    // نجدد التسجيل مع كل فتح: العنوان بيتغيّر أحيانًا، والجهاز ممكن يدخله حساب تاني
    await register(sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(st.key) }));
    return 'on';
  }
  async function enable() {
    if (!st.key) throw new Error('not ready');
    if (await Notification.requestPermission() !== 'granted') { device = Notification.permission === 'denied' ? 'blocked' : 'off'; paint(); return false; }
    const { reg, sub } = await subscription();
    if (!reg) throw new Error('no worker');
    await register(sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(st.key) }));
    try { localStorage.removeItem(offKey()); } catch (e) { /* التخزين مقفول */ }
    device = 'on'; paint();
    rpc('push_test').catch(() => {});
    return true;
  }
  async function disable(remember) {
    if (!supported()) return;
    const { sub } = await subscription();
    if (remember) try { localStorage.setItem(offKey(), '1'); } catch (e) { /* التخزين مقفول */ }
    if (sub) { await rpc('push_unregister', { p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
    device = 'off';
  }

  /* ---------- الحالة ---------- */
  const listOf = kind => kind === 'msg' ? st.inbox : st.auto, fresh = new Set(); // fresh: اتقرت دلوقتي، فتفضل مميّزة لحد ما يسيب الصفحة
  const unreadOf = kind => listOf(kind).filter(m => !m.seen).length, unread = () => unreadOf('msg') + unreadOf('auto');
  function paint() {
    root.classList.toggle('ntf-on', st.on); root.classList.toggle('ntf-send', st.on && st.can_send);
    document.querySelectorAll('ntf-card, ntf-count, ntf-device, ntf-list, ntf-quick, ntf-page').forEach(n => n.paint());
    if (view && view !== 'center') render();
    if (!unread() && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    window.dispatchEvent(new Event('azm-ntf'));
  }
  async function refresh() {
    if (!sb) return;
    const owner = me;
    try { const next = await rpc('push_state'); if (me !== owner) return; st = Object.assign({}, off, next); } catch (e) { if (me !== owner) return; if (!ready) st = off; } // النت فصل: نسيب اللي ظاهر
    ready = true; paint();
    try { device = await checkDevice(); } catch (e) { console.warn('ntf', e); device = 'off'; }
    if (me === owner) { checked = true; paint(); }
  }
  function start(o) {
    const changed = !me || me.id !== o.profile.id;
    sb = o.sb; me = o.profile; go = o.go; toast = o.toast;
    if (changed) { st = off; device = 'none'; C = null; ready = checked = false; fresh.clear(); refresh(); }
    if (pending) { const p = pending; pending = null; setTimeout(() => follow(p), 0); }
  }
  // قبل الخروج: الجهاز ده ما يستقبلش تنبيهات الحساب بعد ما خرج منه
  async function stop() {
    if (device === 'on') try { await Promise.race([disable(false), new Promise(ok => setTimeout(ok, 2500))]); } catch (e) { console.warn('ntf', e); }
    close(); me = sb = null; st = off; device = 'none'; ready = checked = false; fresh.clear(); paint();
  }
  function follow(p) {
    if (p.n && /^[0-9a-f-]{36}$/.test(p.n)) { rpc('push_opened', { p_id: p.n }).then(refresh, () => {}); }
    close();
    if (go && go(p.go || 'inbox', p.kid || null) === false) go('inbox'); // مفيش شاشة للتنبيه ده: صفحة الرسائل
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || !me) return;
    if (e.data.azm === 'push') refresh();
    if (e.data.azm === 'go') follow(e.data);
  });
  document.addEventListener('visibilitychange', () => {
    if (!me) return;
    if (!document.hidden) refresh();
    else if (device === 'on') rpc('push_left').catch(() => {}); // قفل التطبيق: التنبيه اللي كان مستني خروجه يرن دلوقتي
  });

  // الآيفون بيعرض التنبيه بنفسه من غير sw.js، فالتطبيق المفتوح ما بيعرفش إن فيه جديد: نسأل كل دقيقة
  if (ios) setInterval(async () => {
    if (!me || !ready || document.hidden || device !== 'on') return;
    const owner = me, ids = s => s.inbox.concat(s.auto).map(m => m.id).join();
    try { const next = Object.assign({}, off, await rpc('push_state')); if (me === owner && ids(next) !== ids(st)) { st = next; paint(); } } catch (e) { /* النت فصل: نجرب الدقيقة الجاية */ }
  }, 6e4);

  /* ---------- كارت التفعيل ---------- */
  const snoozed = () => { try { return Date.now() - Number(localStorage.getItem(LATER) || 0) < 14 * 864e5; } catch (e) { return false; } };
  const PITCH = staff ? ['فعّل تنبيهات الجوال', 'طلب جديد، عذر غياب، أو رسالة من الدعم: توصلك فورًا حتى والتطبيق مقفول.'] : ['خلّي كل جديد يوصلك', 'موعد التمرين والتقييم والزي: تنبيه على جوالك حتى والتطبيق مقفول.'];
  const pitch = () => me && me.role === 'super_admin' ? 'رسائل الدعم الفني ليك توصلك فورًا حتى والتطبيق مقفول.' : PITCH[1];
  function cardHtml() {
    if (!st.on || (device !== 'off' && device !== 'install') || snoozed()) return '';
    const install = device === 'install';
    return '<section class="ntf-card"><i>' + BELL + '</i><div><b>' + PITCH[0] + '</b><p>' + (install ? 'على الآيفون لازم تثبّت التطبيق الأول، وبعدها فعّل التنبيهات من جواه.' : pitch()) + '</p>' +
      '<button type="button" class="btn btn-gold btn-sm" ' + (install ? 'data-pwa-install' : 'data-ntf-enable') + '>' + (install ? 'ثبّت التطبيق' : 'فعّل التنبيهات') + '</button></div>' +
      '<button type="button" class="ntf-x" data-ntf-later aria-label="إخفاء">' + X + '</button></section>';
  }
  const ICON = { star: '⭐', match: '⚽', change: '🕒', place: '📍', renew: '⏳', uniform: '👕', order: '🔎', meeting: '🗓️', attend: '✅', evals: '📋', finance: '💰', absent: '💚', absence: '💚', cancel: '🚫', evaluation: '🌟', subscription: '⏳', account: '✅', notice: '📣', news: '📣', reminder: '⚽' };
  // الأيقونة لو العنوان بيبدأ بإيموجي تبقى هي، وإلا من نوع الرسالة
  function face(m) { const e = /^(\p{Extended_Pictographic}\uFE0F?)\s*/u.exec(m.title); return { icon: e ? e[1] : ICON[m.kind] || BELL, title: e ? m.title.slice(e[0].length) : m.title }; }
  // الصفوف بتتجمّع بالأيام، واللي له شاشة بيتفتح بالضغط
  const PLACE = { schedule: 'المواعيد', progress: 'الحضور والتقييم', subscription: 'الاشتراك', uniform: 'الزي', alerts: 'التفاصيل', attendance: 'تسجيل الحضور', reports: 'التقييمات', uniforms: 'الزي', registration: 'طلبات التسجيل', problems: 'المشاكل', apps: 'التطبيق والتنبيهات', finance: 'المالية', players: 'اللاعبين', trials: 'طلبات الحصة المجانية', activity: 'آخر النشاطات' };
  function rowHtml(m) {
    const f = face(m), place = PLACE[m.go], tag = place ? 'button' : 'div';
    return '<li><' + tag + (place ? ' type="button" data-ntf-read="' + esc(m.id) + '"' : '') + ' class="ntf-row' + (m.seen && !fresh.has(m.id) ? '' : ' new') + '"><i>' + f.icon + '</i><span><b>' + esc(f.title) + '</b><p>' + esc(m.body) + '</p><small>' + (m.by ? esc(m.by) + ' · ' : '') + when(m.at) + '</small>' +
      (place ? '<u>' + place + CHEV + '</u>' : '') + '</span></' + tag + '></li>';
  }
  function listHtml(kind) {
    const list = listOf(kind), msg = kind === 'msg';
    if (!ready) return '<div class="ntf-skel" aria-hidden="true"><i></i><i></i><i></i></div>';
    if (!st.on) return '<div class="ntf-empty">' + BELL + '<b>تعذّر تحميل التنبيهات</b><p>راجع النت واضغط «تحديث».</p></div>';
    if (!list.length) return '<div class="ntf-empty">' + (msg ? MAIL : BELL) + '<b>' + (msg ? 'مفيش رسائل لسه' : 'مفيش تنبيهات لسه') + '</b><p>' +
      (msg ? (staff ? 'أي رسالة يبعتها لك الدعم الفني هتلاقيها هنا.' : 'أي رسالة تبعتها لك الأكاديمية هتلاقيها هنا.') : staff ? 'الطلبات والأعذار والتقييمات المستنياك هتتجمع هنا.' : 'مواعيد التمرين والغياب والتقييمات والزي هتتجمع هنا.') + '</p></div>';
    const start = new Date().setHours(0, 0, 0, 0), days = [['النهارده', []], ['إمبارح', []], ['قبل كده', []]];
    list.forEach(m => { const t = new Date(m.at).getTime(); days[t >= start ? 0 : t >= start - 864e5 ? 1 : 2][1].push(m); });
    return days.filter(d => d[1].length).map(d => '<h3 class="ntf-h">' + d[0] + '</h3><ul class="ntf-list">' + d[1].map(rowHtml).join('') + '</ul>').join('');
  }
  function element(name, html) {
    if (customElements.get(name)) return;
    customElements.define(name, class extends HTMLElement {
      connectedCallback() { this.paint(); }
      paint() { const next = html(this); if (this.last !== next) { this.last = next; this.innerHTML = next; } this.hidden = !next; }
    });
  }
  element('ntf-card', cardHtml);
  element('ntf-count', n => { const of = n.getAttribute('of'), c = of ? unreadOf(of) : unread(); return c ? '<em>' + (c > 9 ? '+9' : c) + '</em>' : ''; });
  element('ntf-list', n => listHtml(n.getAttribute('show')));
  element('ntf-device', () => st.on && checked && device !== 'on' ? deviceRow() : '');

  /* ---------- صفحة «التنبيهات والرسائل» ----------
     كل لوحة بتعرضها كقسم عادي جواها: AZM_NOTIFY.page({ before, after })، وكل تبويب [المفتاح، الاسم، العدد، المحتوى].
     تبويبات اللوحة نفسها (المهام، الإعلانات) بتتحط قبل أو بعد «الرسائل» و«التنبيهات». */
  let pane = null, asked = null, reading = null;
  const peeking = () => !!document.getElementById('viewas-bar'); // الدعم بيشوف لوحة حد تاني: رسائل الدعم ما تظهرش جواها
  function page({ before = [], after = [] } = {}) {
    const sec = ([key, label, n, html], live) => '<section class="ntf-pane" data-pane="' + key + '" data-label="' + label + '" data-n="' + (n || '') + '"' + (live ? ' data-live' : '') + ' hidden>' + html + '</section>';
    return '<ntf-page><div class="ntf-top"><h2 class="page-title">التنبيهات والرسائل</h2><button type="button" class="btn btn-gold" data-ntf-open="center">' + SEND + 'إرسال تنبيه</button></div>' +
      '<div class="ntf-nav"><div role="group" aria-label="أقسام التنبيهات"></div><button type="button" class="ntf-gear" data-ntf-open="settings" aria-label="إعدادات التنبيهات">' + GEAR + '</button></div><ntf-device></ntf-device>' +
      before.map(p => sec(p)).join('') + sec(['msg', 'الرسائل', 0, '<ntf-list show="msg"></ntf-list>'], true) + sec(['auto', 'التنبيهات', 0, '<ntf-list show="auto"></ntf-list>'], true) + after.map(p => sec(p)).join('') + '<button type="button" class="btn btn-ghost btn-block ntf-set" data-ntf-open="settings">إعدادات التنبيهات</button></ntf-page>';
  }
  function show(key) { asked = key; const now = document.querySelector('ntf-page'); if (now) now.paint(); }
  if (!customElements.get('ntf-page')) customElements.define('ntf-page', class extends HTMLElement {
    connectedCallback() { this.paint(); }
    disconnectedCallback() { setTimeout(() => { if (!document.querySelector('ntf-page')) { pane = null; fresh.clear(); } }, 4000); } // «تحديث» بيشيلها ويرجّعها
    paint() {
      const all = [...this.querySelectorAll(':scope > section')], hide = peeking() || (ready && !st.on);
      let list = all.filter(s => !(hide && 'live' in s.dataset));
      if (!list.length) list = all.slice(0, 1);
      const keys = list.map(s => s.dataset.pane);
      if (asked && keys.includes(asked)) { pane = asked; asked = null; }
      // من غير اختيار: اللي فيه جديد الأول. وبنثبّته بعد ما الرسائل تتحمّل
      const cur = keys.includes(pane) ? pane : ['msg', 'auto'].find(k => keys.includes(k) && unreadOf(k)) || keys[0];
      if (ready) pane = cur;
      all.forEach(s => { s.hidden = s.dataset.pane !== cur; });
      const nav = list.length < 2 ? '' : list.map(s => '<button type="button" data-ntf-pane="' + s.dataset.pane + '" aria-pressed="' + (s.dataset.pane === cur) + '">' + s.dataset.label + ('live' in s.dataset ? '<ntf-count of="' + s.dataset.pane + '"></ntf-count>' : s.dataset.n ? '<small>' + s.dataset.n + '</small>' : '') + '</button>').join('');
      if (this.last !== nav) { this.last = nav; const host = this.querySelector('.ntf-nav > div'); host.innerHTML = nav; host.hidden = !nav; }
      clearTimeout(reading);
      if ((cur === 'msg' || cur === 'auto') && unreadOf(cur)) reading = setTimeout(() => { if (this.isConnected && pane === cur && !document.hidden) seen(cur); }, 1200);
    }
  });
  function seen(kind) {
    listOf(kind).forEach(m => { if (!m.seen) { fresh.add(m.id); m.seen = true; } });
    rpc('push_seen', { p_source: kind === 'msg' ? 'manual' : 'auto' }).catch(e => console.warn('ntf', e));
    paint();
  }

  /* ---------- زر «تنبيه» السريع جنب اسم اللاعب ----------
     AZM_NOTIFY.quick({ ids, marks, kind, title, body, go, all }): يفتح المراجعة برسالة جاهزة، ويفتكر على الجهاز مين اتبعت له.
     لكل id علامة (mark) في نفس الترتيب. all = زر للمجموعة كلها، وبيبعت للي لسه ما اتنبّهوش. */
  const SENT = 'azm-ntf-sent', quicks = new Map();
  function sentMap() { try { return JSON.parse(localStorage.getItem(SENT) || '{}'); } catch (e) { return {}; } }
  function remember(marks) {
    const map = sentMap(), limit = Date.now() - 45 * 864e5, at = new Date().toISOString();
    for (const k of Object.keys(map)) if (new Date(map[k]) < limit) delete map[k];
    marks.forEach(k => { map[k] = at; });
    try { localStorage.setItem(SENT, JSON.stringify(map)); } catch (e) { /* التخزين مقفول */ }
  }
  function quick(o) { const key = (o.all ? 'all:' : '') + o.marks.join('|'); quicks.set(key, o); return '<ntf-quick key="' + esc(key) + '"></ntf-quick>'; }
  element('ntf-quick', n => {
    const o = quicks.get(n.getAttribute('key')); if (!o || !st.can_send || peeking()) return '';
    const map = sentMap(), left = o.marks.filter(k => !map[k]).length;
    return '<button type="button" class="btn btn-sm ' + (left ? 'btn-gold' : 'btn-ghost') + '" data-ntf-quick="' + esc(n.getAttribute('key')) + '">' + BELL + (left ? (o.all ? 'نبّه الكل (' + left + ')' : 'تنبيه') : o.all ? 'اتنبّهوا ✓' : 'اتنبّه ✓') + '</button>';
  });
  function compose(o) {
    const kept = C && C.quick ? C.kept : C, map = sentMap(), left = o.ids.map((_, i) => i).filter(i => !map[o.marks[i]]), use = left.length ? left : o.ids.map((_, i) => i);
    C = Object.assign(blank(), { scope: 'players', ids: use.map(i => o.ids[i]), kind: o.kind, title: o.title, body: o.body, go: o.go, quick: use.map(i => o.marks[i]), kept });
    open('center'); C.step = 'review'; render(); count();
  }

  /* ---------- النافذة ---------- */
  function open(name) {
    if (name === 'inbox') { if (go) go('inbox'); return; }
    if (!st.on || (name === 'center' && !st.can_send)) return;
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.className = 'ntf-sheet'; dialog.setAttribute('aria-labelledby', 'ntf-title');
      dialog.addEventListener('close', () => { view = null; if (C && C.quick && !busy) C = C.kept; });
      dialog.addEventListener('click', e => { if (e.target === dialog && view !== 'center') dialog.close(); });
      document.body.appendChild(dialog);
      dialog.addEventListener('click', act); dialog.addEventListener('input', typed); dialog.addEventListener('change', typed);
    }
    view = name;
    if (name === 'center' && !C) C = blank();
    if (name === 'center') { C.step = C.step === 'review' ? 'write' : C.step; if (!C.options) loadOptions(); }
    render();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.ntf-body').scrollTop = 0;
  }
  function close() { if (dialog && dialog.open) dialog.close(); }
  function frame(title, body, { back = '', foot = '', extra = '' } = {}) {
    const old = dialog.querySelector('.ntf-body'), y = old ? old.scrollTop : 0;
    dialog.classList.toggle('full', view === 'center');
    dialog.innerHTML = '<header>' + (back ? '<button type="button" class="ntf-ic" data-ntf-back="' + back + '" aria-label="رجوع">' + BACK + '</button>' : '') + '<h2 id="ntf-title">' + title + '</h2>' + extra +
      '<button type="button" class="ntf-ic" data-ntf-close aria-label="إغلاق">' + X + '</button></header><div class="ntf-body">' + body + '</div>' + (foot ? '<footer>' + foot + '</footer>' : '');
    dialog.querySelector('.ntf-body').scrollTop = y;
  }
  function render() {
    if (view === 'settings') frame('إعدادات التنبيهات', settingsHtml());
    else if (view === 'center') renderCenter();
  }

  /* ---------- الإعدادات ---------- */
  const TYPES = staff
    ? [['s_activity', 'كل نشاط على المنصة', 'حضور، أعذار، تقييمات، مالية، زي، واشتراكات', ['support']], ['s_visit', 'فتح التطبيق', 'كل مرة حد يفتح التطبيق أو المنصة', ['support']], ['s_request', 'طلبات التسجيل', 'طلب جديد أو مشترك اتفعّل', ['support', 'coach']], ['s_player', 'مشترك من المدرب', 'لما المدرب يضيف مشترك جديد', ['support']], ['s_app', 'تثبيت التطبيق', 'لما مشترك أو حد من الطاقم يثبّته', ['support']], ['s_trial', 'الحصة المجانية', 'لما زائر يحجز من الموقع', ['support', 'coach']], ['s_uniform', 'الزي', 'طلب للتأكيد أو زي للتسليم', ['support', 'coach']], ['s_excuse', 'أعذار الغياب', 'لما ولي أمر يبعت عذر', ['coach']], ['s_eval', 'التقييمات', 'تذكير باللاعبين المستنيين تقييم', ['coach']]]
    : [['reminder', 'تذكير التمرين', 'قبل الموعد بساعتين'], ['absence', 'الغياب', 'لو ابنك غاب عن التمرين'], ['evaluation', 'التقييمات', 'أول ما الكابتن ينشر تقييم'], ['subscription', 'الاشتراك', 'قبل ما يخلص بـ 3 أيام'], ['uniform', 'الزي الرياضي', 'لما يتأكد ويبقى جاهز'], ['news', 'الإعلانات', 'أخبار الأكاديمية ومجموعة ابنك']];
  function deviceRow() {
    const text = {
      on: ['التنبيهات شغالة على الجهاز', 'هتوصلك حتى والتطبيق مقفول'], off: ['التنبيهات مقفولة على الجهاز', pitch()],
      install: ['ثبّت التطبيق الأول', 'الآيفون بيسمح بالتنبيهات للتطبيق المثبّت على الشاشة الرئيسية بس'],
      blocked: ['التنبيهات ممنوعة من إعدادات الجوال', ios ? 'افتح الإعدادات ← الإشعارات ← ' + (staff ? 'عزم الطاقم' : 'أكاديمية عزم') + '، واسمح بالإشعارات.' : 'اضغط مطوّلًا على أيقونة التطبيق ← معلومات التطبيق ← الإشعارات، واسمح بها.'],
      none: ['المتصفح ده مش بيدعم التنبيهات', 'جرّب من كروم على الأندرويد، أو من التطبيق المثبّت على الآيفون.']
    }[device];
    const btn = device === 'off' ? '<button type="button" class="btn btn-gold btn-sm" data-ntf-enable>فعّل</button>' : device === 'install' ? '<button type="button" class="btn btn-gold btn-sm" data-pwa-install>ثبّت</button>' : '';
    return '<div class="ntf-device d-' + device + '"><i>' + BELL + '</i><div><b>' + text[0] + '</b><p>' + text[1] + '</p><p class="ntf-err" role="alert"></p></div>' + btn + '</div>';
  }
  function settingsHtml() {
    const list = TYPES.filter(t => !t[3] || t[3].includes(me.role));
    return deviceRow() +
      (list.length ? '<h3 class="ntf-h">يوصلني تنبيه عن</h3><div class="ntf-types">' + list.map(([k, label, hint]) => '<label><span><b>' + label + '</b><small>' + hint + '</small></span><input type="checkbox" role="switch" data-ntf-type="' + k + '"' + (st.muted.includes(k) ? '' : ' checked') + '></label>').join('') + '</div>' : '') +
      '<p class="ntf-hint">' + (staff ? 'رسائل الدعم الفني المباشرة' : 'إلغاء التمرين ورسائل الأكاديمية المباشرة') + ' بتوصل دايمًا. والتنبيهات التلقائية بتسكت من 10 بالليل لـ 8 الصبح.</p>' +
      (device === 'on' ? '<div class="ntf-actions"><button type="button" class="btn btn-ghost" data-ntf-test>جرّب تنبيه على جوالي</button><button type="button" class="btn btn-ghost" data-ntf-disable>اقفل التنبيهات على الجهاز ده</button></div>' : '');
  }

  /* ---------- شاشة الإرسال ---------- */
  const T = {
    parents: [
      ['change', 'تغيير موعد', '🕒 تغيير موعد التمرين', 'تمرين {اللاعب} الجاي بقى يوم … الساعة …', 'schedule'],
      ['place', 'تغيير مكان', '📍 تغيير مكان التمرين', 'تمرين {اللاعب} الجاي في … بنفس الموعد.', 'schedule'],
      ['match', 'مباراة ودية', '⚽ مباراة ودية', 'يوم … الساعة … في الملعب. نستنى {اللاعب} بالزي الكامل!', 'schedule'],
      ['star', 'تشجيع لاعب', '⭐ {اللاعب} نجم التمرين النهارده', 'أداء ممتاز والتزام يفرّح. فخورين بيه، استمر يا بطل!', 'progress', 'players'],
      ['renew', 'تذكير تجديد', '⏳ اشتراك {اللاعب} قرّب يخلص', 'جدّد دلوقتي علشان مكانه في المجموعة يفضل محجوز.', 'subscription', 'expiring'],
      ['order', 'رقم طلب', '🔎 رقم الطلب محتاج تصحيح', 'افتح حسابك وراجع رقم طلب سلة، ولو محتاج مساعدة كلّمنا.', 'uniform', 'players', 'support'],
      ['uniform', 'الزي', '👕 بخصوص زي {اللاعب}', '', 'uniform', 'players', 'support'],
      ['message', 'رسالة حرة', '', '', 'inbox']
    ],
    staff: [
      ['meeting', 'اجتماع', '🗓️ اجتماع الطاقم', 'يوم … الساعة … في الملعب.', 'inbox'],
      ['attend', 'تسجيل الحضور', '✅ سجّل حضور التمرين', 'فيه حصص لسه ما اتسجّلش حضورها. ادخل وسجّلها.', 'attendance', 'coaches'],
      ['evals', 'التقييمات', '📋 تقييمات اللاعبين', 'فيه لاعبين مستنيين تقييم. ادخل وكمّلها.', 'reports', 'coaches'],
      ['finance', 'المالية', '💰 مراجعة المالية', 'محتاجين مراجعتك لـ …', 'finance', 'people'],
      ['message', 'رسالة حرة', '', '', 'inbox']
    ]
  };
  const SCOPES = { parents: [['all', 'الكل'], ['group', 'مجموعة'], ['players', 'لاعبين'], ['expiring', 'اشتراكهم قرّب يخلص']], staff: [['all', 'كل الطاقم'], ['coaches', 'المدربين'], ['people', 'شخص محدد']] };
  const ROLE = { coach: 'مدرب', super_admin: 'المشرف العام', support: 'الدعم الفني' };
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  function blank() { return { id: uid(), step: 'write', tab: 'new', to: 'parents', scope: 'all', ids: [], q: '', kind: '', title: '', body: '', go: 'inbox', later: false, at: '', count: null, error: '', options: C && C.options, log: C && C.log, seq: 0 }; }
  function audience() { return ['group', 'players', 'people'].includes(C.scope) ? { to: C.to, scope: C.scope, ids: C.ids } : { to: C.to, scope: C.scope }; }
  const needsPick = () => ['group', 'players', 'people'].includes(C.scope) && !C.ids.length;
  async function loadOptions() {
    const mine = C;
    try { mine.options = await rpc('push_options'); } catch (e) { console.error(e); mine.error = 'تعذّر تحميل الأسماء. اقفل وافتح تاني.'; }
    if (C === mine && view === 'center') render();
    count();
  }
  async function count() {
    const seq = ++C.seq, mine = C;
    C.count = null; footer();
    if (needsPick()) return;
    try { const r = await rpc('push_preview', { p_audience: audience() }); if (C !== mine || seq !== mine.seq) return; mine.count = r; } catch (e) { console.error(e); if (C !== mine || seq !== mine.seq) return; mine.count = { failed: true }; }
    if (view === 'center' && C.step === 'review') render(); else footer();
  }
  async function loadLog() {
    const mine = C;
    try { mine.log = await rpc('push_log'); } catch (e) { console.error(e); mine.log = null; mine.logFailed = true; }
    if (C === mine && view === 'center' && C.tab === 'log') render();
  }
  function sample() {
    if (C.to === 'staff') return '';
    const list = C.options ? C.options.players.filter(p => C.scope === 'players' ? C.ids.includes(p.id) : C.scope === 'group' ? C.ids.includes(p.group) : true) : [];
    return list.length ? list[0].name.trim().split(' ')[0] : 'عمر';
  }
  const fill = text => text.replaceAll('{اللاعب}', sample());
  function phone() {
    const f = face({ title: fill(C.title) || 'عنوان التنبيه', kind: C.kind });
    return '<div class="ntf-phone" aria-hidden="true"><div><img src="../assets/app/' + (C.to === 'staff' ? 'staff' : 'portal') + '-192.png" alt=""><span><small>' + (C.to === 'staff' ? 'عزم – الطاقم' : 'أكاديمية عزم') + ' · الآن</small><b>' + esc(fill(C.title) || f.title) + '</b><p>' + esc(fill(C.body) || 'نص التنبيه هيظهر هنا') + '</p></span></div></div>';
  }
  function picker() {
    if (!['group', 'players', 'people'].includes(C.scope)) return C.scope === 'expiring' ? '<p class="ntf-hint">اللاعبين اللي اشتراكهم يخلص خلال 7 أيام، أو خلص من أسبوع.</p>' : '';
    if (!C.options) return '<p class="ntf-hint">جاري تحميل الأسماء…</p>';
    if (C.scope === 'group') return '<div class="ntf-chips">' + C.options.groups.map(g => pick(g.id, esc(g.name) + ' <small>' + g.n + '</small>')).join('') + '</div>';
    if (C.scope === 'people') return '<div class="ntf-people">' + C.options.staff.map(p => person(p.id, p.name, ROLE[p.role] || '')).join('') + '</div>';
    const group = id => (C.options.groups.find(g => g.id === id) || {}).name || 'بدون مجموعة';
    return '<input type="search" class="ntf-search" data-ntf-f="q" placeholder="ابحث باسم اللاعب" aria-label="ابحث باسم اللاعب" value="' + esc(C.q) + '"><div class="ntf-people scroll" data-ntf-players>' +
      (C.options.players.filter(p => p.name.includes(C.q.trim())).map(p => person(p.id, p.name, group(p.group))).join('') || '<p class="ntf-hint">مفيش لاعب بالاسم ده.</p>') + '</div>';
  }
  const pick = (id, label) => '<button type="button" data-ntf-pick="' + esc(id) + '" aria-pressed="' + C.ids.includes(id) + '">' + label + '</button>';
  const person = (id, name, sub) => '<label><input type="checkbox" data-ntf-person="' + esc(id) + '"' + (C.ids.includes(id) ? ' checked' : '') + '><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span></label>';
  const chips = (list, cur, attr) => '<div class="ntf-chips">' + list.map(([k, label]) => '<button type="button" ' + attr + '="' + k + '" aria-pressed="' + (k === cur) + '">' + label + '</button>').join('') + '</div>';
  const mayStaff = () => me.role === 'support';
  const templates = () => T[C.to].filter(t => !t[6] || t[6] === me.role);

  function writeHtml() {
    return (mayStaff() ? '<div class="ntf-seg" role="group" aria-label="نوع المستلم"><button type="button" data-ntf-to="parents" aria-pressed="' + (C.to === 'parents') + '">المشتركين</button><button type="button" data-ntf-to="staff" aria-pressed="' + (C.to === 'staff') + '">الطاقم</button></div>' : '') +
      '<h3 class="ntf-h">لمين؟</h3>' + chips(SCOPES[C.to], C.scope, 'data-ntf-scope') + '<div data-ntf-picker>' + picker() + '</div>' +
      '<h3 class="ntf-h">نوع التنبيه</h3>' + chips(templates(), C.kind, 'data-ntf-kind') +
      '<h3 class="ntf-h">الرسالة</h3><div class="ntf-form"><label>العنوان<input data-ntf-f="title" maxlength="80" value="' + esc(C.title) + '" placeholder="مثال: ⚽ مباراة ودية يوم الجمعة"></label>' +
      '<label>التفاصيل<textarea data-ntf-f="body" maxlength="240" rows="3" placeholder="جملة أو اتنين واضحين">' + esc(C.body) + '</textarea></label>' +
      (C.to === 'parents' ? '<button type="button" class="ntf-tag" data-ntf-name>+ اسم اللاعب</button><p class="ntf-hint">كل ولي أمر هيشوف اسم ابنه مكان {اللاعب}.</p>' : '') + '</div>' +
      '<div data-ntf-phone>' + phone() + '</div>' +
      '<h3 class="ntf-h">إمتى؟</h3>' + chips([['now', 'دلوقتي'], ['later', 'موعد محدد']], C.later ? 'later' : 'now', 'data-ntf-when') +
      (C.later ? '<input type="datetime-local" class="ntf-date" data-ntf-f="at" aria-label="موعد الإرسال" value="' + esc(C.at) + '">' : '');
  }
  function reviewHtml() {
    const c = C.count, miss = c && c.missing || [];
    return phone() + (C.quick ? '<button type="button" class="btn btn-ghost btn-sm ntf-edit" data-ntf-back="write">تعديل الرسالة</button>' : '') + '<dl class="ntf-sum"><div><dt>لمين</dt><dd>' + esc(audienceText({ ...audience() })) + '</dd></div><div><dt>إمتى</dt><dd>' + (C.later ? when(new Date(C.at).toISOString()) : 'دلوقتي') + '</dd></div>' +
      (c && !c.failed ? '<div><dt>هيظهر في حساباتهم</dt><dd>' + people(c.people, C.to) + '</dd></div><div><dt>هيرن على جوالهم</dt><dd>' + (c.reach ? people(c.reach, C.to) : 'محدش فعّل التنبيهات لسه') + '</dd></div>' : '') + '</dl>' +
      (miss.length ? '<details class="ntf-miss"' + (miss.length < 6 ? ' open' : '') + '><summary>مش هيرن عندهم (' + miss.length + ')</summary><p class="ntf-hint">ما فعّلوش التنبيهات. لو الرسالة مهمة ابعتها لهم واتساب.</p>' + miss.map(p => personRow(p, p.account ? 'ما فعّلش التنبيهات' : 'بدون حساب', { title: fillFor(C.title, p), body: fillFor(C.body, p) })).join('') + '</details>' : '');
  }
  const fillFor = (text, p) => text.replaceAll('{اللاعب}', p.kids ? p.kids.split('، ').map(n => n.split(' ')[0]).join(' و') : 'اللاعب');
  function personRow(p, state, msg) {
    const d = String(p.phone || '').replace(/\D/g, ''), wa = /^05\d{8}$/.test(d) ? 'https://wa.me/966' + d.slice(1) + '?text=' + encodeURIComponent('السلام عليكم،\nمعك أكاديمية عزم لكرة القدم.\n\n' + msg.title + '\n' + msg.body) : '';
    return '<div class="ntf-person"><span><b>' + esc(p.kids || p.name) + '</b><small>' + esc((p.kids && p.name ? p.name + ' · ' : '') + state) + '</small></span>' + (wa ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(wa) + '">واتساب</a>' : '') + '</div>';
  }
  function audienceText(a) {
    const names = (list, word) => { const hit = (list || []).filter(x => (a.ids || []).includes(x.id)).map(x => x.name); return !hit.length ? word + ' (' + (a.ids || []).length + ')' : hit.slice(0, 2).join('، ') + (a.ids.length > 2 ? ' و' + (a.ids.length - 2) + ' غيرهم' : ''); };
    const o = C.options || {};
    if (a.to === 'users') return 'ترحيب بالجدد (' + (a.ids || []).length + ')';
    return a.to === 'staff' ? (a.scope === 'all' ? 'كل الطاقم' : a.scope === 'coaches' ? 'المدربين' : names(o.staff, 'من الطاقم'))
      : a.scope === 'all' ? 'كل المشتركين' : a.scope === 'expiring' ? 'اشتراكهم قرّب يخلص' : a.scope === 'group' ? 'مجموعة ' + names(o.groups, '') : names(o.players, 'لاعبين');
  }
  // في السجل: اسم اللاعب لو واحد، وإلا كلمة عامة
  function shown(m) {
    const a = m.audience, one = a.scope === 'players' && a.ids.length === 1 && C.options && C.options.players.find(p => p.id === a.ids[0]);
    return text => text.replaceAll('{اللاعب}', one ? one.name.split(' ')[0] : 'اللاعب').replaceAll('{الاسم}', 'الاسم');
  }
  function logHtml() {
    if (C.logFailed) return '<div class="ntf-empty"><b>تعذّر تحميل السجل</b><button type="button" class="btn btn-ghost btn-sm" data-ntf-tab="log">حاول تاني</button></div>';
    if (!C.log) return '<p class="ntf-hint">جاري التحميل…</p>';
    if (!C.log.length) return '<div class="ntf-empty">' + SEND + '<b>لسه ما بعتّش تنبيهات</b><p>كل رسالة تبعتها هتلاقيها هنا، ومين وصلته ومين فتحها.</p></div>';
    return (C.done ? '<p class="ntf-done" role="status">' + C.done + '</p>' : '') + C.log.map(m => {
      const wait = m.status === 'waiting', f = face({ title: shown(m)(m.title), kind: m.kind });
      return '<article class="ntf-log"><header><i>' + f.icon + '</i><div><b>' + esc(f.title) + '</b><small>' + esc(audienceText(m.audience)) + ' · ' + when(m.at) + (mayStaff() && m.by && m.by !== me.full_name ? ' · ' + esc(m.by) : '') + '</small></div></header>' +
        (wait ? '<div class="ntf-wait"><span>مجدوَل</span><button type="button" class="btn btn-ghost btn-sm" data-ntf-cancel="' + esc(m.id) + '">إلغاء الإرسال</button></div>'
          : '<button type="button" class="ntf-stats" data-ntf-people="' + esc(m.id) + '"><span><b>' + m.people + '</b>اتبعت لهم</span><span><b>' + m.reached + '</b>رن عندهم</span><span><b>' + m.opened + '</b>شافوه</span>' + CHEV + '</button>') + '</article>';
    }).join('');
  }
  function peopleHtml() {
    const m = C.log.find(x => x.id === C.open), list = C.people;
    if (!list) return '<p class="ntf-hint">جاري التحميل…</p>';
    const sec = (title, rows) => rows.length ? '<h3 class="ntf-h">' + title + ' (' + rows.length + ')</h3>' + rows.join('') : '';
    const row = p => personRow(p, p.opened ? 'شافه ' + when(p.opened) : p.reached ? 'رن عنده ولسه ما فتحش' : 'ما رنّش، موجود في حسابه', { title: p.title, body: p.body });
    return '<article class="ntf-log flat"><b>' + esc(shown(m)(m.title)) + '</b><p>' + esc(shown(m)(m.body)) + '</p></article>' + sec('لسه ما شافوش', list.filter(p => !p.opened).map(row)) + sec('شافوه', list.filter(p => p.opened).map(row));
  }
  function footHtml() {
    if (C.tab !== 'new') return '';
    const c = C.count, n = c && c.people;
    const info = C.error ? '<p class="ntf-err" role="alert">' + esc(C.error) + '</p>' : '<p>' + (needsPick() ? 'اختار المستلمين' : !c ? 'بنحسب العدد…' : c.failed ? 'تعذّر حساب العدد' : n ? '<b>' + people(n, C.to) + '</b>مفعّلين التنبيهات: ' + c.reach : 'مفيش حد عنده حساب في الاختيار ده') + '</p>';
    if (C.step === 'review') return info + '<button type="button" class="btn btn-gold" data-ntf-send' + (busy || !n ? ' disabled' : '') + '>' + (busy ? 'جاري الإرسال…' : C.later ? 'جدوِل الإرسال' : 'ابعت دلوقتي') + '</button>';
    return info + '<button type="button" class="btn btn-gold" data-ntf-review>مراجعة</button>';
  }
  function footer() { const f = dialog && view === 'center' && dialog.querySelector('footer'); if (f) f.innerHTML = footHtml(); }
  function renderCenter() {
    if (C.open) return frame('مين شاف التنبيه', peopleHtml(), { back: 'log' });
    if (C.step === 'review' && C.tab === 'new') return frame('راجع قبل الإرسال', reviewHtml(), { back: C.quick ? '' : 'write', foot: footHtml() });
    const tabs = '<div class="ntf-tabs" role="group" aria-label="التنبيهات"><button type="button" data-ntf-tab="new" aria-pressed="' + (C.tab === 'new') + '">تنبيه جديد</button><button type="button" data-ntf-tab="log" aria-pressed="' + (C.tab === 'log') + '">السجل</button></div>';
    frame('إرسال تنبيه', tabs + (C.tab === 'new' ? writeHtml() : logHtml()), { foot: footHtml() });
  }
  function problem() {
    if (needsPick()) return C.scope === 'group' ? 'اختار مجموعة.' : 'اختار شخص واحد على الأقل.';
    if (C.title.trim().length < 2) return 'اكتب عنوان التنبيه.';
    if (C.body.trim().length < 2) return 'اكتب تفاصيل التنبيه.';
    if (/…/.test(C.title + C.body)) return 'كمّل مكان النقط (…) في الرسالة.';
    if (C.later) { const t = new Date(C.at).getTime(); if (!C.at || isNaN(t)) return 'اختار موعد الإرسال.'; if (t < Date.now() + 6e4) return 'الموعد ده فات. اختار وقت جاي.'; if (t > Date.now() + 59 * 864e5) return 'اختار موعد خلال شهرين.'; }
    return '';
  }
  async function send() {
    if (busy) return;
    busy = true; C.error = ''; footer();
    try {
      await rpc('push_send', { p_id: C.id, p_kind: C.kind || 'message', p_title: C.title, p_body: C.body, p_go: C.go || 'inbox', p_audience: audience(), p_at: C.later ? new Date(C.at).toISOString() : null });
      const done = C.later ? 'اتجدوِل، وهيتبعت ' + when(new Date(C.at).toISOString()) + '.' : 'اتبعت لـ ' + people(C.count.people, C.to) + ' ✓';
      if (C.quick) { // الزر السريع: نرجع للقائمة على طول
        remember(C.quick); C = C.kept; busy = false; close(); paint(); if (toast) toast(done); return;
      }
      const options = C.options; C = blank(); C.options = options; C.log = null; C.tab = 'log'; C.done = done; busy = false;
      render(); loadLog(); count();
    } catch (e) { console.error(e); busy = false; C.error = 'ما اتبعتش. راجع النت وحاول تاني، ومش هيتكرر لو كان وصل.'; footer(); }
  }

  /* ---------- الأحداث ---------- */
  function typed(e) {
    const t = e.target, d = t.dataset;
    if (d.ntfType) {
      if (e.type !== 'change') return;
      const before = st.muted; st.muted = t.checked ? before.filter(k => k !== d.ntfType) : before.concat(d.ntfType);
      rpc('push_mute', { p_kinds: st.muted }).catch(() => { st.muted = before; render(); }); return;
    }
    if (d.ntfPerson) { if (e.type === 'change') { C.ids = t.checked ? C.ids.concat(d.ntfPerson) : C.ids.filter(x => x !== d.ntfPerson); C.error = ''; count(); dialog.querySelector('[data-ntf-phone]').innerHTML = phone(); } return; }
    if (!d.ntfF) return;
    C[d.ntfF] = t.value; C.error = '';
    if (d.ntfF === 'q') { const host = document.createElement('div'); host.innerHTML = picker(); dialog.querySelector('[data-ntf-players]').replaceWith(host.querySelector('[data-ntf-players]')); }
    else { dialog.querySelector('[data-ntf-phone]').innerHTML = phone(); footer(); }
  }
  function act(e) {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if ('ntfClose' in d) return close();
    if (d.ntfBack) {
      if (d.ntfBack === 'log') C.open = null; else { C.step = 'write'; C.error = ''; }
      return render();
    }
    if ('ntfTest' in d) { t.disabled = true; t.textContent = 'اتبعت، استنى ثواني…'; rpc('push_test').catch(() => { t.textContent = 'استنى شوية وجرّب تاني'; }).finally(() => setTimeout(() => { if (t.isConnected) { t.disabled = false; t.textContent = 'جرّب تنبيه على جوالي'; } }, 20000)); return; }
    if ('ntfDisable' in d) { t.disabled = true; disable(true).catch(x => console.warn('ntf', x)).finally(paint); return; }
    if (view !== 'center') return;
    if (d.ntfTab) { C.tab = d.ntfTab; C.done = ''; C.logFailed = false; render(); dialog.querySelector('.ntf-body').scrollTop = 0; if (C.tab === 'log') loadLog(); return; }
    if (d.ntfTo && d.ntfTo !== C.to) { Object.assign(C, { to: d.ntfTo, scope: 'all', ids: [], kind: '', title: '', body: '', go: 'inbox', q: '', error: '' }); render(); count(); return; }
    if (d.ntfScope) { Object.assign(C, { scope: d.ntfScope, ids: [], q: '', error: '' }); render(); count(); return; }
    if (d.ntfPick) { C.ids = C.ids.includes(d.ntfPick) ? C.ids.filter(x => x !== d.ntfPick) : C.ids.concat(d.ntfPick); C.error = ''; render(); count(); return; }
    if (d.ntfKind) {
      const k = T[C.to].find(x => x[0] === d.ntfKind);
      Object.assign(C, { kind: k[0], title: k[2], body: k[3], go: k[4], error: '' });
      if (k[5] && k[5] !== C.scope && !C.ids.length) { C.scope = k[5]; count(); }
      render(); return;
    }
    if (d.ntfWhen) {
      C.later = d.ntfWhen === 'later'; C.error = '';
      if (C.later && !C.at) { const x = new Date(Date.now() + 36e5); x.setMinutes(0, 0, 0); C.at = new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
      render(); return;
    }
    if ('ntfName' in d) { const b = dialog.querySelector('[data-ntf-f="body"]'); b.setRangeText('{اللاعب}', b.selectionStart, b.selectionEnd, 'end'); b.focus(); b.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if ('ntfReview' in d) { C.error = problem(); if (C.error) { footer(); return; } document.activeElement.blur(); C.step = 'review'; render(); dialog.querySelector('.ntf-body').scrollTop = 0; if (!C.count || C.count.failed) count(); return; }
    if ('ntfSend' in d) return send();
    if (d.ntfCancel) { t.disabled = true; rpc('push_cancel', { p_id: d.ntfCancel }).then(() => { C.done = 'اتلغى الإرسال.'; }, () => { C.done = 'الرسالة اتبعتت خلاص.'; }).then(loadLog); return; }
    if (d.ntfPeople) { C.open = d.ntfPeople; C.people = null; render(); dialog.querySelector('.ntf-body').scrollTop = 0; const id = C.open, mine = C; rpc('push_people', { p_id: id }).then(r => { if (C === mine && C.open === id) { C.people = r; render(); } }, () => { mine.open = null; mine.done = 'تعذّر تحميل الأسماء.'; render(); }); }
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-ntf-open], [data-ntf-enable], [data-ntf-later], [data-ntf-read], [data-ntf-pane], [data-ntf-quick]'); if (!t) return;
    e.preventDefault();
    if (t.dataset.ntfOpen) open(t.dataset.ntfOpen);
    else if (t.dataset.ntfPane) { pane = t.dataset.ntfPane; const p = t.closest('ntf-page'); p.paint(); p.querySelector('[data-ntf-pane="' + pane + '"]').focus({ preventScroll: true }); }
    else if (t.dataset.ntfQuick) { const o = quicks.get(t.dataset.ntfQuick); if (o) compose(o); }
    else if ('ntfLater' in t.dataset) { try { localStorage.setItem(LATER, Date.now()); } catch (x) { /* التخزين مقفول */ } paint(); }
    else if (t.dataset.ntfRead) {
      const m = st.inbox.concat(st.auto).find(x => x.id === t.dataset.ntfRead); if (!m) return;
      m.seen = true; rpc('push_opened', { p_id: m.id }).catch(() => {}); paint();
      if (go) go(m.go, m.kid);
    } else {
      const label = t.textContent; t.disabled = true; t.textContent = 'لحظة…';
      enable().then(ok => { if (!ok) open('settings'); }, x => {
        console.warn('ntf', x); open('settings');
        const err = dialog.querySelector('.ntf-err'); if (err) err.textContent = 'تعذّر التفعيل. راجع النت وحاول تاني.';
      }).finally(() => { if (t.isConnected) { t.disabled = false; t.textContent = label; } });
    }
  });

  // أزرار اللوحات: data-ntf-show يحدد التبويب اللي الصفحة تفتح عليه، و«تحديث» يجيب الرسائل الجديدة كمان
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-ntf-show]'); if (t) show(t.dataset.ntfShow);
    if (e.target.closest('[data-coach-refresh], [data-support-refresh], [data-super-refresh], [data-pp-refresh]')) refresh();
  }, true);

  window.AZM_NOTIFY = { start, stop, open, refresh, unread, page, show, quick, on: () => st.on, BELL, SEND };
})();
