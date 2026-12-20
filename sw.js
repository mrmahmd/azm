/* تطبيق عزم: يحفظ شكل المنصة فقط (الصفحة والسكربتات والخطوط والشعار).
   بيانات اللاعبين والمالية وطلبات Supabase لا تمر من هنا ولا تُحفظ على الجهاز.
   نفس الملف مسجّل مرتين: نطاق /portal/ ونطاق /staff/، ولكل واحد ذاكرته. */
'use strict';
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = 'azm-app' + SCOPE;
const CACHE = PREFIX + 'v1';
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const SHELL_WAIT = 6000;

// ملفات الصفحة تُقرأ من الصفحة نفسها، فلا توجد قائمة تحتاج تحديثًا مع كل إصدار
function assetsOf(html) {
  const out = new Set([new URL('/assets/azm-logo.webp', self.location.origin).href]);
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"/g)) {
    const url = new URL(m[1].replace(/&amp;/g, '&'), self.registration.scope);
    if (url.pathname.endsWith('/') && url.hostname !== 'cdn.jsdelivr.net') continue; // preconnect
    if (url.origin === self.location.origin || CDN.includes(url.hostname)) out.add(url.href);
  }
  return [...out].filter(u => !/^https:\/\/fonts\.(googleapis|gstatic)\.com\/?$/.test(u));
}
function load(url, options) { return fetch(new Request(url, Object.assign({ mode: 'cors', credentials: 'omit' }, options))); }

// نخزّن الصفحة بعد ما كل ملفاتها تتحفظ، فالنسخة المحفوظة تكون كاملة دائمًا
async function saveShell(response) {
  const cache = await caches.open(CACHE), html = await response.clone().text(), list = assetsOf(html);
  await Promise.all(list.map(async url => {
    if (url.includes('?v=') || !url.startsWith(self.location.origin) ? await cache.match(url) : false) return;
    const res = await load(url);
    if (!res.ok) throw new Error('asset ' + res.status + ' ' + url);
    await cache.put(url, res);
  }));
  await cache.put(SCOPE, response);
  // نمسح الإصدارات القديمة من ملفاتنا
  const keep = new Set(list);
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (u.origin === self.location.origin && u.search && !keep.has(req.url)) await cache.delete(req);
  }
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(fetch(SCOPE, { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error('shell ' + res.status); return saveShell(res); }));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(event) {
  const cached = await caches.match(SCOPE, { cacheName: CACHE });
  const network = fetch(SCOPE, { cache: 'no-cache' });
  event.waitUntil(network.then(res => res.ok ? saveShell(res.clone()) : null).catch(() => {}));
  if (!cached) return network;
  const late = new Promise(resolve => setTimeout(resolve, SHELL_WAIT, cached));
  return Promise.race([network.then(res => res.ok ? res : cached, () => cached), late]);
}
async function asset(event, url) {
  const cached = await caches.match(event.request.url, { cacheName: CACHE });
  // ?v= والملفات الخارجية ثابتة المحتوى: من الجهاز فورًا. غير كده الشبكة أولًا
  const fixed = url.origin !== self.location.origin || url.searchParams.has('v');
  if (cached && fixed) return cached;
  try {
    const res = url.origin === self.location.origin ? await fetch(event.request) : await load(event.request.url);
    if (res.ok && (url.hostname === 'fonts.gstatic.com' || cached)) {
      const copy = res.clone();
      event.waitUntil(caches.open(CACHE).then(c => c.put(event.request.url, copy)));
    }
    return res;
  } catch (e) { if (cached) return cached; throw e; }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // الصفحة الرئيسية للتطبيق فقط. استعادة كلمة المرور روابطها خاصة ولا تُحفظ
    if (url.origin === self.location.origin && (url.pathname === SCOPE || url.pathname === SCOPE + 'index.html')) event.respondWith(page(event));
    return;
  }
  if (url.origin === self.location.origin ? /\.(?:js|css|png|webp)$/.test(url.pathname) && url.pathname !== '/sw.js' : CDN.includes(url.hostname)) event.respondWith(asset(event, url));
});

/* ---------- التنبيهات: توصل والتطبيق مقفول ----------
   المحتوى ييجي مشفّر من خدمة عزم، والضغط يفتح الشاشة المقصودة. */
const icon = app => '/assets/app/' + (app || (SCOPE === '/staff/' ? 'staff' : 'portal')) + '-192.png';
// إيصال إن التنبيه اتعرض على الجوال، علشان الدعم يعرف مين وصله فعلًا. المفتاح عام زي portal/config.js
const API = 'https://jotfyhrefhwizqmeymuo.supabase.co/rest/v1/rpc/push_shown', KEY = 'sb_publishable_gZqTYRHr82jw9ZcQ_LIzFw_IHO80x86';
function shown(data) {
  if (!data.n || !data.d) return null;
  return fetch(API, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_n: data.n, p_d: data.d }) }).catch(() => {});
}
function target(data) {
  const q = new URLSearchParams();
  for (const key of ['go', 'kid', 'n']) if (data[key]) q.set(key, data[key]);
  return SCOPE + (q.size ? '?' + q : '');
}
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data.json(); } catch (e) { /* تنبيه من غير محتوى: نعرض الافتراضي */ }
  event.waitUntil((async () => {
    await self.registration.showNotification(data.title || 'أكاديمية عزم', {
      body: data.body || 'فيه جديد في حسابك. اضغط لفتح التطبيق.', icon: icon(data.as === 'portal' && 'portal'), badge: '/assets/app/badge-96.png',
      tag: data.n || 'azm', renotify: true, dir: 'rtl', lang: 'ar', vibrate: [80, 40, 80], data
    });
    if (navigator.setAppBadge) await navigator.setAppBadge().catch(() => {});
    for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ azm: 'push' });
    await shown(data);
  })());
});
self.addEventListener('notificationclick', event => {
  const data = event.notification.data || {};
  event.notification.close();
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window' })).find(c => new URL(c.url).pathname.startsWith(SCOPE));
    if (!open) return self.clients.openWindow(target(data));
    await open.focus();
    open.postMessage({ azm: 'go', go: data.go, kid: data.kid, n: data.n });
  })());
});
// المتصفح جدّد عنوان الجهاز: التطبيق يسجّل العنوان الجديد أول ما يتفتح
self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => list.forEach(c => c.postMessage({ azm: 'push' }))));
});
