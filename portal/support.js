(function () {
  'use strict';

  const pageSize = 20;
  const labels = {
    parent: 'ولي أمر', coach: 'مدرب', super_admin: 'مشرف عام', support: 'دعم فني',
    active: 'نشط', pending: 'قيد المراجعة', rejected: 'مرفوض', disabled: 'موقوف',
    approved: 'مقبول', archived: 'مؤرشف', offer: 'عرض', monthly: 'شهري',
    present: 'حاضر', absent: 'غائب', excused: 'بعذر', draft: 'مسودة', published: 'منشور',
    new_account: 'حساب جديد', new_child: 'إضافة لاعب', renewal: 'تجديد',
    overview: 'نظرة عامة', players: 'اللاعبون', subscriptions: 'الاشتراكات',
    finance: 'المالية', reports: 'التقارير',
    insert: 'إضافة', update: 'تحديث', delete: 'حذف',
    invite_create: 'إصدار دعوة', invite_replace: 'استبدال دعوة', invite_revoke: 'إلغاء دعوة',
    account_suspend: 'إيقاف حساب', account_restore: 'إعادة فتح حساب',
    account_sessions: 'إنهاء الجلسات', account_unlock: 'رفع القفل',
    account_recovery_requested: 'طلب استعادة كلمة المرور',
    salla: 'سلة', cash: 'نقدًا', card: 'بطاقة', available: 'متاح', claimed: 'مُستخدم', renewal: 'تجديد', new: 'جديد'
  };
  const dateFormat = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Riyadh'
  });
  const sections = ['overview', 'players', 'subscriptions', 'finance', 'reports'];
  const areas = {
    profiles: ['الحسابات', 'created_at', 'username', { full_name: 'الاسم', username: 'اسم المستخدم', role: 'الدور', status: 'الحالة', phone: 'الجوال', locked_until: 'مقفل إلى', failed_logins: 'محاولات فاشلة', last_login_at: 'آخر دخول', created_at: 'تاريخ الإنشاء', must_complete_profile: 'الملف غير مكتمل' }],
    activation_codes: ['رموز التفعيل', 'created_at', 'label', { label: 'صاحب الدعوة', role: 'الدور', state: 'الحالة', expires_at: 'تنتهي في', sections: 'الأقسام', used_at: 'تاريخ الاستخدام', used_by: 'الحساب المستخدم', revoked_at: 'تاريخ الإلغاء', created_at: 'تاريخ الإنشاء' }],
    salla_orders: ['الطلبات', 'created_at', 'order_no', { order_no: 'رقم الطلب', method: 'الطريقة', phone: 'جوال ولي الأمر', status: 'الحالة', kind: 'النوع', claimed_by: 'سجّل به', created_at: 'تاريخ الإضافة', claimed_at: 'تاريخ التسجيل', created_by: 'أضافه' }],
    registration_requests: ['طلبات التسجيل', 'created_at', 'salla_order_no', { salla_order_no: 'رقم الطلب', parent_id: 'ولي الأمر', payment_method: 'طريقة الدفع', status: 'الحالة', kind: 'النوع', created_at: 'تاريخ الطلب', reject_reason: 'سبب الرفض', reviewed_at: 'راجعه في', reviewed_by: 'راجعه', receipt_path: 'مسار الإيصال' }],
    request_players: ['لاعبو الطلبات', 'request_id,player_id', null, { request_id: 'معرّف الطلب', player_id: 'اللاعب' }],
    players: ['اللاعبون', 'created_at', 'full_name', { full_name: 'اسم اللاعب', member_no: 'رقم العضوية', group_id: 'المجموعة', status: 'الحالة', birth_date: 'الميلاد', parent_id: 'ولي الأمر', health_notes: 'ملاحظات صحية', archived_reason: 'سبب الأرشفة', archived_at: 'تاريخ الأرشفة', created_at: 'تاريخ الإنشاء', photo_path: 'مسار صورة اللاعب' }],
    groups: ['المجموعات', 'name', 'name', { name: 'المجموعة', age_category: 'الفئة العمرية', coach_id: 'المدرب', is_active: 'نشطة', color: 'اللون', created_at: 'تاريخ الإنشاء' }],
    group_slots: ['مواعيد المجموعات', 'group_id,weekday,start_time', null, { group_id: 'المجموعة', weekday: 'اليوم', start_time: 'من', end_time: 'إلى' }],
    subscriptions: ['الاشتراكات', 'start_date', null, { player_id: 'اللاعب', plan: 'الخطة', start_date: 'بداية', end_date: 'نهاية', created_at: 'تاريخ الإنشاء', created_by: 'أنشأه' }],
    payments: ['المالية', 'paid_at', 'salla_order_no', { salla_order_no: 'طلب سلة', amount: 'المبلغ', subscription_id: 'معرّف الاشتراك', paid_at: 'تاريخ الدفع', recorded_by: 'سجّله', receipt_path: 'مسار الإيصال' }],
    sessions: ['الحصص', 'date', null, { group_id: 'المجموعة', date: 'اليوم', start_time: 'من', end_time: 'إلى', is_cancelled: 'أُلغيت' }],
    attendance: ['الحضور', 'recorded_at', null, { player_id: 'اللاعب', status: 'الحالة', session_id: 'معرّف الحصة', recorded_at: 'وقت التسجيل', recorded_by: 'سجّله' }],
    player_evaluations: ['التقييمات', 'month', null, { player_id: 'اللاعب', kind: 'النوع', band: 'الفئة العمرية', month: 'الشهر', status: 'الحالة', published_at: 'وقت النشر', goal: 'هدف الشهر القادم', coach_note: 'ملاحظة لولي الأمر', notified_at: 'تاريخ الإرسال', coach_id: 'المدرب', updated_at: 'آخر تعديل', created_at: 'تاريخ الإنشاء' }],
    monthly_reports: ['التقارير الشهرية', 'month', null, { player_id: 'اللاعب', month: 'الشهر', status: 'الحالة', published_at: 'وقت النشر', ball: 'التحكم بالكرة', pass: 'التمرير', shot: 'التسديد', fitness: 'اللياقة', discipline: 'الانضباط', strength: 'نقاط القوة', to_improve: 'جوانب التحسين', next_goal: 'الهدف القادم', notified_at: 'تاريخ الإشعار', coach_id: 'المدرب', updated_at: 'آخر تعديل', created_at: 'تاريخ الإنشاء' }],
    announcements: ['الإعلانات', 'created_at', 'title', { title: 'العنوان', group_id: 'المجموعة', created_at: 'النشر', body: 'المحتوى', created_by: 'أنشأه' }],
    audit_log: ['سجل العمليات', 'id', 'action', { at: 'الوقت', action: 'العملية', entity: 'القسم', actor_id: 'المنفّذ', entity_id: 'معرّف السجل', details: 'التفاصيل' }],
    login_events: ['محاولات الدخول', 'at,id', 'username_tried', { at: 'الوقت', username_tried: 'اسم المستخدم', success: 'نجحت', user_id: 'الحساب' }],
    staff_permissions: ['صلاحيات المشرفين', 'user_id,section', null, { user_id: 'حساب المشرف', section: 'القسم' }],
    problems: ['المشاكل'],
    activity: ['آخر النشاطات'],
    apps: ['التطبيق والتنبيهات'],
    inbox: ['التنبيهات والرسائل'],
    pricing: ['الأكاديمية: المجموعات والمواعيد والأسعار'],
    registration: ['التسجيل'],
    uniforms: ['الزي الرياضي'],
    uniform_orders: ['طلبات الزي', 'created_at', 'order_no', { order_no: 'رقم الطلب', size: 'المقاس', status: 'الحالة', amount: 'المبلغ', player_id: 'اللاعب', parent_id: 'ولي الأمر', reject_reason: 'سبب الرفض', created_at: 'تاريخ الطلب', confirmed_at: 'تاريخ التأكيد', confirmed_by: 'أكّده', notified_at: 'إرسال التأكيد', delivered_at: 'تاريخ التسليم', delivered_by: 'سلّمه' }],
    parents: ['أولياء الأمور'],
    trials: ['طلبات الحصة المجانية'],
    more: ['المزيد'],
    staff: ['الطاقم'],
    settings: ['إعدادات المنصة', 'key', 'key', { key: 'الإعداد', value: 'القيمة', updated_at: 'آخر تعديل', updated_by: 'عدّله' }]
  };
  // القائمة الرئيسية: 7 أقسام حسب الشغل اليومي، والجداول الخام كلها جوه «السجلات المتقدمة»
  const mainNav = [
    ['overview', 'الرئيسية'], ['inbox', 'التنبيهات والرسائل'], ['registration', 'التسجيل'], ['trials', 'طلبات الحصة المجانية'], ['uniforms', 'الزي'], ['parents', 'أولياء الأمور'], ['staff', 'الطاقم'],
    ['problems', 'المشاكل'], ['apps', 'التطبيق والتنبيهات'], ['activity', 'آخر النشاطات'], ['pricing', 'الأكاديمية'], ['records', 'السجلات المتقدمة']
  ];
  // شكل التطبيق على الجوال: 4 أقسام في الشريط السفلي، والباقي جوه «المزيد»
  const svg = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  const icons = {
    overview: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M10 20v-6h4v6"/>'),
    registration: svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>'),
    parents: svg('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5M16 5a3.5 3.5 0 0 1 0 6.5M18 15c2 .7 3 2.5 3.3 5"/>'),
    uniforms: svg('<path d="M8 4L3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>'),
    more: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    trials: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
    staff: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c.5-2 2-3 4-3s3.5 1 4 3"/>'),
    problems: svg('<path d="M12 4L3 19h18z"/><path d="M12 10v4M12 16.5v.01"/>'),
    apps: svg('<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M9.5 11.5l2 2 3.5-4M11 18h2"/>'),
    activity: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    pricing: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
    records: svg('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3 3 7 3s7-1.3 7-3"/>'),
    install: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    logout: svg('<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11M17 8l4 4-4 4"/>'),
    chev: svg('<path d="M15 6l-6 6 6 6"/>').replace('<svg', '<svg class="chev"'),
    back: svg('<path d="M9 5l7 7-7 7"/>'),
    refresh: svg('<path d="M20 12a8 8 0 1 1-2.3-5.7L20 9M20 4v5h-5"/>')
  };
  const tabs = [['overview', 'الرئيسية'], ['registration', 'التسجيل'], ['parents', 'أولياء الأمور'], ['uniforms', 'الزي'], ['more', 'المزيد']];
  const moreNav = ['trials', 'apps', 'activity', 'problems', 'staff', 'pricing', 'records'];
  const views = new Set(['more', 'overview', 'registration', 'uniforms', 'parents', 'staff', 'problems', 'pricing', 'activity', 'apps', 'inbox', 'trials']);
  const navigation = [
    ['التسجيل والحسابات', ['salla_orders', 'registration_requests', 'request_players', 'uniform_orders', 'profiles', 'activation_codes', 'staff_permissions']],
    ['الأكاديمية', ['players', 'groups', 'group_slots', 'subscriptions', 'payments', 'sessions', 'attendance', 'player_evaluations', 'announcements']],
    ['السجلات والإعدادات', ['audit_log', 'login_events', 'settings']]
  ];
  const compositeKeys = new Set(['request_players', 'attendance', 'staff_permissions', 'settings']);
  const names = {
    parent_id: 'profiles', coach_id: 'profiles', user_id: 'profiles', actor_id: 'profiles',
    used_by: 'profiles', recorded_by: 'profiles', reviewed_by: 'profiles', created_by: 'profiles',
    updated_by: 'profiles', claimed_by: 'profiles', confirmed_by: 'profiles', delivered_by: 'profiles', group_id: 'groups', player_id: 'players'
  };
  function digits(value) {
    return String(value || '')
      .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0)
      .replace(/\D/g, '');
  }
  function phone(value) {
    const d = digits(value);
    if (/^009665\d{8}$/.test(d)) return '0' + d.slice(5);
    if (/^9665\d{8}$/.test(d)) return '0' + d.slice(3);
    if (/^5\d{8}$/.test(d)) return '0' + d;
    return d;
  }
  const signupUrl = 'https://azm.sorog.net/portal/#signup';
  // رسالة الترحيب من الدعم الفني بعد تسجيل رقم طلب سلة
  // المجموعات والمدربين علشان رسالة التسجيل تقول كل ابن في أنهي مجموعة ومع مين
  let meta = { groups: [], coaches: [] }, metaP = null;
  function loadMeta(sb) {
    if (!metaP) metaP = Promise.all([sb.from('groups').select('id, name, coach_id'), sb.from('profiles').select('id, full_name').eq('role', 'coach').eq('status', 'active')])
      .then(([g, c]) => { meta = { groups: g.data || [], coaches: c.data || [] }; }, () => { metaP = null; });
    return metaP;
  }
  // items: أبناء الطلب (فيهم group_id) أو عددهم بس
  function welcomeMessage(order, items = 1) {
    const kids = Array.isArray(items) ? items.length || 1 : items;
    const lines = Array.isArray(items) && window.AZM_COACH?.orderLines ? window.AZM_COACH.orderLines(items, meta.groups, meta.coaches) : null;
    if (window.AZM_COACH) return window.AZM_COACH.welcomeText(order, kids, lines);
    return 'السلام عليكم ورحمة الله،\nمعك أكاديمية عزم لكرة القدم.\nباقي خطوة وحدة: أنشئ حسابك من الرابط:\n' + signupUrl + '\nاكتب رقم الطلب: ' + order + '\nوسجّل برقم جوالك هذا.';
  }
  function welcomeLink(order, mobile, items = 1) {
    return 'https://wa.me/966' + mobile.slice(1) + '?text=' + encodeURIComponent(welcomeMessage(order, items));
  }
  const accountActions = {
    suspend: ['إيقاف الحساب', 'يتوقّف دخول صاحب الحساب إلى البوابة، وتُنهى جلساته الحالية.'],
    restore: ['إعادة فتح الحساب', 'يرجع الحساب لحالته قبل الإيقاف.'],
    sessions: ['إنهاء كل الجلسات', 'سيحتاج صاحب الحساب إلى تسجيل الدخول مرة أخرى.'],
    unlock: ['رفع قفل الحساب', 'تُصفّر محاولات الدخول المسجّلة في الملف ويُرفع القفل.'],
    recovery: ['إصدار رابط استعادة', 'تحقّق من هوية صاحب الحساب قبل تسليمه الرابط. الرابط يتيح له تعيين كلمة مرور جديدة.']
  };
  const errors = {
    support_required: 'الإجراء متاح لحساب الدعم الفني النشط فقط.',
    protected_account: 'إدارة هذا الحساب تحتاج مسؤول النظام.',
    invite_unavailable: 'الدعوة لم تعد متاحة لهذا الإجراء. حدّث القائمة.',
    invalid_invite: 'راجع اسم صاحب الدعوة ودوره والأقسام المحددة.',
    account_state_changed: 'حالة الحساب تغيّرت. حدّث القائمة.',
    prior_status_unknown: 'الحساب موقوف من قبل إضافة هذه اللوحة. يلزم مراجعة حالته قبل إعادة فتحه.',
    invalid_action: 'راجع الإجراء والسبب المدخل.',
    missing_identity: 'تعذّر العثور على حساب الدخول المرتبط بالملف.',
    recovery_failed: 'تعذّر إصدار رابط الاستعادة. حاول مرة أخرى.'
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }
  function format(value, key) {
    if (value === null || value === undefined || value === '') return '—';
    if (key === 'amount') return new Intl.NumberFormat('ar-SA-u-nu-latn', { style: 'currency', currency: 'SAR' }).format(value);
    if (key === 'weekday') return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][value] ?? value;
    if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
    if (Array.isArray(value)) return value.map(item => labels[item] || item).join('، ') || '—';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value)) return dateFormat.format(new Date(value));
    if (key === 'entity') return areas[value]?.[0] || value;
    return labels[value] || value;
  }
  function inviteState(row) {
    if (row.used_at) return ['مستخدمة', 'st-ok'];
    if (row.revoked_at) return ['ملغاة', 'st-bad'];
    return new Date(row.expires_at).getTime() <= Date.now() ? ['منتهية', 'st-off'] : ['صالحة', 'st-ok'];
  }
  function selectedFields(area) {
    const fields = Object.keys(areas[area][3]).filter(field => field !== 'state');
    const list = (compositeKeys.has(area) ? fields : ['id', ...fields]);
    if (area === 'salla_orders') list.push('order_items(id, position, months, group_id)');
    return list.join(',');
  }

  function open({ sb, profile, root, toast, ui, requests, newPlayers, viewAs, coach, area: startArea }) {
    // كل انتقال لقسم يضيف خطوة في سجل المتصفح، فزر الرجوع يرجّع للقسم اللي قبله
    const go = area => { window.AZM_NAV?.push({ kind: 'support', area }); return load(area); };
    if (profile.role !== 'support' || profile.status !== 'active') return Promise.resolve();
    loadMeta(sb);
    const current = { area: 'overview', search: '', profileField: 'full_name', page: 0, version: 0, rows: [], names: {}, total: 0, pending: false,
      q: '', filter: '', preset: '', shown: 40, view: null };
    const counts = {};
    const bell = cls => '<button type="button" class="' + cls + ' ntf-bell" data-area="inbox" aria-label="التنبيهات">' + (window.AZM_NOTIFY?.BELL || '') + '<ntf-count></ntf-count></button>';
    root.innerHTML = '<div class="support-shell"><header class="sup-appbar"><button type="button" data-area="more" data-sup-back hidden aria-label="رجوع">' + icons.back + '</button><h1></h1>' +
      bell('app-bell') + '<button type="button" data-support-refresh aria-label="تحديث">' + icons.refresh + '</button></header><header class="support-head"><div class="support-brand">' +
      '<img src="../assets/azm-logo.webp" alt=""><div><p>أكاديمية عزم</p><h1>لوحة الدعم الفني</h1></div></div>' +
      '<div class="support-identity"><span><b>' + escapeHtml(profile.full_name) + '</b><small dir="ltr">' + escapeHtml(profile.username) +
      '</small></span><button type="button" class="btn btn-gold btn-sm" data-ntf-open="center">إرسال تنبيه</button><button type="button" class="btn btn-ghost btn-sm ntf-bell" data-area="inbox">التنبيهات<ntf-count></ntf-count></button><button type="button" class="btn btn-ghost btn-sm" data-logout>خروج</button></div></header>' +
      '<div class="support-layout"><aside class="support-sidebar"><nav aria-label="أقسام الدعم الفني">' +
      mainNav.map(([area, label]) => '<button type="button" data-area="' + area + '" data-nav="' + area + '">' + label + (area === 'inbox' ? '<ntf-count></ntf-count>' : '') + '</button>').join('') +
      '</nav></aside><main class="support-main" id="support-content"></main></div>' +
      '<nav class="sup-tabs" aria-label="التنقل">' + tabs.map(([area, label]) => '<button type="button" data-area="' + area + '" data-tab="' + area + '"><span class="ic">' + icons[area] + '<em></em></span>' + label + '</button>').join('') + '</nav>' +
      '<dialog class="support-dialog" aria-labelledby="support-dialog-title"></dialog></div>';

    const shell = root.querySelector('.support-shell');
    const content = shell.querySelector('#support-content');
    const dialog = shell.querySelector('dialog');

    function heading(title, actions) {
      shell.dataset.view = current.area;
      shell.querySelector('.sup-appbar h1').textContent = (mainNav.find(([key]) => key === current.area) || [0, title])[1];
      content.innerHTML = '<header class="support-title"><h2>' + title + '</h2><div class="support-actions">' +
        (actions || '') + '<button type="button" class="btn btn-ghost btn-sm" data-support-refresh>تحديث</button>' +
        '</div></header><div class="support-body" aria-live="polite"></div>';
      return content.querySelector('.support-body');
    }

    // على الجوال يظهر هيكل القائمة مكان البيانات، وعلى الكمبيوتر النص زي ما هو
    function loading(body, text) { body.innerHTML = '<p class="sup-loading">' + text + '</p><div class="sup-skel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>'; }
    function setCount(area, n) {
      counts[area] = n;
      for (const [key, value] of [[area, n], ['more', (counts.problems || 0) + (counts.trials || 0)]]) {
        const em = shell.querySelector('.sup-tabs [data-tab="' + key + '"] em');
        if (em) em.textContent = value || '';
      }
      const row = content.querySelector('.more-list [data-area="' + area + '"] em');
      if (row) row.textContent = n || '';
    }
    // زر شفاف فوق الصف كله (للجوال بس) يفتح التفاصيل والإجراءات في لوحة سفلية
    function openBtn(name) { return '<button type="button" class="sup-open" data-sheet aria-label="' + escapeHtml('تفاصيل ' + (name || '')) + '">' + icons.chev + '</button>'; }
    function rowSheet(card) {
      const copy = card.cloneNode(true);
      copy.querySelectorAll('.sup-open, .sup-sub').forEach(n => n.remove());
      const title = { parents: 'ولي الأمر', registration: 'طلب التسجيل', uniforms: 'طلب الزي' }[current.area] || (card.querySelector('.avatar') ? 'حساب الطاقم' : 'رمز التفعيل');
      showDialog(title, '<div class="sup-sheet">' + copy.innerHTML + '</div>');
    }
    function moreView(body) {
      const item = area => '<button type="button" data-area="' + area + '">' + icons[area] + '<span>' + mainNav.find(([key]) => key === area)[1] + '</span><em>' + (counts[area] || '') + '</em>' + icons.chev + '</button>';
      body.innerHTML = '<div class="more-me"><span class="avatar">' + escapeHtml((profile.full_name || '؟').charAt(0)) + '</span><div><b>' + escapeHtml(profile.full_name) + '</b><span>الدعم الفني · <bdi dir="ltr">' + escapeHtml(profile.username) + '</bdi></span></div></div>' +
        '<div class="more-list"><button type="button" data-ntf-open="center">' + (window.AZM_NOTIFY?.SEND || '') + '<span>إرسال تنبيه</span>' + icons.chev + '</button><button type="button" data-ntf-open="settings">' + (window.AZM_NOTIFY?.BELL || '') + '<span>إعدادات تنبيهاتي</span>' + icons.chev + '</button></div>' +
        '<div class="more-list">' + moreNav.map(item).join('') + '</div>' +
        '<div class="more-list"><button type="button" data-pwa-install data-pwa-install-link>' + icons.install + '<span>تثبيت التطبيق على الجوال</span></button>' +
        '<button type="button" class="danger" data-logout>' + icons.logout + '<span>تسجيل الخروج</span></button></div>';
    }

    /* ---------- أدوات الأقسام الجديدة: بحث وفلاتر ثابتة فوق، والقائمة بتتحدّث في مكانها ---------- */
    function matches(needle, values) {
      if (!needle) return true;
      const n = String(needle).trim().toLowerCase(), d = digits(needle);
      return values.some(v => { const t = String(v || '').toLowerCase(); return t.includes(n) || (d && digits(v).includes(d)); });
    }
    function toolbar(placeholder, chips) {
      return '<div class="sup-toolbar"><input type="search" data-sup-q maxlength="80" placeholder="' + escapeHtml(placeholder) + '" value="' + escapeHtml(current.q) + '" aria-label="بحث">' +
        (chips ? '<div class="sup-chips" role="group" aria-label="تصفية">' + chips.map(([key, label, n]) =>
          '<button type="button" data-sup-filter="' + key + '" aria-pressed="' + (current.filter === key) + '">' + escapeHtml(label) +
          (n != null ? ' <em>' + n + '</em>' : '') + '</button>').join('') + '</div>' : '') + '</div><div class="sup-list"></div>';
    }
    // كل قسم بيسجّل دالة عرض القائمة، والبحث والفلاتر بيعيدوا رسم القائمة بس من غير تحميل
    function mount(body, html, render) {
      body.innerHTML = html;
      current.view = { render: () => { const list = body.querySelector('.sup-list'); if (list) list.innerHTML = render(); } };
      current.view.render();
    }
    function more(total) {
      return total > current.shown ? '<button type="button" class="btn btn-ghost btn-block sup-more" data-sup-more>عرض المزيد (' + (total - current.shown) + ')</button>' : '';
    }
    function badge(label, cls) { return '<span class="st ' + cls + '">' + escapeHtml(label) + '</span>'; }
    function button(label, attrs, cls) { return '<button type="button" class="btn ' + (cls || 'btn-ghost') + ' btn-sm" ' + attrs + '>' + escapeHtml(label) + '</button>'; }
    function waLinkBtn(mobile, text, label) { return mobile ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + escapeHtml(wa(mobile, text)) + '">' + escapeHtml(label || 'واتساب') + '</a>' : ''; }
    function dayOf(ts) { return ts ? format(ts) : '—'; }
    function isLocked(p) { return (p.locked_until && new Date(p.locked_until) > new Date()) || (p.failed_logins || 0) >= 3; }
    const accountState = { active: ['نشط', 'st-ok'], pending: ['قيد المراجعة', 'st-warn'], rejected: ['مرفوض', 'st-bad'], disabled: ['موقوف', 'st-off'], direct: ['بدون حساب', 'st-info'] };
    function issuesHtml(list, limit) {
      const levelName = { high: ['عاجل', 'st-bad'], mid: ['مهم', 'st-warn'], low: ['متابعة', 'st-info'] };
      const shown = limit ? list.slice(0, limit) : list;
      return '<div class="issue-list">' + shown.map((it, i) =>
        '<article class="issue issue-' + it.level + '"><div class="issue-head"><span class="st ' + levelName[it.level][1] + '">' + levelName[it.level][0] + '</span><h3>' + escapeHtml(it.title) + '</h3></div>' +
        '<p>' + escapeHtml(it.detail) + '</p>' + (it.actions.length ? '<div class="support-actions">' + it.actions.map((a, j) => a.href
          ? '<a class="btn ' + (a.wa ? 'btn-wa' : 'btn-ghost') + ' btn-sm" target="_blank" rel="noopener" href="' + escapeHtml(a.href) + '">' + escapeHtml(a.label) + '</a>'
          : '<button type="button" class="btn ' + (a.primary ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-fix="' + i + '-' + j + '">' + escapeHtml(a.label) + '</button>').join('') + '</div>' : '') + '</article>').join('') + '</div>';
    }

    /* ---------- الرئيسية: كل اللي محتاج إجراء النهارده ---------- */
    async function overview(body) {
      loading(body, 'نفحص المنصة…');
      const today = todayRiyadh();
      const head = (table) => sb.from(table).select('id', { count: 'exact', head: true });
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      const [counts, found, absent] = await Promise.all([
        Promise.all([
          head('registration_requests').eq('status', 'pending'),
          head('salla_orders').eq('status', 'available'),
          head('players').eq('status', 'active'),
          head('subscriptions').lte('start_date', today).gte('end_date', today),
          head('uniform_orders').eq('status', 'pending'),
          // أضافهم الكابتن في طلب ولسه اشتراكهم ما بدأش: بيتحسبوا من وقت الإضافة، مش من وقت تسجيل ولي الأمر
          sb.from('order_items').select('start_date, end_date, order:salla_orders!inner(kind), player:players(status)').is('subscription_id', null).eq('order.kind', 'new')
        ]),
        findProblems(),
        // غياب آخر 3 أيام: الدعم يطمّن على اللاعب برسالة جاهزة (الرسائل عند الدعم بس)
        sb.from('attendance').select('session_id, player_id, status, excuse, recorded_at, session:sessions(date, start_time, is_cancelled, group:groups(name)), player:players(full_name, parent:profiles!players_parent_id_fkey(full_name, username, phone))')
          .eq('status', 'absent').gte('recorded_at', since).order('recorded_at', { ascending: false }).limit(40),
        loadTrials().catch(e => console.error(e))
      ]);
      const n = i => counts[i].error ? '—' : counts[i].count ?? 0;
      if (counts[5].error) console.error(counts[5].error);
      const added = (counts[5].data || []).filter(i => i.start_date && i.end_date && i.player?.status !== 'archived');
      const plus = (i, extra) => counts[i].error || counts[5].error ? '—' : (counts[i].count ?? 0) + extra;
      const { list, failed, pending, locked } = found;
      current.issues = list;
      setProblemCount(list.length, pending);
      const stat = (go, label, value, tone) => '<button class="support-stat' + (tone ? ' tone-' + tone : '') + '" type="button" data-go="' + go + '"><span>' + label + '</span><b>' + value + '</b></button>';
      const urgent = list.filter(it => it.level === 'high').length;
      body.innerHTML = '<ntf-card></ntf-card><button type="button" class="ntf-cta" data-ntf-open="center">' + (window.AZM_NOTIFY?.SEND || '') + '<span><b>إرسال تنبيه</b><small>للمشتركين أو الطاقم، يوصل على جوالهم</small></span>' + icons.chev + '</button>' + (failed ? '<p class="form-error">تعذّر فحص جزء من البيانات. جرّب «تحديث».</p>' : '') +
        '<h3 class="sup-h">يحتاج إلى إجراء</h3><div class="support-stats sup-todo">' +
        stat('registration:pending', 'طلبات بانتظار التفعيل', n(0), n(0) ? 'warn' : '') +
        stat('registration:waiting', 'طلبات لم يسجّل بها وليّ الأمر', n(1), n(1) ? 'info' : '') +
        stat('trials', 'طلبات حصة مجانية بانتظار المراجعة', trialRes ? trialNew() : '—', trialRes && trialNew() ? 'warn' : '') +
        stat('uniforms:pending', 'طلبات زي بانتظار التأكيد', n(4), n(4) ? 'warn' : '') +
        stat('parents:locked', 'حسابات مقفولة', locked, locked ? 'bad' : '') +
        stat('problems', 'المشاكل' + (urgent ? ' (' + urgent + ' عاجل)' : ''), list.length, urgent ? 'bad' : '') + '</div>' +
        '<h3 class="sup-h">الأكاديمية</h3><div class="support-stats">' +
        stat('parents:active', 'اللاعبون النشطون', plus(2, added.length)) + stat('parents:active', 'الاشتراكات الجارية', plus(3, added.filter(i => i.start_date <= today && i.end_date >= today).length)) + '</div>' +
        '<div class="sup-section"><div class="sup-section-head"><h3 class="sup-h">أهم المشاكل</h3>' + (list.length > 5 ? button('كل المشاكل (' + list.length + ')', 'data-area="problems"') : '') + '</div>' +
        (list.length ? issuesHtml(list, 5) : '<p class="support-empty">لا توجد مشكلات حاليًا 👌</p>') + '</div>' +
        '<div class="sup-section" data-apps-home></div><div data-act-home></div>' + absencesHtml(absent) +
        '<div class="support-quick"><h3>إجراءات سريعة</h3><div class="support-actions">' +
        button('مراجعة طلبات التسجيل', 'data-support-requests', 'btn-gold') + button('إصدار رمز تفعيل', 'data-create-invite') + button('إرسال تنبيه', 'data-ntf-open="center"') +
        button('إضافة مشترك (لوحة المدرب)', 'data-open-coach="new"') + '</div></div>';
      acts.home(body.querySelector('[data-act-home]'));
      apps.home(body.querySelector('[data-apps-home]'));
    }

    function absencesHtml(res) {
      if (res.error) console.error(res.error);
      const list = (res.error ? [] : res.data || []).filter(a => a.session && !a.session.is_cancelled && a.player)
        .sort((a, b) => (b.session.date + b.session.start_time).localeCompare(a.session.date + a.session.start_time));
      const dl = d => ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(d + 'T00:00').getDay()] + ' ' + (+d.slice(8)) + '/' + (+d.slice(5, 7));
      return '<div class="sup-section"><div class="sup-section-head"><h3 class="sup-h">غياب آخر 3 أيام' + (list.length ? ' (' + list.length + ')' : '') + '</h3></div>' + (list.length ? '<div class="sup-absences">' + list.map(a => {
        const par = a.player.parent || {}, first = a.player.full_name.split(' ')[0], g = a.session.group ? a.session.group.name : '';
        const text = 'السلام عليكم ' + (par.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم. حبّينا نطمّن على ' + first + '، لاحظنا غيابه عن حصة ' + dl(a.session.date) + (g ? ' (مجموعة ' + g + ')' : '') + '. نتمنى يكون بخير 🌟\nلو فيه عذر تقدر تكتبه من حسابك: https://azm.sorog.net/portal/';
        return '<article class="sup-absence"><div><b>' + escapeHtml(a.player.full_name) + '</b><span>' + escapeHtml((g ? g + ' · ' : '') + dl(a.session.date)) + '</span>' +
          (a.excuse ? '<small>عذر ولي الأمر: «' + escapeHtml(a.excuse) + '»</small>' : '') + '</div>' +
          (a.excuse ? '<span class="st st-info">بعت عذر</span>' : waLinkBtn(mobileOf(par), text, 'اطمئن عليه') || '<span class="st st-off">لا يوجد جوال</span>') + '</article>';
      }).join('') + '</div>' : '<p class="support-empty">لا يوجد غياب في آخر 3 أيام 👌</p>') + '</div>';
    }

    /* ---------- التسجيل: الطلب من إضافته لحد تفعيل ولي الأمر ---------- */
    const stages = { waiting: ['بانتظار تسجيل وليّ الأمر', 'st-warn'], pending: ['بانتظار التفعيل', 'st-info'], done: ['مفعّل', 'st-ok'], rejected: ['مرفوض', 'st-bad'] };
    function stageOf(o) {
      if (o.status === 'available') return 'waiting';
      const s = o.request?.status;
      return s === 'pending' ? 'pending' : s === 'rejected' ? 'rejected' : 'done';
    }
    async function registration(body) {
      loading(body, 'جاري التحميل…');
      await loadMeta(sb);
      const res = await sb.from('salla_orders').select('id, order_no, method, kind, phone, status, created_at, request_id, order_items(id, player_id, amount, position, months, group_id), ' +
        'request:registration_requests(id, status, reject_reason, parent_id, created_at, parent:profiles!registration_requests_parent_id_fkey(id, full_name, username, phone))')
        .eq('kind', 'new').order('created_at', { ascending: false });
      if (res.error) throw res.error;
      const ids = [...new Set(res.data.flatMap(o => (o.order_items || []).map(i => i.player_id)).filter(Boolean))];
      const kids = ids.length ? await sb.from('players').select('id, full_name').in('id', ids) : { data: [] };
      const kidName = new Map((kids.data || []).map(k => [k.id, k.full_name]));
      const orders = res.data.map(o => Object.assign(o, { stage: stageOf(o), kids: (o.order_items || []).map(i => kidName.get(i.player_id)).filter(Boolean) }));
      current.orders = orders;
      const count = key => orders.filter(o => o.stage === key).length;
      if (!current.filter) current.filter = current.preset || (count('pending') ? 'pending' : 'all');
      const chips = [['all', 'الكل', orders.length], ...Object.entries(stages).map(([k, [l]]) => [k, l, count(k)])];
      mount(body, '<p class="support-note sup-intro">يضيف المدرب الطلب بالمدة والمبلغ، ثم يسجّل به وليّ الأمر، ويفعّل الدعم الفني الحساب.</p>' +
        toolbar('رقم الطلب أو الجوال أو اسم ولي الأمر أو الابن', chips), () => {
        const list = orders.filter(o => (current.filter === 'all' || o.stage === current.filter) &&
          matches(current.q, [o.order_no, o.phone, o.request?.parent?.full_name, ...o.kids]));
        if (!list.length) return '<p class="support-empty">لا توجد طلبات مطابقة للبحث.</p>';
        return '<div class="sup-cards">' + list.slice(0, current.shown).map(o => {
          const [label, cls] = stages[o.stage], its = o.order_items || [], par = o.request?.parent;
          const total = its.reduce((s, i) => s + (Number(i.amount) || 0), 0);
          const mobile = phone(o.phone || '');
          let actions = '';
          if (o.stage === 'waiting') actions = (/^05\d{8}$/.test(mobile) ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + escapeHtml(welcomeLink(o.order_no, mobile, its.length ? its : 1)) + '">رسالة التسجيل</a>' : '') + button('حذف الطلب', 'data-order-delete="' + o.id + '"', 'btn-danger');
          if (o.stage === 'pending') actions = button('مراجعة وتفعيل', 'data-support-requests', 'btn-gold');
          if (par && viewAs) actions += button('فتح لوحة ولي الأمر', 'data-view-as="' + par.id + '"');
          return '<article class="sup-card"><div class="sup-card-head"><b class="sup-order" dir="ltr">' + escapeHtml(o.order_no) + '</b>' + badge(labels[o.method] || '', 'st-off') + badge(label, cls) + '</div>' + openBtn(o.order_no) +
            '<p class="sup-meta lead">' + (par ? '<b>' + escapeHtml(par.full_name || '') + '</b> · ' : '') + '<bdi dir="ltr">' + escapeHtml(o.phone || '—') + '</bdi> · ' +
            its.length + (its.length === 1 ? ' ابن' : ' أبناء') + (total ? ' · ' + format(total, 'amount') : '') + ' · ' + dayOf(o.created_at) + '</p>' +
            (o.kids.length ? '<p class="sup-meta">الأبناء: ' + escapeHtml(o.kids.join('، ')) + '</p>' : '') +
            (o.stage === 'rejected' && o.request?.reject_reason ? '<p class="sup-meta bad">سبب الرفض: ' + escapeHtml(o.request.reject_reason) + '</p>' : '') +
            (actions ? '<div class="support-actions">' + actions + '</div>' : '') + '</article>';
        }).join('') + '</div>' + more(list.length);
      });
    }

    /* ---------- الزي الرياضي: تأكيد طلبات أولياء الأمور، ورسالة التأكيد، ومالية الزي ---------- */
    const uniStages = { pending: ['بانتظار التأكيد', 'st-warn'], confirmed: ['مؤكَّد · بانتظار التسليم', 'st-info'], delivered: ['سُلِّم', 'st-ok'], rejected: ['مرفوض', 'st-bad'] };
    const uniSizes = ['XXXS', 'XXS', 'XS', 'S', 'M'];
    const uniReasons = ['رقم الطلب غير صحيح', 'الطلب غير مدفوع في سلة', 'الطلب ملغي في سلة', 'المقاس مختلف عن طلب سلة', 'الطلب ليس لزي الأكاديمية'];
    function uniKids(u) {
      // كل أبناء نفس ولي الأمر في نفس الطلب، علشان الرسالة تكون وحدة
      // والبيع المباشر (بدون رقم طلب): أبناء نفس ولي الأمر اللي اتسجّلوا في نفس اليوم
      return (current.uniforms || []).filter(x => x.parent_id === u.parent_id && x.status === u.status && (u.source === 'academy'
        ? x.source === 'academy' && (x.confirmed_at || '').slice(0, 10) === (u.confirmed_at || '').slice(0, 10) : x.order_no === u.order_no));
    }
    function uniConfirmText(u) {
      const kids = uniKids(u), first = n => String(n || '').split(' ')[0];
      return 'السلام عليكم ورحمة الله،\nمعك الدعم الفني لأكاديمية عزم لكرة القدم 🌟\n\n' +
        (u.order_no ? 'تم تأكيد شراء الزي الرياضي ✅\nرقم الطلب: ' + u.order_no + '\n' : 'تم تسجيل شراء الزي الرياضي من الأكاديمية ✅\n') +
        kids.map(k => (kids.length > 1 ? '• ' + (k.player?.full_name || '') + ': ' : 'اللاعب: ' + (k.player?.full_name || '') + '\nالمقاس: ') + k.size).join('\n') +
        '\n\nالزي شامل الشراريب والشنطة، ' + (u.status === 'delivered' ? 'واستلمه ' + kids.map(k => first(k.player?.full_name)).join(' و') + ' ✓' : 'ويستلمه ' + kids.map(k => first(k.player?.full_name)).join(' و') + ' من المدرب في الملعب.') + '\nنشوفكم في التدريب ⚽';
    }
    function uniRejectText(u) {
      return 'السلام عليكم ورحمة الله،\nمعك الدعم الفني لأكاديمية عزم لكرة القدم.\n\nما قدرنا نأكد طلب الزي رقم ' + u.order_no + ' لـ' + (u.player?.full_name || '') + ' للسبب التالي:\n' + (u.reject_reason || '') +
        '\n\nتقدر تعدّل رقم الطلب أو المقاس من حسابك: azm.sorog.net/portal (قسم «الزي الرياضي»).';
    }
    async function uniforms(body) {
      loading(body, 'جاري التحميل…');
      const res = await sb.from('uniform_orders').select('id, parent_id, player_id, order_no, size, status, amount, reject_reason, created_at, confirmed_at, notified_at, delivered_at, source, pay_method, note, ' +
        'player:players(full_name, group_id), parent:profiles!uniform_orders_parent_id_fkey(id, full_name, username, phone)').order('created_at', { ascending: false });
      if (res.error) throw res.error;
      const rows = res.data;
      current.uniforms = rows;
      uniCount();
      const count = k => rows.filter(u => u.status === k).length;
      if (!current.filter) current.filter = current.preset || (count('pending') ? 'pending' : 'all');
      const sold = rows.filter(u => u.status === 'confirmed' || u.status === 'delivered');
      const revenue = sold.reduce((t, u) => t + Number(u.amount || 0), 0);
      const month = todayRiyadh().slice(0, 7), monthRev = sold.filter(u => (u.confirmed_at || u.created_at).slice(0, 7) === month).reduce((t, u) => t + Number(u.amount || 0), 0);
      const sizes = uniSizes.map(sz => [sz, sold.filter(u => u.size === sz).length]);
      const notSent = rows.filter(u => u.status === 'confirmed' && !u.notified_at).length;
      const chips = [['all', 'الكل', rows.length], ...Object.entries(uniStages).map(([k, [l]]) => [k, l, count(k)])];
      mount(body, '<p class="support-note sup-intro">يشتري وليّ الأمر الزي من سلة ويكتب رقم الطلب والمقاس من حسابه. تحقّق من الطلب في سلة، وبعد التأكيد أرسل إليه الرسالة الجاهزة. ويظهر الطلب المؤكَّد لدى المدرب ليسلّمه في الملعب.</p>' +
        '<div class="support-stats uni-stats"><div class="support-stat static"><span>قطع مؤكدة</span><b>' + sold.length + '</b></div><div class="support-stat static"><span>إيراد الزي</span><b>' + format(revenue, 'amount') + '</b></div>' +
        '<div class="support-stat static"><span>إيراد الشهر</span><b>' + format(monthRev, 'amount') + '</b></div><div class="support-stat static' + (notSent ? ' tone-warn' : '') + '"><span>تأكيد لم يُرسل</span><b>' + notSent + '</b></div></div>' +
        '<div class="uni-sizes" aria-label="المقاسات المؤكدة">' + sizes.map(([sz, n]) => '<span><b dir="ltr">' + sz + '</b><em>' + n + '</em></span>').join('') + '</div>' +
        toolbar('رقم الطلب أو الجوال أو اسم ولي الأمر أو الابن', chips), () => {
        const list = rows.filter(u => (current.filter === 'all' || u.status === current.filter) &&
          matches(current.q, [u.order_no, u.parent?.full_name, u.parent?.phone, u.parent?.username, u.player?.full_name, u.size]));
        if (!list.length) return '<p class="support-empty">لا توجد طلبات زي هنا.</p>';
        return '<div class="sup-cards">' + list.slice(0, current.shown).map(u => {
          const [label, cls] = uniStages[u.status] || ['—', 'st-off'], par = u.parent || {}, mobile = mobileOf(par);
          let actions = '';
          if (u.status === 'pending') actions = button('تأكيد الطلب', 'data-uni-confirm="' + u.id + '"', 'btn-gold') + button('رفض', 'data-uni-reject="' + u.id + '"', 'btn-danger');
          if (u.status === 'confirmed' || u.status === 'delivered') actions = (mobile ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" data-uni-sent="' + u.id + '" href="' + escapeHtml(wa(mobile, uniConfirmText(u))) + '">' + (u.notified_at ? 'إعادة إرسال التأكيد' : 'إرسال التأكيد واتساب') + '</a>' : '') +
            (u.status === 'confirmed' && u.source !== 'academy' ? button('رجوع للمراجعة', 'data-uni-reopen="' + u.id + '"') : '');
          if (u.status === 'rejected') actions = (mobile ? waLinkBtn(mobile, uniRejectText(u), 'إرسال سبب الرفض') : '') + button('تأكيد', 'data-uni-confirm="' + u.id + '"', 'btn-gold');
          if (viewAs && par.id) actions += button('لوحة ولي الأمر', 'data-view-as="' + par.id + '"');
          return '<article class="sup-card uni-card"><div class="sup-card-head"><b class="sup-order"' + (u.order_no ? ' dir="ltr"' : '') + '>' + escapeHtml(u.order_no || 'بيع مباشر') + '</b><span class="uni-size" dir="ltr">' + escapeHtml(u.size) + '</span>' + badge(label, cls) + '</div>' + openBtn(u.player?.full_name) +
            '<p class="sup-meta lead"><b>' + escapeHtml(u.player?.full_name || '—') + '</b> · ولي الأمر ' + escapeHtml(par.full_name || '—') + ' · <bdi dir="ltr">' + escapeHtml(par.phone || par.username || '—') + '</bdi></p>' +
            (u.source === 'academy' ? '<p class="sup-meta">سجّله الكابتن من الأكاديمية' + (u.pay_method ? ' · ' + ({ cash: 'نقدًا', card: 'شبكة', transfer: 'تحويل بنكي', salla: 'سلة' }[u.pay_method] || '') : '') + (u.note ? ' · ' + escapeHtml(u.note) : '') + '</p>' : '') +
            '<p class="sup-meta">طلب ' + dayOf(u.created_at) + ' · ' + format(u.amount, 'amount') + (u.confirmed_at ? ' · تأكّد في ' + dayOf(u.confirmed_at) : '') + (u.delivered_at ? ' · سُلِّم في ' + dayOf(u.delivered_at) : '') + '</p>' +
            (u.status === 'confirmed' || u.status === 'delivered' ? '<p class="sup-meta ' + (u.notified_at ? 'ok' : 'bad') + '">' + (u.notified_at ? '✓ أُرسلت رسالة التأكيد ' + dayOf(u.notified_at) : '✗ لم تُرسل رسالة التأكيد بعد') + '</p>' : '') +
            (u.status === 'rejected' && u.reject_reason ? '<p class="sup-meta bad">سبب الرفض: ' + escapeHtml(u.reject_reason) + '</p>' : '') +
            (actions ? '<div class="support-actions">' + actions + '</div>' : '') + '</article>';
        }).join('') + '</div>' + more(list.length);
      });
    }
    function uniFind(id) { return (current.uniforms || []).find(u => u.id === id); }
    function uniConfirmDialog(u) {
      const others = uniKids(Object.assign({}, u, { status: u.status })).filter(x => x.id !== u.id);
      showDialog('تأكيد طلب الزي', '<form class="support-form" data-command="uni_confirm" data-target="' + u.id + '">' +
        '<dl class="support-details"><div><dt>رقم الطلب</dt><dd dir="ltr">' + escapeHtml(u.order_no) + '</dd></div><div><dt>اللاعب</dt><dd>' + escapeHtml(u.player?.full_name || '') + '</dd></div>' +
        '<div><dt>المقاس</dt><dd dir="ltr">' + escapeHtml(u.size) + '</dd></div><div><dt>ولي الأمر</dt><dd>' + escapeHtml(u.parent?.full_name || '') + ' · <bdi dir="ltr">' + escapeHtml(u.parent?.phone || u.parent?.username || '') + '</bdi></dd></div></dl>' +
        (others.length ? '<label class="uni-also"><input type="checkbox" name="all" checked> أكّد أيضًا ' + escapeHtml(others.map(x => x.player?.full_name + ' (' + x.size + ')').join('، ')) + ' بالطلب نفسه</label>' : '') +
        '<p class="support-note">افتح الطلب في لوحة سلة وتحقّق من أنه مدفوع وأنه لزي الأكاديمية وبالمقاس نفسه.</p><p role="alert" class="form-error"></p><button class="btn btn-gold">تأكيد الطلب</button></form>');
    }
    function uniRejectDialog(u) {
      showDialog('رفض طلب الزي', '<form class="support-form" data-command="uni_reject" data-target="' + u.id + '"><p>طلب <b dir="ltr">' + escapeHtml(u.order_no) + '</b> · ' + escapeHtml(u.player?.full_name || '') + '</p>' +
        '<div class="sup-chips">' + uniReasons.map(r => '<button type="button" data-uni-reason="' + escapeHtml(r) + '">' + escapeHtml(r) + '</button>').join('') + '</div>' +
        '<label for="uni-reason">السبب (يظهر لولي الأمر)</label><textarea id="uni-reason" name="reason" required minlength="3" maxlength="240"></textarea>' +
        '<p role="alert" class="form-error"></p><button class="btn btn-danger">رفض الطلب</button></form>');
    }
    function uniSendDialog(u, text, mobile, title) {
      showDialog(title, '<div class="support-form"><p>أرسل إلى وليّ الأمر الرسالة الجاهزة:</p><div class="wa-preview">' + escapeHtml(text) + '</div>' +
        (mobile ? '<a class="btn btn-wa" target="_blank" rel="noopener" data-uni-sent="' + (title.includes('تأكيد') ? u.id : '') + '" href="' + escapeHtml(wa(mobile, text)) + '">إرسال عبر واتساب</a>' : '<p class="form-error">لا يوجد جوال صحيح لوليّ الأمر.</p>') +
        '<button type="button" class="btn btn-ghost" data-dialog-close>تم</button></div>');
    }

    /* ---------- أولياء الأمور: كل ولي أمر وأبناؤه واشتراكاتهم في كارت واحد ---------- */
    function kidState(k) {
      const today = todayRiyadh(), subs = (k.subscriptions || []).slice().sort((a, b) => a.end_date.localeCompare(b.end_date));
      if (k.status === 'pending') return ['بانتظار المدرب', 'st-warn'];
      if (k.status === 'archived') return ['مؤرشف', 'st-off'];
      const cur = subs.find(s => s.start_date <= today && s.end_date >= today), next = subs.find(s => s.start_date > today), last = subs[subs.length - 1];
      if (cur) { const left = Math.round((new Date(cur.end_date) - new Date(today)) / DAY); return [left <= 7 ? 'باقي ' + left + ' يوم' : 'نشط', left <= 7 ? 'st-warn' : 'st-ok']; }
      if (next) return ['يبدأ ' + next.start_date.slice(5).split('-').reverse().join('/'), 'st-info'];
      return last ? ['منتهي', 'st-bad'] : ['بدون اشتراك', 'st-off'];
    }
    async function parents(body) {
      loading(body, 'جاري التحميل…');
      const [res, groups, direct] = await Promise.all([
        sb.from('profiles').select('id, full_name, username, phone, role, status, locked_until, failed_logins, last_login_at, created_at, must_complete_profile, ' +
          'players!players_parent_id_fkey(id, full_name, status, group_id, subscriptions(start_date, end_date))').eq('role', 'parent').order('created_at', { ascending: false }).limit(2000),
        sb.from('groups').select('id, name'),
        // اللاعبون اللي أضافهم الكابتن مباشرة (بدون حساب ولي أمر): نجمعهم حسب جوال ولي الأمر في كارت واحد
        sb.from('players').select('id, full_name, status, group_id, guardian_name, guardian_phone, created_at, parent:profiles!players_parent_id_fkey(role), subscriptions(start_date, end_date)').not('guardian_phone', 'is', null).order('created_at', { ascending: false })
      ]);
      if (res.error) throw res.error;
      const groupName = new Map((groups.data || []).map(g => [g.id, g.name]));
      const guardians = new Map();
      for (const k of direct.data || []) {
        // ابن الكابتن المربوط بحسابه يفضل ظاهر هنا، وحسابات أولياء الأمور لها كروتها
        if (k.parent && k.parent.role === 'parent') continue;
        const key = k.guardian_phone || k.id;
        if (!guardians.has(key)) guardians.set(key, { id: 'direct:' + key, direct: true, full_name: k.guardian_name, username: k.guardian_phone || '', phone: k.guardian_phone,
          status: 'direct', created_at: k.created_at, players: [] });
        guardians.get(key).players.push(k);
      }
      const rows = res.data.concat([...guardians.values()]);
      current.rows = rows;
      const test = { all: () => true, active: p => p.status === 'active', direct: p => p.direct, pending: p => p.status === 'pending', rejected: p => p.status === 'rejected', disabled: p => p.status === 'disabled', locked: isLocked };
      if (!current.filter) current.filter = current.preset && test[current.preset] ? current.preset : 'all';
      const chips = [['all', 'الكل'], ['active', 'نشط'], ['pending', 'قيد المراجعة'], ['rejected', 'مرفوض'], ['disabled', 'موقوف'], ['locked', 'مقفول'], ['direct', 'أضافهم الكابتن']]
        .map(([k, l]) => [k, l, rows.filter(test[k]).length]);
      mount(body, toolbar('اسم ولي الأمر أو الجوال أو اسم الابن', chips), () => {
        const list = rows.filter(p => test[current.filter](p) && matches(current.q, [p.full_name, p.username, p.phone, ...(p.players || []).map(k => k.full_name)]));
        if (!list.length) return '<p class="support-empty">لا يوجد أولياء أمور مطابقون للبحث.</p>';
        return '<div class="sup-cards">' + list.slice(0, current.shown).map(p => {
          const [label, cls] = accountState[p.status] || ['—', 'st-off'], mobile = mobileOf(p), kids = p.players || [];
          return '<article class="sup-card"><div class="sup-card-head"><span class="avatar">' + escapeHtml((p.full_name || '؟').charAt(0)) + '</span>' +
            '<div class="sup-who"><b>' + escapeHtml(p.full_name || '—') + '</b><bdi dir="ltr">' + escapeHtml(p.username) + '</bdi>' +
            '<span class="sup-sub">' + (kids.length ? 'الأبناء: ' + escapeHtml(kids.map(k => k.full_name.split(' ')[0]).join('، ')) : 'لم يُضف أبناء بعد') + '</span></div>' + badge(label, cls) +
            (isLocked(p) ? badge('مقفول', 'st-bad') : '') + '</div>' + openBtn(p.full_name) +
            (kids.length ? '<ul class="sup-kids">' + kids.map(k => { const [kl, kc] = kidState(k);
              return '<li><b>' + escapeHtml(k.full_name) + '</b><span>' + escapeHtml(groupName.get(k.group_id) || 'بدون مجموعة') + '</span>' + badge(kl, kc) + '</li>'; }).join('') + '</ul>'
              : '<p class="sup-meta">لم يُضف أبناء بعد.</p>') +
            (p.direct ? '<p class="sup-meta">أضافه الكابتن مباشرة من «إدارة اللاعبين» بدون حساب وليّ أمر · ' + dayOf(p.created_at) + '</p>' +
              '<div class="support-actions">' + waLinkBtn(mobile, 'أهلًا ' + (p.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم.') + '</div></article>' :
            '<p class="sup-meta">' + (p.last_login_at ? 'آخر دخول: ' + dayOf(p.last_login_at) + ' · ' : '') + 'الحساب من ' + dayOf(p.created_at) + '</p>' +
            '<div class="support-actions">' + (viewAs ? button('فتح لوحته', 'data-view-as="' + p.id + '"', 'btn-gold') : '') +
            waLinkBtn(mobile, 'أهلًا ' + (p.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم.') + button('إجراءات الحساب', 'data-profile="' + p.id + '"') + '</div></article>');
        }).join('') + '</div>' + more(list.length);
      });
    }

    /* ---------- الطاقم: المدربين والمشرفين والدعم، ورموز التفعيل ---------- */
    async function staffView(body) {
      loading(body, 'جاري التحميل…');
      const [people, codes, perms, groups] = await Promise.all([
        sb.from('profiles').select('id, full_name, username, phone, role, status, locked_until, failed_logins, last_login_at, created_at').in('role', ['coach', 'super_admin', 'support']).order('full_name'),
        sb.from('activation_codes').select(selectedFields('activation_codes')).is('used_at', null).is('revoked_at', null).order('created_at', { ascending: false }),
        sb.from('staff_permissions').select('user_id, section'),
        sb.from('groups').select('id, name, coach_id').eq('is_active', true)
      ]);
      if (people.error) throw people.error;
      const rows = people.data;
      current.rows = rows;
      current.codes = codes.data || [];
      const roles = [['coach', 'المدربون'], ['super_admin', 'المشرفون'], ['support', 'الدعم الفني']];
      if (!current.filter) current.filter = 'all';
      const chips = [['all', 'الكل', rows.length], ...roles.map(([k, l]) => [k, l, rows.filter(p => p.role === k).length]), ['codes', 'رموز التفعيل', current.codes.length]];
      mount(body, toolbar('الاسم أو اسم المستخدم', chips), () => {
        const codeList = current.codes.filter(c => matches(current.q, [c.label]));
        // صفوف بعرض الصفحة: الاسم، التفاصيل، الحالة، الأزرار في سطر واحد بدل كروت متفرقة
        const row = (who, info, tags, actions) => '<div class="sup-row">' + who + (actions ? openBtn('وإجراءات') : '') + '<div class="sup-info">' + info + '</div><div class="sup-tags">' + tags + '</div><div class="support-actions">' + actions + '</div></div>';
        const codesHtml = '<section class="sup-section"><div class="sup-section-head"><h3 class="sup-h">رموز تفعيل لم تُستخدم <span class="muted">(' + codeList.length + ')</span></h3>' + button('+ إصدار رمز تفعيل', 'data-create-invite', 'btn-gold') + '</div>' +
          (codeList.length ? '<div class="sup-rows">' + codeList.map(c => { const [l, cls] = inviteState(c);
            return row('<div class="sup-who"><b>' + escapeHtml(c.label) + '</b><span>' + escapeHtml(labels[c.role] || c.role) + '</span></div>',
              'ينتهي ' + dayOf(c.expires_at) + (c.sections && c.sections.length ? '<br>الأقسام: ' + escapeHtml(format(c.sections)) : ''), badge(l, cls),
              c.role !== 'support' ? button('استبدال الرمز', 'data-code="' + c.id + ':replace"') + button('إلغاء', 'data-code="' + c.id + ':revoke"', 'btn-danger') : '');
          }).join('') + '</div>' : '<p class="support-empty">لا توجد رموز مفتوحة.</p>') + '</section>';
        if (current.filter === 'codes') return codesHtml;
        const shownRoles = roles.filter(([k]) => current.filter === 'all' || current.filter === k);
        return shownRoles.map(([key, title]) => {
          const list = rows.filter(p => p.role === key && matches(current.q, [p.full_name, p.username, p.phone]));
          if (!list.length) return '';
          return '<section class="sup-section"><h3 class="sup-h">' + title + ' <span class="muted">(' + list.length + ')</span></h3><div class="sup-rows">' + list.map(p => {
            const [label, cls] = accountState[p.status] || ['—', 'st-off'];
            const coached = (groups.data || []).filter(g => g.coach_id === p.id).map(g => g.name).join('، ');
            const info = key === 'coach' ? 'المجموعات: ' + escapeHtml(coached || 'لا يوجد')
              : key === 'super_admin' ? 'الأقسام: ' + escapeHtml((perms.data || []).filter(x => x.user_id === p.id).map(x => labels[x.section] || x.section).join('، ') || 'لا يوجد')
              : p.id === profile.id ? 'حسابك' : '';
            return row('<span class="avatar">' + escapeHtml((p.full_name || '؟').charAt(0)) + '</span><div class="sup-who"><b>' + escapeHtml(p.full_name || '—') + '</b><bdi dir="ltr">' + escapeHtml(p.username) + '</bdi></div>',
              info + (p.last_login_at ? '<br>آخر دخول: ' + dayOf(p.last_login_at) : ''), badge(label, cls) + (isLocked(p) ? badge('مقفول', 'st-bad') : ''),
              p.role === 'support' ? '' : (viewAs ? button('فتح لوحته', 'data-view-as="' + p.id + '"', 'btn-gold') : '') + button('إجراءات الحساب', 'data-profile="' + p.id + '"'));
          }).join('') + '</div></section>';
        }).join('') + (current.filter === 'all' ? codesHtml : '') || '<p class="support-empty">لا توجد نتائج.</p>';
      });
    }
    const acts = window.AZM_SUPPORT_ACTIVITY.create({ sb, profile, current, showDialog, chev: icons.chev, viewAs });
    const apps = window.AZM_SUPPORT_APPS.create({ sb, profile, current, showDialog, toast, chev: icons.chev, waLink: wa, mobileOf });
    /* ---------- «طلبات الحصة المجانية»: نفس قائمة الكابتن المسؤول ---------- */
    let trialRes = null, trialGroups = [];
    const trialNew = () => (trialRes?.rows || []).filter(r => r.status === 'new').length;
    async function loadTrials() {
      const { data, error } = await sb.rpc('trial_list');
      if (error) { trialRes = null; throw error; }
      trialRes = data;
      const n = trialNew(), b = shell.querySelector('.support-sidebar [data-area="trials"]');
      setCount('trials', n);
      if (b) b.innerHTML = 'طلبات الحصة المجانية' + (n ? ' <em class="support-count">' + n + '</em>' : '');
    }
    const trialUi = window.AZM_TRIALS.create({
      sb, ui, heading: false, sender: () => 'الدعم الفني', groups: () => trialGroups,
      groupLabel: id => 'مجموعة ' + (trialGroups.find(g => g.id === id) || {}).name,
      data: () => trialRes, reload: () => trials(content.querySelector('.support-body')), changed: () => paintTrials()
    });
    function paintTrials() { if (current.area === 'trials') content.querySelector('.support-body').innerHTML = trialUi.view(); }
    async function trials(body) {
      if (!body.firstChild) loading(body, 'جاري التحميل…');
      const [, groups] = await Promise.all([loadTrials(), sb.from('groups').select('id, name').eq('is_active', true)]);
      trialGroups = groups.data || [];
      paintTrials();
    }

    const viewFns = { trials, inbox: body => { body.innerHTML = window.AZM_NOTIFY ? window.AZM_NOTIFY.page() : ''; }, overview, registration, uniforms, parents, staff: staffView, more: moreView, activity: body => { loading(body, 'جاري التحميل…'); return acts.view(body); }, apps: body => { loading(body, 'جاري التحميل…'); return apps.view(body); } };

    async function linkedNames(rows) {
      const lookup = {};
      for (const row of rows) {
        for (const [key, relation] of Object.entries(names)) {
          if (row[key]) (lookup[relation] ||= new Set()).add(row[key]);
        }
      }
      const result = await Promise.all(Object.entries(lookup).map(async ([table, ids]) => {
        const name = table === 'groups' ? 'name' : 'full_name';
        const { data } = await sb.from(table).select('id,' + name).in('id', [...ids]);
        return (data || []).map(row => [row.id, row[name]]);
      }));
      return Object.fromEntries(result.flat());
    }

    function cell(row, key) {
      if (key === 'state') {
        const [label, color] = inviteState(row);
        return '<span class="st ' + color + '">' + label + '</span>';
      }
      if (current.area === 'salla_orders' && key === 'phone') {
        if (!row.phone) return '—';
        return '<span class="salla-phone"><bdi dir="ltr">' + escapeHtml(row.phone) + '</bdi>' + (row.status === 'available'
          ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + escapeHtml(welcomeLink(row.order_no, row.phone, (row.order_items || []).length ? row.order_items : 1)) + '">رسالة التسجيل</a>' : '') + '</span>';
      }
      if (current.area === 'salla_orders' && key === 'method') {
        const n = (row.order_items || []).length;
        return '<bdi>' + escapeHtml(labels[row.method] || '') + (n ? ' · ' + n + (n === 1 ? ' ابن' : ' أبناء') : '') + '</bdi>';
      }
      if (current.area === 'salla_orders' && key === 'status') {
        if (row.kind === 'renewal') return '<span class="st st-ok">تجديد</span>';
        if (row.kind === 'direct') return '<span class="st st-ok">أضافه الكابتن مباشرة</span>';
        return row.status === 'available' ? '<span class="st st-warn">بانتظار تسجيل ولي الأمر</span>' : '<span class="st st-ok">سجّل</span>';
      }
      const value = current.names[row[key]] || row[key];
      return '<bdi>' + escapeHtml(format(value, key)) + '</bdi>';
    }

    function renderRows(body) {
      const [, , , columns] = areas[current.area];
      const keys = Object.keys(columns).slice(0, 4);
      if (!current.rows.length) {
        body.innerHTML = '<p class="support-empty">لا توجد سجلات مطابقة.</p>';
        return;
      }
      body.innerHTML = '<div class="support-table"><table><thead><tr>' +
        keys.map(key => '<th scope="col">' + columns[key] + '</th>').join('') +
        '<th scope="col">عرض</th></tr></thead><tbody>' + current.rows.map((row, index) =>
          '<tr>' + keys.map(key => '<td>' + cell(row, key) + '</td>').join('') +
          '<td><button type="button" class="btn btn-ghost btn-sm" data-detail="' + index + '">التفاصيل</button></td></tr>'
        ).join('') + '</tbody></table></div>' +
        '<div class="support-pages"><button type="button" class="btn btn-ghost btn-sm" data-step="-1" ' + (current.page ? '' : 'disabled') +
        '>السابق</button><span>صفحة ' + (current.page + 1) + ' من ' + Math.max(1, Math.ceil(current.total / pageSize)) +
        ' · ' + current.total + ' سجل</span><button type="button" class="btn btn-ghost btn-sm" data-step="1" ' +
        ((current.page + 1) * pageSize < current.total ? '' : 'disabled') + '>التالي</button></div>';
    }

    async function load(area = current.area) {
      const version = ++current.version;
      if (area === 'salla_orders') await loadMeta(sb);
      current.rows = [];
      current.names = {};
      if (area === 'records') area = current.lastRaw || 'salla_orders';
      if (!views.has(area) && !areas[area]) area = 'overview';
      if (area !== current.area) {
        current.search = '';
        current.profileField = 'full_name';
        current.page = 0;
        current.q = '';
        current.filter = '';
        current.shown = 40;
      }
      const moved = area !== current.area || !content.firstChild;
      current.view = null;
      current.area = area;
      if (moved && window.AZM_APP_UI?.isApp()) {
        window.scrollTo(0, 0);
        content.classList.add('sup-enter');
      } else content.classList.remove('sup-enter');
      const tabKey = area === 'inbox' ? 'overview' : tabs.some(([key]) => key === area) ? area : 'more';
      for (const tab of shell.querySelectorAll('.sup-tabs button')) {
        if (tab.dataset.tab === tabKey) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
      }
      const backBtn = shell.querySelector('[data-sup-back]');
      backBtn.hidden = area !== 'inbox' && (tabKey !== 'more' || area === 'more');
      backBtn.dataset.area = area === 'inbox' ? 'overview' : 'more';
      const navKey = views.has(area) ? area : 'records';
      for (const button of shell.querySelectorAll('.support-sidebar [data-nav]')) {
        if (button.dataset.nav === navKey) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
      let body;
      if (views.has(area)) {
        const actions = area === 'registration' ? '<button type="button" class="btn btn-gold btn-sm" data-support-requests>مراجعة طلبات التسجيل</button>'
          : area === 'staff' ? '<button type="button" class="btn btn-gold btn-sm" data-create-invite>إصدار رمز تفعيل</button>' : '';
        body = heading(areas[area] ? areas[area][0] : 'الرئيسية', actions);
        try { await (viewFns[area] || (area === 'problems' ? problems : pricing))(body); }
        catch (error) { console.error(error); if (version === current.version) body.textContent = 'تعذّر تحميل هذا القسم. جرّب التحديث.'; }
        current.preset = '';
        return;
      }
      current.lastRaw = area;
      const [title, order, searchKey] = areas[area];
      let action = '';
      if (area === 'activation_codes') action = '<button type="button" class="btn btn-gold btn-sm" data-create-invite>إصدار رمز تفعيل</button>';
      if (area === 'registration_requests') action = '<button type="button" class="btn btn-gold btn-sm" data-support-requests>مراجعة الطلبات</button>';
      body = heading('السجلات المتقدمة', action);
      // الجداول الخام: تختار الجدول من القائمة بدل 21 زرار في الجنب
      body.insertAdjacentHTML('beforebegin', '<form class="support-search records-pick"><label for="records-table">الجدول</label><div><select id="records-table" data-records-pick>' +
        navigation.map(([label, items]) => '<optgroup label="' + label + '">' + items.map(key => '<option value="' + key + '"' + (key === area ? ' selected' : '') + '>' + areas[key][0] + '</option>').join('') + '</optgroup>').join('') +
        '</select></div><p class="support-note">بيانات المنصة كما هي في قاعدة البيانات، للمراجعة والتدقيق. أما العمل اليومي ففي الأقسام أعلاه.</p></form>');
      if (area === 'salla_orders') {
        body.insertAdjacentHTML('beforebegin', '<p class="support-note salla-note">يضيف المدرب الطلبات من لوحته بالمدة والمبلغ لكل ابن. وهنا تتابع تسجيل أولياء الأمور وترسل إليهم رسالة التسجيل. وإن احتجت إلى إضافة طلب بنفسك:' +
          ' <button type="button" class="btn btn-ghost btn-sm" data-open-coach="new">افتح «المشتركون الجدد»</button></p>');
      }
      if (searchKey) {
        const fields = area === 'profiles'
          ? '<select name="field" aria-label="البحث حسب"><option value="full_name">الاسم</option><option value="username" ' +
            (current.profileField === 'username' ? 'selected' : '') + '>اسم المستخدم</option></select>'
          : '';
        body.insertAdjacentHTML('beforebegin', '<form class="support-search" id="support-search"><label for="support-query">' +
          (fields ? 'البحث عن حساب' : 'البحث بـ' + areas[area][3][searchKey]) + '</label><div>' + fields + '<input id="support-query" name="query" maxlength="80" value="' +
          escapeHtml(current.search) + '"><button class="btn btn-ghost btn-sm">بحث</button></div></form>');
      }
      loading(body, 'جاري التحميل…');
      try {
        let query = sb.from(area).select(selectedFields(area), { count: 'exact' });
        const sort = order.split(',');
        if (!compositeKeys.has(area) && !sort.includes('id')) sort.push('id');
        for (const field of sort) query = query.order(field, { ascending: ['name', 'key'].includes(field) });
        if (current.search && searchKey) {
          const field = area === 'profiles' ? current.profileField : searchKey;
          query = query.ilike(field, '%' + current.search.replace(/[\\%_]/g, '\\$&') + '%');
        }
        const start = current.page * pageSize;
        const { data, error, count } = await query.range(start, start + pageSize - 1);
        if (version !== current.version) return;
        if (error?.code === 'PGRST103' && current.page) { current.page = 0; return load(); }
        if (error) throw error;
        const total = count ?? data.length;
        if (current.page && start >= total) {
          current.page = Math.max(0, Math.ceil(total / pageSize) - 1);
          return load();
        }
        const resolved = await linkedNames(data);
        if (version !== current.version) return;
        current.rows = data;
        current.names = resolved;
        current.total = total;
        renderRows(body);
      } catch {
        if (version === current.version) body.textContent = 'تعذّر تحميل هذا القسم. جرّب التحديث.';
      }
    }

    function showDialog(title, inner) {
      dialog.innerHTML = '<header><h2 id="support-dialog-title">' + title + '</h2><button class="btn btn-ghost btn-sm" type="button" data-dialog-close>إغلاق</button></header>' + inner;
      if (!dialog.open) dialog.showModal();
    }
    function details(row, area = current.area) {
      const fields = areas[area][3];
      let actions = '';
      if (area === 'activation_codes' && !row.used_at && !row.revoked_at && row.role !== 'support') {
        actions = '<button type="button" class="btn btn-ghost btn-sm" data-invite-action="replace">استبدال الدعوة</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-invite-action="revoke">إلغاء الدعوة</button>';
      }
      if (area === 'profiles' && row.role !== 'support' && row.id !== profile.id) {
        const items = row.status === 'disabled' ? ['restore'] : ['suspend', 'sessions', 'recovery'];
        if (row.failed_logins || row.locked_until) items.push('unlock');
        actions = items.map(action => '<button class="btn btn-ghost btn-sm" type="button" data-account-action="' +
          action + '">' + accountActions[action][0] + '</button>').join('');
      }
      if (area === 'profiles' && row.role !== 'support' && viewAs) {
        actions = '<button class="btn btn-gold btn-sm" type="button" data-view-as="' + row.id + '">فتح لوحته</button>' + actions;
      }
      if (area === 'salla_orders' && row.status === 'available') {
        actions = '<button class="btn btn-danger btn-sm" type="button" data-salla-delete>حذف الطلب</button>';
      }
      showDialog(area === 'profiles' ? 'حساب ' + escapeHtml(row.full_name || row.username) : 'تفاصيل السجل', '<dl class="support-details">' + Object.entries(fields).map(([key, name]) =>
        '<div><dt>' + name + '</dt><dd>' + cell(row, key) + '</dd></div>').join('') + '</dl>' +
        (actions ? '<div class="support-actions">' + actions + '</div>' : ''));
    }
    function confirmOrderDelete(row) {
      showDialog('حذف الطلب', '<form class="support-form" data-command="salla_delete" data-target="' + row.id + '">' +
        '<p>يُحذف الطلب <b dir="ltr">' + escapeHtml(row.order_no) + '</b> ومبالغه من المالية، وما يقدر أحد يسجّل به بعد كذا.</p>' +
        '<p role="alert" class="form-error"></p><button class="btn btn-danger">حذف الطلب</button></form>');
    }
    function inviteForm() {
      showDialog('إصدار رمز تفعيل', '<form class="support-form" data-command="create"><label for="invite-label">اسم صاحب الدعوة</label>' +
        '<input id="invite-label" name="label" minlength="3" maxlength="100" required>' +
        '<label for="invite-role">الدور</label><select id="invite-role" name="role"><option value="coach">مدرب</option>' +
        '<option value="super_admin">مشرف عام</option></select><fieldset hidden id="invite-sections"><legend>الأقسام المتاحة للمشرف</legend>' +
        sections.map(section => '<label><input type="checkbox" name="sections" value="' + section + '"> ' + labels[section] + '</label>').join('') +
        '</fieldset><p role="alert" class="form-error"></p><button class="btn btn-gold">إصدار الرمز</button></form>');
    }
    function inviteConfirmation(row, action) {
      const title = action === 'replace' ? 'استبدال الدعوة' : 'إلغاء الدعوة';
      showDialog(title, '<form class="support-form" data-command="' + action + '" data-target="' + row.id + '">' +
        '<p>صاحب الدعوة <b>' + escapeHtml(row.label) + '</b></p><p>' +
        (action === 'replace' ? 'يُلغى الرمز القديم ويصدر رمز جديد بنفس الصلاحيات.' : 'يفقد الرمز الحالي صلاحيته للاستخدام.') +
        '</p><p role="alert" class="form-error"></p><button class="btn btn-gold">' + title + '</button></form>');
    }
    function accountConfirmation(row, action) {
      const [title, description] = accountActions[action];
      showDialog(title, '<form class="support-form" data-command="' + action + '" data-target="' + row.id + '">' +
        '<p><b>' + escapeHtml(row.full_name) + '</b> · <bdi>' + escapeHtml(row.username) + '</bdi></p><p>' + description +
        '</p><label for="support-reason">السبب</label><textarea id="support-reason" name="reason" required minlength="3" maxlength="240"></textarea>' +
        '<p role="alert" class="form-error"></p><button class="btn btn-gold">' + title + '</button></form>');
    }
    function share(title, value, description) {
      showDialog(title, '<div class="support-form"><p>' + description + '</p>' +
        '<label for="support-secret">' + title + '</label><textarea rows="2" id="support-secret" dir="ltr" readonly autocomplete="off">' +
        escapeHtml(value) + '</textarea><button type="button" class="btn btn-gold" data-support-copy>نسخ</button></div>');
    }

    /* ---------- قسم «المشاكل»: اكتشاف المشاكل المتوقعة وحلها من اللوحة ---------- */
    const DAY = 864e5;
    const weekdays = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    function ago(ts) {
      const days = Math.floor((Date.now() - new Date(ts).getTime()) / DAY);
      if (days >= 1) return 'من ' + days + (days === 1 ? ' يوم' : days === 2 ? ' يومين' : days <= 10 ? ' أيام' : ' يوم');
      const hours = Math.floor((Date.now() - new Date(ts).getTime()) / 36e5);
      return hours >= 1 ? 'من ' + hours + ' ساعة' : 'من شوية';
    }
    function wa(mobile, text) { return 'https://wa.me/966' + String(mobile).slice(1) + '?text=' + encodeURIComponent(text); }
    function mobileOf(p) { const m = phone((p && (p.phone || p.username)) || ''); return /^05\d{8}$/.test(m) ? m : null; }
    function waAction(p, text) { const m = mobileOf(p); return m ? { label: 'واتساب', href: wa(m, text), wa: true } : null; }
    function todayRiyadh() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date()); }

    async function findProblems() {
      const nowIso = new Date().toISOString();
      await loadMeta(sb);
      const q = await Promise.all([
        sb.from('profiles').select('id, full_name, username, phone, status, created_at').eq('role', 'parent').in('status', ['pending', 'rejected']),
        sb.from('registration_requests').select('id, parent_id, status, created_at').in('status', ['pending', 'rejected']),
        sb.from('players').select('id, full_name, created_at, parent:profiles!players_parent_id_fkey(id, full_name, username, phone, status), request_players(registration_requests(status, reviewed_at))').eq('status', 'pending').is('group_id', null),
        sb.from('salla_orders').select('id, order_no, phone, created_at, order_items(id, position, months, group_id)').eq('status', 'available'),
        sb.from('subscriptions').select('player_id, end_date, plan, players(id, full_name, status, parent:profiles!players_parent_id_fkey(id, full_name, username, phone))').order('end_date', { ascending: false }),
        sb.from('profiles').select('id, full_name, username, role, status, failed_logins, locked_until').or('locked_until.gt."' + nowIso + '",failed_logins.gte.3'),
        sb.from('activation_codes').select('id, label, role, expires_at, used_at, revoked_at').is('used_at', null).is('revoked_at', null),
        sb.from('groups').select('id, name, coach_id, group_slots(id)').eq('is_active', true),
        sb.from('salla_order_misses').select('order_no, tries, first_at, last_at').order('last_at', { ascending: false })
      ]);
      const failed = q.filter(r => r.error);
      const [parents, reqs, waiting, orders, subs, locked, codes, groups, misses] = q.map(r => r.data || []);
      const list = [];
      const add = (level, title, detail, actions) => list.push({ level, title, detail, actions: actions.filter(Boolean) });

      // أرقام طلبات جرّبها أولياء أمور وما لقوها
      for (const m of misses) {
        add('high', 'وليّ أمر حاول التسجيل برقم طلب غير موجود: ' + m.order_no,
          'جُرّب ' + (m.tries === 1 ? 'مرة' : m.tries === 2 ? 'مرتين' : m.tries + ' مرات') + '، آخرها ' + ago(m.last_at) + '. إن كان الطلب مدفوعًا في سلة، فأضفه بالمدة والمبلغ ليكمل وليّ الأمر مباشرة.',
          [coach ? { label: 'إضافته من «المشتركون الجدد»', run: () => coach('new'), primary: true } : null, { label: 'تجاهل', run: () => dismissMiss(m.order_no) }]);
      }
      // طلبات تسجيل مستنية التفعيل
      const pendingReqs = reqs.filter(r => r.status === 'pending');
      // أي طلب جديد يظهر على طول، ولو عدّى عليه يوم يبقى عاجل
      for (const r of pendingReqs) {
        const late = Date.now() - new Date(r.created_at).getTime() >= DAY;
        const p = parents.find(x => x.id === r.parent_id) || {};
        add(late ? 'high' : 'mid', (late ? 'طلب تسجيل بانتظار التفعيل ' + ago(r.created_at) : 'طلب تسجيل جديد بانتظار التفعيل') + (p.full_name ? ': ' + p.full_name : ''),
          'وليّ الأمر ينتظر. افتح «مراجعة الطلبات» وفعّل الحساب أو ارفضه مع ذكر السبب.',
          [{ label: 'مراجعة الطلبات', run: () => requests(), primary: true }, p.id && viewAs ? { label: 'فتح لوحته', run: () => viewAs(p.id) } : null]);
      }
      // حساب اتعمل وما كمّل طلب التسجيل
      for (const p of parents) {
        if (reqs.some(r => r.parent_id === p.id)) continue;
        add('mid', (p.full_name || p.username) + ' عمل حساب وما أرسل طلب التسجيل',
          'أُنشئ الحساب ' + ago(p.created_at) + '. غالبًا توقّف عند خطوة البيانات أو رقم الطلب.',
          [waAction(p, 'أهلًا ' + (p.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم. لاحظنا إن تسجيلك ما اكتمل.\nادخل حسابك برقم جوالك وكمّل طلب تسجيل ابنك: ' + signupUrl.replace('#signup', '') + '\nولو واجهتك مشكلة رد علينا هنا.'),
           viewAs ? { label: 'فتح لوحته', run: () => viewAs(p.id) } : null]);
      }
      // أبناء مستنيين المدرب يحدد اشتراكهم
      for (const pl of waiting) {
        const g = pl.parent || {};
        if (g.status !== 'active') continue;
        const ok = (pl.request_players || []).map(x => x.registration_requests).filter(x => x && x.status === 'approved');
        const at = ok.map(x => x.reviewed_at).filter(Boolean).sort().pop();
        if (!at || Date.now() - new Date(at).getTime() < 2 * DAY) continue;
        add('mid', pl.full_name + ' بانتظار تحديد الاشتراك ' + ago(at),
          'فُعّل الحساب ولم يحدّد المدرب المجموعة ومدة الاشتراك. حدّدها بنفسك أو تواصل مع المدرب.',
          [newPlayers ? { label: 'تحديد الاشتراك', run: () => newPlayers(), primary: true } : null, g.id && viewAs ? { label: 'لوحة ولي الأمر', run: () => viewAs(g.id) } : null]);
      }
      // أرقام سلة اتضافت ومحدش سجّل بها
      for (const o of orders) {
        if (Date.now() - new Date(o.created_at).getTime() < 2 * DAY) continue;
        add('low', 'طلب ' + o.order_no + ' أُضيف ' + ago(o.created_at) + ' ولم يسجّل وليّ الأمر بعد',
          o.phone ? 'أعد إرسال رسالة التسجيل إلى جوال وليّ الأمر ' + o.phone + '.' : 'لا يوجد جوال مسجّل مع الطلب.',
          [o.phone ? { label: 'إعادة إرسال رسالة التسجيل', href: welcomeLink(o.order_no, o.phone, (o.order_items || []).length ? o.order_items : 1), wa: true } : null]);
      }
      // اشتراكات قربت تخلص أو خلصت
      const today = todayRiyadh(), seen = new Set();
      for (const s of subs) {
        if (seen.has(s.player_id)) continue;
        seen.add(s.player_id);
        const pl = s.players;
        if (!pl || pl.status !== 'active') continue;
        const left = Math.round((new Date(s.end_date) - new Date(today)) / DAY);
        if (left > 7 || left < -30) continue;
        const g = pl.parent || {};
        const text = 'أهلًا ' + (g.full_name || '') + '،\nمعك الدعم الفني لأكاديمية عزم.\n' + (left < 0 ? 'اشتراك ' + pl.full_name + ' انتهى يوم ' + s.end_date + '.' : 'اشتراك ' + pl.full_name + ' بينتهي يوم ' + s.end_date + '.') +
          '\nتقدر تجدّد من متجر سرج (سلة): ' + (window.AZM_CONFIG && window.AZM_CONFIG.sallaUrl || '') + '\nوبعد الدفع ابعت لنا رقم الطلب.';
        add(left < 0 ? 'high' : 'mid', (left < 0 ? 'اشتراك ' + pl.full_name + ' انتهى منذ ' + (-left) + ' يوم' : left === 0 ? 'اشتراك ' + pl.full_name + ' ينتهي اليوم' : 'اشتراك ' + pl.full_name + ' ينتهي بعد ' + left + ' يوم'),
          'آخر اشتراك ينتهي ' + s.end_date + '. ذكّر ولي الأمر بالتجديد.',
          [waAction(g, text), g.id && viewAs ? { label: 'فتح لوحته', run: () => viewAs(g.id) } : null]);
      }
      // حسابات مقفولة أو عليها محاولات دخول غلط
      for (const p of locked) {
        if (p.role === 'support') continue;
        const isLocked = p.locked_until && new Date(p.locked_until) > new Date();
        add(isLocked ? 'high' : 'low', (p.full_name || p.username) + (isLocked ? ' حسابه مقفل' : ' لديه ' + p.failed_logins + ' محاولات دخول خاطئة'),
          'غالبًا نسي كلمة المرور. ارفع القفل، أو أرسل إليه رابط الاستعادة بعد التحقق من أنه صاحب الحساب.',
          [{ label: 'رفع القفل', run: () => accountConfirmation(p, 'unlock'), primary: true }, { label: 'رابط استعادة', run: () => accountConfirmation(p, 'recovery') }]);
      }
      // رموز تفعيل الطاقم
      for (const c of codes) {
        if (!['coach', 'super_admin'].includes(c.role)) continue;
        const left = (new Date(c.expires_at) - Date.now()) / DAY;
        if (left > 2) continue;
        add(left < 0 ? 'mid' : 'low', 'رمز تفعيل ' + c.label + ' (' + labels[c.role] + ') ' + (left < 0 ? 'انتهى ولم يُستخدم' : 'ينتهي قريبًا ولم يُستخدم'),
          'إن كان صاحبه ما زال يحتاج إلى تفعيل حسابه، فاستبدله برمز جديد بالصلاحيات نفسها وأرسله إليه.',
          [{ label: 'استبدال الرمز', run: () => inviteConfirmation(c, 'replace'), primary: true }]);
      }
      // مجموعات ناقصة
      for (const g of groups) {
        if (g.coach_id && (g.group_slots || []).length) continue;
        add('mid', 'مجموعة ' + g.name + (g.coach_id ? ' ليس لها مواعيد' : ' ليس لها مدرب'),
          g.coach_id ? 'لن يرى أولياء الأمور مواعيد الحصص.' : 'لن يجد المدرب لاعبيها في «المشتركون الجدد».',
          [{ label: 'ظبّط المجموعة', run: () => go('pricing'), primary: true }]);
      }
      const order = { high: 0, mid: 1, low: 2 };
      list.sort((a, b) => order[a.level] - order[b.level]);
      const lockedCount = locked.filter(p => p.role !== 'support' && p.locked_until && new Date(p.locked_until) > new Date()).length;
      return { list, failed: failed.length, pending: pendingReqs.length, locked: lockedCount };
    }

    // عدد طلبات الزي اللي مستنية تأكيد جنب «الزي» في القائمة
    function uniCount() {
      sb.from('uniform_orders').select('id', { count: 'exact', head: true }).eq('status', 'pending').then(({ count, error }) => {
        const b = shell.querySelector('.support-sidebar [data-area="uniforms"]');
        if (!error) setCount('uniforms', count);
        if (b && !error) b.innerHTML = 'الزي' + (count ? ' <em class="support-count">' + count + '</em>' : '');
      });
    }
    function setProblemCount(n, pending) {
      setCount('problems', n);
      if (pending !== undefined) setCount('registration', pending);
      const button = shell.querySelector('.support-sidebar [data-area="problems"]');
      if (button) button.innerHTML = 'المشاكل' + (n ? ' <em class="support-count">' + n + '</em>' : '');
      const reqButton = shell.querySelector('.support-sidebar [data-area="registration"]');
      if (reqButton && pending !== undefined) reqButton.innerHTML = 'التسجيل' + (pending ? ' <em class="support-count">' + pending + '</em>' : '');
    }
    async function problems(body) {
      loading(body, 'نفحص المنصة…');
      const { list, failed, pending } = await findProblems();
      current.issues = list;
      setProblemCount(list.length, pending);
      body.innerHTML = (failed ? '<p class="form-error">تعذّر فحص جزء من البيانات. جرّب «تحديث».</p>' : '') +
        (list.length ? '<p class="support-note">' + list.length + (list.length === 1 ? ' مشكلة' : ' مشاكل') + '. كل مشكلة جنبها الحل، ولما تتحل تختفي بعد «تحديث».</p>' + issuesHtml(list)
          : '<p class="support-empty">لا توجد مشكلات حاليًا 👌</p>');
    }
    async function dismissMiss(order) {
      const { error } = await sb.from('salla_order_misses').delete().eq('order_no', order);
      toast(error ? 'تعذّر التجاهل' : 'أُزيل من القائمة');
      load();
    }

    /* ---------- قسم «الأسعار والمواعيد» ---------- */
    async function pricing(body) {
      loading(body, 'جاري التحميل…');
      const [settings, groupsRes, coaches] = await Promise.all([
        sb.from('settings').select('key, value'),
        sb.from('groups').select('id, name, coach_id, is_active, group_slots(id, weekday, start_time, end_time)').order('name'),
        sb.from('profiles').select('id, full_name, username').eq('role', 'coach').eq('status', 'active')
      ]);
      if (settings.error || groupsRes.error || coaches.error) throw settings.error || groupsRes.error || coaches.error;
      const value = key => { const row = settings.data.find(s => s.key === key); return row ? row.value : ''; };
      const coachOptions = sel => '<option value="">— بدون مدرب —</option>' + coaches.data.map(c => '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + escapeHtml(c.full_name || c.username) + '</option>').join('');
      const t = v => String(v).slice(0, 5);
      const dayOptions = [6, 0, 1, 2, 3, 4, 5].map(d => '<option value="' + d + '">' + weekdays[d] + '</option>').join('');
      body.innerHTML =
        '<form class="support-form price-form" data-command="prices"><h3>الأسعار</h3>' +
        '<p class="support-note">تُستخدم في حساب الدفعات والتقارير المالية. أما أسعار الصفحة الرئيسية للموقع فمكتوبة في التصميم ولا تتغيّر من هنا.</p><div class="price-grid">' +
        '<label>الاشتراك الشهري (ريال)<input name="price" type="number" min="1" max="10000" step="1" required value="' + escapeHtml(value('price')) + '"></label>' +
        '<label>عرض التأسيس (ريال)<input name="offer_price" type="number" min="1" max="10000" step="1" required value="' + escapeHtml(value('offer_price')) + '"></label>' +
        '<label>مقاعد العرض<input name="offer_seats" type="number" min="0" max="1000" step="1" required value="' + escapeHtml(value('offer_seats')) + '"></label></div>' +
        '<p role="alert" class="form-error"></p><button class="btn btn-gold btn-sm">حفظ الأسعار</button></form>' +
        '<h3 class="groups-title">المجموعات والمواعيد</h3>' +
        groupsRes.data.map(g => {
          const slots = (g.group_slots || []).slice().sort((a, b) => (a.weekday + 1) % 7 - (b.weekday + 1) % 7 || (a.start_time < b.start_time ? -1 : 1));
          return '<section class="group-box' + (g.is_active ? '' : ' inactive') + '"><header><h4>' + escapeHtml(g.name) + (g.is_active ? '' : ' <span class="st st-off">متوقفة</span>') + '</h4></header>' +
            '<form class="support-form inline-form" data-command="group_coach" data-target="' + g.id + '"><label>المدرب<select name="coach">' + coachOptions(g.coach_id) + '</select></label><button class="btn btn-ghost btn-sm">حفظ المدرب</button><p role="alert" class="form-error"></p></form>' +
            '<ul class="slot-list">' + (slots.length ? slots.map(s => '<li><span>' + weekdays[s.weekday] + ' · <bdi dir="ltr">' + t(s.start_time) + ' – ' + t(s.end_time) + '</bdi></span><button type="button" class="btn btn-danger btn-sm" data-slot-delete="' + s.id + '">حذف</button></li>').join('') : '<li class="muted">لا توجد مواعيد</li>') + '</ul>' +
            '<form class="support-form inline-form" data-command="slot_add" data-target="' + g.id + '"><label>اليوم<select name="day">' + dayOptions + '</select></label>' +
            '<label>من<input name="from" type="time" required value="19:00"></label><label>إلى<input name="to" type="time" required value="20:30"></label>' +
            '<button class="btn btn-ghost btn-sm">إضافة موعد</button><p role="alert" class="form-error"></p></form></section>';
        }).join('') +
        '<form class="support-form inline-form group-add" data-command="group_add"><label>مجموعة جديدة<input name="name" required minlength="2" maxlength="40" placeholder="مثال: تحت 8"></label>' +
        '<label>المدرب<select name="coach">' + coachOptions('') + '</select></label><button class="btn btn-gold btn-sm">إضافة المجموعة</button><p role="alert" class="form-error"></p></form>';
    }

    let detailRow;
    let reloadOnClose = false;
    dialog.addEventListener('close', () => {
      const reload = reloadOnClose;
      reloadOnClose = false;
      detailRow = null;
      dialog.replaceChildren();
      if (reload && shell.isConnected) load();
    });
    dialog.addEventListener('cancel', event => { if (current.pending) event.preventDefault(); });
    shell.addEventListener('click', event => { const link = event.target.closest('a[data-apps-invite]'); if (link) apps.invited(link.dataset.appsInvite); });
    shell.addEventListener('input', event => apps.input(event.target));
    // ضغطة «إرسال التأكيد» بتسجّل إن الرسالة اتبعتت
    shell.addEventListener('click', event => {
      const link = event.target.closest('a[data-uni-sent]');
      if (!link || !link.dataset.uniSent) return;
      const id = link.dataset.uniSent, u = uniFind(id);
      if (u && u.notified_at) return;
      sb.rpc('support_uniform', { p_id: id, p_action: 'notified' }).then(({ error }) => {
        if (error) return;
        uniKids(u || {}).forEach(x => { if (x.id !== id) sb.rpc('support_uniform', { p_id: x.id, p_action: 'notified' }); });
        if (dialog.open) reloadOnClose = true; else setTimeout(() => { if (current.area === 'uniforms') load(); }, 600);
      });
    });
    shell.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-dialog-close')) { if (!current.pending) dialog.close(); return; }
      if (acts.click(button, dialog, shell) || apps.click(button, dialog)) return;
      if (trialUi.click(button)) return;
      if (button.hasAttribute('data-sheet')) { rowSheet(button.closest('.sup-card, .sup-row')); return; }
      if (button.dataset.tab && button.dataset.tab === current.area) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (button.dataset.go) {
        const [target, preset] = button.dataset.go.split(':');
        current.preset = preset || '';
        current.filter = '';
        if (target === current.area) load(); else go(target);
        return;
      }
      if (button.dataset.supFilter) {
        current.filter = button.dataset.supFilter;
        current.shown = 40;
        for (const chip of shell.querySelectorAll('[data-sup-filter]')) chip.setAttribute('aria-pressed', chip === button);
        current.view?.render();
        return;
      }
      if (button.hasAttribute('data-sup-more')) { current.shown += 40; current.view?.render(); return; }
      if (button.dataset.profile) {
        detailRow = current.rows.find(row => row.id === button.dataset.profile);
        if (detailRow) details(detailRow, 'profiles');
        return;
      }
      if (button.dataset.code) {
        const [id, action] = button.dataset.code.split(':');
        detailRow = (current.codes || []).find(row => row.id === id);
        if (detailRow) inviteConfirmation(detailRow, action);
        return;
      }
      if (button.dataset.uniConfirm) { const u = uniFind(button.dataset.uniConfirm); if (u) uniConfirmDialog(u); return; }
      if (button.dataset.uniReject) { const u = uniFind(button.dataset.uniReject); if (u) uniRejectDialog(u); return; }
      if (button.dataset.uniReason) { const ta = dialog.querySelector('#uni-reason'); ta.value = button.dataset.uniReason; ta.focus(); return; }
      if (button.dataset.uniReopen) {
        if (!window.confirm('هل تريد إعادة الطلب إلى المراجعة؟ سيختفي من لوحة المدرب حتى يُؤكَّد مجددًا.')) return;
        if (dialog.open) dialog.close();
        sb.rpc('support_uniform', { p_id: button.dataset.uniReopen, p_action: 'reopen' }).then(({ error }) => { toast(error ? 'تعذّر التنفيذ' : 'رجع للمراجعة'); load(); });
        return;
      }
      if (button.dataset.orderDelete) {
        detailRow = (current.orders || []).find(row => row.id === button.dataset.orderDelete);
        if (detailRow) confirmOrderDelete(detailRow);
        return;
      }
      if (button.dataset.openCoach && coach) { coach(button.dataset.openCoach); return; }
      if (button.dataset.area) go(button.dataset.area);
      if (button.hasAttribute('data-support-refresh')) load();
      if (button.hasAttribute('data-support-requests')) {
        requests().catch(() => { open({ sb, profile, root, toast, ui, requests, newPlayers, viewAs, coach }); toast('تعذر تحميل الطلبات'); });
      }
      if (button.dataset.step) { current.page += Number(button.dataset.step); load(); }
      if (button.dataset.detail !== undefined) {
        detailRow = current.rows[Number(button.dataset.detail)];
        if (detailRow) details(detailRow);
      }
      if (button.hasAttribute('data-create-invite')) inviteForm();
      if (button.dataset.inviteAction && detailRow) inviteConfirmation(detailRow, button.dataset.inviteAction);
      if (button.dataset.accountAction && detailRow) accountConfirmation(detailRow, button.dataset.accountAction);
      if (button.dataset.viewAs) { const id = button.dataset.viewAs; if (dialog.open) dialog.close(); viewAs(id); return; }
      if (button.dataset.fix) {
        const [i, j] = button.dataset.fix.split('-').map(Number);
        const action = current.issues?.[i]?.actions?.[j];
        if (action?.run) action.run();
        return;
      }
      if (button.dataset.slotDelete) {
        if (!window.confirm('هل تريد حذف هذا الموعد؟ لن يراه أولياء أمور المجموعة في مواعيدهم.')) return;
        sb.from('group_slots').delete().eq('id', button.dataset.slotDelete).then(({ error }) => { toast(error ? 'تعذّر حذف الموعد' : 'حُذف الموعد'); load(); });
        return;
      }
      if (button.dataset.paste) {
        const field = shell.querySelector('#' + button.dataset.paste);
        if (!navigator.clipboard?.readText) { field.focus(); toast('اضغط مطوّلًا على الخانة واختر لصق'); return; }
        navigator.clipboard.readText().then(text => {
          field.value = button.dataset.paste === 'salla-number' ? digits(text) : phone(text);
          field.focus();
        }, () => { field.focus(); toast('ما قدرنا نقرأ الحافظة. اضغط مطوّلًا على الخانة واختر لصق'); });
      }
      if (button.hasAttribute('data-salla-delete') && detailRow) confirmOrderDelete(detailRow);
      if (button.hasAttribute('data-support-copy')) {
        const field = dialog.querySelector('#support-secret');
        navigator.clipboard.writeText(field.value).then(() => toast('تم النسخ'), () => { field.focus(); field.select(); });
      }
    });
    // اللصق من رسالة سلة: نترك الأرقام بس، ولو فيها أرقام عربية نحوّلها
    shell.addEventListener('input', event => {
      if (event.target.matches('[data-sup-q]')) {
        current.q = event.target.value;
        current.shown = 40;
        current.view?.render();
        return;
      }
      if (event.target.id === 'salla-number') {
        const clean = digits(event.target.value);
        if (clean !== event.target.value) event.target.value = clean;
      }
    });
    shell.addEventListener('change', event => {
      if (event.target.matches('[data-records-pick]')) { go(event.target.value); return; }
      if (event.target.id === 'invite-role') dialog.querySelector('#invite-sections').hidden = event.target.value !== 'super_admin';
    });
    shell.addEventListener('submit', async event => {
      const form = event.target;
      event.preventDefault();
      if (form.classList.contains('records-pick')) return;
      const input = new FormData(form);
      if (form.id === 'support-search') {
        current.search = String(input.get('query')).trim();
        if (current.area === 'salla_orders' && !/AZM/i.test(current.search)) current.search = digits(current.search);
        current.profileField = input.get('field') === 'username' ? 'username' : 'full_name';
        current.page = 0;
        load();
        return;
      }
      if (current.pending) return;
      const action = form.dataset.command;
      const id = form.dataset.target;
      const alert = form.querySelector('[role="alert"]');
      const submit = form.querySelector('button:not([type="button"])');
      current.pending = submit.disabled = true;
      alert.textContent = '';
      try {
        let response;
        if (action === 'prices') {
          const values = ['price', 'offer_price', 'offer_seats'].map(key => [key, Number(input.get(key))]);
          if (values.some(([key, v]) => !Number.isInteger(v) || v < (key === 'offer_seats' ? 0 : 1))) { alert.textContent = 'اكتب أرقام صحيحة.'; return; }
          for (const [key, v] of values) {
            const res = await sb.from('settings').update({ value: v }).eq('key', key).select('key');
            if (res.error || !res.data.length) { alert.textContent = 'تعذّر حفظ ' + key + '.'; return; }
          }
          toast('تم حفظ الأسعار');
          load();
          return;
        }
        if (action === 'group_coach') {
          response = await sb.from('groups').update({ coach_id: input.get('coach') || null }).eq('id', id).select('id');
          if (response.error || !response.data.length) { alert.textContent = 'تعذّر حفظ المدرب.'; return; }
          toast('تم حفظ المدرب');
          load();
          return;
        }
        if (action === 'slot_add') {
          const from = input.get('from'), to = input.get('to');
          if (!from || !to || to <= from) { alert.textContent = 'يجب أن يكون وقت النهاية بعد البداية.'; return; }
          response = await sb.from('group_slots').insert({ group_id: id, weekday: Number(input.get('day')), start_time: from, end_time: to });
          if (response.error) { alert.textContent = 'تعذّر إضافة الموعد.'; return; }
          toast('أُضيف الموعد');
          load();
          return;
        }
        if (action === 'group_add') {
          const name = String(input.get('name')).trim();
          if (name.length < 2) { alert.textContent = 'اكتب اسم المجموعة.'; return; }
          response = await sb.from('groups').insert({ name, coach_id: input.get('coach') || null });
          if (response.error) { alert.textContent = 'تعذّر إضافة المجموعة.'; return; }
          toast('أُضيفت المجموعة');
          load();
          return;
        }
        if (action === 'uni_confirm' || action === 'uni_reject') {
          const u = uniFind(id), reason = String(input.get('reason') || '').trim();
          if (action === 'uni_reject' && reason.length < 3) { alert.textContent = 'اكتب سبب الرفض.'; return; }
          const targets = action === 'uni_confirm' && input.get('all') ? uniKids(u) : [u];
          for (const t of targets) {
            response = await sb.rpc('support_uniform', { p_id: t.id, p_action: action === 'uni_confirm' ? 'confirm' : 'reject', p_reason: reason || null });
            if (response.error) { alert.textContent = 'تعذّر التنفيذ. حدّث القائمة وحاول مجددًا.'; return; }
            t.status = action === 'uni_confirm' ? 'confirmed' : 'rejected'; t.reject_reason = reason || null;
          }
          reloadOnClose = true;
          const mobile = mobileOf(u.parent || {});
          if (action === 'uni_confirm') uniSendDialog(u, uniConfirmText(u), mobile, 'تم التأكيد ✓ أرسل رسالة التأكيد');
          else uniSendDialog(u, uniRejectText(u), mobile, 'تم الرفض · أرسل السبب إلى وليّ الأمر');
          toast(action === 'uni_confirm' ? 'تأكّد طلب الزي' : 'رُفض طلب الزي');
          return;
        }
        if (action === 'salla_delete') {
          response = await sb.rpc('coach_delete_order', { p_order: id });
          if (response.error) { alert.textContent = /in use/.test(response.error.message) ? 'سجّل وليّ الأمر بهذا الطلب، فلا يمكن حذفه. حدّث القائمة.' : 'تعذّر الحذف.'; return; }
          reloadOnClose = true;
          dialog.close();
          toast('تم حذف الطلب');
          return;
        }
        if (['create', 'replace', 'revoke'].includes(action)) {
          const role = input.get('role');
          response = await sb.rpc('support_invite', {
            p_action: action, p_id: id ?? null, p_label: input.get('label'), p_role: role,
            p_sections: role === 'super_admin' ? input.getAll('sections') : []
          });
        } else if (action === 'recovery') {
          response = await sb.functions.invoke('azm-support-recovery', { body: { userId: id, reason: String(input.get('reason')).trim() } });
          if (response.error?.context instanceof Response) {
            const result = await response.error.context.json().catch(() => ({}));
            if (result.error) throw new Error(result.error);
          }
        } else {
          response = await sb.rpc('support_account', { p_action: action, p_id: id, p_reason: String(input.get('reason')).trim() });
        }
        if (response.error) throw response.error;
        reloadOnClose = true;
        if (response.data?.code) share('رمز التفعيل', response.data.code, 'انسخ الرمز وسلّمه لصاحبه. ينتهي في ' + format(response.data.expires_at) + '.');
        else if (response.data?.url) share('رابط الاستعادة', response.data.url, 'سلّم الرابط لصاحب الحساب عبر وسيلة تواصل موثوقة.');
        else { dialog.close(); toast('تم تنفيذ الإجراء'); }
      } catch (error) {
        alert.textContent = errors[error.message] || 'تعذّر تنفيذ الإجراء. حدّث الصفحة وحاول مرة أخرى.';
      } finally {
        current.pending = submit.disabled = false;
      }
    });
    if (window.AZM_APP_UI) {
      const blocked = () => current.pending;
      window.AZM_APP_UI.pull({ shell, blocked: () => blocked() || dialog.open, refresh: () => load() });
      window.AZM_APP_UI.sheet({ dialog, blocked });
    }
    findProblems().then(r => setProblemCount(r.list.length, r.pending), () => {});
    uniCount();
    if ((startArea || 'overview') !== 'overview' && startArea !== 'trials') loadTrials().catch(e => console.error(e));
    return load(startArea || 'overview');
  }

  window.AZM_SUPPORT = { open };
})();
