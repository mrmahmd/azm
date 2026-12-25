/* لوحات التحكم: كل لوحة تفتح على الشريط الأصفر، وفيه أهم حاجة لازم تتعمل الآن */
const ACT = {}, INPUT = {};
const tab = (v, d) => S.tab[v] || d;
const P = id => S.players.find(p => p.id === id);
const jb = (p, o = {}) => `<button type="button" class="jb ${o.cls || ''}" data-act="${o.act || 'open'}" data-v="${p.id}" ${o.attr || ''}>${jersey({ num: p.num, kind: o.kind || stOf(p)[1] })}<b>${esc(p.name)}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</button>`;
const seg2 = (act, items, cur) => `<div class="tabs2" role="group">${items.map(([k, t]) => `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div>`;
const bars = (rows, max, unit = '') => `<div class="bars">${rows.map(([t, v, c]) => `<div><span>${t}</span><u><i class="${c || ''}" style="width:${max ? Math.max(1.5, v / max * 100) : 0}%"></i></u><b>${num(v)}${unit}</b></div>`).join('')}</div>`;
const tbl = (h, rows, cls = '') => `<div class="scroll"><table class="${cls}"><thead><tr>${h.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tag = (t, c) => `<span class="st ${c}">${t}</span>`;
const empty = t => `<p class="empty">${t}</p>`;
const sec = (t, body, extra = '', cls = '') => `<section class="sec ${cls}"><div class="sech"><h2>${t}</h2>${extra}</div>${body}</section>`;
const nums4 = a => `<dl class="nums4">${a.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}</dd>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</dl>`;
const log = (t, who) => S.log.unshift({ t, who, d: 'الآن' });
const PRICE = m => m === 3 ? 900 : 345;

function shell(v, who, items, cur, title, body, extra = '') {
  const main = items.length > 5 ? items.slice(0, 4) : items, btn = ([k, t, n]) => `<button type="button" data-act="tab" data-v="${k}" ${k === cur ? 'aria-current="page"' : ''}><span>${t}</span>${n ? `<em>${n}</em>` : ''}</button>`;
  return `<div class="pan ${v}"><aside><a href="#home" class="plogo"><img src="img/azm-logo.webp" alt="أكاديمية عزم"></a><nav aria-label="أقسام اللوحة" data-keep="rail">${items.map(btn).join('')}</nav><div class="me"><b>${who}</b><a href="#login">${ic('out')}خروج</a></div></aside>
<main><header class="ph1"><h1>${title}</h1>${extra}</header>${body}<p class="demoN">الأسماء والأرقام تجريبية للعرض.</p></main>
<nav class="dockp" aria-label="التنقل">${main.map(btn).join('')}${items.length > 5 ? `<button type="button" data-act="menu" ${main.some(x => x[0] === cur) ? '' : 'aria-current="page"'}><span>المزيد</span></button>` : ''}</nav>
${S.menu ? `<div class="veil" data-act="close" data-self="1"><div class="sheet low" role="dialog" aria-label="كل الأقسام"><div class="mlist">${items.map(btn).join('')}</div></div></div>` : ''}${S.sheet !== null ? sheet(v) : ''}</div>`;
}
Object.assign(ACT, {
  tab: v => { S.tab[S.view] = v; S.menu = false; S.sheet = null; draw(false); }, menu: () => { S.menu = true; draw(); }, close: () => { S.menu = false; S.sheet = null; draw(); },
  open: v => { S.sheet = +v; draw(); const c = document.querySelector('.sheet .xb'); if (c) c.focus(); }, grp: v => { S.grp = v; draw(); }
});
INPUT.q = v => { S.q = v; draw(); };

/* بطاقة اللاعب: كل ما يخصه في مكان واحد */
function sheet(v) {
  const p = P(S.sheet); if (!p) return ''; const [t, c] = stOf(p), m = c === 'home' ? 'ok' : c;
  return `<div class="veil" data-act="close" data-self="1"><div class="sheet" role="dialog" aria-label="بطاقة ${esc(p.name)}"><button type="button" class="xb" data-act="close" aria-label="إغلاق">${ic('x')}</button><div class="stop">${jersey({ name: p.name, num: p.num, big: true, kind: c })}</div><div class="sbody"><h2>${esc(p.name)}</h2><p>${p.grp}، ${p.age} ${p.age > 10 ? 'سنة' : 'سنوات'} ${tag(t, m)}</p>
${nums4([['باقٍ على الاشتراك', p.left < 0 ? 'انتهى' : cnt(p.left, 'يوم واحد', 'يومان', 'أيام', 'يومًا')], ['الحضور', rate(p) + '%'], ['آخر تقييم', p.fresh ? 'جديد' : score(p.ev) + '%']])}
<h3>آخر 9 حصص</h3>${strip(p)}${p.fresh ? '' : `<h3>أقوى بنود التقييم</h3>${evBars(p, 3)}`}
<div class="row">${v === 'coach' ? `<button type="button" class="btn" data-act="evOpen" data-v="${p.id}">قيّم ${esc(p.name)}</button>` : `<button type="button" class="btn" data-act="remind" data-v="${p.id}">${S.renewed[p.id] ? 'أُرسل التذكير' : 'ذكّر ولي أمره بالتجديد'}</button><button type="button" class="btn line" data-act="mvGrp" data-v="${p.id}">انقله إلى ${p.grp === 'تحت 10' ? 'تحت 13' : 'تحت 10'}</button>`}</div></div></div></div>`;
}
const strip = p => `<div class="strip">${p.att.slice().reverse().map((a, i) => { const s = PAST[p.att.length - 1 - i]; return `<div title="${full(s.d)}">${jersey({ num: s.d.getDate(), kind: a === 'p' ? 'home' : a === 'e' ? 'soon' : 'out' })}<small>${a === 'p' ? 'حضر' : a === 'e' ? 'بعذر' : 'غاب'}</small></div>`; }).join('')}</div>`;
const evBars = (p, n) => { const ax = AX[p.grp]; return `<div class="evs">${p.ev.map((v, i) => [v, i]).sort((a, b) => n ? b[0] - a[0] : 0).slice(0, n || 99).map(([v, i]) => `<div><span>${ax[i]}</span><u aria-hidden="true">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= v ? k > p.prev[i] ? 'up' : 'on' : ''}"></i>`).join('')}</u><b>${LV[v]}</b></div>`).join('')}</div>`; };
Object.assign(ACT, {
  remind: v => { const p = P(+v); S.renewed[v] = 1; log(`تذكير بالتجديد لولي أمر ${p.name}`, 'المشرف العام'); draw(); toast(`سُجّل التذكير لولي أمر ${p.name}`); },
  mvGrp: v => { const p = P(+v); p.grp = p.grp === 'تحت 10' ? 'تحت 13' : 'تحت 10'; log(`نقل ${p.name} إلى ${p.grp}`, 'المشرف العام'); draw(); toast(`${p.name} الآن في ${p.grp}`); }
});

/* ================= ولي الأمر ================= */
const KIDS = [0, 17];
VIEWS.parent = () => {
  const c = tab('parent', 'today'), p = P(KIDS[S.kid]), n = NEXT[0], sh = shell;
  const items = [['today', 'اليوم'], ['level', 'مستواه'], ['sub', 'الاشتراك'], ['kit', 'الزي'], ['msg', 'الرسائل']];
  const sw = `<div class="kids">${KIDS.map((id, i) => `<button type="button" data-act="kid" data-v="${i}" aria-pressed="${i === S.kid}">${jersey({ num: P(id).num })}<b>${esc(P(id).name)}</b></button>`).join('')}<a href="#join" aria-label="أضف ابنًا آخر">${ic('plus')}</a></div>`;
  const best = p.ev.map((v, i) => [v - p.prev[i], v, i]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0], low = p.ev.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0])[0], ax = AX[p.grp], ex = S.excuse === p.id;
  const total = p.months * 30, T = { today: `أهلًا، هذا يوم ${esc(p.name)}`, level: `مستوى ${esc(p.name)}`, sub: `اشتراك ${esc(p.name)}`, kit: 'الزي الرسمي', msg: 'الرسائل' };
  const B = {
    today: () => `<div class="now two"><div class="nj">${jersey({ name: p.name, num: p.num, big: true, kind: ex ? 'out' : 'home' })}</div><div class="nt"><p>الحصة القادمة، ${inDays(n.i)}</p><h2>${full(n.d)}<br>${n.h[0]} مساءً</h2><p>${ex ? 'وصل اعتذارك للمدرب. نراه في الحصة التي بعدها.' : `ملعب حي الزهراء. تنتهي ${n.h[1]} مساءً.`}</p><div class="row"><button type="button" class="btn big" data-act="excuse" data-v="${p.id}">${ex ? 'سيحضر، ألغِ الاعتذار' : `${esc(p.name)} لن يحضر`}</button><a class="btn big line" href="${MAP}" target="_blank" rel="noopener">الطريق للملعب</a></div></div></div>
<div class="g2">${sec('آخر 9 حصص', strip(p), `<b class="bigp">${rate(p)}%</b>`)}${sec('الاشتراك', `<div class="life"><i style="width:${Math.max(2, p.left / total * 100)}%"></i></div><p class="lf"><b>باقٍ ${p.left} يومًا</b><span>ينتهي ${dm(day(p.left))}</span></p>`, `<button type="button" class="txt" data-act="tab" data-v="sub">جدّد مبكرًا</button>`)}</div>
${sec('من تقييم المدرب', `<div class="g3"><div class="say"><small>أكبر تحسّن</small><b>${ax[best[2]]}</b><span>من «${LV[best[1] - best[0]]}» إلى «${LV[best[1]]}»</span></div><div class="say"><small>نعمل عليه الآن</small><b>${ax[low[1]]}</b><span>${LV[low[0]]}</span></div><div class="say"><small>تمرين البيت</small><b>10 دقائق مع الكرة</b><span>تمرير على الحائط بالقدمين، 3 مرات في الأسبوع.</span></div></div>`, `<button type="button" class="txt" data-act="tab" data-v="level">التقييم كاملًا</button>`)}`,
    level: () => `<div class="now score"><b>${score(p.ev)}%</b><div><h2>${LV[Math.round(score(p.ev) / 20)]}</h2><p>المؤشر العام لبنود سن ${p.grp === 'تحت 10' ? '8–10 سنوات' : '11–13 سنة'}. التقييم السابق كان ${score(p.prev)}%.</p></div></div>${sec('كل البنود', evBars(p), '<span class="key"><i class="on"></i>المستوى السابق <i class="up"></i>ما أضافه هذا الشهر</span>')}${sec('كلمة المدرب', `<p class="quote">${esc(p.name)} ملتزم ويسمع التعليمات من أول مرة. هدفنا الشهر القادم: ${ax[low[1]]}، بتمارين قصيرة في أول كل حصة.</p>`)}`,
    sub: () => `<div class="now score"><b>${p.left}</b><div><h2>يومًا متبقية</h2><p>ينتهي الاشتراك ${full(day(p.left))}. التجديد المبكر يضاف بعد هذا التاريخ ولا يضيع منه يوم.</p></div></div><div class="g2 plans">${[1, 3].map(m => `<section class="sec pl"><h2>${m === 1 ? 'شهر' : '3 شهور'}</h2><p class="pn2">${PRICE(m)}<small> ريال</small></p><p>${m === 1 ? 'بدل 475 ريالًا' : '300 ريال للشهر، بدل 1425 ريالًا'}</p><a class="btn big ${m === 1 ? 'line' : ''}" href="${SALLA}" target="_blank" rel="noopener">جدّد ${m === 1 ? 'شهرًا' : '3 شهور'}</a></section>`).join('')}</div>${sec('الدفعات السابقة', tbl(['البيان', 'التاريخ', 'المبلغ'], [[p.months === 3 ? 'اشتراك 3 شهور' : 'اشتراك شهر', dm(day(p.left - total)), PRICE(p.months) + ' ريال'], ...(p.kit ? [['زي الأكاديمية، مقاس ' + p.size, dm(day(p.left - total + 2)), '99 ريالًا']] : [])]))}`,
    kit: () => `<div class="now two"><div class="nj">${jersey({ name: p.name, num: p.num, big: true })}</div><div class="nt"><h2>طقم التدريب والشراريب والشنطة</h2><p class="pn2">99<small> ريالًا</small></p><fieldset class="nums sm sz"><legend>المقاس</legend>${SIZES.map(z => `<button type="button" data-act="size" data-v="${z}" aria-pressed="${z === p.size}" dir="ltr">${z}</button>`).join('')}</fieldset><button type="button" class="btn big" data-act="buyKit" data-v="${p.id}">${S.kits.some(k => k.p === p.id && k.st === 'wait') ? 'الطلب عند المدرب' : 'اطلب الزي'}</button></div></div>${sec('طلبات الزي', S.kits.filter(k => k.p === p.id).length ? tbl(['المقاس', 'الحالة'], S.kits.filter(k => k.p === p.id).map(k => [k.size, k.st === 'done' ? tag('تم التسليم', 'ok') : tag('يستلمه من المدرب', 'soon')])) : empty('لا توجد طلبات بعد.'))}`,
    msg: () => sec('من الأكاديمية', `<ul class="list">${S.msgs.filter(m => m.to !== 'الطاقم').map(m => `<li><div><b>${esc(m.t)}</b><small>${m.d}</small></div></li>`).join('')}</ul>`, `<a class="btn" href="${WA}" target="_blank" rel="noopener">راسلنا على واتساب</a>`)
  };
  return sh('parent', 'حساب ولي الأمر', items, c, T[c], B[c](), sw);
};
Object.assign(ACT, {
  kid: v => { S.kid = +v; draw(); }, excuse: v => { S.excuse = S.excuse === +v ? false : +v; draw(); toast(S.excuse === false ? 'أُلغي الاعتذار' : 'وصل الاعتذار للمدرب'); },
  size: v => { P(KIDS[S.kid]).size = v; draw(); }, buyKit: v => { const p = P(+v); if (S.kits.some(k => k.p === p.id && k.st === 'wait')) return toast('الطلب مسجّل، يستلمه من المدرب.'); S.kits.unshift({ p: p.id, size: p.size, st: 'wait' }); draw(); toast('سُجّل الطلب. يستلمه من المدرب في الملعب.'); }
});

/* ================= المدرب ================= */
const inGrp = p => S.grp === 'الكل' || p.grp === S.grp;
const GR = [['الكل', 'الكل'], ['تحت 10', 'تحت 10'], ['تحت 13', 'تحت 13']];
const RK = { p: ['home', 'حاضر'], a: ['bad', 'غائب'], e: ['soon', 'بعذر'] };
VIEWS.coach = () => {
  const c = tab('coach', 'roll'), s = PAST[0], act = S.players.filter(p => p.left >= 0), todo = act.filter(p => !p.evDone), kw = S.kits.filter(k => k.st === 'wait');
  const items = [['roll', 'الحصة', S.rollSent ? 0 : 1], ['eval', 'التقييم', todo.length], ['squad', 'اللاعبون'], ['trials', 'التجارب', S.trials.filter(t => t.st === 'new').length], ['kits', 'الزي', kw.length], ['news', 'الإعلانات']];
  const T = { roll: `حصة ${full(s.d)}`, eval: 'تقييم الشهر', squad: 'اللاعبون', trials: 'الحصص التجريبية', kits: 'تسليم الزي', news: 'إعلان للأهالي' };
  const B = {
    roll: () => {
      const list = act.filter(inGrp), r = S.roll, k = x => act.filter(p => r[p.id] === x).length, left = act.length - k('p') - k('a') - k('e');
      return `<div class="now cnt"><div><b>${k('p')}</b><span>حاضر</span></div><div><b>${k('a')}</b><span>غائب</span></div><div><b>${k('e')}</b><span>بعذر</span></div><div class="lft"><b>${left}</b><span>لم يُسجّل</span></div><p>${S.rollSent ? 'اعتُمد الحضور، وظهر في حسابات أولياء الأمور.' : 'اضغط القميص: مرة حاضر، مرتين غائب، ثلاثًا بعذر.'}</p></div>
<div class="tools">${seg2('grp', GR, S.grp)}<button type="button" class="btn line" data-act="allIn">الباقون حاضرون</button></div>
<div class="rack">${list.map(p => { const x = r[p.id]; return jb(p, { act: 'mark', kind: x ? RK[x][0] : 'new', sub: x ? RK[x][1] : 'لم يُسجّل', cls: x || 'un', attr: `aria-label="${esc(p.name)}: ${x ? RK[x][1] : 'لم يُسجّل'}"` }); }).join('')}</div>
<div class="stick"><button type="button" class="btn big" data-act="sendRoll" ${left || S.rollSent ? 'disabled' : ''}>${S.rollSent ? 'تم اعتماد الحضور' : left ? `باقٍ ${kids(left)}` : 'اعتمد الحضور'}</button></div>${S.excuse !== false ? sec('اعتذارات الحصة القادمة', `<p>${esc(P(S.excuse).name)} لن يحضر ${full(NEXT[0].d)}.</p>`) : ''}`;
    },
    eval: () => {
      const p = P(S.evalId ?? (todo[0] || act[0]).id), ax = AX[p.grp], d = S.evDraft[p.id] || (S.evDraft[p.id] = {}), n = Object.keys(d).length;
      return `<div class="evw"><div class="evl"><p>${todo.length ? `باقٍ ${kids(todo.length)} بدون تقييم هذا الشهر` : 'انتهى تقييم الشهر'}</p><div data-keep="evl">${[...todo, ...act.filter(x => x.evDone)].map(x => jb(x, { act: 'evOpen', kind: x.evDone ? 'home' : 'new', cls: x.id === p.id ? 'sel' : '' })).join('')}</div></div>
<div class="evf"><div class="now two sm"><div class="nj">${jersey({ name: p.name, num: p.num, big: true })}</div><div class="nt"><h2>${esc(p.name)}</h2><p>${p.grp}، حضر ${rate(p)}% من حصصه. الخانة المحاطة هي مستواه الشهر الماضي.</p></div></div>
<div class="axs">${ax.map((a, i) => `<div role="group" aria-label="${a}"><span>${a}</span><div>${[1, 2, 3, 4, 5].map(k => `<button type="button" data-act="rate" data-v="${p.id}|${i}|${k}" class="${k <= (d[i] || 0) ? 'on' : ''} ${!p.fresh && k === p.ev[i] ? 'was' : ''}" aria-pressed="${d[i] === k}" aria-label="${LV[k]}">${k}</button>`).join('')}</div><b>${d[i] ? LV[d[i]] : ''}</b></div>`).join('')}</div>
<div class="stick"><button type="button" class="btn big" data-act="pubEv" data-v="${p.id}" ${n < ax.length ? 'disabled' : ''}>${n < ax.length ? `قيّمت ${n} من ${ax.length} بنود` : `انشر تقييم ${esc(p.name)}`}</button></div></div></div>`;
    },
    squad: () => wall('coach'),
    trials: () => trialsBoard(),
    kits: () => `<div class="now"><h2>${kw.length ? `جهّز ${cnt(kw.length, 'طقمًا واحدًا', 'طقمين', 'أطقم', 'طقمًا')} للحصة القادمة` : 'كل الأطقم وصلت لأصحابها'}</h2><div class="szs">${SIZES.map(z => { const n = kw.filter(k => k.size === z).length; return `<div class="${n ? '' : 'z'}"><b>${n}</b><span dir="ltr">${z}</span></div>`; }).join('')}</div></div>${sec('بانتظار التسليم', kw.length ? `<ul class="list">${kw.map(k => `<li><i class="mj">${jersey({ num: P(k.p).num })}</i><div><b>${esc(P(k.p).name)}</b><small>مقاس <bdi>${k.size}</bdi></small></div><button type="button" class="btn" data-act="giveKit" data-v="${k.p}">سلّمته</button></li>`).join('')}</ul>` : empty('لا يوجد زي بانتظار التسليم.'))}`,
    news: () => composer('المدرب', ['أولياء الأمور', 'تحت 10', 'تحت 13'])
  };
  return shell('coach', 'المدرب', items, c, T[c], B[c]());
};
Object.assign(ACT, {
  mark: v => { if (S.rollSent) return toast('الحضور معتمد. للتعديل راجع الدعم الفني.'); const x = S.roll[v]; S.roll[v] = !x ? 'p' : x === 'p' ? 'a' : x === 'a' ? 'e' : 'p'; draw(); },
  allIn: () => { if (S.rollSent) return; S.players.filter(p => p.left >= 0 && inGrp(p)).forEach(p => S.roll[p.id] = S.roll[p.id] || 'p'); draw(); },
  sendRoll: () => { S.rollSent = true; for (const id in S.roll) P(+id).att[0] = S.roll[id]; log(`اعتماد حضور ${full(PAST[0].d)}`, 'المدرب'); draw(); toast('اعتُمد الحضور'); },
  evOpen: v => { S.evalId = +v; S.sheet = null; S.tab.coach = 'eval'; if (S.view !== 'coach') location.hash = 'coach'; else draw(); },
  rate: v => { const [p, i, k] = v.split('|').map(Number); S.evDraft[p][i] = k; draw(); },
  pubEv: v => { const p = P(+v), d = S.evDraft[v]; p.prev = p.ev.slice(); p.ev = p.ev.map((_, i) => d[i]); p.evDone = true; p.fresh = false; S.evalId = null; log(`نشر تقييم ${p.name}`, 'المدرب'); draw(false); toast(`نُشر تقييم ${p.name} في حساب ولي أمره`); },
  giveKit: v => { S.kits.find(k => k.p === +v && k.st === 'wait').st = 'done'; P(+v).kit = true; log(`تسليم زي ${P(+v).name}`, 'المدرب'); draw(); toast('سُجّل التسليم'); }
});

function wall(role) {
  const f = tab('wallf', 'all'), q = S.q.trim(), ok = p => (f === 'all' || stOf(p)[1] === f) && inGrp(p) && (!q || p.name.includes(q) || String(p.num) === q), L = S.players.filter(ok), n = k => S.players.filter(p => stOf(p)[1] === k).length;
  return `<div class="tools"><label class="sbox">${ic('search')}<input id="q" class="search" data-in="q" value="${esc(S.q)}" placeholder="الاسم أو رقم القميص" aria-label="ابحث عن لاعب"></label>${seg2('grp', GR, S.grp)}</div>
<div class="legend">${[['all', 'الكل', S.players.length, ''], ['home', 'نشط', n('home'), 'k'], ['soon', 'ينتهي خلال 7 أيام', n('soon'), 'y'], ['bad', 'منتهي', n('bad'), 'o']].map(x => `<button type="button" data-act="wf" data-v="${x[0]}" aria-pressed="${f === x[0]}"><i class="${x[3]}"></i>${x[1]} <b>${x[2]}</b></button>`).join('')}</div>
<div class="rack">${L.map(p => jb(p, { sub: p.left < 0 ? 'انتهى ' + dm(day(p.left)) : 'حتى ' + dm(day(p.left)) })).join('') || empty('لا يوجد لاعب بهذا الاسم أو الرقم.')}</div>`;
}
ACT.wf = v => { S.tab.wallf = v; draw(); };

/* ================= المشرف العام ================= */
const CUR = MON[T0.getMonth()];
const fin = () => { const inc = S.players.filter(p => p.months * 30 - p.left <= 30 && p.left >= 0), sub = inc.reduce((a, p) => a + PRICE(p.months), 0), kit = S.kits.filter(k => k.st === 'done').length * 99, ex = S.exp.reduce((a, b) => a + b, 0); return { inc, sub, kit, ex, net: sub + kit - ex }; };
VIEWS.admin = () => {
  const c = tab('admin', 'today'), soon = S.players.filter(p => p.left >= 0 && p.left <= 7).sort((a, b) => a.left - b.left), F = fin(), done = S.players.filter(p => p.left < 0), actv = S.players.filter(p => p.left >= 0);
  const items = [['today', 'اليوم'], ['squad', 'المشتركون'], ['line', 'التجديد', soon.length], ['money', 'المالية'], ['kits', 'مبيعات الزي'], ['rep', 'التقارير'], ['log', 'السجل']];
  const T = { today: full(T0), squad: 'المشتركون', line: 'خط التجديد', money: `مالية ${CUR}`, kits: 'مبيعات الزي', rep: 'التقارير', log: 'سجل العمليات' };
  const avg = Math.round(actv.reduce((a, p) => a + rate(p), 0) / actv.length);
  const B = {
    today: () => `<div class="now adm"><div class="nt"><h2>${cnt(soon.length, 'اشتراك واحد ينتهي', 'اشتراكان ينتهيان', 'اشتراكات تنتهي', 'اشتراكًا ينتهي')} هذا الأسبوع</h2><p>قيمتها ${num(soon.reduce((a, p) => a + PRICE(p.months), 0))} ريال لو جدّد أصحابها بنفس المدة.</p><button type="button" class="btn big" data-act="remAll">ذكّر أولياء الأمور</button></div><div class="nr">${soon.map(p => jb(p, { kind: 'home', sub: S.renewed[p.id] ? 'أُرسل التذكير' : p.left === 0 ? 'اليوم' : cnt(p.left, 'باقٍ يوم', 'باقٍ يومان', 'أيام باقية', 'يومًا') })).join('')}</div></div>
${nums4([['مشترك نشط', actv.length, `${done.length} انتهى اشتراكهم`], ['متوسط الحضور', avg + '%', 'آخر 9 حصص'], ['إيراد ' + CUR, num(F.sub + F.kit), 'ريال'], ['صافي ' + CUR, num(F.net), 'ريال بعد المصروفات']])}
<div class="g2">${sec('يحتاج قرارك', `<ul class="list">${[[S.reqs.filter(r => r.st === 'review').length, 'طلبات تسجيل بانتظار المراجعة', 'support', 'راجعها'], [S.players.filter(p => !p.evDone && p.left >= 0).length, 'لاعبين بدون تقييم هذا الشهر', 'coach', 'افتح التقييم'], [S.rollSent ? 0 : 1, `حصة ${DAYS[PAST[0].d.getDay()]} لم يُعتمد حضورها`, 'coach', 'افتح الحصة']].filter(x => x[0]).map(x => `<li><b class="qn">${x[0]}</b><div><b>${x[1]}</b></div><a class="btn line" href="#${x[2]}">${x[3]}</a></li>`).join('')}</ul>`)}${sec('الحضور حصة بحصة', `<div class="cols">${PAST.slice().reverse().map((s, i) => { const k = PAST.length - 1 - i, a = actv.filter(p => p.att[k] === 'p').length; return `<div><b>${a}</b><i style="height:${a / actv.length * 130}px"></i><span>${s.d.getDate()}</span></div>`; }).join('')}</div>`, `<span class="key">من ${actv.length} لاعبًا</span>`)}</div>`,
    squad: () => wall('admin'),
    line: () => { const K = [['منتهي', p => p.left < 0], ['هذا الأسبوع', p => p.left >= 0 && p.left <= 7], ['الأسبوع القادم', p => p.left > 7 && p.left <= 14], ['خلال شهر', p => p.left > 14 && p.left <= 30], ['بعد شهر', p => p.left > 30]]; return `<p class="intro">كل قميص واقف في مكان انتهاء اشتراكه. اضغط القميص لتفتح بطاقته.</p><div class="rline">${K.map(([t, f], i) => { const L = S.players.filter(f).sort((a, b) => a.left - b.left); return `<div class="c${i}"><div class="stack2">${L.map(p => jb(p, { sub: S.renewed[p.id] ? 'ذُكّر' : dm(day(p.left)) })).join('')}</div><h2>${t}</h2><p>${kids(L.length)}، ${num(L.reduce((a, p) => a + PRICE(p.months), 0))} ريال</p></div>`; }).join('')}</div><button type="button" class="btn big" data-act="remAll">ذكّر من ينتهي هذا الأسبوع</button>`; },
    money: () => `<div class="now score fin"><b>${num(F.net)}</b><div><h2>ريال صافي ${CUR} حتى اليوم</h2><p>دخل ${num(F.sub + F.kit)} ريال، وخرج ${num(F.ex)} ريال.</p></div></div><div class="g2">${sec('الدخل', bars([['اشتراك 3 شهور', F.inc.filter(p => p.months === 3).length * 900], ['اشتراك شهر', F.inc.filter(p => p.months === 1).length * 345], ['الزي', F.kit]], 5400))}${sec('المصروفات', bars(CATS.map((t, i) => [t, S.exp[i], 'o']), 5400))}</div>${sec('سجّل مصروفًا', `<form class="exp" onsubmit="return false"><select id="exCat" class="sel" aria-label="الفئة">${CATS.map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select><input id="exAmt" class="search" inputmode="numeric" placeholder="المبلغ بالريال" aria-label="المبلغ بالريال"><button type="button" class="btn" data-act="addExp">أضف</button></form>`)}${sec(`اشتراكات ${CUR}`, tbl(['اللاعب', 'المدة', 'تاريخ الدفع', 'المبلغ'], F.inc.sort((a, b) => (b.left - b.months * 30) - (a.left - a.months * 30)).map(p => [esc(p.name), p.months === 3 ? '3 شهور' : 'شهر', dm(day(p.left - p.months * 30)), num(PRICE(p.months)) + ' ريال'])))}`,
    kits: () => { const d = S.kits.filter(k => k.st === 'done'), no = S.players.filter(p => !p.kit); return `<div class="now"><h2>${cnt(S.kits.length, 'طقم مُباع', 'طقمان مُباعان', 'أطقم مُباعة', 'طقمًا مُباعًا')}، ${num(S.kits.length * 99)} ريال</h2><div class="szs">${SIZES.map(z => { const n = S.kits.filter(k => k.size === z).length; return `<div class="${n ? '' : 'z'}"><b>${n}</b><span dir="ltr">${z}</span></div>`; }).join('')}</div></div>${sec('حركة الزي', tbl(['اللاعب', 'المقاس', 'المبلغ', 'الحالة'], S.kits.map(k => [esc(P(k.p).name), `<bdi>${k.size}</bdi>`, '99 ريالًا', k.st === 'done' ? tag('تم التسليم', 'ok') : tag('عند المدرب', 'soon')])))}${sec(`بدون زي: ${kids(no.length)}`, `<div class="rack sm">${no.map(p => jb(p, { kind: 'new' })).join('')}</div>`)}`; },
    rep: () => { const [h, r] = report(); return `<div class="tools">${seg2('rep', REPS, S.report)}<button type="button" class="btn" data-act="copyRep">انسخ الجدول لإكسل</button></div>${sec(REPS.find(x => x[0] === S.report)[1], tbl(h, r))}`; },
    log: () => logs()
  };
  return shell('admin', 'المشرف العام', items, c, T[c], B[c]());
};
const REPS = [['members', 'المشتركون'], ['att', 'الحضور'], ['renew', 'التجديد والانقطاع'], ['fin', 'المالي']];
function report() {
  if (S.report === 'att') return [['اللاعب', 'المجموعة', 'حضر', 'غاب', 'بعذر', 'النسبة'], S.players.map(p => [esc(p.name), p.grp, ...['p', 'a', 'e'].map(k => p.att.filter(x => x === k).length), rate(p) + '%'])];
  if (S.report === 'renew') return [['اللاعب', 'نهاية الاشتراك', 'المدة', 'القيمة عند التجديد'], S.players.filter(p => p.left <= 14).sort((a, b) => a.left - b.left).map(p => [esc(p.name), dm(day(p.left)), p.months === 3 ? '3 شهور' : 'شهر', num(PRICE(p.months)) + ' ريال'])];
  if (S.report === 'fin') { const F = fin(); return [['البند', 'المبلغ'], [['دخل الاشتراكات', num(F.sub)], ['دخل الزي', num(F.kit)], ...CATS.map((t, i) => ['مصروف: ' + t, num(S.exp[i])]), ['الصافي', num(F.net)]]]; }
  return [['اللاعب', 'الرقم', 'المجموعة', 'العمر', 'الحالة', 'ينتهي'], S.players.map(p => [esc(p.name), p.num, p.grp, p.age, tag(stOf(p)[0], stOf(p)[1] === 'home' ? 'ok' : stOf(p)[1]), dm(day(p.left))])];
}
const logs = () => sec('آخر العمليات', `<ul class="list">${[...S.log, { t: 'تسجيل زي مُباع', who: 'المدرب', d: 'أمس' }, { t: 'تعديل موعد الخميس إلى 6:00 مساءً', who: 'الدعم الفني', d: 'قبل 4 أيام' }].map(l => `<li><div><b>${esc(l.t)}</b><small>${l.who}، ${l.d}</small></div></li>`).join('')}</ul>`);
Object.assign(ACT, {
  remAll: () => { S.players.filter(p => p.left >= 0 && p.left <= 7).forEach(p => S.renewed[p.id] = 1); log('تذكير جماعي بالتجديد', 'المشرف العام'); draw(); toast('سُجّل التذكير لكل من ينتهي هذا الأسبوع'); },
  addExp: () => { const a = +document.getElementById('exAmt').value, i = +document.getElementById('exCat').value; if (!(a > 0)) return toast('اكتب المبلغ بالأرقام.'); S.exp[i] += a; log(`مصروف ${CATS[i]}: ${num(a)} ريال`, 'المشرف العام'); draw(); toast('أُضيف المصروف'); },
  rep: v => { S.report = v; draw(); },
  copyRep: () => { const t = [...document.querySelectorAll('.pan table tr')].map(r => [...r.cells].map(c => c.textContent).join('\t')).join('\n'); navigator.clipboard.writeText(t).then(() => toast('نُسخ الجدول، الصقه في إكسل'), () => toast('المتصفح منع النسخ')); }
});

/* ================= الدعم الفني ================= */
function trialsBoard() {
  return `<p class="intro">الطلبات مرتبة على الحصص القادمة، لتعرف من سيصل ومتى.</p><div class="board">${NEXT.slice(0, 4).map((s, i) => { const L = S.trials.filter(t => t.slot === i); return `<div><h2>${DAYS[s.d.getDay()]}<small>${dm(s.d)}، ${s.h[0]}</small></h2>${L.map(t => `<article><i class="mj">${jersey({ kind: t.st === 'ok' ? 'home' : 'new', num: t.age })}</i><div><b>${esc(t.name)}</b><small>${t.age} ${t.age > 10 ? 'سنة' : 'سنوات'}</small></div>${t.st === 'ok' ? tag('مؤكد', 'ok') : `<button type="button" class="btn" data-act="okTrial" data-v="${t.id}">أكّد الموعد</button>`}</article>`).join('') || empty('لا توجد طلبات')}</div>`; }).join('')}</div>`;
}
const DRAFT = { to: 'أولياء الأمور', t: 'حصة السبت في موعدها', b: 'نراكم الساعة 7:00 مساءً في ملعب حي الزهراء. لا تنسوا الماء.' };
const composer = (who, to) => `<div class="g2 cmp"><div class="sec"><div class="fld"><label>يصل إلى</label>${seg2('msgTo', to.map(x => [x, x]), DRAFT.to)}</div><div class="fld"><label for="mT">العنوان</label><input id="mT" data-in="mT" maxlength="45" value="${esc(DRAFT.t)}"></div><div class="fld"><label for="mB">النص</label><textarea id="mB" data-in="mB" rows="4" maxlength="180">${esc(DRAFT.b)}</textarea></div><button type="button" class="btn big" data-act="sendMsg" data-v="${who}">أرسل الإشعار</button></div><div class="lock" aria-label="شكل الإشعار على الجوال"><p>${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p><div><img src="img/azm-logo.webp" alt=""><span><b id="pvT">${esc(DRAFT.t)}</b><span id="pvB">${esc(DRAFT.b)}</span></span></div></div></div>${sec('أُرسل سابقًا', `<ul class="list">${S.msgs.map(m => `<li><div><b>${esc(m.t)}</b><small>${m.to}، ${m.d}</small></div></li>`).join('')}</ul>`)}`;
INPUT.mT = v => { DRAFT.t = v; document.getElementById('pvT').textContent = v; }; INPUT.mB = v => { DRAFT.b = v; document.getElementById('pvB').textContent = v; }; INPUT.accQ = v => { S.accQ = v; draw(); };
const APP = p => p.id % 5 === 1 ? 2 : p.id % 4 === 2 ? 1 : 0, AT = ['التطبيق والتنبيهات تعمل', 'مثبّت بدون تنبيهات', 'لم يثبّته بعد'];
const SET = { m1: 345, m3: 900, kit: 99 };
VIEWS.support = () => {
  const c = tab('support', 'reqs'), rv = S.reqs.filter(r => r.st === 'review'), nt = S.trials.filter(t => t.st === 'new').length;
  const items = [['reqs', 'الطلبات', rv.length], ['trials', 'التجارب', nt], ['acc', 'الحسابات'], ['push', 'الإشعارات'], ['app', 'التطبيق'], ['set', 'الإعدادات'], ['log', 'السجل']];
  const T = { reqs: 'طلبات التسجيل', trials: 'الحصص التجريبية', acc: 'الحسابات', push: 'إشعار جديد', app: 'تركيب التطبيق', set: 'إعدادات الأكاديمية', log: 'سجل العمليات' };
  const card = r => `<article class="rq"><div class="rj">${r.kids.map((k, i) => `<i class="mj">${jersey({ kind: r.st === 'done' ? 'home' : 'new', num: (r.nums || [])[i] ?? '' })}</i>`).join('')}</div><div><b>${r.kids.map(esc).join(' و')}</b><small>طلب <bdi>${esc(r.ord)}</bdi>، ${r.months === 3 ? '3 شهور' : 'شهر'}</small>${r.why ? `<small class="why">${r.why}</small>` : ''}</div>${r.st === 'done' ? '' : `<div class="row"><button type="button" class="btn" data-act="okReq" data-v="${r.id}">${r.st === 'missing' ? 'اكتمل، اقبله' : 'اقبل'}</button>${r.st === 'review' ? `<button type="button" class="btn line" data-act="noReq" data-v="${r.id}">ناقص</button>` : ''}</div>`}</article>`;
  const col = (t, st) => { const L = S.reqs.filter(r => r.st === st); return `<div><h2>${t}<small>${L.length}</small></h2>${L.map(card).join('') || empty('لا يوجد شيء هنا')}</div>`; };
  const ac = S.players.filter(p => !S.accQ || p.name.includes(S.accQ.trim()));
  const B = {
    reqs: () => `<div class="now adm"><div class="nt"><h2>${rv.length ? `${cnt(rv.length, 'طلب واحد ينتظر', 'طلبان ينتظران', 'طلبات تنتظر', 'طلبًا ينتظر')} موافقتك` : 'لا توجد طلبات معلّقة'}</h2><p>عند القبول يظهر اللاعب فورًا عند المدرب والمشرف، ويفتح حساب ولي أمره.</p></div></div><div class="board b3">${col('للمراجعة', 'review')}${col('بيانات ناقصة', 'missing')}${col('تم القبول', 'done')}</div>`,
    trials: () => trialsBoard(),
    acc: () => `<div class="tools"><label class="sbox">${ic('search')}<input id="accQ" class="search" data-in="accQ" value="${esc(S.accQ)}" placeholder="اسم اللاعب" aria-label="ابحث في الحسابات"></label></div>${sec('الطاقم', tbl(['الحساب', 'الدور', 'الحالة'], [['المدرب', 'مدرب', tag('نشط', 'ok')], ['المشرف', 'مشرف عام', tag('نشط', 'ok')]]))}${sec('أولياء الأمور', tbl(['ولي أمر اللاعب', 'التطبيق', 'إجراء'], ac.slice(0, 12).map(p => [esc(p.name), AT[APP(p)], `<button type="button" class="txt" data-act="reset" data-v="${p.id}">رابط كلمة مرور</button>`])))}`,
    push: () => composer('الدعم الفني', ['أولياء الأمور', 'الطاقم']),
    app: () => { const g = [0, 1, 2].map(k => S.players.filter(p => APP(p) === k)); return `<div class="now score"><b>${Math.round(g[0].length / S.players.length * 100)}%</b><div><h2>تصلهم التنبيهات</h2><p>${g[2].length} لم يثبّتوا التطبيق، و${g[1].length} ثبّتوه وأوقفوا التنبيهات.</p></div></div><div class="board b3">${[2, 1, 0].map(k => `<div><h2>${AT[k]}<small>${g[k].length}</small></h2><div class="rack sm">${g[k].map(p => jb(p, { kind: ['home', 'soon', 'new'][k] })).join('')}</div></div>`).join('')}</div>`; },
    set: () => `<div class="g2">${sec('الأسعار بالريال', `<div class="fg one">${[['m1', 'اشتراك شهر'], ['m3', 'اشتراك 3 شهور'], ['kit', 'الزي']].map(([k, t]) => `<div class="fld"><label for="s_${k}">${t}</label><input id="s_${k}" inputmode="numeric" data-in="set" data-k="${k}" value="${SET[k]}"></div>`).join('')}</div>`)}${sec('المجموعات والمواعيد', tbl(['المجموعة', 'السن', 'اللاعبون'], [['تحت 10', '8–10', S.players.filter(p => p.grp === 'تحت 10').length], ['تحت 13', '11–13', S.players.filter(p => p.grp === 'تحت 13').length]]) + tbl(['اليوم', 'من', 'إلى'], [6, 2, 4].map(d => [DAYS[d], HOURS[d][0] + ' مساءً', HOURS[d][1] + ' مساءً'])))}</div><button type="button" class="btn big" data-act="saveSet">احفظ</button>`,
    log: () => logs()
  };
  return shell('support', 'الدعم الفني', items, c, T[c], B[c]());
};
INPUT.set = (v, e) => { SET[e.dataset.k] = v; };
Object.assign(ACT, {
  okReq: v => { const r = S.reqs.find(x => x.id === v); r.st = 'done'; r.why = ''; r.nums = r.nums || r.kids.map((_, i) => 23 + S.players.length - 18 + i); r.kids.forEach((k, i) => S.players.push({ id: S.players.length, name: k, num: r.nums[i], grp: 'تحت 10', age: 9, left: r.months * 30, months: r.months, size: 'XS', kit: false, att: ['p'], ev: AX['تحت 10'].map(() => 1), prev: AX['تحت 10'].map(() => 1), evDone: false, fresh: true })); log(`قبول طلب ${r.kids.join(' و')}`, 'الدعم الفني'); draw(); toast(`${r.kids.join(' و')} الآن في قائمة المدرب والمشرف`); },
  noReq: v => { const r = S.reqs.find(x => x.id === v); r.st = 'missing'; r.why = 'بانتظار ولي الأمر'; draw(); toast('نُقل إلى البيانات الناقصة'); },
  okTrial: v => { const t = S.trials.find(x => x.id === v); t.st = 'ok'; log(`تأكيد حصة ${t.name} التجريبية`, 'الدعم الفني'); draw(); toast(`تأكد موعد ${t.name}`); },
  msgTo: v => { DRAFT.to = v; draw(); }, sendMsg: v => { if (!DRAFT.t.trim()) return toast('اكتب عنوان الإشعار.'); S.msgs.unshift({ to: DRAFT.to, t: DRAFT.t, d: 'الآن' }); log(`إشعار: ${DRAFT.t}`, v); draw(); toast('في النموذج فقط: لم يُرسل إشعار حقيقي'); },
  reset: v => { log(`رابط كلمة مرور لولي أمر ${P(+v).name}`, 'الدعم الفني'); toast('جُهّز الرابط لإرساله عبر واتساب'); }, saveSet: () => { log('تعديل إعدادات الأكاديمية', 'الدعم الفني'); toast('حُفظت الإعدادات'); }
});
