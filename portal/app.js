/* بوابة أكاديمية عزم: الدخول، وتسجيل ولي الأمر، وتفعيل الطاقم */
(function () {
  'use strict';

  var C = window.AZM_CONFIG;
  // صفحتان منفصلتان: /portal لأولياء الأمور و /staff للطاقم
  var MODE = window.AZM_MODE === 'staff' ? 'staff' : 'parent';
  var OTHER_PAGE = MODE === 'staff' ? '../portal/' : '../staff/';
  var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
  var LOGO = '../assets/azm-logo.webp';
  var WA = 'https://wa.me/' + C.academyWhatsapp;

  var session = null, profile = null, activation = null, kidCount = 1;

  /* ---------- أدوات ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function emailOf(username) { return username.toLowerCase() + C.usernameDomain; }
  function validUsername(u) { return /^[a-z0-9._]{4,20}$/.test(u); }
  function validPhone(p) { return /^05\d{8}$/.test(p); }
  // الأرقام العربية إلى إنجليزية، والجوال إلى صيغة 05XXXXXXXX
  function toDigits(s) { return String(s || '').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6f0; }); }
  function normPhone(s) {
    var d = toDigits(s).replace(/\D/g, '');
    if (/^009665\d{8}$/.test(d)) return '0' + d.slice(5);
    if (/^9665\d{8}$/.test(d)) return '0' + d.slice(3);
    if (/^5\d{8}$/.test(d)) return '0' + d;
    return d;
  }
  function normOrder(s) { return toDigits(s).replace(/\D/g, ''); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fmt(s) { var p = s.split('-'); return +p[2] + ' ' + MONTHS[+p[1] - 1]; }
  function daysLeft(end) { var t = new Date(); t.setHours(0, 0, 0, 0); var p = end.split('-'); return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - t) / 864e5); }
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2800); }
  function setError(id, msg) { var e = $(id); if (e) e.textContent = msg || ''; }
  function busy(btn, on, label) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || 'لحظة…'; } else if (btn.dataset.label) btn.textContent = btn.dataset.label; }

  // رسائل الأخطاء بالعربي بدل رسائل الخادم
  function friendly(err) {
    var m = (err && (err.message || err.error_description || err.msg)) || String(err || '');
    if (/Invalid login credentials/i.test(m)) return 'اسم المستخدم أو كلمة المرور غير صحيحة.';
    if (/already registered|already exists|duplicate key.*username/i.test(m)) return 'اسم المستخدم مستخدم، اختر اسم ثاني.';
    if (/invalid username/i.test(m)) return 'اسم المستخدم غير صالح.';
    if (/invalid, used or expired code/i.test(m)) return 'رمز التفعيل غير صحيح أو مستخدم أو منتهي. اطلب رمز جديد من الدعم الفني.';
    if (/rate limit|too many/i.test(m)) return 'محاولات كثيرة. انتظر شوي وحاول مرة ثانية.';
    if (/Password should be/i.test(m)) return 'كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل وفيها رقم.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية.';
    return 'صار خطأ غير متوقع. حاول مرة ثانية، ولو تكرر تواصل معنا.';
  }

  /* ---------- القطع المشتركة ---------- */
  function card(inner) { return '<div class="auth"><div class="auth-card">' + inner + '</div></div>'; }
  function head(icon, color, title, sub) {
    return (icon ? '<div class="big-icon" style="--c:' + color + '">' + icon + '</div>' : '<img src="' + LOGO + '" alt="أكاديمية عزم">') +
      '<h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '');
  }
  function passFields(prefix) {
    return '<div class="field"><label for="' + prefix + '1">كلمة المرور</label><input id="' + prefix + '1" type="password" dir="ltr" autocomplete="new-password"></div>' +
      '<div class="field"><label for="' + prefix + '2">تأكيد كلمة المرور</label><input id="' + prefix + '2" type="password" dir="ltr" autocomplete="new-password"></div>' +
      '<ul class="rules" data-rules="' + prefix + '"><li data-r="len">8 أحرف على الأقل</li><li data-r="num">فيها رقم واحد على الأقل</li><li data-r="same">الكلمتان متطابقتان</li></ul>';
  }
  function userField(id) {
    return '<div class="field"><label for="' + id + '">اسم المستخدم</label><input id="' + id + '" dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: ahmed_salem"><span class="hint" data-user-msg>أحرف إنجليزية صغيرة وأرقام و . أو _ (من 4 إلى 20)</span></div>';
  }
  function kidFields(i) {
    return '<fieldset class="kid-box"><legend>الابن ' + (i + 1) + '</legend><div class="form-grid two">' +
      '<div class="field"><label for="k-name-' + i + '">اسم اللاعب كاملًا</label><input id="k-name-' + i + '"></div>' +
      '<div class="field"><label for="k-birth-' + i + '">تاريخ الميلاد</label><input id="k-birth-' + i + '" type="date"></div>' +
      '<div class="field full"><label for="k-health-' + i + '">ملاحظات صحية (اختياري)</label><input id="k-health-' + i + '" placeholder="حساسية، ربو، إصابة سابقة…"></div></div></fieldset>';
  }
  function kidsFields() {
    var kids = ''; for (var i = 0; i < kidCount; i++) kids += kidFields(i);
    return '<div id="kids">' + kids + '</div><button type="button" class="btn btn-ghost btn-block" id="add-kid">+ أضف ابن آخر</button>';
  }
  function phoneField(id) {
    return '<div class="field"><label for="' + id + '">رقم الجوال <span class="req">يكون اسم المستخدم</span></label><input id="' + id + '" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="05XXXXXXXX"><span class="hint" data-user-msg>تدخل به البوابة، ونتواصل معك عليه بالواتساب.</span></div>';
  }
  function logoutLink() { return '<p class="auth-help"><a href="#" data-logout>تسجيل الخروج</a></p>'; }

  /* ---------- فحوصات الحقول أثناء الكتابة ---------- */
  function watchPassword(prefix, onChange) {
    var a = $(prefix + '1'), b = $(prefix + '2'), ul = document.querySelector('[data-rules="' + prefix + '"]'), ok = false;
    function check() {
      var r = { len: a.value.length >= 8, num: /\d/.test(a.value), same: !!a.value && a.value === b.value };
      ul.querySelectorAll('li').forEach(function (li) { li.classList.toggle('ok', !!r[li.dataset.r]); });
      ok = r.len && r.num && r.same; if (onChange) onChange();
    }
    a.addEventListener('input', check); b.addEventListener('input', check);
    return function () { return ok; };
  }
  function watchUsername(input, onChange) {
    var msg = input.parentNode.querySelector('[data-user-msg]'), ok = false, timer = null, seq = 0;
    function show(cls, text) { msg.className = 'hint' + (cls ? ' ' + cls : ''); msg.textContent = text; }
    input.addEventListener('input', function () {
      input.value = input.value.toLowerCase().replace(/\s/g, '');
      var v = input.value; ok = false; if (onChange) onChange();
      clearTimeout(timer);
      if (!v) return show('', 'أحرف إنجليزية صغيرة وأرقام و . أو _ (من 4 إلى 20)');
      if (!validUsername(v)) return show('bad', 'أحرف إنجليزية صغيرة وأرقام و . أو _ فقط، من 4 إلى 20');
      show('', 'نتحقق…');
      var mine = ++seq;
      timer = setTimeout(function () {
        sb.rpc('username_available', { p_username: v }).then(function (res) {
          if (mine !== seq) return;
          if (res.error) return show('bad', 'تعذّر التحقق الآن');
          ok = res.data === true;
          show(ok ? 'good' : 'bad', ok ? '✓ «' + v + '» متاح' : '✗ «' + v + '» مستخدم، جرّب اسم ثاني');
          if (onChange) onChange();
        });
      }, 350);
    });
    return function () { return ok; };
  }
  // رقم الجوال هو اسم مستخدم ولي الأمر، فنتأكد إنه مو مسجّل قبل
  function watchPhone(input, onChange) {
    var msg = input.parentNode.querySelector('[data-user-msg]'), ok = false, timer = null, seq = 0;
    function show(cls, text) { msg.className = 'hint' + (cls ? ' ' + cls : ''); msg.textContent = text; }
    input.addEventListener('input', function () {
      var v = normPhone(input.value); ok = false; if (onChange) onChange();
      clearTimeout(timer);
      if (!input.value.trim()) return show('', 'تدخل به البوابة، ونتواصل معك عليه بالواتساب.');
      if (!validPhone(v)) return show('bad', 'رقم الجوال يبدأ بـ 05 ويتكون من 10 أرقام.');
      show('', 'نتحقق…');
      var mine = ++seq;
      timer = setTimeout(function () {
        sb.rpc('username_available', { p_username: v }).then(function (res) {
          if (mine !== seq) return;
          if (res.error) return show('bad', 'تعذّر التحقق الآن');
          ok = res.data === true;
          show(ok ? 'good' : 'bad', ok ? '✓ الرقم ' + v + ' جاهز' : '✗ الرقم ' + v + ' عنده حساب. سجّل دخولك بدل حساب جديد.');
          if (onChange) onChange();
        });
      }, 350);
    });
    return function () { return ok; };
  }
  function bindAddKid() {
    $('add-kid').addEventListener('click', function () {
      var box = document.createElement('div'); box.innerHTML = kidFields(kidCount++);
      $('kids').appendChild(box.firstChild);
    });
  }
  function readKids() {
    var kids = [];
    for (var i = 0; i < kidCount; i++) {
      var name = val('k-name-' + i), birth = val('k-birth-' + i), health = val('k-health-' + i);
      if (!name && !birth && !health && i > 0) continue;
      if (name.length < 2 || !birth) return { error: 'اكتب اسم وتاريخ ميلاد كل ابن.', focus: name.length < 2 ? 'k-name-' + i : 'k-birth-' + i };
      kids.push({ full_name: name, birth_date: birth, health_notes: health || null });
    }
    return { kids: kids };
  }

  /* ---------- إرسال طلب التسجيل (عملية واحدة على الخادم) ---------- */
  function submitRequest(order, kids) {
    return sb.rpc('submit_registration', { p_order: order, p_kids: kids }).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }
  var ORDER_MSG = {
    not_found: 'رقم الطلب ده مش مسجّل عندنا. اتأكد منه من رسالة الأكاديمية أو رسالة سلة، أو تواصل معنا.',
    phone: 'رقم الجوال ده مش هو المسجّل مع الطلب. اكتب نفس الجوال اللي اديته للمدرب.',
    used: 'رقم الطلب ده اتسجّل بيه حساب قبل كده. لو عندك حساب سجّل دخولك، أو تواصل معنا.',
    invalid: 'اكتب رقم الطلب زي ما وصلك في الرسالة.',
    too_many: 'محاولات كثيرة. انتظر ربع ساعة وحاول مرة ثانية.',
    request_exists: 'عندك طلب قيد المراجعة.',
    kids_count: 'عدد الأبناء لازم يكون نفس العدد اللي في الطلب.'
  };
  var MONTHS_LABEL = { 1: 'شهر', 2: 'شهران', 3: '3 أشهر', 6: '6 أشهر', 12: 'سنة' };
  // رقم الطلب: سلة أرقام، والكاش AZM-1001 (ولو كتب 1001 بس المنصة تفهمه)
  function cleanOrder(v) {
    var x = toDigits(v).toUpperCase().replace(/[\s#]/g, '');
    if (/^AZM-?\d+$/.test(x)) return 'AZM-' + x.replace(/^AZM-?/, '');
    return x.replace(/\D/g, '');
  }
  var PAY_NAMES = { salla: 'سلة', cash: 'كاش', card: 'بطاقة' };
  var PLAN_NAMES = { offer: 'عرض التأسيس', monthly: 'شهري' };
  var VENUE = 'حي الزهراء';
  var MAP_URL = 'https://www.google.com/maps?q=21.60126495361328,39.13291549682617';

  /* ---------- مواعيد الحصص (0 = الأحد) ---------- */
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function t12(t) { var p = String(t).split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' ص' : ' م'); }
  // «السبت والثلاثاء 7:00 م إلى 8:30 م، والخميس 6:00 م إلى 7:30 م» بترتيب الأسبوع من السبت
  function slotsText(slots) {
    var byTime = {}, order = [];
    (slots || []).slice().sort(function (a, b) { return (a.weekday + 1) % 7 - (b.weekday + 1) % 7 || (a.start_time < b.start_time ? -1 : 1); }).forEach(function (x) {
      var key = t12(x.start_time) + ' إلى ' + t12(x.end_time);
      if (!byTime[key]) { byTime[key] = []; order.push(key); }
      byTime[key].push(DAYS[x.weekday]);
    });
    return order.map(function (k) { return byTime[k].join(' و') + ' ' + k; }).join('، و');
  }
  // الحصة الجاية: من دلوقتي، أو من أول يوم في الاشتراك لو لسه ما بدأش
  function nextSlot(slots, from) {
    var now = new Date(), best = null;
    if (from) { var f = from.split('-'), fd = new Date(+f[0], +f[1] - 1, +f[2]); if (fd > now) now = fd; }
    (slots || []).forEach(function (x) {
      var p = String(x.start_time).split(':'), d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +p[0], +p[1]);
      d.setDate(d.getDate() + ((x.weekday - now.getDay() + 7) % 7));
      if (d <= now) d.setDate(d.getDate() + 7);
      if (!best || d < best.at) best = { at: d, slot: x };
    });
    if (!best) return '';
    var real = new Date(), at = new Date(best.at.getFullYear(), best.at.getMonth(), best.at.getDate());
    var days = Math.round((at - new Date(real.getFullYear(), real.getMonth(), real.getDate())) / 864e5);
    // التاريخ يظهر مع اليوم لما الحصة بعد بكرة، علشان ولي الأمر يعرف بالظبط إمتى (السبت 5 ديسمبر)
    return (days === 0 ? 'اليوم' : days === 1 ? 'بكرة' : DAYS[best.slot.weekday] + ' ' + fmt(iso(at))) + ' ' + t12(best.slot.start_time);
  }

  /* ---------- الشاشات ---------- */
  function viewLogin() {
    var staff = MODE === 'staff';
    return card(head(null, '', staff ? 'بوابة طاقم عزم' : 'بوابة أولياء الأمور', staff ? 'للمدرب والمشرفين والدعم الفني' : 'تابع اشتراك ابنك وحضوره وتقاريره') +
      '<form id="login-form" class="form-grid" novalidate><div class="field">' + (staff
        ? '<label for="u">اسم المستخدم</label><input id="u" dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false">'
        : '<label for="u">رقم الجوال</label><input id="u" dir="ltr" inputmode="tel" autocomplete="username" placeholder="05XXXXXXXX">') + '</div>' +
      '<div class="field"><label for="p">كلمة المرور</label><input id="p" type="password" dir="ltr" autocomplete="current-password"></div>' +
      '<p class="form-error" id="l-error" role="alert"></p><button class="btn btn-gold btn-block">دخول</button></form>' +
      '<div class="auth-links">' + (staff
        ? '<a class="btn btn-ghost btn-block" href="#activate">أول مرة؟ فعّل حسابك برمز التفعيل</a>'
        : '<a class="btn btn-ghost btn-block" href="#signup">ولي أمر جديد؟ أنشئ حسابك</a>') + '</div>' +
      '<p class="auth-help">نسيت كلمة المرور؟ ' + (staff ? 'تواصل مع الدعم الفني ويعيد تعيينها لك.' : '<a href="' + WA + '" target="_blank" rel="noopener">تواصل معنا</a> ونعيد تعيينها لك.') + '</p>' +
      (staff ? '' : '<a class="back-home" href="../">← الموقع الرئيسي</a>'));
  }
  /* ---------- خطوات تسجيل ولي الأمر ----------
     1. رقم الطلب والجوال  2. بياناته وبيانات الأبناء بعدد الصفوف اللي في الطلب
     المدرب أضاف الطلب بالمدة والمبلغ لكل ابن، وولي الأمر يكتب الأسماء، والمنصة تربط كل ابن باشتراكه. */
  var reg = { order: null, phone: null, items: null, reason: null };
  function regTitle() { return session ? (reg.reason ? 'أعد إرسال طلبك' : 'كمّل طلب التسجيل') : 'إنشاء حساب ولي أمر'; }
  function regFoot() { return session ? logoutLink() : '<p class="auth-help">عندك حساب؟ <a href="#login">سجّل دخولك</a></p>'; }
  // شريط الخطوات والرجوع في التطبيق
  function regStep(n) {
    var back = n === 2 ? '<button type="button" data-reg-step="order" aria-label="رجوع">' : session ? '' : '<a href="#login" aria-label="رجوع للدخول">';
    return '<div class="pa-reg">' + (back ? back + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' + (n === 2 ? '</button>' : '</a>') : '') + '<span>الخطوة ' + n + ' من 2</span><i class="on"></i><i' + (n === 2 ? ' class="on"' : '') + '></i></div>';
  }
  function waAsk(text) { return WA + '?text=' + encodeURIComponent(text); }
  function viewOrderStep() {
    return card(regStep(1) + head(null, '', regTitle(), 'اكتب رقم الطلب اللي وصلك في رسالة الأكاديمية' + (session ? '.' : '، ورقم جوالك.')) +
      (reg.reason ? '<div class="reject-box"><span>سبب رفض الطلب السابق</span><p>' + esc(reg.reason) + '</p></div>' : '') +
      '<form id="order-form" class="form-grid" novalidate><div class="field"><label for="o-order">رقم الطلب</label><span class="paste-row"><input id="o-order" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="مثال: 302561636 أو AZM-1001" value="' + esc(reg.order || '') + '"><button type="button" class="btn btn-ghost btn-sm" data-paste-order>لصق</button></span><span class="hint">رقم طلب سلة، أو رقم الإيصال اللي أداه لك المدرب.</span></div>' +
      (session ? '' : '<div class="field"><label for="o-phone">رقم الجوال <span class="req">يكون اسم المستخدم</span></label><input id="o-phone" type="tel" dir="ltr" autocomplete="tel" placeholder="05XXXXXXXX" value="' + esc(reg.phone || '') + '"><span class="hint">نفس الجوال اللي اديته للمدرب.</span></div>') +
      '<div id="o-result" role="alert"></div><button class="btn btn-gold btn-block" id="o-submit">متابعة</button></form>' +
      '<p class="auth-help">ما معاك رقم طلب؟ <a href="' + esc(waAsk('أهلًا، أبغى أسجّل في أكاديمية عزم وما معي رقم طلب.')) + '" target="_blank" rel="noopener">تواصل معنا</a></p>' + regFoot());
  }
  function kidBox(i, item) {
    return '<fieldset class="kid-box"><legend>الابن ' + (i + 1) + ' · اشتراك ' + esc(MONTHS_LABEL[item.months] || '') + '</legend><div class="form-grid two">' +
      '<div class="field"><label for="k-name-' + i + '">اسم اللاعب كاملًا</label><input id="k-name-' + i + '" data-kid-field></div>' +
      '<div class="field"><label for="k-birth-' + i + '">تاريخ الميلاد</label><input id="k-birth-' + i + '" type="date" data-kid-field></div>' +
      '<div class="field full"><label for="k-health-' + i + '">ملاحظات صحية (اختياري)</label><input id="k-health-' + i + '" placeholder="حساسية، ربو، إصابة سابقة…"></div></div></fieldset>';
  }
  function viewDetails() {
    var n = reg.items.length;
    return card(regStep(2) + head(null, '', regTitle(), session ? 'باقي بيانات الأبناء.' : 'بعد الإرسال تراجع الأكاديمية طلبك وتفعّل حسابك.') +
      '<form id="details-form" class="form-grid" novalidate>' +
      '<div class="cred"><div><span>رقم الطلب</span><b class="num">' + esc(reg.order) + ' ✓</b></div><div><span>رقم الجوال (اسم المستخدم)</span><b class="num">' + esc(reg.phone) + '</b></div></div>' +
      (session ? '' : '<p class="form-section">بياناتك</p>' +
        '<div class="field"><label for="s-name">الاسم كاملًا</label><input id="s-name" autocomplete="name"></div>' + passFields('sp')) +
      '<p class="form-section">بيانات الأبناء</p>' +
      '<p class="kids-note">طلبك يشمل <b>' + n + (n === 1 ? ' ابن' : ' أبناء') + '</b>. اكتب بيانات كل ابن في مربعه.</p>' +
      reg.items.map(function (it, i) { return kidBox(i, it); }).join('') +
      (n > 1 ? '<p class="kids-progress" id="kids-progress"></p>' : '') +
      '<p class="form-error" id="s-error" role="alert"></p>' +
      '<button class="btn btn-gold btn-block" id="s-submit">إرسال طلب التسجيل</button></form>' +
      '<p class="auth-help"><a href="#" data-reg-step="order">← رجوع</a></p>' + regFoot());
  }
  function showReg(step, fromHistory) {
    if (step === 'details' && !(reg.items && reg.items.length)) step = 'order';
    if (!fromHistory) navPush({ kind: 'reg', step: step || 'order', reg: { order: reg.order, phone: reg.phone, items: reg.items, reason: reg.reason } });
    if (step === 'details') { show(viewDetails()); bindDetails(); }
    else { show(viewOrderStep()); bindOrderStep(); }
  }
  function viewPending(req) {
    var kids = (req.request_players || []).map(function (rp) { return rp.players && rp.players.full_name.split(' ')[0]; }).filter(Boolean).join('، ');
    var pay = req.salla_order_no ? '<div><span>رقم الطلب</span><b class="num">' + esc(req.salla_order_no) + '</b></div>'
      : '<div><span>طريقة الدفع</span><b class="plain">' + esc(PAY_NAMES[req.payment_method] || '—') + '</b></div>';
    return card(head('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', 'var(--yellow)', 'طلبك قيد المراجعة', 'وصل طلبك للأكاديمية، ويتفعّل حسابك أول ما تراجع البيانات.') +
      '<ol class="steps"><li class="done">أرسلت الطلب</li><li class="now">مراجعة الأكاديمية</li><li>تفعيل الحساب</li></ol>' +
      '<div class="cred"><div><span>' + (validPhone(profile.username) ? 'رقم الجوال (اسم المستخدم)' : 'اسم المستخدم') + '</span><b class="num">' + esc(profile.username) + '</b></div>' + (kids ? '<div><span>الأبناء</span><b class="plain">' + esc(kids) + '</b></div>' : '') + pay + '</div>' +
      '<a class="btn btn-wa btn-block" style="margin-top:16px" href="' + WA + '" target="_blank" rel="noopener">تأخر الرد؟ تواصل معنا</a>' + logoutLink() + '<ntf-card></ntf-card>');
  }
  function viewActivate() {
    return card(head('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>', 'var(--gold)', 'تفعيل حساب الطاقم', 'اكتب رمز التفعيل اللي وصلك. الرمز يُستخدم مرة وحدة.') +
      '<form id="activate-form" class="form-grid" novalidate><div class="field"><label for="a-code">رمز التفعيل</label><input id="a-code" dir="ltr" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="AZM-…" class="code-input"></div>' +
      '<p class="form-error" id="a-error" role="alert"></p><button class="btn btn-gold btn-block" id="a-submit">تحقق من الرمز</button></form>' +
      '<p class="auth-help"><a href="#login">رجوع للدخول</a></p>');
  }
  function viewFirstUse() {
    return card(head('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/></svg>', 'var(--green)', 'أهلًا بك في عزم', 'أول استخدام: أكمل بياناتك لتفعيل حساب <b>' + esc(activation.label) + '</b>.') +
      '<form id="first-form" class="form-grid" novalidate><div class="field"><label for="f-full">الاسم كاملًا</label><input id="f-full" autocomplete="name"></div>' + userField('f-user') + passFields('fp') +
      '<p class="form-error" id="f-error" role="alert"></p><button class="btn btn-gold btn-block" id="f-submit" disabled>حفظ وتفعيل الحساب</button></form>');
  }
  var ROLE_NAMES = { parent: 'ولي الأمر', coach: 'المدرب', super_admin: 'المشرف العام', support: 'الدعم الفني' };
  function viewStaffHome() {
    return card(head(null, '', 'أهلًا ' + esc(profile.full_name.split(' ')[0] || ''), 'حسابك مفعّل كـ<b>' + ROLE_NAMES[profile.role] + '</b>.') +
      '<div class="notice-box reject-box" style="border-color:rgba(76,195,255,.45);background:rgba(76,195,255,.08)"><span style="color:var(--blue)">قريبًا</span><p>لوحة ' + ROLE_NAMES[profile.role] + ' قيد التجهيز، وتظهر هنا أول ما تكتمل.</p></div>' + logoutLink());
  }
  // مدة الاشتراك من تاريخيه: شهر أو شهرين أو 3 شهور أو 6 شهور أو سنة
  // مدة الاشتراك بعدد الحصص: الشهر = 12 حصة على أيام تمرين المجموعة (شهر · 12 حصة)
  // ولو مفيش مواعيد للمجموعة نحسبها من التاريخين زي الأول
  function durationLabel(s, slots) {
    var plan = s.plan === 'offer' ? ' · عرض التأسيس' : '';
    var days = (slots || []).map(function (x) { return x.weekday; }), a = s.start_date.split('-'), e = s.end_date.split('-');
    if (days.length) {
      var n = 0, d = new Date(+a[0], +a[1] - 1, +a[2]), end = new Date(+e[0], +e[1] - 1, +e[2]);
      for (; d <= end && n < 1000; d.setDate(d.getDate() + 1)) if (days.indexOf(d.getDay()) >= 0) n++;
      var mm = Math.round(n / 12);
      if (MONTHS_LABEL[mm]) return MONTHS_LABEL[mm] + ' · ' + n + ' حصة' + plan;
    }
    var after = iso(new Date(+e[0], +e[1] - 1, +e[2] + 1)).split('-');
    var b = +after[2] === +a[2] ? after : e, m = (b[0] - a[0]) * 12 + (b[1] - a[1]);
    return (MONTHS_LABEL[m] || (m + ' شهور')) + plan;
  }

  // حالة اشتراك الابن: الحالي لو موجود، وبعده التجديد اللي جاي
  function subParts(p) {
    var t = iso(new Date()), subs = (p.subscriptions || []).slice().sort(function (a, b) { return a.start_date < b.start_date ? -1 : 1; }), g = p.groups;
    var current = subs.filter(function (x) { return x.start_date <= t && x.end_date >= t; }).pop();
    var upcoming = subs.filter(function (x) { return x.start_date > t; })[0];
    var s = current || upcoming || subs[subs.length - 1];
    var renewal = current && upcoming;
    if (p.status === 'pending' || !s) return { pending: true, badge: '<span class="st st-warn">بانتظار المدرب</span>' };
    var left = daysLeft(s.end_date), started = daysLeft(s.start_date) <= 0;
    var badge = left < 0 ? '<span class="st st-bad">منتهي</span>' : !started ? '<span class="st st-info">يبدأ ' + fmt(s.start_date) + '</span>' : left <= 7 ? '<span class="st st-warn">باقي ' + left + ' يوم</span>' : '<span class="st st-ok">باقي ' + left + ' يوم</span>';
    var slots = g && g.group_slots, next = left >= 0 ? nextSlot(slots, s.start_date) : '';
    var dl = '<dl class="sub-details">' +
      '<div><dt>الاشتراك</dt><dd>' + esc(durationLabel(s, slots)) + '</dd></div>' +
      '<div><dt>من</dt><dd>' + fmt(s.start_date) + '</dd></div><div><dt>إلى</dt><dd>' + fmt(s.end_date) + '</dd></div>' +
      (slots && slots.length ? '<div class="wide"><dt>مواعيد الحصص</dt><dd>' + esc(slotsText(slots)) + '</dd></div>' : '') +
      (next ? '<div class="wide"><dt>الحصة الجاية</dt><dd class="next">' + esc(next) + '</dd></div>' : '') +
      (renewal ? '<div class="wide"><dt>التجديد</dt><dd>' + esc(durationLabel(upcoming, slots)) + ' من ' + fmt(upcoming.start_date) + ' إلى ' + fmt(upcoming.end_date) + '</dd></div>' : '') + '</dl>';
    var note = renewal ? '' : left >= 0 && left <= 7 ? '<p class="sub-renew">اشتراكه يخلص قريب. جدّد من سلة أو تواصل معنا.</p>' : left < 0 ? '<p class="sub-renew">انتهى الاشتراك. جدّد من سلة أو تواصل معنا.</p>' : '';
    return { pending: false, badge: badge, dl: dl, note: note, active: left >= 0 };
  }
  // «تقرير جديد»: آخر تقرير منشور ولي الأمر ما فتحش صفحة ابنه من بعده (محفوظ في الجهاز بس)
  function seenKey(id) { return 'azm-report-seen-' + id; }
  function newReport(p, reports) {
    var mine = (reports || []).filter(function (r) { return r.player_id === p.id; }).sort(function (a, b) { return a.month < b.month ? 1 : -1; })[0];
    if (!mine) return false;
    try { return localStorage.getItem(seenKey(p.id)) !== mine.id; } catch (e) { return false; }
  }
  /* ---------- صفحة الابن: الاشتراك والمواعيد والحضور والتقرير الشهري والإعلانات ---------- */
  var ATT_NAMES = { present: ['حاضر', 'st-ok'], absent: ['غايب', 'st-bad'], excused: ['بعذر', 'st-warn'] };
  function kidSectionsHtml(p, data) {
    var g = p.groups, sp = subParts(p), t = iso(new Date()), month = t.slice(0, 7);
    // الحضور: كل حصص المجموعة المتسجّلة، مع حالة الابن في كل حصة
    var marks = {}, excuses = {}; data.attendance.forEach(function (a) { marks[a.session_id] = a.status; if (a.excuse) excuses[a.session_id] = a.excuse; });
    var recent = iso(new Date(Date.now() - 14 * 864e5));
    var rows = data.sessions.filter(function (s) { return s.is_cancelled || marks[s.id]; }).map(function (s) { return { s: s, status: s.is_cancelled ? 'cancelled' : marks[s.id] }; });
    var inMonth = rows.filter(function (x) { return x.s.date.slice(0, 7) === month && x.status !== 'cancelled'; });
    var present = inMonth.filter(function (x) { return x.status === 'present'; }).length, excused = inMonth.filter(function (x) { return x.status === 'excused'; }).length;
    var pct = inMonth.length ? Math.round(present / inMonth.length * 100) : 0;
    var att = '<section class="kid-sec"><h3>الحضور في ' + MONTHS[+month.slice(5) - 1] + '</h3>' + (inMonth.length
      ? '<div class="att-ratio"><b>' + present + '</b><span>من ' + inMonth.length + ' حصة' + (excused ? ' · بعذر ' + excused : '') + '</span><em>' + pct + '%</em></div><div class="bar" style="--c:' + (pct >= 75 ? 'var(--green)' : pct >= 50 ? 'var(--yellow)' : 'var(--red)') + '"><i style="width:' + pct + '%"></i></div>'
      : '<p class="muted">لسه ما اتسجّلش حضور الشهر ده.</p>') +
      (rows.length ? '<ul class="att-recent">' + rows.slice(0, 8).map(function (x) {
        var n = x.status === 'cancelled' ? ['الحصة اتلغت', 'st-off'] : ATT_NAMES[x.status];
        // الغياب: العذر اللي اتبعت، أو زر «كان عنده عذر؟» لغياب آخر أسبوعين
        var ex = x.status === 'absent' ? (excuses[x.s.id] ? '<small class="att-ex">عذرك وصل للمدرب: «' + esc(excuses[x.s.id]) + '»</small>'
          : !viewing && x.s.date >= recent ? '<button type="button" class="pp-link att-ex-btn" data-pp-excuse="' + x.s.id + '|' + p.id + '">كان عنده عذر؟</button>' : '') : '';
        return '<li><span>' + DAYS[new Date(x.s.date + 'T00:00').getDay()] + ' ' + fmt(x.s.date) + ' · ' + t12(x.s.start_time) + ex + '</span><span class="st ' + n[1] + '">' + n[0] + '</span></li>';
      }).join('') + '</ul>' : '') + '</section>';
    var rep = window.AZM_EVAL.history(data.reports);
    var news = data.news.filter(function (n) { return !n.group_id || n.group_id === p.group_id; });
    var nw = '<section class="kid-sec kid-news"><h3>إعلانات الأكاديمية</h3>' + (news.length ? '<ul class="news">' + news.slice(0, 8).map(function (n) {
      return '<li><b>' + esc(n.title) + '</b><p class="news-body">' + esc(n.body) + '</p><span>' + fmt(n.created_at.slice(0, 10)) + (n.group_id ? ' · لمجموعة ' + esc(g ? g.name : '') : ' · لكل الأكاديمية') + '</span></li>';
    }).join('') + '</ul>' : '<p class="muted">مفيش إعلانات دلوقتي.</p>') + '</section>';
    return '<div class="pp-kid-secs">' + att + rep + nw + '</div>';
  }
  // الحضور والتقرير الشهري والإعلانات لابن واحد (تعرضها لوحة ولي الأمر في parent.js)
  function kidSections(id, markSeen) {
    var since = new Date(); since.setDate(since.getDate() - 75);
    return sb.from('players').select('id, full_name, status, group_id, groups(name, group_slots(weekday, start_time, end_time)), subscriptions(plan, start_date, end_date)').eq('id', id).eq('parent_id', profile.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) return '<p class="empty">الابن ده مش موجود.</p>';
      var p = r.data;
      return Promise.all([
        p.group_id ? sb.from('sessions').select('id, date, start_time, is_cancelled').eq('group_id', p.group_id).gte('date', iso(since)).lte('date', iso(new Date())).order('date', { ascending: false }) : Promise.resolve({ data: [] }),
        sb.from('attendance').select('session_id, status, excuse').eq('player_id', id),
        sb.from('player_evaluations').select(window.AZM_EVAL.FIELDS).eq('player_id', id).eq('status', 'published').order('published_at', { ascending: false }),
        sb.from('announcements').select('id, title, body, group_id, created_at').order('created_at', { ascending: false }).limit(20)
      ]).then(function (q) {
        for (var i = 0; i < q.length; i++) if (q[i].error) throw q[i].error;
        var sessions = q[0].data.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.start_time < b.start_time ? 1 : -1); });
        // الدعم الفني لما يشاهد اللوحة ما يشيلش علامة «تقرير جديد» عن ولي الأمر
        if (q[2].data[0] && markSeen && !viewing) { try { localStorage.setItem(seenKey(id), q[2].data[0].id); } catch (e) { /* التخزين مقفول */ } }
        return kidSectionsHtml(p, { sessions: sessions, attendance: q[1].data, reports: q[2].data, news: q[3].data });
      });
    });
  }
  // لوحة ولي الأمر الكاملة في parent.js
  function openParent(section, kid) {
    return window.AZM_PARENT.open({ sb: sb, profile: profile, root: $('app'), ui: UI, section: section, kid: kid, viewing: !!viewing, staffKids: profile.role !== 'parent' });
  }
  // المدرب اللي ابنه في الأكاديمية: نفس لوحة ولي الأمر من حسابه، ويرجع منها للوحة المدرب
  function openMyKids() { navPush({ kind: 'parent', section: 'home', kid: null }); return openParent('home'); }

  /* ---------- الدعم الفني: فتح لوحة أي مستخدم ----------
     الدعم يفضل داخل بحسابه، والمنصة تعرض لوحة الشخص زي ما هو شايفها.
     كل إجراء يتسجّل باسم الدعم الفني في سجل العمليات. */
  var viewing = null;
  function viewBar() {
    var bar = $('viewas-bar');
    if (!viewing) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'viewas-bar'; bar.className = 'viewas-bar'; bar.setAttribute('role', 'status'); document.body.insertBefore(bar, $('app')); }
    bar.innerHTML = '<span>أنت تشاهد لوحة <b>' + esc(profile.full_name || profile.username) + '</b> (' + esc(ROLE_NAMES[profile.role] || '') + ' · <bdi dir="ltr">' + esc(profile.username) + '</bdi>) بصفتك دعمًا فنيًا. أي إجراء يُسجَّل باسمك.</span>' +
      '<button type="button" class="btn btn-gold btn-sm" data-viewas-exit>رجوع للوحة الدعم</button>';
  }
  function viewAs(id, st, fromHistory) {
    var support = viewing ? viewing.support : profile;
    if (!support || support.role !== 'support' || support.status !== 'active') return Promise.resolve();
    if (!fromHistory) navPush({ kind: 'viewas' }, id);
    loadingView();
    return sb.from('profiles').select('*').eq('id', id).single().then(function (r) {
      if (r.error) throw r.error;
      if (r.data.role === 'support') throw new Error('support profile');
      viewing = { support: support }; profile = r.data; viewBar();
      return st && st.kind !== 'viewas' ? applyState(st) : routeProfile();
    }).catch(function (e) { console.error(e); exitViewAs(true); toast('تعذّر فتح اللوحة'); });
  }
  function exitViewAs(fromHistory) {
    if (viewing) { profile = viewing.support; viewing = null; }
    if (!fromHistory) navPush({ kind: 'support', area: 'overview' }, null);
    viewBar(); closeModal(); return openSupport();
  }

  /* ---------- زر الرجوع في المتصفح ----------
     كل انتقال داخل اللوحات (قسم، لوحة مستخدم، خطوة تسجيل) يضيف خطوة في سجل المتصفح،
     فالرجوع يرجّع للشاشة اللي قبلها بدل ما يخرج من الموقع. */
  function navPush(state, as) {
    state.as = as !== undefined ? as : (viewing ? profile.id : null);
    if (!viewing && window.AZM_ACTIVITY) window.AZM_ACTIVITY.screen(state);
    var cur = history.state && history.state.azm;
    if (cur && JSON.stringify(cur) === JSON.stringify(state)) return;
    try { history.pushState({ azm: state }, ''); } catch (e) { /* المتصفح رفض حفظ الخطوة */ }
  }
  function navBase() {
    if (history.state && history.state.azm) return;
    try { history.replaceState({ azm: { kind: 'home', as: null } }, ''); } catch (e) { /* المتصفح رفض حفظ الخطوة */ }
  }
  window.AZM_NAV = { push: function (state) { navPush(state); } };
  function applyState(st) {
    if (st.kind === 'coach' && (profile.role === 'coach' || profile.role === 'support')) return openCoach(st.section);
    if (st.kind === 'staff' && profile.role === 'support') return st.view === 'new' ? openCoach('alerts') : loadCoachRequests();
    if (st.kind === 'super' && profile.role === 'super_admin' && window.AZM_SUPERVISOR) return window.AZM_SUPERVISOR.open({ sb: sb, profile: profile, root: $('app'), tab: st.tab });
    if (st.kind === 'support' && profile.role === 'support') return openSupport(st.area);
    if (st.kind === 'parent' && (profile.role === 'parent' || (profile.role === 'coach' && window.AZM_PARENT)) && profile.status === 'active') return openParent(st.section, st.kid);
    if (st.kind === 'kid' && profile.role === 'parent' && profile.status === 'active' && st.id) return openParent('progress', st.id);
    return routeProfile();
  }
  window.addEventListener('popstate', function (e) { restoreState(e.state && e.state.azm); });
  function restoreState(st) {
    closeModal();
    document.querySelectorAll('dialog[open]').forEach(function (d) { try { d.close(); } catch (x) { /* مقفولة */ } });
    if (st && st.kind === 'reg') { reg = Object.assign({ order: null, phone: null, items: null, reason: null }, st.reg); showReg(st.step, true); return; }
    if (!session) { if (!st) render(); return; }
    if (!profile || !st) { if (viewing) exitViewAs(true); else routeSignedIn(); return; }
    if (st.as) {
      if (viewing && profile.id === st.as) applyState(st); else viewAs(st.as, st, true);
      return;
    }
    if (viewing) { profile = viewing.support; viewing = null; viewBar(); }
    applyState(st);
  }
  function viewNoRequest(req) {
    return card(head(null, '', esc(profile.full_name || profile.username), req && req.status === 'rejected' ? 'رُفض آخر طلب تسجيل، ويمكن لوليّ الأمر التعديل وإعادة الإرسال.' : 'أنشأ حسابه ولم يرسل طلب التسجيل بعد.') +
      (req && req.reject_reason ? '<div class="reject-box"><span>سبب الرفض</span><p>' + esc(req.reject_reason) + '</p></div>' : '') +
      '<div class="cred"><div><span>رقم الجوال (اسم المستخدم)</span><b class="num">' + esc(profile.username) + '</b></div></div>' +
      (validPhone(profile.phone || profile.username) ? '<a class="btn btn-wa btn-block" style="margin-top:14px" target="_blank" rel="noopener" href="' + esc(waLink(profile.phone || profile.username, 'أهلًا ' + (profile.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم. باقي خطوة وحدة: ادخل حسابك برقم جوالك وكمّل طلب تسجيل ابنك: https://' + PORTAL_URL)) + '">واتساب: كمّل تسجيلك</a>' : ''));
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-back-coach]')) { e.preventDefault(); navPush({ kind: 'coach', section: 'home' }); openCoach('home'); } });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-viewas-exit]')) { e.preventDefault(); exitViewAs(); } });

  /* ---------- التنقل ---------- */
  function show(html) { $('app').innerHTML = html; window.scrollTo(0, 0); if (MODE === 'parent') passEyes(); }
  // زر إظهار كلمة المرور في تطبيق المشتركين (يظهر على الجوال بس)
  function passEyes() {
    document.querySelectorAll('#app input[type="password"]').forEach(function (input) {
      var box = document.createElement('span'), eye = document.createElement('button');
      box.className = 'pa-pass'; input.parentNode.insertBefore(box, input); box.appendChild(input); box.appendChild(eye);
      eye.type = 'button'; eye.className = 'pa-eye'; eye.setAttribute('aria-label', 'إظهار كلمة المرور'); eye.setAttribute('aria-pressed', 'false');
      eye.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 20L20 4"/></svg>';
      eye.addEventListener('click', function () { var on = input.type === 'password'; input.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(on)); input.focus(); });
    });
  }
  function loadingView() { show('<div class="loading"><div><div class="spinner"></div>جاري التحميل…</div></div>'); }

  // يقرر الشاشة المناسبة للمستخدم المسجّل دخوله. لو فيه تحميل جاري نرجّع نفسه بدل ما نكرره
  var routing = null, firstRoute = true;
  function routeSignedIn() {
    if (routing) return routing;
    routing = doRoute().then(function () { routing = null; }, function () { routing = null; });
    return routing;
  }
  // الشاشة المناسبة لصاحب الحساب (أو للحساب اللي يشاهده الدعم الفني)
  function routeProfile() {
    return Promise.resolve().then(function () {
      // كل واحد يستخدم صفحته: الطاقم من /staff وأولياء الأمور من /portal
      if (!viewing && MODE === 'parent' && profile.role !== 'parent') {
        show(card(head(null, '', 'هذي صفحة أولياء الأمور', 'حسابك من الطاقم، فادخل من صفحة الطاقم.') + '<a class="btn btn-gold btn-block" href="' + OTHER_PAGE + '">افتح صفحة الطاقم</a>' + logoutLink())); return;
      }
      if (!viewing && MODE === 'staff' && profile.role === 'parent') {
        show(card(head(null, '', 'هذي صفحة الطاقم', 'حسابك ليس مربوطًا بدور في الطاقم. لو أنت ولي أمر، ادخل من صفحة أولياء الأمور، ولو معك رمز تفعيل تواصل مع الدعم الفني.') + '<a class="btn btn-gold btn-block" href="' + OTHER_PAGE + '">صفحة أولياء الأمور</a>' + logoutLink())); return;
      }
      if (profile.role !== 'parent') {
        if (profile.status === 'disabled') { show(card(head(null, '', 'الحساب معطّل', 'تواصل مع الدعم الفني.') + logoutLink())); return; }
        if (profile.status === 'active' && profile.role === 'super_admin' && window.AZM_SUPERVISOR) {
          return window.AZM_SUPERVISOR.open({ sb: sb, profile: profile, root: $('app') });
        }
        if (profile.status === 'active' && profile.role === 'support' && window.AZM_SUPPORT) return openSupport();
        if (profile.status === 'active' && profile.role === 'coach') return openCoach();
        show(viewStaffHome()); return;
      }
      if (profile.status === 'disabled') { show(card(head(null, '', 'الحساب معطّل', 'تواصل مع الأكاديمية لإعادة تفعيله.') + '<a class="btn btn-wa btn-block" href="' + WA + '" target="_blank" rel="noopener">تواصل معنا</a>' + logoutLink())); return; }
      if (profile.status === 'active') return openParent();
      // قيد المراجعة أو مرفوض: نشوف آخر طلب
      return sb.from('registration_requests').select('id, status, salla_order_no, payment_method, reject_reason, created_at, request_players(players(full_name))').eq('parent_id', profile.id).order('created_at', { ascending: false }).limit(1).then(function (q) {
        if (q.error) throw q.error;
        var req = q.data[0];
        if (req && req.status === 'pending') { show(viewPending(req)); return; }
        // الدعم الفني يشوف حالة الحساب بس، وما يرسل طلب تسجيل بدل ولي الأمر
        if (viewing) { show(viewNoRequest(req)); return; }
        reg = { order: null, phone: profile.username, items: null, reason: req && req.status === 'rejected' ? req.reject_reason : null };
        showReg('order', true);
      });
    });
  }
  /* ---------- تنبيهات الجوال (notify.js) ---------- */
  function startNotify() {
    if (window.AZM_ACTIVITY && session && profile && !viewing) window.AZM_ACTIVITY.start({ sb: sb, id: profile.id });
    if (window.AZM_NOTIFY && session && profile && !viewing) window.AZM_NOTIFY.start({ sb: sb, profile: profile, go: goTo, toast: toast });
  }
  // الشاشة اللي يفتحها التنبيه. false = مفيش شاشة مناسبة فيتفتح صندوق الرسائل
  var PARENT_GO = ['home', 'alerts', 'schedule', 'subscription', 'uniform', 'progress'];
  function goTo(to, kid) {
    if (!profile || profile.status !== 'active') return profile ? undefined : false;
    if (viewing) { profile = viewing.support; viewing = null; viewBar(); }
    closeModal();
    // «التنبيهات والرسائل» قسم في كل لوحة: الرسائل تفتح على تبويبها، وتنبيهات المتابعة على المهام
    if (to === 'inbox' || to === 'alerts') {
      window.AZM_NOTIFY.show(to === 'inbox' ? 'msg' : 'todo');
      if (profile.role === 'parent' || profile.role === 'coach') to = 'alerts';
    }
    if (profile.role === 'parent') {
      if (PARENT_GO.indexOf(to) < 0) return false;
      navPush({ kind: 'parent', section: to, kid: kid }); openParent(to, kid); return;
    }
    if (profile.role === 'coach') {
      if (['home', 'alerts', 'attendance', 'reports', 'uniforms', 'players', 'new', 'trials'].indexOf(to) >= 0) { navPush({ kind: 'coach', section: to }); openCoach(to); return; }
      // تنبيه يخص ابن المدرب
      if (PARENT_GO.indexOf(to) >= 0 && window.AZM_PARENT) { navPush({ kind: 'parent', section: to, kid: kid }); openParent(to, kid); return; }
      return false;
    }
    if (profile.role === 'support') {
      if (['registration', 'trials', 'uniforms', 'problems', 'parents', 'apps', 'activity', 'inbox'].indexOf(to) < 0) return false;
      navPush({ kind: 'support', area: to }); openSupport(to); return;
    }
    if (profile.role === 'super_admin' && ['finance', 'reports', 'players', 'uniforms', 'inbox'].indexOf(to) >= 0) { var st = { kind: 'super', tab: to }; navPush(st); applyState(st); return; }
    return false;
  }
  function doRoute() {
    if (viewing) { viewing = null; viewBar(); }
    loadingView();
    return sb.from('profiles').select('*').eq('id', session.user.id).single().then(function (r) {
      if (r.error) throw r.error;
      profile = r.data;
      // بعد تحديث الصفحة نرجع لنفس الشاشة اللي كان فيها، علشان زر الرجوع يفضل مظبوط
      var saved = firstRoute && history.state && history.state.azm;
      firstRoute = false;
      if (saved && saved.kind !== 'home') { restoreState(saved); startNotify(); return; }
      navBase();
      return Promise.resolve(routeProfile()).then(startNotify);
    }).catch(function (e) { console.error(e); show(card(head(null, '', 'تعذّر تحميل حسابك', friendly(e)) + '<button class="btn btn-gold btn-block" data-retry>حاول مرة ثانية</button>' + logoutLink())); });
  }

  function render() {
    var h = location.hash.replace('#', '');
    if (session) {
      if (h === 'firstuse' && activation) { show(viewFirstUse()); bindFirstUse(); return; }
      routeSignedIn(); return;
    }
    if (h === 'signup' && MODE === 'parent') { reg = { order: null, phone: null, items: null, reason: null }; showReg('order', true); }
    else if (h === 'activate' && MODE === 'staff') { show(viewActivate()); bindActivate(); }
    else if (h === 'firstuse' && activation && MODE === 'staff') { show(viewFirstUse()); bindFirstUse(); }
    else { show(viewLogin()); bindLogin(); }
  }

  /* ---------- ربط النماذج ---------- */
  function bindLogin() {
    $('login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var raw = val('u'), p = $('p').value, btn = e.target.querySelector('button');
      // أولياء الأمور يدخلون برقم الجوال، بأي صيغة كتبوه
      var u = MODE === 'parent' && validPhone(normPhone(raw)) ? normPhone(raw) : raw.toLowerCase();
      setError('l-error');
      if (!u || !p) return setError('l-error', 'اكتب اسم المستخدم وكلمة المرور.');
      busy(btn, true, 'جاري الدخول…');
      sb.auth.signInWithPassword({ email: emailOf(u), password: p }).then(function (r) {
        busy(btn, false);
        if (r.error) return setError('l-error', friendly(r.error));
        session = r.data.session; location.hash = ''; routeSignedIn();
      });
    });
  }

  function bindOrderStep() {
    var input = $('o-order');
    input.addEventListener('change', function () { input.value = cleanOrder(input.value); });
    document.querySelector('[data-paste-order]').addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) { input.focus(); toast('اضغط مطوّلًا على الخانة واختر لصق'); return; }
      navigator.clipboard.readText().then(function (t) { input.value = cleanOrder(t); input.focus(); }, function () { input.focus(); toast('اضغط مطوّلًا على الخانة واختر لصق'); });
    });
    $('order-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var order = cleanOrder(val('o-order')), phone = session ? (profile.phone || profile.username) : normPhone(val('o-phone'));
      var btn = $('o-submit'), box = $('o-result');
      box.innerHTML = '';
      function fail(msg, wa) {
        box.innerHTML = '<div class="reject-box"><span>ما قدرنا نكمل</span><p>' + esc(msg) + '</p></div>' +
          (wa ? '<a class="btn btn-wa btn-block" style="margin-top:10px" target="_blank" rel="noopener" href="' + esc(waAsk(wa)) + '">تواصل معنا بالواتساب</a>' : '');
      }
      if (!/^(\d{3,20}|AZM-\d{4,9})$/.test(order)) { input.focus(); return fail(ORDER_MSG.invalid); }
      if (!validPhone(phone)) { if ($('o-phone')) $('o-phone').focus(); return fail('رقم الجوال يبدأ بـ 05 ويتكون من 10 أرقام.'); }
      busy(btn, true, 'نتحقق…');
      sb.rpc('check_order', { p_order: order, p_phone: phone }).then(function (r) {
        if (r.error) { busy(btn, false); return fail(friendly(r.error)); }
        var status = r.data && r.data.status;
        if (status !== 'ok') {
          busy(btn, false); reg.order = order; reg.phone = phone;
          return fail(ORDER_MSG[status] || friendly(status), status === 'too_many' ? null : 'أهلًا، أبغى أسجّل في أكاديمية عزم برقم الطلب ' + order + ' وجوالي ' + phone + '، والمنصة تقول: ' + (ORDER_MSG[status] || ''));
        }
        var next = function () { reg.order = r.data.order_no; reg.phone = phone; reg.items = r.data.items; showReg('details'); };
        if (session) return next();
        // الجوال هو اسم المستخدم، فنتأكد إنه مش مسجّل قبل
        sb.rpc('username_available', { p_username: phone }).then(function (u) {
          busy(btn, false);
          if (u.data === false) return fail('رقم الجوال ده عنده حساب. سجّل دخولك بيه وكمّل طلبك من جوه حسابك.');
          next();
        });
      });
    });
  }

  function bindDetails() {
    var passOk = session ? null : watchPassword('sp'), n = reg.items.length;
    function progress() {
      var p = $('kids-progress'); if (!p) return;
      var left = 0; for (var i = 0; i < n; i++) if (!val('k-name-' + i) || !val('k-birth-' + i)) left++;
      p.textContent = left ? (left === 1 ? 'باقي ابن واحد تكتب بياناته.' : 'باقي ' + left + ' أبناء تكتب بياناتهم.') : '✓ كل الأبناء جاهزين.';
      p.classList.toggle('done', !left);
    }
    document.querySelectorAll('[data-kid-field]').forEach(function (f) { f.addEventListener('input', progress); });
    progress();
    $('details-form').addEventListener('submit', function (e) {
      e.preventDefault();
      setError('s-error');
      var name, pass;
      if (!session) {
        name = val('s-name'); pass = $('sp1').value;
        if (name.length < 3) { $('s-name').focus(); return setError('s-error', 'اكتب اسمك كاملًا.'); }
        if (!passOk()) { $('sp1').focus(); return setError('s-error', 'كلمة المرور لا تحقق الشروط أو غير متطابقة.'); }
      }
      var kids = [];
      for (var i = 0; i < n; i++) {
        var kn = val('k-name-' + i), kb = val('k-birth-' + i), kh = val('k-health-' + i);
        if (kn.length < 2 || !kb) { $(kn.length < 2 ? 'k-name-' + i : 'k-birth-' + i).focus(); return setError('s-error', 'اكتب اسم وتاريخ ميلاد الابن ' + (i + 1) + '.'); }
        kids.push({ full_name: kn, birth_date: kb, health_notes: kh || null });
      }
      var btn = $('s-submit'), created = false; busy(btn, true, 'جاري الإرسال…');
      var phone = reg.phone;
      var start = session ? Promise.resolve() : sb.auth.signUp({ email: emailOf(phone), password: pass, options: { data: { username: phone, full_name: name, phone: phone } } }).then(function (r) {
        if (r.error) throw r.error;
        if (!r.data.session) throw new Error('no session');
        session = r.data.session; created = true;
      });
      start.then(function () {
        return submitRequest(reg.order, kids);
      }).then(function (status) {
        if (status === 'ok' || status === 'request_exists') { location.hash = ''; routeSignedIn().then(function () { toast('وصل طلبك للأكاديمية'); }); return; }
        if (created) { location.hash = ''; routeSignedIn().then(function () { toast('انعمل حسابك، لكن الطلب ما وصل: ' + (ORDER_MSG[status] || '')); }); return; }
        busy(btn, false); setError('s-error', ORDER_MSG[status] || friendly(status));
      }).catch(function (err) {
        console.error(err); busy(btn, false);
        // لو انعمل الحساب وتعثّر الطلب، يكمّله ولي الأمر من نفس الخطوات بعد الدخول
        if (created) { location.hash = ''; routeSignedIn().then(function () { toast('انعمل حسابك، لكن الطلب ما وصل. كمّله من هنا.'); }); return; }
        setError('s-error', /already registered|already exists|duplicate key.*username/i.test(err && err.message || '') ? 'رقم الجوال هذا عنده حساب. سجّل دخولك.' : friendly(err));
      });
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-reg-step]');
    if (!t) return;
    e.preventDefault();
    showReg(t.dataset.regStep);
  });

  function normalizeActivationCode(code) {
    return code.toUpperCase()
      .replace(/[\s\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069]/g, '')
      .replace(/[\u2010-\u2015\u2212\uff0d]/g, '-')
      .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, function (digit) {
        var zero = digit <= '\u0669' ? '\u0660' : '\u06f0';
        return String(digit.charCodeAt(0) - zero.charCodeAt(0));
      })
      .replace(/^AZM-?([A-Z0-9]{6})-?([A-Z0-9]{4})$/, 'AZM-$1-$2')
      .replace(/^AZM-?([A-F0-9]{12})-?([A-F0-9]{12})$/, 'AZM-$1-$2');
  }

  function bindActivate() {
    $('activate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var code = normalizeActivationCode(val('a-code')), btn = $('a-submit');
      setError('a-error');
      if (!code) return setError('a-error', 'اكتب رمز التفعيل.');
      busy(btn, true, 'نتحقق…');
      sb.rpc('check_activation_code', { p_code: code }).then(function (r) {
        busy(btn, false);
        if (r.error) return setError('a-error', friendly(r.error));
        if (!r.data || !r.data.length) return setError('a-error', 'الرمز غير صحيح أو مستخدم أو منتهي. اطلب رمز جديد من الدعم الفني.');
        activation = { code: code, label: r.data[0].label, role: r.data[0].role };
        location.hash = 'firstuse';
      });
    });
  }

  function bindFirstUse() {
    var btn = $('f-submit'), full = $('f-full'), pOk = null, uOk = null;
    function upd() { btn.disabled = !(full.value.trim().length >= 3 && uOk && uOk() && pOk && pOk()); }
    pOk = watchPassword('fp', upd); uOk = watchUsername($('f-user'), upd); full.addEventListener('input', upd);
    $('first-form').addEventListener('submit', function (e) {
      e.preventDefault();
      setError('f-error');
      var name = full.value.trim(), user = val('f-user'), pass = $('fp1').value;
      busy(btn, true, 'جاري التفعيل…');
      var start = session ? Promise.resolve() : sb.auth.signUp({ email: emailOf(user), password: pass, options: { data: { username: user, full_name: name } } }).then(function (r) {
        if (r.error) throw r.error;
        if (!r.data.session) throw new Error('no session');
        session = r.data.session;
      });
      start.then(function () {
        return sb.rpc('redeem_activation_code', { p_code: activation.code, p_full_name: name });
      }).then(function (r) {
        if (r.error) throw r.error;
        activation = null; location.hash = '';
        return routeSignedIn().then(function () { toast('تم تفعيل حسابك'); });
      }).catch(function (err) { console.error(err); busy(btn, false); setError('f-error', friendly(err)); });
    });
  }

  /* ---------- النوافذ المنبثقة ---------- */
  function modal(html) {
    var root = $('modal-root');
    if (watcher) { watcher.destroy(); watcher = null; }
    root.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><div class="modal-box">' + html + '</div></div>';
    var m = root.firstChild;
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
    var f = m.querySelector('select, input, textarea, button'); if (f) f.focus();
    // زر الرجوع في أندرويد يقفل النافذة الأول، زي أي تطبيق
    if (window.CloseWatcher) { watcher = new window.CloseWatcher(); watcher.onclose = function () { watcher = null; closeModal(); }; }
    return m;
  }
  var watcher = null;
  function closeModal() { if (watcher) { var w = watcher; watcher = null; w.destroy(); } $('modal-root').innerHTML = ''; }
  function waLink(phone, text) { return 'https://wa.me/966' + String(phone || '').replace(/^0/, '') + '?text=' + encodeURIComponent(text); }
  function waModal(title, intro, phone, msg) {
    modal('<h3>' + esc(title) + '</h3><p class="muted">' + esc(intro) + '</p><div class="wa-preview">' + esc(msg) + '</div>' +
      '<div class="actions">' + (phone ? '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(waLink(phone, msg)) + '">أرسل عبر واتساب</a>' : '<p class="muted">لا يوجد جوال مسجّل لولي الأمر.</p>') +
      '<button class="btn btn-ghost btn-block" type="button" data-close>تم</button></div>');
  }

  /* ---------- لوحة المدرب: طلبات التسجيل ---------- */
  var PORTAL_URL = 'azm.sorog.net/portal';
  var KIND = { new_account: ['حساب جديد', 'st-info'], new_child: ['ابن جديد لحساب قائم', 'st-ok'], renewal: ['تجديد اشتراك', 'st-warn'] };
  var REASONS = ['لم نستلم المبلغ بعد', 'الطلب غير مدفوع في سلة', 'بيانات اللاعب ناقصة', 'الفئة العمرية غير متاحة حاليًا'];
  var coach = { requests: [], groups: [], history: [], newPlayers: [] };

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addMonth(s) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setMonth(d.getMonth() + 1); return iso(d); }
  function ageOf(birth) { if (!birth) return null; var p = birth.split('-'), b = new Date(+p[0], +p[1] - 1, +p[2]), t = new Date(), a = t.getFullYear() - b.getFullYear(); if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--; return a; }
  // يقترح المجموعة من العمر: «تحت 10» تعني أصغر من 10 سنوات
  function suggestGroup(birth) {
    var a = ageOf(birth), best = null;
    coach.groups.forEach(function (g) { var n = parseInt((g.name.match(/\d+/) || [])[0], 10); if (a != null && n && a < n && (!best || n < best.n)) best = { id: g.id, n: n }; });
    return best ? best.id : (coach.groups[0] && coach.groups[0].id);
  }
  function stamp(ts) { var d = new Date(ts); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  // لوحة المدرب في coach.js، والدعم الفني يقدر يفتحها كمان
  function openCoach(section) {
    if (!window.AZM_COACH) { show(viewStaffHome()); return Promise.resolve(); }
    staffView = 'new';
    return window.AZM_COACH.open({ sb: sb, profile: profile, root: $('app'), ui: UI, section: section, preview: Boolean(viewing) });
  }
  function openSupport(area) {
    return window.AZM_SUPPORT.open({ sb: sb, profile: profile, root: $('app'), toast: toast, ui: UI, area: area,
      requests: function () { navPush({ kind: 'staff', view: 'requests' }); return loadCoachRequests(); },
      newPlayers: function () { navPush({ kind: 'coach', section: 'alerts' }); return openCoach('alerts'); },
      coach: function (section) { navPush({ kind: 'coach', section: section }); return openCoach(section); },
      viewAs: viewAs });
  }

  // الدعم الفني يراجع الطلبات ويفعّل الحساب، والمدرب يحدد مجموعة كل لاعب ومدة اشتراكه
  var staffView = 'requests';
  function staffShell(title, desc, body) {
    var support = profile.role === 'support', nr = coach.requests.length, nn = 0;
    var icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/></svg>';
    var icon2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M17 8v6M14 11h6"/></svg>';
    function item(v, ic, label, n) { return '<a href="#" data-staff-view="' + v + '"' + (staffView === v ? ' class="on" aria-current="page"' : '') + '>' + ic + '<span>' + label + (n ? ' <em class="count">' + n + '</em>' : '') + '</span></a>'; }
    var nav = (support ? item('requests', icon, 'طلبات التسجيل', nr) : '') + item('new', icon2, 'المشتركون الجدد', nn) +
      (support ? '<button type="button" class="btn btn-ghost btn-sm" data-support-home>لوحة الدعم الفني</button>' : '<span class="nav-soon">باقي الأقسام قريبًا</span>');
    // على جوال الدعم: شريط علوي فيه رجوع واسم الشاشة بدل القائمة والترويسة
    var appbar = support ? '<header class="sup-appbar"><button type="button" data-support-home="registration" aria-label="رجوع"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><h1>' + title + '</h1>' +
      '<button type="button" data-refresh aria-label="تحديث"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 9M20 4v5h-5"/></svg></button></header>' : '';
    return '<div class="shell' + (support ? ' support-sub' : '') + '">' + appbar + '<aside class="side"><div class="side-head"><img src="' + LOGO + '" alt=""><div><b>أكاديمية عزم</b><span>' + (support ? 'الدعم الفني' : 'لوحة المدرب') + '</span></div></div><nav aria-label="أقسام اللوحة">' + nav + '</nav></aside>' +
      '<main class="main"><div class="topbar"><div class="who"><img src="' + LOGO + '" alt="أكاديمية عزم"><div><h1>' + esc(profile.full_name) + '<span class="role-badge">' + ROLE_NAMES[profile.role] + '</span></h1><p class="num">' + esc(profile.username) + '</p></div></div>' +
      '<div class="prow-actions"><button class="btn btn-ghost btn-sm" type="button" data-refresh>تحديث</button><button class="btn btn-ghost btn-sm" type="button" data-logout>خروج</button></div></div>' +
      '<h2 class="page-title">' + title + '</h2><p class="muted" style="margin-bottom:14px">' + desc + '</p>' + body + '</main></div>';
  }
  function loadCoachRequests() {
    staffView = 'requests';
    loadingView();
    var sel = 'id, kind, status, salla_order_no, payment_method, reject_reason, created_at, reviewed_at, parent_id, ' +
      'parent:profiles!registration_requests_parent_id_fkey(full_name, username, phone), ' +
      'request_players(player_id, players(id, full_name, birth_date, health_notes, status, group_id))';
    return Promise.all([
      sb.from('registration_requests').select(sel).eq('status', 'pending').order('created_at'),
      sb.from('registration_requests').select(sel).neq('status', 'pending').order('reviewed_at', { ascending: false }).limit(10)
    ]).then(function (r) {
      for (var i = 0; i < 2; i++) if (r[i].error) throw r[i].error;
      coach.requests = r[0].data; coach.history = r[1].data;
      var cards = coach.requests.map(requestCard).join('') || '<p class="empty">لا توجد طلبات جديدة. 👌</p>';
      var hist = coach.history.map(requestCard).join('');
      show(staffShell('طلبات التسجيل', 'كل طلب هنا أضافه المدرب بالمدة والمبلغ، وسجّل وليّ الأمر برقم الطلب والجوال نفسيهما وكتب تاريخ ميلاد كل ابن. وبعد التفعيل يختار المدرب المسؤول عن التسجيل مجموعة كل ابن ومدربه حسب العمر.',
        '<div class="plist">' + cards + '</div>' + (hist ? '<h4 class="report-sub" style="margin-top:22px">آخر الطلبات التي اتُّخذ فيها قرار</h4><div class="plist">' + hist + '</div>' : '')));
    });
  }
  function refreshStaff() { return loadCoachRequests(); }

  function ageText(birth) { var a = ageOf(birth); return a == null ? '' : 'العمر <span class="num">' + a + '</span> ' + (a >= 3 && a <= 10 ? 'سنوات' : 'سنة'); }
  function requestCard(r) {
    var g = r.parent || {}, k = KIND[r.kind] || ['طلب', 'st-off'];
    var kids = (r.request_players || []).map(function (rp) {
      var p = rp.players; if (!p) return '';
      return '<li><b>' + esc(p.full_name) + '</b><span>' + ageText(p.birth_date) + (p.health_notes ? ' · ملاحظة صحية: ' + esc(p.health_notes) : '') + '</span></li>';
    }).join('');
    var foot = r.status === 'pending'
      ? '<div class="prow-actions"><button class="btn btn-gold btn-sm" type="button" data-activate="' + r.id + '">تفعيل الحساب</button><button class="btn btn-danger btn-sm" type="button" data-reject="' + r.id + '">رفض</button>' +
        (g.phone ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + esc(waLink(g.phone, 'أهلًا ' + (g.full_name || ''))) + '">واتساب</a>' : '') + '</div>'
      : '<p class="muted">' + (r.status === 'approved' ? '✓ تم التفعيل' : '✗ رُفض: ' + esc(r.reject_reason)) + (r.reviewed_at ? ' · ' + stamp(r.reviewed_at) : '') + '</p>';
    return '<article class="req' + (r.status !== 'pending' ? ' done' : '') + '"><div class="prow-top"><span class="avatar">' + esc((g.full_name || '؟').charAt(0)) + '</span><div><h4>' + esc(g.full_name || '') + '</h4><p class="muted"><span class="num">' + esc(g.phone || g.username || '') + '</span></p></div><span class="st ' + k[1] + '">' + k[0] + '</span></div>' +
      '<ul class="req-kids">' + kids + '</ul>' +
      (r.salla_order_no ? '<div class="req-order"><span>رقم الطلب</span><b class="num">' + esc(r.salla_order_no) + '</b><span class="st st-info">' + esc(PAY_NAMES[r.payment_method] || '') + '</span><span class="st st-ok">' + (r.request_players || []).length + ((r.request_players || []).length === 1 ? ' ابن' : ' أبناء') + ' مطابق للطلب</span>'
        : '<div class="req-order"><span>طريقة الدفع</span><b>' + esc(PAY_NAMES[r.payment_method] || '—') + '</b>') + '<span class="muted req-at">' + stamp(r.created_at) + '</span></div>' + foot + '</article>';
  }
  function findRequest(id) { return coach.requests.filter(function (r) { return r.id === id; })[0]; }
  // التفعيل: كل ابن قصاده المجموعة اللي المدرب حددها وقت إضافة الطلب، والاشتراك يبدأ لوحده بعد التفعيل
  function activateModal(r) {
    var g = r.parent || {};
    var kidName = function (pid) { var rp = (r.request_players || []).filter(function (x) { return x.players && x.players.id === pid; })[0]; return rp ? rp.players.full_name : ''; };
    var kidAge = function (pid) { var rp = (r.request_players || []).filter(function (x) { return x.players && x.players.id === pid; })[0]; var y = rp && ageOf(rp.players.birth_date); return y == null ? '' : ' <span class="muted">(' + y + (y >= 3 && y <= 10 ? ' سنوات' : ' سنة') + ')</span>'; };
    var captain = function (n) { n = (n || '').trim(); return !n ? '' : /^(كابتن|الكابتن)/.test(n) ? n : 'كابتن ' + n; };
    var m = modal('<h3>تفعيل حساب ' + esc(g.full_name || '') + '</h3><div id="ac-body"><div class="loading"><div><div class="spinner"></div>جاري التحميل…</div></div></div>' +
      '<p class="form-error" id="ac-error" role="alert"></p><div class="actions"><button class="btn btn-gold btn-block" type="button" id="ac-save" disabled>تفعيل الحساب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
    var data = { items: [], groups: [], coaches: [] };
    function groupOf(id) { return data.groups.filter(function (x) { return x.id === id; })[0]; }
    function labelOf(id) { var gr = groupOf(id); if (!gr) return ''; var c = data.coaches.filter(function (x) { return x.id === gr.coach_id; })[0]; return 'مجموعة ' + gr.name + (c ? ' مع ' + captain(c.full_name) : ''); }
    function load() {
      return Promise.all([
        sb.from('salla_orders').select('id, order_items(id, position, player_id, group_id, months, start_date, end_date, subscription_id)').eq('request_id', r.id),
        sb.from('groups').select('id, name, coach_id, group_slots(weekday, start_time, end_time)'),
        sb.from('profiles').select('id, full_name').eq('role', 'coach')
      ]).then(function (res) {
        data.items = []; (res[0].data || []).forEach(function (o) { (o.order_items || []).forEach(function (i) { if (i.player_id) data.items.push(i); }); });
        data.items.sort(function (a, b) { return a.position - b.position; });
        data.groups = res[1].data || []; data.coaches = res[2].data || [];
        draw();
      });
    }
    function draw() {
      var its = data.items, grouped = its.some(function (i) { return i.group_id; }), html = '<p class="muted">طلب <b class="num">' + esc(r.salla_order_no || '') + '</b> (' + esc(PAY_NAMES[r.payment_method] || '') + '). ' + (grouped ? 'بعد التفعيل يبدأ الاشتراك تلقائيًا في المجموعة المحدّدة لكل ابن.' : 'بعد التفعيل يظهر لدى المدرب المسؤول عن التسجيل ليختار مجموعة كل ابن ومدربه حسب العمر.') + '</p>';
      html += '<ul class="c-items">' + its.map(function (i, n) {
        return '<li><b>' + esc(kidName(i.player_id)) + kidAge(i.player_id) + '</b><span>' + (i.group_id ? '<b class="c-grp">' + esc(labelOf(i.group_id)) + '</b>' : 'المدرب هيختار المجموعة') +
          (i.start_date ? ' · ' + fmt(i.start_date) + ' ← ' + fmt(i.end_date) : '') + '</span>' +
          (grouped && n < its.length - 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-ac-swap="' + i.id + ':' + its[n + 1].id + '">⇅ تبديل مع الذي يليه</button>' : '') + '</li>';
      }).join('') + '</ul>' + (grouped && its.length > 1 ? '<p class="hint">إن كتب وليّ الأمر الأبناء بترتيب مختلف عن الطلب، فبدّلهم قبل التفعيل ليذهب كل ابن إلى مجموعته الصحيحة.</p>' : '');
      m.querySelector('#ac-body').innerHTML = html;
      m.querySelector('#ac-save').disabled = false;
    }
    m.querySelector('#ac-body').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ac-swap]'); if (!b) return;
      var ids = b.dataset.acSwap.split(':'); b.disabled = true;
      sb.rpc('coach_swap_items', { p_a: ids[0], p_b: ids[1] }).then(function (res) {
        if (res.error) { m.querySelector('#ac-error').textContent = friendly(res.error); b.disabled = false; return; }
        load();
      });
    });
    load();
    m.querySelector('#ac-save').addEventListener('click', function () {
      var btn = this; busy(btn, true, 'جاري التفعيل…');
      sb.rpc('activate_request', { p_request: r.id }).then(function (res) {
        if (res.error) { busy(btn, false); console.error(res.error); m.querySelector('#ac-error').textContent = friendly(res.error); return; }
        closeModal();
        var lines = data.items.map(function (i) {
          var gr = groupOf(i.group_id), sl = gr ? slotsText(gr.group_slots) : '';
          return '• ' + kidName(i.player_id) + ': ' + (gr ? labelOf(i.group_id) + (i.start_date ? '، من ' + fmt(i.start_date) + ' إلى ' + fmt(i.end_date) : '') + (sl ? '. المواعيد: ' + sl : '') : 'المدرب هيحدد مجموعته ومواعيده قريب، وتلاقيها في حسابك');
        });
        loadCoachRequests().then(function () {
          waModal('تم تفعيل الحساب', 'أرسل لولي الأمر إن حسابه صار جاهز.', g.phone,
            'أهلًا ' + (g.full_name || '') + '،\nتم تفعيل حسابك في أكاديمية عزم 🌟\n\n' + lines.join('\n') +
            '\n\nالمكان: ' + VENUE + ' ' + MAP_URL +
            '\nادخل البوابة ' + (validPhone(g.username || '') ? 'برقم جوالك ' : 'باسم المستخدم ') + (g.username || '') + ': ' + PORTAL_URL + '\nتلاقي فيها المواعيد والحضور والتقارير.');
        });
      });
    });
  }
  function rejectModal(r) {
    var g = r.parent || {};
    var m = modal('<h3>رفض طلب ' + esc(g.full_name || '') + '</h3><p class="muted">السبب يظهر لولي الأمر أول ما يدخل، ويقدر يعدّل ويرسل من جديد.</p><div class="chips" style="margin:12px 0">' +
      REASONS.map(function (x) { return '<button type="button" data-reason="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<div class="field"><label for="rj-reason">سبب الرفض <span class="req">إجباري</span></label><textarea id="rj-reason"></textarea></div>' +
      '<p class="form-error" id="rj-error" role="alert"></p><div class="actions"><button class="btn btn-danger btn-block" type="button" id="rj-save">رفض الطلب</button><button class="btn btn-ghost btn-block" type="button" data-close>إلغاء</button></div>');
    var ta = m.querySelector('#rj-reason');
    m.querySelectorAll('[data-reason]').forEach(function (b) { b.addEventListener('click', function () { ta.value = b.dataset.reason; ta.focus(); }); });
    m.querySelector('#rj-save').addEventListener('click', function () {
      var btn = this, reason = ta.value.trim();
      if (!reason) { m.querySelector('#rj-error').textContent = 'اكتب سبب الرفض.'; ta.focus(); return; }
      busy(btn, true, 'جاري الحفظ…');
      sb.rpc('reject_request', { p_request: r.id, p_reason: reason }).then(function (res) {
        if (res.error) { busy(btn, false); console.error(res.error); m.querySelector('#rj-error').textContent = friendly(res.error); return; }
        closeModal();
        loadCoachRequests().then(function () {
          waModal('تم رفض الطلب', 'أرسل لولي الأمر السبب بالواتساب.', g.phone,
            'أهلًا ' + (g.full_name || '') + '،\nما قدرنا نقبل طلب التسجيل في أكاديمية عزم للسبب التالي:\n' + reason + '\nتقدر تعدّل بياناتك وترسل الطلب من جديد: ' + PORTAL_URL);
        });
      });
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-activate], [data-reject], [data-refresh], [data-support-home], [data-staff-view]');
    if (!t) return;
    if (t.hasAttribute('data-support-home')) {
      var home = t.dataset.supportHome || 'overview';
      if (profile && profile.role === 'support' && window.AZM_SUPPORT) { navPush({ kind: 'support', area: home }); openSupport(home); }
    }
    else if (t.dataset.staffView) {
      e.preventDefault();
      if (t.dataset.staffView === 'new') { navPush({ kind: 'coach', section: 'alerts' }); openCoach('alerts'); }
      else { navPush({ kind: 'staff', view: t.dataset.staffView }); loadCoachRequests(); }
    }
    else if (t.dataset.activate) activateModal(findRequest(t.dataset.activate));
    else if (t.dataset.reject) rejectModal(findRequest(t.dataset.reject));
    else refreshStaff();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* ---------- عام ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-logout], [data-retry]');
    if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-retry')) { routeSignedIn(); return; }
    if (viewing) { exitViewAs(); return; }
    // الشاشة المحفوظة تخص الحساب اللي خرج، فما ترجعش لحد تاني يدخل من نفس الجهاز
    try { history.replaceState(null, ''); } catch (x) { /* المتصفح رفض */ }
    if (window.AZM_ACTIVITY) window.AZM_ACTIVITY.stop();
    Promise.resolve(window.AZM_NOTIFY && window.AZM_NOTIFY.stop()).then(function () { return sb.auth.signOut(); }).then(function () { session = null; profile = null; location.hash = 'login'; render(); });
  });
  window.addEventListener('hashchange', render);

  // أدوات مشتركة للوحات اللي في ملفات منفصلة (coach.js)
  var UI = {
    esc: esc, toast: toast, busy: busy, friendly: friendly, modal: modal, closeModal: closeModal, waModal: waModal, waLink: waLink,
    iso: iso, fmt: fmt, ageOf: ageOf, slotsText: slotsText, t12: t12, validPhone: validPhone, normPhone: normPhone, toDigits: toDigits,
    openMyKids: openMyKids, navPush: function (st) { navPush(st); }, durationLabel: durationLabel, kidSections: kidSections, LOGO: LOGO, ROLE_NAMES: ROLE_NAMES, PORTAL_URL: PORTAL_URL, VENUE: VENUE, MAP_URL: MAP_URL
  };

  sb.auth.getSession().then(function (r) { session = r.data.session; render(); });
  sb.auth.onAuthStateChange(function (event, s) { if (event === 'SIGNED_OUT') { session = null; profile = null; } else if (s) session = s; });
})();
