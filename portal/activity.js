/* آخر ظهور: يبلّغ المنصة إن صاحب الحساب فتح التطبيق والأقسام اللي دخلها، علشان تظهر للدعم الفني في «آخر النشاطات».
   لا يسجّل أي بيانات مكتوبة، ولو فشل لا يأثر على التطبيق. */
(function () {
  'use strict';
  const EVERY = 4 * 6e4, app = window.AZM_MODE === 'staff' ? 'staff' : 'portal';
  let sb = null, me = null, screens = [], last = 0, soon = null;
  const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const device = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'phone' : 'computer';
  async function ping() {
    clearTimeout(soon); soon = null;
    if (!sb) return;
    const sent = screens; screens = []; last = Date.now();
    try {
      const { error } = await sb.rpc('activity_ping', { p_app: app, p_device: device(), p_installed: installed(), p_screens: sent });
      if (error) throw error;
    } catch (e) { console.warn('activity', e); }
  }
  // القسم اللي اتفتح: يتجمّع مع غيره ويتبعت مرة واحدة
  function screen(st) {
    const name = st && (st.section || st.area || st.tab || (st.kind === 'viewas' && 'viewas'));
    if (!sb || !name) return;
    const code = (st.kind === 'viewas' ? 'support' : st.kind) + ':' + name;
    if (!screens.includes(code)) screens.push(code);
    if (!soon) soon = setTimeout(ping, 15000);
  }
  function start(o) {
    sb = o.sb;
    if (me !== o.id) { me = o.id; screens = []; ping(); }
  }
  function stop() { clearTimeout(soon); soon = null; sb = me = null; screens = []; }
  document.addEventListener('visibilitychange', () => {
    if (!sb) return;
    if (document.hidden) { if (screens.length) ping(); } else if (Date.now() - last > 6e4) ping();
  });
  setInterval(() => { if (sb && !document.hidden && Date.now() - last >= EVERY) ping(); }, 6e4);
  window.AZM_ACTIVITY = { start, stop, screen };
})();
