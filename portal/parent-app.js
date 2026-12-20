/* تطبيق المشتركين على الجوال: الرئيسية والتنبيهات والمواعيد والاشتراك وحسابي بشكل تطبيق.
   البيانات والأحداث كلها في parent.js، وهنا شكل الشاشات بس. الكمبيوتر بيستخدم شاشات parent.js زي ما هي. */
(function () {
  'use strict';

  const A = window.AZM_APP_UI, svg = A.svg, chev = A.icons.chev;
  const I = {
    home: svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    calendar: svg('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9.5h18M8 2v4M16 2v4"/>'),
    chart: svg('<path d="M5 20v-8M12 20V5M19 20v-11"/>'),
    card: svg('<rect x="3" y="5.5" width="18" height="13.5" rx="2.5"/><path d="M3 10h18M7 15h4"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>'),
    jersey: svg('<path d="M8 3 3.5 5.5 2 10l3 1.2V21h14v-9.8L22 10l-1.5-4.5L16 3c-.6 1.6-2.1 2.6-4 2.6S8.6 4.6 8 3z"/>'),
    bell: svg('<path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5zM10 19.5a2.2 2.2 0 0 0 4 0"/>'),
    absent: svg('<circle cx="10" cy="8" r="4"/><path d="M2.5 20.5c.9-3.7 3.8-5.5 7.5-5.5 1.3 0 2.5.2 3.5.7M16.5 16.5l4.5 4.5M21 16.5L16.5 21"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'),
    news: svg('<path d="M4 10v4h3.5l7.5 4.5v-13L7.5 10zM18.5 9.5a4 4 0 0 1 0 5"/>'),
    pin: svg('<path d="M12 21.5s7-6.2 7-11.5a7 7 0 0 0-14 0c0 5.3 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.6"/>'),
    chat: svg('<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    phone: svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7M9 11.5l3 3 3-3"/>'),
    coach: svg('<path d="M9 5l7 7-7 7"/>')
  };

  window.AZM_PARENT_APP = function (x) {
    const { st, U, C, esc, profile, viewing, staffKids, sessionsText, daysText } = x;
    const names = list => [...new Set(list.map(x.firstName))].join(' و');
    const sec = (title, body, action = '') => '<section class="pa-sec"><header><h2>' + title + '</h2>' + action + '</header>' + body + '</section>';
    const inAWord = date => { const n = x.dayDiff(x.today(), date); return n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : 'بعد ' + daysText(n); };
    const spread = date => x.DAYS[x.toDate(date).getDay()] + ' ' + U.fmt(date);

    /* ---------- الشريطين ---------- */
    const TABS = [['home', 'الرئيسية', I.home], ['schedule', 'المواعيد', I.calendar], ['progress', 'التقارير', I.chart], ['subscription', 'الاشتراك', I.card], ['account', 'حسابي', I.user]];
    const TITLES = { alerts: 'التنبيهات والرسائل', schedule: 'مواعيد التدريب', progress: 'الحضور والتقارير', subscription: 'الاشتراك', uniform: 'الزي الرياضي', account: 'حسابي' };
    const PARENT_OF = { alerts: 'home', uniform: 'account' };
    const uniformNeed = () => st.d ? st.d.kids.filter(p => p.status === 'active' && (p.uState === 'none' || p.uState === 'rejected')).length : 0;

    const newsKey = 'azm-news-seen-' + profile.id;
    function freshNews() {
      if (!st.d || viewing) return 0;
      let seen = ''; try { seen = localStorage.getItem(newsKey) || ''; } catch (e) { /* التخزين مقفول */ }
      return st.d.news.filter(n => n.created_at > seen).length;
    }
    function newsSeen() { if (!viewing && st.d && st.d.news[0]) try { localStorage.setItem(newsKey, st.d.news[0].created_at); } catch (e) { /* التخزين مقفول */ } }
    function badge() {
      if (!st.d) return 0;
      // الرسائل والتنبيهات اللي لسه ما اتقرتش. ولو التنبيهات مش متاحة نعدّ اللي محتاج انتباه
      if (!viewing && window.AZM_NOTIFY && window.AZM_NOTIFY.on()) return window.AZM_NOTIFY.unread();
      return st.d.notices.filter(n => x.kidOf(n.player_id)).length + x.unseenAbsences().length + x.alertsList().filter(a => a[0] === 'bad' || a[0] === 'warn').length + freshNews();
    }
    function bar() {
      if (st.section !== 'home') return A.bar({ title: TITLES[st.section], back: PARENT_OF[st.section] && 'data-pa-back="' + PARENT_OF[st.section] + '"', refresh: 'data-pp-refresh' });
      const h = new Date().getHours(), n = badge();
      return '<header class="sup-appbar pa-home-bar">' + (staffKids ? '<button type="button" data-back-coach aria-label="رجوع للوحة المدرب">' + A.icons.back + '</button>' : '<img src="' + U.LOGO + '" alt="">') +
        '<div><span>' + (h < 12 ? 'صباح الخير' : 'مساء الخير') + '</span><h1>' + esc(profile.full_name || 'أهلًا') + '</h1></div>' +
        '<button type="button" class="pa-bell" data-pp-go="alerts" aria-label="التنبيهات' + (n ? '، ' + n + ' جديد' : '') + '">' + I.bell + (n ? '<em>' + (n > 9 ? '+9' : n) + '</em>' : '') + '</button></header>';
    }
    function tabs() {
      const n = { progress: st.d ? x.unseenAbsences().length : 0, account: uniformNeed() };
      return A.tabs({ attr: 'data-pp-section', items: TABS.map(([k, label, icon]) => [k, label, icon, n[k]]), current: PARENT_OF[st.section] || st.section });
    }

    /* ---------- صفوف التنبيهات ---------- */
    const row = (tone, icon, title, text, attrs) => '<li><' + (attrs ? 'button type="button" ' + attrs : 'div') + ' class="pa-row t-' + tone + '"><i>' + icon + '</i><span><b>' + esc(title) + '</b>' + (text ? '<small>' + esc(text) + '</small>' : '') + '</span>' + (attrs ? chev : '') + '</' + (attrs ? 'button' : 'div') + '></li>';
    function alertRows() {
      const notices = st.d.notices.filter(n => x.kidOf(n.player_id)).map(n => row('info', I.bell, n.title, n.body, viewing ? '' : 'data-pa-notice="' + n.id + '"'));
      const absences = x.unseenAbsences().map(a => {
        const p = x.kidOf(a.player_id);
        return row('bad', I.absent, x.firstName(p) + ' غاب عن حصة ' + x.whenAgo(a.session.date), spread(a.session.date) + ' · ' + U.t12(a.session.start_time), viewing ? '' : 'data-pa-absence="' + a.session_id + '|' + a.player_id + '"');
      });
      const RANK = ['bad', 'warn', 'info', 'gold', 'ok'];
      const rest = x.alertsList().sort((a, b) => RANK.indexOf(a[0]) - RANK.indexOf(b[0])).map(([tone, title, text, act]) => {
        const uniform = act ? /^uniform/.test(act[1]) : tone === 'ok', to = act ? act[1] : uniform ? 'uniform' : '';
        return row(tone, uniform ? I.jersey : to === 'subscription' ? I.card : I.clock, title, text, to ? 'data-pp-go="' + to + '"' + (act && act[2] ? ' data-pp-kid="' + act[2] + '"' : '') : '');
      });
      return notices.concat(absences, rest);
    }
    const newsItem = n => '<article class="pa-news"><b>' + esc(n.title) + '</b><p>' + esc(n.body) + '</p><small>' + U.fmt(n.created_at.slice(0, 10)) + (n.group_id ? ' · لمجموعة ابنك' : ' · لكل الأكاديمية') + '</small></article>';

    function alerts() {
      const rows = alertRows(), news = st.d.news;
      newsSeen();
      const todo = rows.length ? '<ul class="pa-list">' + rows.join('') + '</ul>' : '<div class="pa-empty">' + I.bell + '<b>كله تمام</b><p>مفيش حاجة محتاجة منك دلوقتي.</p></div>';
      const items = news.length ? news.map(newsItem).join('') : '<div class="pa-empty">' + I.news + '<b>مفيش إعلانات دلوقتي</b><p>أخبار الأكاديمية ومجموعة ابنك هتظهر هنا.</p></div>';
      return window.AZM_NOTIFY ? window.AZM_NOTIFY.page({ before: [['todo', 'المهم', rows.length, todo]], after: [['news', 'الإعلانات', 0, items]] }) : todo + items;
    }

    /* ---------- الرئيسية ---------- */
    function ring(value, total, tone) {
      const r = 25, c = 2 * Math.PI * r, f = total ? Math.min(1, value / total) : 0;
      return '<span class="pa-ring r-' + tone + '"><svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="' + r + '"/>' + (f ? '<circle cx="29" cy="29" r="' + r + '" class="fg" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '"/>' : '') + '</svg><b>' + value + '</b></span>';
    }
    function hero() {
      const all = st.d.kids.flatMap(p => x.upcoming(p, 3)).filter(s => !s.cancelled).sort((a, b) => (a.date + a.slot.start_time).localeCompare(b.date + b.slot.start_time)), next = all[0];
      if (!next) return '';
      const mates = all.filter(s => s.date === next.date && s.slot.start_time === next.slot.start_time).map(s => s.kid);
      return '<section class="pa-next"><svg class="pitch" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="3" fill="currentColor"/><path d="M100 -40v280"/></svg>' +
        '<header><span>الحصة الجاية</span><em>' + inAWord(next.date) + '</em></header>' +
        '<h2>' + esc(spread(next.date)) + '</h2><p class="when">' + U.t12(next.slot.start_time) + ' إلى ' + U.t12(next.slot.end_time) + '</p>' +
        '<footer><span>' + esc(names(mates)) + '</span><a href="' + U.MAP_URL + '" target="_blank" rel="noopener">' + I.pin + esc(U.VENUE) + '</a></footer></section>';
    }
    function kidRow(p) {
      const i = x.subInfo(p), report = x.newReport(p);
      if (i.pending) return '<li><div class="pa-kid"><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><span><b>' + esc(p.full_name) + '</b><small>المدرب بيحدد المجموعة وبداية الاشتراك</small></span>' + '</div></li>';
      const tone = i.expired ? 'bad' : i.soon ? 'warn' : 'ok';
      return '<li><button type="button" class="pa-kid" data-pp-go="progress" data-pp-kid="' + p.id + '" aria-label="' + esc(p.full_name) + '، باقي ' + sessionsText(i.expired ? 0 : i.remain) + '">' + ring(i.expired ? 0 : i.remain, i.total, tone) +
        '<span><b>' + esc(p.full_name) + '</b><small>' + (p.groups ? 'مجموعة ' + esc(p.groups.name) + ' · ' : '') + (i.expired ? 'انتهى ' : 'ينتهي ') + U.fmt(i.s.end_date) + '</small>' + (tone === 'ok' && i.started && !p.freeze ? '' : i.badge) + (report ? '<u>تقرير جديد</u>' : '') + '</span>' + chev + '</button></li>';
    }
    function home() {
      if (!st.d.kids.length) return '<div class="pa-empty">' + I.user + '<b>لا يوجد لاعبون بعد</b><p>تواصل مع الأكاديمية لو فيه مشكلة.</p></div>';
      const rows = alertRows(), news = st.d.news[0], need = uniformNeed();
      return (viewing ? '' : '<ntf-card></ntf-card>') + hero() +
        (rows.length ? sec('محتاج انتباهك', '<ul class="pa-list">' + rows.slice(0, 3).join('') + '</ul>', rows.length > 3 ? '<button type="button" data-pp-go="alerts" data-ntf-show="todo">عرض الكل (' + rows.length + ')</button>' : '') : '') +
        sec(st.d.kids.length > 1 ? 'أبنائي' : 'ابني', '<ul class="pa-list">' + st.d.kids.map(kidRow).join('') + '</ul><p class="pa-hint">الرقم في الدايرة هو الحصص الباقية في الاشتراك.</p>') +
        '<div class="pa-tiles"><button type="button" data-pp-go="uniform">' + I.jersey + 'الزي الرياضي' + (need ? '<em>' + need + '</em>' : '') + '</button>' +
        '<a href="' + U.MAP_URL + '" target="_blank" rel="noopener">' + I.pin + 'مكان التدريب</a><a href="https://wa.me/' + esc(C.academyWhatsapp || '') + '" target="_blank" rel="noopener">' + I.chat + 'كلّم الأكاديمية</a></div>' +
        (news ? sec('آخر إعلان', newsItem(news), st.d.news.length > 1 ? '<button type="button" data-pp-go="alerts" data-ntf-show="news">كل الإعلانات</button>' : '') : '');
    }

    /* ---------- مواعيد التدريب ---------- */
    function schedule() {
      const kids = st.d.kids.filter(p => p.status === 'active' && p.groups);
      if (!kids.length) return '<div class="pa-empty">' + I.calendar + '<b>المواعيد لسه ما اتحددتش</b><p>هتظهر هنا أول ما المدرب يحدد مجموعة ابنك.</p></div>';
      const t = x.today(), by = new Map();
      kids.flatMap(p => x.upcoming(p, 8)).sort((a, b) => (a.date + a.slot.start_time).localeCompare(b.date + b.slot.start_time)).forEach(s => {
        const day = by.get(s.date) || by.set(s.date, new Map()).get(s.date), key = s.slot.start_time + s.slot.end_time + s.cancelled;
        if (day.has(key)) day.get(key).kids.push(s.kid); else day.set(key, { s, kids: [s.kid] });
      });
      if (st.day && st.day < t) st.day = null;
      const strip = '<div class="pa-days" role="group" aria-label="اختيار اليوم">' + Array.from({ length: 14 }, (_, k) => x.addDays(t, k)).map(d =>
        '<button type="button" data-pa-day="' + d + '" aria-pressed="' + (st.day === d) + '"' + (by.has(d) ? ' class="has"' : '') + ' aria-label="' + spread(d) + (by.has(d) ? '، فيه تدريب' : '، راحة') + '"><span>' + (d === t ? 'اليوم' : x.DAYS[x.toDate(d).getDay()].replace('ال', '')) + '</span><b>' + x.toDate(d).getDate() + '</b><i></i></button>').join('') + '</div>';
      const dates = st.day ? [st.day] : [...by.keys()].slice(0, 8);
      const list = dates.map(d => {
        const D = x.toDate(d), slots = by.get(d);
        return '<li class="pa-session"><span class="pa-date"><b>' + D.getDate() + '</b>' + x.AR_MONTHS[D.getMonth()] + '</span><div><h3>' + x.DAYS[D.getDay()] + '<em>' + inAWord(d) + '</em></h3>' +
          (slots ? [...slots.values()].map(({ s, kids: who }) => '<p class="' + (s.cancelled ? 'off' : '') + '"><b>' + U.t12(s.slot.start_time) + ' إلى ' + U.t12(s.slot.end_time) + '</b><span>' + esc(names(who)) + '</span>' + (s.cancelled ? '<span class="st st-bad">الحصة اتلغت</span>' : '') + '</p>').join('')
            : '<p><span>مفيش تدريب في اليوم ده.</span></p>') + '</div></li>';
      }).join('');
      return strip + sec(st.day ? spread(st.day) : 'الحصص الجاية', list ? '<ul class="pa-list">' + list + '</ul>' : '<div class="pa-empty small"><p>مفيش حصص جاية داخل مدة الاشتراك الحالي.</p></div>', st.day ? '<button type="button" data-pa-day="">كل الحصص</button>' : '') +
        sec('المواعيد الثابتة', '<ul class="pa-list">' + kids.map(p => '<li><div class="pa-row t-gold"><i>' + I.clock + '</i><span><b>' + esc(x.firstName(p)) + ' · مجموعة ' + esc(p.groups.name) + '</b><small class="full">' + esc(U.slotsText(p.groups.group_slots) || 'لسه ما اتحددتش') + '</small></span></div></li>').join('') +
          '<li><a class="pa-row t-gold" href="' + U.MAP_URL + '" target="_blank" rel="noopener"><i>' + I.pin + '</i><span><b>' + esc(U.VENUE) + '</b><small>مكان التدريب، افتحه في الخرائط</small></span>' + chev + '</a></li></ul>') +
        '<p class="pa-hint">احضر قبل الحصة بربع ساعة، ومعاك مية والزي الرياضي.</p>';
    }

    /* ---------- الاشتراك ---------- */
    function subscription() {
      const fact = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>', year = d => spread(d) + ' ' + d.slice(0, 4);
      return st.d.kids.map(p => {
        const i = x.subInfo(p), head = '<header><span class="avatar">' + esc(p.full_name.charAt(0)) + '</span><div><h2>' + esc(p.full_name) + '</h2><p>' + esc(p.groups ? 'مجموعة ' + p.groups.name : 'لسه بدون مجموعة') + '</p></div>' + i.badge + '</header>';
        if (i.pending) return '<article class="pa-sub">' + head + '<p class="pa-note">المدرب بيحدد المجموعة ومدة الاشتراك، وهيظهروا هنا أول ما يخلص.</p></article>';
        const s = i.s, slots = p.groups && p.groups.group_slots, pct = i.total ? Math.round(i.done / i.total * 100) : 0;
        const tone = i.expired ? 'bad' : i.soon ? 'warn' : 'ok', past = p.subs.filter(q => q !== s && q !== p.upcoming).reverse();
        return '<article class="pa-sub s-' + tone + '">' + head +
          (i.total ? '<div class="pa-left"><b>' + (i.expired ? 'الاشتراك انتهى' : !i.started ? 'يبدأ ' + inAWord(s.start_date) : 'باقي ' + sessionsText(i.remain)) + '</b><span>' + (i.started ? 'خلص ' + i.done + ' من ' + i.total : i.total + ' حصة') + '</span></div><div class="pa-bar"><i style="width:' + pct + '%"></i></div>' : '') +
          (i.expired || i.soon ? '<div class="pa-renew"><p>جدّد من متجر سلة، أو كاش مع المدرب في الملعب.</p><a class="btn btn-gold btn-block" href="' + esc(C.sallaUrl || '#') + '" target="_blank" rel="noopener">جدّد من المتجر</a></div>' : '') +
          '<dl>' + fact('قيمة الاشتراك', (s.pay ? x.money(s.pay.amount) : '—') + (s.pay && x.METHOD[s.pay.method] ? ' <small>' + x.METHOD[s.pay.method] + '</small>' : '')) + fact('المدة', esc(U.durationLabel(s, slots))) + fact('البداية', year(s.start_date)) + fact('النهاية', year(s.end_date)) +
          (s.subscription_freezes || []).map(f => fact('تجميد', U.fmt(f.start_date) + ' إلى ' + U.fmt(f.end_date) + ' <small>اتضاف ' + sessionsText(f.sessions) + ' للآخر</small>')).join('') +
          (p.upcoming && p.upcoming !== s ? fact('التجديد الجاهز', U.fmt(p.upcoming.start_date) + ' إلى ' + U.fmt(p.upcoming.end_date) + (p.upcoming.pay ? ' <small>' + x.money(p.upcoming.pay.amount) + '</small>' : '')) : '') + '</dl>' +
          (past.length ? '<details><summary>الاشتراكات السابقة (' + past.length + ')' + chev + '</summary><dl>' + past.map(q => fact(U.fmt(q.start_date) + ' إلى ' + U.fmt(q.end_date) + ' ' + q.end_date.slice(0, 4), q.pay ? x.money(q.pay.amount) : '—')).join('') + '</dl></details>' : '') + '</article>';
      }).join('') || '<div class="pa-empty">' + I.card + '<b>لا يوجد لاعبون بعد</b></div>';
    }

    /* ---------- حسابي ---------- */
    function account() {
      const need = uniformNeed(), item = (tag, attrs, icon, label, extra = '') => '<li><' + tag + ' class="pa-row t-gold" ' + attrs + '><i>' + icon + '</i><span><b>' + label + '</b></span>' + extra + chev + '</' + tag + '></li>';
      const btn = 'button type="button"', phone = profile.phone || profile.username || '';
      const li = (attrs, icon, label, extra) => item(btn, attrs, icon, label, extra).replace('</' + btn + '>', '</button>');
      return '<div class="more-me"><span class="avatar">' + esc((profile.full_name || '؟').charAt(0)) + '</span><div><b>' + esc(profile.full_name || '') + '</b><span><bdi dir="ltr">' + esc(phone) + '</bdi>' + (profile.created_at ? ' · عضو من ' + U.fmt(profile.created_at.slice(0, 10)) + ' ' + profile.created_at.slice(0, 4) : '') + '</span></div></div>' +
        '<ul class="pa-list">' + (staffKids ? li('data-back-coach', I.coach, 'رجوع للوحة المدرب') : '') + li('data-pp-go="uniform"', I.jersey, 'الزي الرياضي', need ? '<em>' + need + '</em>' : '') + li('data-pp-go="alerts"', I.bell, 'التنبيهات والرسائل') + (viewing ? '' : li('data-ntf-open="settings"', I.phone, 'إعدادات تنبيهات الجوال')) + '</ul>' +
        '<ul class="pa-list">' + item('a', 'href="https://wa.me/' + esc(C.academyWhatsapp || '') + '" target="_blank" rel="noopener"', I.chat, 'كلّم الأكاديمية واتساب') + item('a', 'href="' + U.MAP_URL + '" target="_blank" rel="noopener"', I.pin, 'مكان التدريب') + '</ul>' +
        '<ul class="pa-list">' + (viewing ? '' : li('data-pa-pass', I.lock, 'تغيير كلمة المرور')) + (viewing || staffKids ? '' : li('data-pwa-install data-pwa-install-link', I.phone, 'ثبّت التطبيق على جوالك')) + '</ul>' +
        (viewing ? '<p class="pa-hint">تغيير كلمة المرور من صاحب الحساب بس. لو نسيها، أصدر له رابط استعادة من «أولياء الأمور».</p>'
          : '<ul class="pa-list"><li><button type="button" class="pa-row t-bad" data-logout><i>' + A.icons.logout + '</i><span><b>تسجيل الخروج</b></span></button></li></ul>');
    }

    return { bar, tabs, home, alerts, schedule, subscription, account, parentOf: PARENT_OF };
  };
})();
