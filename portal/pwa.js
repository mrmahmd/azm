/* تطبيق عزم (PWA): التثبيت، وتنبيه انقطاع النت، وتنبيه النسخة الجديدة.
   الشرائط خارج #app علشان اللوحات تعيد رسم نفسها من غير ما تمسحها. */
(function () {
  'use strict';
  var staff = window.AZM_MODE === 'staff', scope = staff ? '/staff/' : '/portal/';
  var NAME = staff ? 'عزم – الطاقم' : 'أكاديمية عزم', ICON = '../assets/app/' + (staff ? 'staff' : 'portal') + '-192.png';
  var LATER = 'azm-pwa-later' + scope, root = document.documentElement, app = document.getElementById('app');
  var installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var prompt = null;

  function bar(cls, html) {
    var el = document.createElement('div');
    el.className = 'pwa-bar ' + cls; el.hidden = true; el.setAttribute('role', 'status'); el.innerHTML = html;
    document.body.insertBefore(el, app); return el;
  }

  /* ---------- التثبيت ---------- */
  var install = bar('pwa-install', '<img src="' + ICON + '" alt=""><p><b>ثبّت تطبيق ' + NAME + '</b><span>افتحه من شاشة جوالك مباشرة</span></p>' +
    '<button type="button" class="btn btn-gold btn-sm" data-pwa-install>تثبيت</button><button type="button" class="pwa-x" data-pwa-later aria-label="إخفاء">×</button>');
  function snoozed() { try { return Date.now() - Number(localStorage.getItem(LATER) || 0) < 14 * 864e5; } catch (e) { return false; } }
  function offer() {
    var can = !installed && Boolean(prompt || ios);
    root.classList.toggle('pwa-can', can);
    install.hidden = !can || snoozed();
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; offer(); });
  window.addEventListener('appinstalled', function () { installed = true; prompt = null; offer(); });

  function svg(path) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'; }
  function iosGuide() {
    var d = document.createElement('dialog');
    d.className = 'pwa-dialog'; d.setAttribute('aria-labelledby', 'pwa-title');
    d.innerHTML = '<h2 id="pwa-title">ثبّت ' + NAME + ' على الآيفون</h2><ol>' +
      '<li>' + svg('<path d="M12 15V3M8 6.5l4-3.5 4 3.5"/><path d="M8 10H5v11h14V10h-3"/>') + '<span>اضغط زر <b>المشاركة</b> في سفاري. لو ما ظهر، اضغط <b>⋯</b> أولًا.</span></li>' +
      '<li>' + svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>') + '<span>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</span></li>' +
      '<li>' + svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>') + '<span>اضغط <b>إضافة</b>، وافتح التطبيق من شاشتك.</span></li></ol>' +
      '<p class="muted">أول مرة تفتح التطبيق سجّل دخولك مرة واحدة. ولو الخيار غير موجود، افتح الصفحة من سفاري.</p>' +
      '<button type="button" class="btn btn-gold btn-block" data-pwa-close>تمام</button>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-pwa-close]')) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d); d.showModal();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-pwa-later]')) { try { localStorage.setItem(LATER, Date.now()); } catch (x) { /* التخزين مقفول */ } offer(); }
    else if (e.target.closest('[data-pwa-install]')) {
      if (!prompt) { if (ios) iosGuide(); return; }
      var p = prompt; prompt = null; // المتصفح يسمح باستخدامه مرة واحدة
      p.prompt(); p.userChoice.then(offer, offer);
    }
    else if (e.target.closest('[data-pwa-update]')) location.reload();
  });
  offer();

  /* ---------- انقطاع النت ---------- */
  var offline = bar('pwa-offline', '<p><b>لا يوجد اتصال بالإنترنت</b>البيانات والحفظ يعملان عند رجوع الاتصال.</p>');
  var startedOffline = !navigator.onLine;
  function net() { offline.hidden = navigator.onLine; }
  window.addEventListener('offline', net);
  window.addEventListener('online', function () { net(); if (startedOffline) location.reload(); });
  net();

  /* ---------- النسخة الجديدة ----------
     التطبيق ممكن يفضل مفتوح أيام. لما يرجع له نقارن أرقام إصدار الملفات بالموقع،
     والتحديث بضغطة من المستخدم علشان ما يضيعش حاجة بيكتبها. */
  var update = bar('pwa-update', '<p><b>فيه نسخة جديدة من التطبيق</b></p><button type="button" class="btn btn-gold btn-sm" data-pwa-update>تحديث</button>');
  function versions(doc) { return [].map.call(doc.querySelectorAll('script[src*="?v="], link[href*="?v="]'), function (n) { return n.getAttribute('src') || n.getAttribute('href'); }).filter(function (u) { return !/^https?:/.test(u); }).join('|'); }
  var current = versions(document), checked = Date.now();
  function check() {
    if (document.hidden || !navigator.onLine || !update.hidden || Date.now() - checked < 10 * 60e3) return;
    checked = Date.now();
    fetch(scope, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (html) {
      var next = html && versions(new DOMParser().parseFromString(html, 'text/html'));
      if (next && next !== current) update.hidden = false;
    }).catch(function () { /* نجرب المرة الجاية */ });
  }
  document.addEventListener('visibilitychange', check);
  setInterval(check, 30 * 60e3);

  /* ---------- شاشة افتتاح الآيفون (أندرويد يعملها من manifest) ---------- */
  if (ios && !installed) {
    var logo = new Image();
    logo.onload = function () {
      var r = window.devicePixelRatio || 1, w = Math.min(screen.width, screen.height) * r, h = Math.max(screen.width, screen.height) * r;
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h;
      x.fillStyle = '#0b1712'; x.fillRect(0, 0, w, h);
      var lw = w * .5, lh = lw * logo.naturalHeight / logo.naturalWidth; x.drawImage(logo, (w - lw) / 2, (h - lh) / 2, lw, lh);
      var l = document.createElement('link'); l.rel = 'apple-touch-startup-image'; l.media = '(orientation: portrait)'; l.href = c.toDataURL('image/png'); document.head.appendChild(l);
    };
    logo.src = '../assets/azm-logo.png';
  }

  if ('serviceWorker' in navigator) window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: scope, updateViaCache: 'none' }).catch(function (e) { console.warn('pwa', e); });
  });
})();
