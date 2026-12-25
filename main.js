(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };

  /* قائمة الهاتف */
  var btn = $('.menu-btn'), nav = $('#main-nav');
  function setOpen(open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); btn.focus(); }
  });

  /* التدريب القادم بتوقيت السعودية: [اليوم، بداية بالدقائق، نهاية بالدقائق] */
  var WEEK = [[6, 1140, 1230], [2, 1140, 1230], [4, 1080, 1170]];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function clock(m) { return (Math.floor(m / 60) % 12 || 12) + ':' + ('0' + m % 60).slice(-2); }
  function tick() {
    var now = Date.now() + 3 * 36e5, d = new Date(now), midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    var next = WEEK.map(function (s) {
      var day = midnight + ((s[0] - d.getUTCDay() + 7) % 7) * 864e5;
      if (day + s[2] * 6e4 <= now) day += 7 * 864e5;
      return { day: new Date(day), start: day + s[1] * 6e4, from: s[1], to: s[2] };
    }).sort(function (a, b) { return a.start - b.start; })[0];
    var left = Math.ceil((next.start - now) / 6e4), live = left <= 0;
    $('[data-next-label]').textContent = live ? 'التدريب جارٍ الآن' : 'التدريب القادم';
    $('[data-next-day]').textContent = DAYS[next.day.getUTCDay()] + ' ' + next.day.getUTCDate() + ' ' + MONTHS[next.day.getUTCMonth()];
    $('[data-next-time]').textContent = 'من ' + clock(next.from) + ' إلى ' + clock(next.to) + ' مساءً';
    $('.count').hidden = live;
    $('[data-d]').textContent = Math.floor(left / 1440);
    $('[data-h]').textContent = Math.floor(left % 1440 / 60);
    $('[data-m]').textContent = left % 60;
  }
  tick(); setInterval(tick, 15000);

  /* الجملة الكبيرة تتلوّن كلمة كلمة مع التمرير */
  var fill = $('.fill'), words = [];
  if (!calm) {
    fill.setAttribute('aria-label', fill.textContent);
    fill.innerHTML = fill.textContent.split(' ').map(function (w) { return '<span aria-hidden="true">' + w + '</span>'; }).join(' ');
    words = [].slice.call(fill.children);
  }

  var hero = $('.hero'), dock = $('.dock'), ticking = false;
  var links = [].map.call(nav.querySelectorAll('a'), function (a) { return { a: a, el: $(a.hash) }; });
  function update() {
    ticking = false;
    var vh = innerHeight, y = scrollY;
    if (!calm) {
      hero.style.setProperty('--dim', Math.min(.75, y / hero.offsetHeight).toFixed(3));
      var r = fill.getBoundingClientRect(), p = (vh * .85 - r.top) / (vh * .3 + r.height);
      words.forEach(function (w, i) { w.style.setProperty('--w', Math.max(0, Math.min(1, p * words.length * 1.15 - i)).toFixed(2)); });
    }
    dock.classList.toggle('show', y > hero.offsetHeight * .7);
    var mark = vh * .4, end = y + vh >= document.documentElement.scrollHeight - 4, now = null;
    links.forEach(function (l) { var b = l.el.getBoundingClientRect(); if (end ? l.a.hash === '#contact' : b.top <= mark && b.bottom > mark) now = l.a; });
    links.forEach(function (l) { if (l.a === now) l.a.setAttribute('aria-current', 'location'); else l.a.removeAttribute('aria-current'); });
  }
  function ask() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();

  /* الفيديو يعمل وهو ظاهر فقط */
  var clip = $('.shots video');
  if (calm || !('IntersectionObserver' in window)) clip.controls = true;
  else new IntersectionObserver(function (e) { if (e[0].isIntersecting) clip.play().catch(function () { clip.controls = true; }); else clip.pause(); }, { threshold: .25 }).observe(clip);

  /* عرض الصور مكبرة */
  var box = $('.lightbox'), boxImg = box.querySelector('img');
  document.querySelectorAll('[data-full]').forEach(function (shot) {
    shot.addEventListener('click', function () {
      boxImg.src = shot.getAttribute('data-full'); boxImg.alt = shot.querySelector('img').alt; box.showModal();
    });
  });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.lightbox-close')) box.close(); });
})();
