/* القميص: وحدة التصميم الأساسية. كل لاعب في المنصة = قميص باسمه ورقمه، وشكل القميص هو حالته. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WORD = 'M63 383Q59 347 55 306Q51 264 48 224Q44 184 42 150Q40 116 40 94Q40 27 58 -34Q77 -96 113 -144Q149 -193 201 -221Q253 -249 320 -249Q339 -249 373 -241Q407 -233 455 -218Q503 -202 562 -180Q622 -159 691 -131L649 37Q599 26 548 15Q496 4 450 -5Q404 -14 370 -19Q336 -24 320 -24Q299 -24 279 -14Q259 -3 246 23Q233 49 233 94Q233 113 236 146Q238 179 242 220Q246 261 250 303Q255 345 258 383ZM649 37 457 -34Q486 -77 501 -126Q516 -176 516 -226Q516 -284 498 -311Q480 -338 450 -338Q430 -338 406 -326Q382 -314 356 -292Q331 -269 304 -237L132 -351Q159 -386 190 -422Q222 -459 260 -490Q298 -521 344 -540Q391 -559 447 -559Q508 -559 556 -535Q605 -511 639 -468Q673 -424 691 -364Q709 -304 709 -231Q709 -160 692 -90Q676 -20 649 37ZM1022 0V-225H1179V0ZM739 82Q792 79 820 69Q849 59 860 42Q871 25 871 1V-537H1064V1Q1064 86 1028 150Q993 214 928 252Q864 289 775 295ZM1179 0V-225Q1187 -225 1193 -194Q1199 -164 1199 -114Q1199 -62 1193 -31Q1187 0 1179 0ZM968 -640Q922 -640 893 -668Q864 -697 864 -743Q864 -789 893 -818Q922 -847 968 -847Q1014 -847 1043 -818Q1072 -789 1072 -743Q1072 -697 1043 -668Q1014 -640 968 -640ZM1581 -67Q1493 -67 1420 -91Q1348 -115 1305 -166Q1262 -218 1262 -299Q1262 -361 1288 -408Q1314 -454 1358 -485Q1402 -516 1459 -532Q1516 -547 1577 -547Q1628 -547 1678 -535Q1729 -523 1770 -499L1685 -311Q1660 -316 1632 -319Q1603 -322 1577 -322Q1512 -322 1484 -305Q1455 -288 1455 -266Q1455 -256 1464 -246Q1473 -237 1500 -231Q1528 -225 1581 -225ZM1179 0V-225H1776V0ZM1179 0Q1171 0 1165 -31Q1159 -62 1159 -114Q1159 -164 1165 -194Q1171 -225 1179 -225Z';
const word = (cls = '', style = '') => `<svg class="${cls}" style="${style}" viewBox="40 -847 1736 1230" aria-hidden="true"><path d="${WORD}"/></svg>`;
let jid = 0;
const BODY = 'M64 20 Q100 40 136 20 L176 38 Q190 60 198 94 L166 106 L158 84 Q157 150 163 206 Q100 218 37 206 Q43 150 42 84 L34 106 L2 94 Q10 60 24 38 Z';
/* kind: home (أسود) · soon (أصفر) · out (إطار فقط) · bad (برتقالي) · new (إطار متقطع) */
function jersey({ name = '', num = '', kind = 'home', big = false } = {}) {
  const id = 'j' + (++jid), K = '#15130F', Y = '#FFC21A', O = '#FF5A1F';
  const c = { home: [K, Y, '#fff', '#8C8A84', Y], soon: [Y, K, '#fff', '#8a6a12', K], bad: [O, K, '#fff', '#a5330b', K] }[kind];
  const label = big ? `<text x="100" y="${name ? 74 : 74}" class="jn" style="font-size:${Math.min(23, 132 / Math.max(4, name.length) * 1.55)}px" text-anchor="middle" fill="${c ? c[4] : K}" data-jn>${esc(name)}</text>` : '';
  const n = `<text x="100" y="${big ? 152 : 146}" class="jd" text-anchor="middle" style="font-size:${big ? 82 : 86}px" fill="${c ? (kind === 'home' ? '#fff' : K) : 'currentColor'}" ${c ? '' : 'opacity=".55"'} data-jd>${esc(num)}</text>`;
  if (!c) return `<svg class="jersey" viewBox="0 0 200 220" aria-hidden="true"><path d="${BODY}" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" ${kind === 'new' ? 'stroke-dasharray="11 9"' : 'opacity=".45"'}/>${n}${label}</svg>`;
  return `<svg class="jersey" viewBox="0 0 200 220" aria-hidden="true"><defs><clipPath id="${id}"><path d="${BODY}"/></clipPath></defs>
<g clip-path="url(#${id})"><path fill="${c[0]}" d="M0 0h200v220H0z"/>
<path fill="${c[1]}" d="M30 150 62 214 38 220 24 170zM12 40 30 34 22 72 4 88zM196 74 186 52 168 100 178 106z"/><path fill="${c[2]}" d="M36 146 80 220 70 220 30 158zM190 62 182 48 166 88 170 94z"/><path fill="${c[3]}" d="M168 168 118 220 176 220zM16 58 26 40 38 60 30 84z" opacity=".8"/><path fill="${c[1]}" d="M170 184 136 220 150 220 172 198z"/>
<path fill="none" stroke="${c[1]}" stroke-width="7" d="M2 94 34 106M198 94 166 106M37 206Q100 218 163 206"/></g>
<path d="${BODY}" fill="none" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/><path fill="none" stroke="${c[1]}" stroke-width="6" stroke-linecap="round" d="M66 23Q100 42 134 23"/>${big ? `<text x="100" y="48" class="jt" text-anchor="middle" fill="${c[4]}">AZM ACADEMY</text>` : ''}${label}${n}</svg>`;
}
const I = p => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="${p}"/></svg>`;
const IC = {
  next: 'M19 12H5M11 5l-7 7 7 7', back: 'M5 12h14M13 5l7 7-7 7', check: 'M4 12.5 9.5 18 20 6.5', x: 'M5 5l14 14M19 5 5 19', plus: 'M12 4v16M4 12h16', menu: 'M3 6h18M3 12h18M3 18h18',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21', out: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', pin: 'M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 7v4'
};
const ic = k => I(IC[k]);

/* ===== التواريخ ===== */
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const T0 = new Date(); T0.setHours(12, 0, 0, 0);
const day = n => { const d = new Date(T0); d.setDate(d.getDate() + n); return d; };
const dm = d => d.getDate() + ' ' + MON[d.getMonth()];
const full = d => DAYS[d.getDay()] + ' ' + dm(d);
const HOURS = { 6: ['7:00', '8:30'], 2: ['7:00', '8:30'], 4: ['6:00', '7:30'] };
const sessions = (from, step, n) => { const o = []; for (let i = from; o.length < n; i += step) if (HOURS[day(i).getDay()]) o.push({ i, d: day(i), h: HOURS[day(i).getDay()] }); return o; };
const NEXT = sessions(0, 1, 6), PAST = sessions(-1, -1, 9);
const inDays = n => n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`;
const num = n => n < 0 ? `<bdi dir="ltr">${Number(n).toLocaleString('en-US')}</bdi>` : Number(n).toLocaleString('en-US');
const cnt = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
const kids = n => n === 0 ? 'لا أحد' : cnt(n, 'لاعب واحد', 'لاعبان', 'لاعبين', 'لاعبًا');

/* ===== بيانات تجريبية: أسماء وأرقام للعرض فقط، ليست لمشتركين حقيقيين ===== */
const AX = {
  'تحت 10': ['السرعة', 'الرشاقة وتغيير الاتجاه', 'التوازن', 'التحكم في الكرة والاستلام', 'المراوغة البسيطة', 'التمرير', 'التسديد', 'التحرك بدون كرة', 'اللعب مع الفريق', 'الالتزام والانضباط'],
  'تحت 13': ['السرعة', 'الرشاقة', 'التحمل', 'الاستلام تحت ضغط', 'المراوغة والاختراق', 'التمرير بأنواعه', 'الإنهاء على المرمى', 'اتخاذ القرار', 'التمركز والتحرك بدون كرة', 'التركيز والثقة']
};
const LV = ['', 'بداية الطريق', 'في طور التطور', 'مستوى جيد', 'مستوى متقدم', 'متميز'];
const SIZES = ['XXXS', 'XXS', 'XS', 'S', 'M'], CATS = ['المكافآت والرواتب', 'الإيجار', 'الأطقم', 'أدوات التدريب', 'التسويق'];
const RAW = [['سالم', 7, 0, 41, 3], ['نواف', 10, 0, 3, 1], ['راكان', 9, 1, 63, 3], ['تركي', 4, 0, 18, 1], ['بدر', 11, 1, -4, 1], ['مشعل', 8, 1, 6, 3], ['ريان', 17, 0, 27, 1], ['زياد', 5, 0, 70, 3], ['أنس', 14, 1, 12, 1], ['يزن', 6, 0, 1, 1], ['مالك', 20, 1, 55, 3], ['هادي', 3, 0, 23, 1], ['جواد', 21, 1, 9, 1], ['إياد', 2, 0, 48, 3], ['وسام', 18, 1, -9, 1], ['سيف', 13, 0, 29, 1], ['لؤي', 22, 1, 36, 3], ['فارس', 1, 0, 15, 1]];
const players = RAW.map(([name, n, g, left, months], i) => ({
  id: i, name, num: n, grp: g ? 'تحت 13' : 'تحت 10', age: g ? 11 + i % 3 : 8 + i % 2, left, months, size: SIZES[1 + (i * 3) % 4], kit: i % 4 !== 1,
  att: PAST.map((_, k) => (i * 7 + k * 5) % 11 === 0 ? 'e' : (i * 5 + k * 3) % 9 === 0 ? 'a' : 'p'), ev: AX[g ? 'تحت 13' : 'تحت 10'].map((_, k) => 2 + (i * 3 + k * 5) % 4), prev: AX['تحت 10'].map((_, k) => Math.max(1, 1 + (i * 3 + k * 5) % 4 + ((i + k) % 3 ? 0 : 1))), evDone: i % 3 !== 1
}));
const S = {
  view: 'home', name: '', num: 7, plan: 3, tab: {}, kid: 0, sheet: null, toast: '', menu: false,
  players, roll: { 0: 'p', 1: 'p', 2: 'p', 3: 'e', 5: 'p', 6: 'a', 7: 'p', 8: 'p', 9: 'p' }, rollSent: false, grp: 'الكل', q: '', evalId: null, evDraft: { 1: { 0: 4, 1: 2, 2: 4, 3: 3 } }, excuse: false,
  trial: { step: 1, slot: 0, age: '', parent: '', phone: '' }, join: { step: 1, order: '', phone: '', me: '', kids: [{ name: '', num: 7, birth: '' }], at: 0 }, login: { role: 'parent' },
  reqs: [{ id: 'r1', kids: ['عمر'], months: 3, ord: '1042', st: 'review' }, { id: 'r2', kids: ['ماجد', 'رائد'], months: 1, ord: '1043', st: 'review' }, { id: 'r3', kids: ['حاتم'], months: 1, ord: '1039', st: 'missing', why: 'تاريخ الميلاد ناقص' }],
  trials: [{ id: 't1', name: 'كريم', age: 9, slot: 0, st: 'new' }, { id: 't2', name: 'سامر', age: 12, slot: 1, st: 'new' }, { id: 't3', name: 'وائل', age: 8, slot: 0, st: 'ok' }],
  kits: [{ p: 3, size: 'XS', st: 'wait' }, { p: 9, size: 'XXS', st: 'wait' }, { p: 12, size: 'S', st: 'wait' }, { p: 0, size: 'XS', st: 'done' }, { p: 2, size: 'M', st: 'done' }],
  exp: [2000, 1500, 540, 310, 250], renewed: {}, msgs: [{ to: 'أولياء الأمور', t: 'تذكير بموعد الحصة القادمة', d: 'أُرسل أمس' }], report: 'members', accQ: '', log: []
};
const stOf = p => p.left < 0 ? ['منتهي', 'bad'] : p.left <= 7 ? ['ينتهي قريبًا', 'soon'] : ['نشط', 'home'];
const rate = p => { const n = p.att.filter(x => x !== 'e'); return Math.round(n.filter(x => x === 'p').length / n.length * 100); };
const score = ev => Math.round(ev.reduce((a, b) => a + b, 0) / ev.length / 5 * 100);
