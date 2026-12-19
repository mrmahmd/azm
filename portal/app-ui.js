/* سلوك التطبيق على الجوال: السحب لتحت للتحديث، وقفل اللوحة السفلية بالسحب.
   مستقل عن أي لوحة علشان نستخدمه في باقي اللوحات. */
(function () {
  'use strict';
  const media = window.matchMedia('(max-width: 850px)');
  const PULL = 72, MAX = 110, DISMISS = 90;

  function pull({ shell, refresh, blocked }) {
    const spin = document.createElement('div');
    spin.className = 'app-pull'; spin.setAttribute('aria-hidden', 'true'); spin.innerHTML = '<i></i>';
    shell.prepend(spin);
    let x = 0, y = 0, dist = 0, on = false, busy = false;
    const move = d => { spin.style.transform = 'translate(-50%,' + d + 'px)'; spin.style.opacity = Math.min(1, d / PULL); };
    const reset = () => { spin.classList.remove('ready', 'busy'); spin.style.transform = spin.style.opacity = ''; dist = 0; on = false; };
    shell.addEventListener('touchstart', e => {
      if (on) reset();
      if (busy || !media.matches || e.touches.length !== 1 || window.scrollY > 0 || blocked() || e.target.closest('dialog, .sup-tabs, input, textarea, select')) return;
      on = true; dist = 0; x = e.touches[0].clientX; y = e.touches[0].clientY;
    }, { passive: true });
    shell.addEventListener('touchmove', e => {
      if (!on) return;
      const dx = Math.abs(e.touches[0].clientX - x), dy = e.touches[0].clientY - y;
      if (!dist && (dy < 8 || dx > dy)) { if (dx > 12 || dy < -4) on = false; return; }
      dist = Math.max(0, Math.min(MAX, dy * .5)); // مقاومة زي تطبيقات الجوال
      move(dist); spin.classList.toggle('ready', dist >= PULL);
    }, { passive: true });
    const end = async e => {
      if (!on) return;
      if (dist < PULL || e.type !== 'touchend') { reset(); return; }
      on = false; busy = true; spin.classList.add('busy'); move(PULL - 10);
      try { await refresh(); } finally { busy = false; reset(); }
    };
    shell.addEventListener('touchend', end);
    shell.addEventListener('touchcancel', end);
  }

  // اللوحة اللي فيها نموذج أو رمز سري ما بتتقفلش بالسحب ولا بالضغط برّاها، علشان ما يضيعش اللي مكتوب
  function sheet({ dialog, blocked }) {
    const free = () => media.matches && !blocked() && !dialog.querySelector('form, [readonly]');
    let y = null, d = 0;
    dialog.addEventListener('click', e => {
      if (e.target === dialog && free() && e.clientY < dialog.getBoundingClientRect().top) dialog.close();
    });
    dialog.addEventListener('touchstart', e => {
      y = free() && e.target.closest('header') && !e.target.closest('button') ? e.touches[0].clientY : null; d = 0;
    }, { passive: true });
    dialog.addEventListener('touchmove', e => {
      if (y === null) return;
      d = Math.max(0, e.touches[0].clientY - y);
      dialog.style.transition = 'none'; dialog.style.transform = 'translateY(' + d + 'px)';
    }, { passive: true });
    const end = e => {
      if (y === null) return;
      y = null; dialog.style.transition = dialog.style.transform = '';
      if (d > DISMISS && e.type === 'touchend') dialog.close();
    };
    dialog.addEventListener('touchend', end);
    dialog.addEventListener('touchcancel', end);
  }

  window.AZM_APP_UI = { isApp: () => media.matches, pull, sheet };
})();
