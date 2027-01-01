'use strict';
/* Obsah (názvy miestností, kamery, hodnoty) posiela Home Assistant. V tomto súbore je iba vzhľad a ovládanie. */
const $ = (i) => document.getElementById(i);
const FAV = [['cz.sledovanitv.android', 'SledovanieTV', '#4C8DFF,#2A5BE0'], ['com.amazon.firetv.youtube', 'YouTube', '#4A6BA8,#2B4373'], ['com.netflix.ninja', 'Netflix', '#C93446,#8A1E35'], ['org.videolan.vlc', 'VLC', '#C06C1E,#8D4610']];
const MORE = [['web:voyo', 'Voyo', '#8A55E0,#5B33A8']];
const SKY = { 'clear-night': 'Jasno', cloudy: 'Oblačno', fog: 'Hmla', hail: 'Krúpy', lightning: 'Búrka', 'lightning-rainy': 'Búrka s dažďom', partlycloudy: 'Polooblačno', pouring: 'Silný dážď', rainy: 'Dážď', snowy: 'Sneženie', 'snowy-rainy': 'Dážď so snehom', sunny: 'Slnečno', windy: 'Veterno', 'windy-variant': 'Veterno', exceptional: 'Výstraha' };
const P = {
  home: 'M4 15L16 5l12 10M7 13v14h18V13M13 27v-8h6v8', bolt: 'M18 3L6 18h9l-2 11 13-16h-9z', rooms: 'M5 5h9v9H5zM18 5h9v9h-9zM5 18h9v9H5zM18 18h9v9h-9z', cam: 'M4 9h17v14H4zM21 14l7-4v12l-7-4', tv: 'M4 6h24v16H4zM11 27h10',
  bulb: 'M12 23h8M13 28h6M12 23c0-4-4-5-4-11a8 8 0 0 1 16 0c0 6-4 7-4 11', lock: 'M7 14h18v14H7zM11 14V9a5 5 0 0 1 10 0v5', music: 'M13 25V7l15-3v18M13 25a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM28 22a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', bin: 'M5 9h22M12 9V5h8v4M8 9l1.5 18h13L24 9M13 14v8M19 14v8',
  cloud: 'M9 25h14a6 6 0 0 0 1-12 9 9 0 0 0-17-1 6.5 6.5 0 0 0 2 13z', temp: 'M20 18V7a4 4 0 0 0-8 0v11a7 7 0 1 0 8 0zM16 12v11', fire: 'M16 3c1 6 8 8 8 16a8 8 0 0 1-16 0c0-4 3-5 3-9 3 1 4 3 4 5 2-3 2-7 1-12z', net: 'M12 4h8v7h-8zM3 21h8v7H3zM21 21h8v7h-8zM16 11v5M7 21v-5h18v5',
  prev: 'M24 6L11 16l13 10zM7 6v20', next: 'M8 6l13 10L8 26zM25 6v20', pause: 'M11 6v20M21 6v20', play: 'M10 5l16 11-16 11z', power: 'M16 4v11M9 8a10 10 0 1 0 14 0', left: 'M20 6L10 16l10 10', right: 'M12 6l10 10-10 10', minus: 'M7 16h18', plus: 'M7 16h18M16 7v18'
};
const svg = (n, s = 32, w = 2.7) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`;
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ok = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
const f = (v, d) => ok(v) ? Number(v).toLocaleString('sk-SK', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−') : '–';
const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; };
let S = null, X = {}, H = null, active = true, det = null;
const focusStack = [], pend = {};

/* ---------- aplikácie ---------- */
function appButton(pkg, name, colors) {
  const b = el('button', 'app'); b.dataset.k = 'app:' + pkg;
  if (colors) { b.style.background = 'linear-gradient(135deg,' + colors + ')'; b.style.boxShadow = '0 0 26px -2px ' + colors.split(',')[0] + '66'; }
  if (pkg === 'web:voyo') {
    b.innerHTML = '<span class="g">' + svg('play', 34) + '</span>'; b.append(el('span', '', name));
    b.onclick = () => { if (!TV.voyo()) toast('Prehliadač Silk nie je nainštalovaný'); };
    return b;
  }
  const i = el('img'); i.src = 'icon/' + pkg; i.alt = ''; i.onerror = () => { i.style.visibility = 'hidden'; };
  b.append(i, el('span', '', name));
  b.onclick = () => { if (!TV.launch(pkg)) toast(name + ' nie je nainštalovaná'); };
  return b;
}
function iconButton(name, icon, fn) { const b = el('button', 'app'); b.dataset.k = 'i:' + name; b.innerHTML = '<span class="g">' + svg(icon, 34) + '</span>'; b.append(el('span', '', name)); b.onclick = fn; return b; }
function openAll() {
  const g = $('allg'); g.textContent = '';
  JSON.parse(TV.apps()).sort((a, b) => a.name.localeCompare(b.name, 'sk')).forEach((a) => g.append(appButton(a.pkg, a.name)));
  g.append(iconButton('Nastavenia Fire TV', 'rooms', () => TV.settings()), iconButton('Obrazovka Amazonu', 'home', () => TV.amazon()));
  const p = g.parentNode; p.y = 0; p.style.transform = ''; open('all', g.firstChild);
}

/* ---------- stránky ---------- */
const PAGES = [['home', 'Domov', 'home'], ['en', 'Energie', 'bolt'], ['dom', 'Dom', 'rooms'], ['cam', 'Kamery', 'cam'], ['med', 'Médiá', 'tv']];
let page = 'home'; const last = {};
PAGES.forEach(([id, name, icon]) => { const b = el('button', ''); b.dataset.page = id; b.innerHTML = svg(icon, 40, 2.6) + '<span>' + name + '</span>'; b.onclick = () => { const t = firstIn(id); if (t) focus(t); }; $('rail').append(b); });
const railBtn = (id) => document.querySelector('#rail [data-page="' + id + '"]');
const buttons = (root) => [...root.querySelectorAll('button')].filter((b) => b.offsetParent !== null);
const firstIn = (id) => { const l = last[id]; return l && l.isConnected && l.offsetParent !== null ? l : $('p-' + id).querySelector('#apps button,.pl,#cams .cam') || buttons($('p-' + id))[0]; };
function go(id) {
  if (page !== id) $('p-' + page).hidden = true;
  page = id; $('p-' + id).hidden = false;
  document.querySelectorAll('#rail button').forEach((b) => b.classList.toggle('on', b.dataset.page === id));
  draw(); if (id === 'en') wantHistory(15); cams();
}
/* Otvorí stránku a dá kurzor do jej obsahu. */
function jump(id) { go(id); delete last[id]; scrollPage($('p-' + id), 0); const t = firstIn(id); if (t) focus(t); }
function scrollPage(p, y) { if (p.y === y) return; p.y = y; p.style.transform = y ? 'translateY(' + -y + 'px)' : ''; }
function focus(e) {
  e.focus({ preventScroll: true });
  const p = e.closest('.page'); if (!p) return;
  if (p.parentNode.tagName === 'MAIN') last[page] = e;
  let top = 0; for (let n = e; n && n !== p; n = n.offsetParent) top += n.offsetTop;
  const H0 = e.offsetHeight, max = Math.max(0, p.offsetHeight - 1080), foot = edit ? 140 : 40; let y = p.y || 0;
  if (top + H0 + foot > y + 1080) y = top + H0 + foot - 1080;
  if (top - 40 < y) y = top - 40;
  if (top < 330) y = 0;
  scrollPage(p, Math.max(0, Math.min(edit ? max + 100 : max, y)));
}

/* ---------- prekrytia ---------- */
const OVER = ['ask', 'video', 'dim', 'sheet', 'room', 'all', 'det'];
const top_ = () => OVER.find((i) => !$(i).hidden);
function open(id, to) { focusStack.push(document.activeElement); $(id).hidden = false; const e = typeof to === 'function' ? to() : to; if (e) focus(e); }
function close(id) {
  $(id).hidden = true; if (id === 'video') $('video').textContent = ''; if (id === 'det') det = null; if (id === 'room') roomK = null;
  const b = focusStack.pop(), k = b && b.dataset && b.dataset.k;
  if (b && b.isConnected && b !== document.body) focus(b);
  else { const root = top_() ? $(top_()) : $('p-' + page), t = buttons(root), m = k && t.find((e) => e.dataset.k === k); if (m || t[0]) focus(m || t[0]); }
  if (!top_()) cams();
}
function back() {
  const t = top_(); if (t) return close(t);
  if (edit) return endEdit(false);
  if (page !== 'home') jump('home');
}
function goHome() { if (edit) endEdit(false); while (top_()) close(top_()); go('home'); first(); }
let fresh = true;
/* Kým nikto nestlačí tlačidlo, kurzor patrí na prvú aplikáciu. WebView si ho po štarte sám presúva. */
function first() { fresh = true; focus($('apps').firstChild); }
document.addEventListener('focusin', (e) => { if (fresh && page === 'home' && !top_() && e.target !== $('apps').firstChild) $('apps').firstChild.focus({ preventScroll: true }); });
let tt; function toast(t) { set('toast', t); $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => { $('toast').hidden = true; }, 3500); }
function ask(q, name) { set('q', q); open('ask', $('no')); $('yes').onclick = () => { close('ask'); act(name); }; $('no').onclick = () => close('ask'); }
/* Pri obnovení obsahu ostane kurzor na tom istom prvku. */
function redraw(box, html, wire) {
  if (box.html === html) return; const a = document.activeElement, k = a && box.contains(a) ? a.dataset.k : null, had = a && box.contains(a);
  box.html = html; box.innerHTML = html; if (wire) wire(box);
  if (had) { const t = buttons(box), m = t.find((e) => e.dataset.k === k) || t[0]; if (m) focus(m); }
}
const wireAct = (box, map) => box.querySelectorAll('button[data-k]').forEach((b) => { b.onclick = () => map(b.dataset.k, b); });

/* ---------- príkazy pre Home Assistant ---------- */
const sent = [];
function act(name) { sent.push(name); TV.action(name); }
function refresh() { if (S && S.hook) act('refresh'); }
let asked = 0;
function wantHistory(min) { if (!S || !S.hook || Date.now() - asked < 60000) return; if (H && Date.now() / 1000 - H.ts < min * 60 && sameDay(new Date(H.ts * 1000), new Date())) return; asked = Date.now(); act('history'); }
const stale = () => !S || !S.ts || Date.now() / 1000 - S.ts > 90;
function actionDone(r) {
  const a = sent.shift() || ''; if (a === 'refresh' || a === 'history') return;
  if (!r) { Object.keys(pend).forEach((k) => delete pend[k]); toast('Home Assistant neodpovedá'); draw(); } else if (!/^(light|dim|cam|sonos)/.test(a)) toast('Odoslané');
}

/* ---------- história energií ---------- */
const DAY = 864e5, U = { e: 'kWh', g: 'm³' };
const utc = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a, b) => utc(a) === utc(b);
const base = () => { const p = H.s.split('-'); return Date.UTC(p[0], p[1] - 1, p[2]); };
const idx = (d) => Math.round((utc(d) - base()) / DAY);
const D = (y, m, d) => new Date(y, m, d);
const today = () => { const n = new Date(); return D(n.getFullYear(), n.getMonth(), n.getDate()); };
const add = (d, n) => D(d.getFullYear(), d.getMonth(), d.getDate() + n);
function dayVal(t, i) {
  if (!H || i < 0) return null;
  let v = null; (t === 'e' ? [H.e] : [H.g1, H.g2]).forEach((a) => { if (a && ok(a[i])) v = (v || 0) + a[i]; });
  if (S && i === idx(today())) { const live = t === 'e' ? S.day : S.d && S.d.gas && S.d.gas[0] && S.d.gas[0][1]; if (ok(live)) v = Math.max(v || 0, live); }
  return v;
}
const firstIdx = (t) => { const n = idx(today()); for (let i = 0; i <= n; i++) if (dayVal(t, i) !== null) return i; return n + 1; };
function sum(t, a, b) { let s = null; for (let i = idx(a), e = Math.min(idx(b), idx(today()) + 1); i < e; i++) { const v = dayVal(t, i); if (v !== null) s = (s || 0) + v; } return s; }
function hourVal(t, d, h) { const a = H && H.h && H.h[t]; if (!a) return null; const i = Math.round((D(d.getFullYear(), d.getMonth(), d.getDate()).setHours(h) - H.h.s * 1000) / 36e5); return i >= 0 && ok(a[i]) ? a[i] : null; }
const MON = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
const MS = MON.map((m) => m.slice(0, 3)), DS = ['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'];
const dm = (d) => d.getDate() + '. ' + (d.getMonth() + 1) + '.';
const E = { t: 'e', v: 'rok', d: null };
const startOf = (v, d) => v === 'rok' ? D(d.getFullYear(), 0, 1) : v === 'mes' ? D(d.getFullYear(), d.getMonth(), 1) : v === 'tyz' ? add(d, -((d.getDay() + 6) % 7)) : v === 'vse' ? D(2000, 0, 1) : d;
const shift = (v, d, n) => v === 'rok' ? D(d.getFullYear() + n, 0, 1) : v === 'mes' ? D(d.getFullYear(), d.getMonth() + n, 1) : add(d, v === 'tyz' ? 7 * n : n);
/* Začiatkom roka je tento rok takmer prázdny, preto sa najprv ukáže minulý. */
const startDate = () => { const n = today(); return n.getMonth() < 2 ? D(n.getFullYear() - 1, 11, 31) : n; };
function period() {
  const { t, v } = E, a = startOf(v, E.d || (E.d = startDate())), now = today(), out = { bars: [], a };
  const first0 = add(new Date(base() + 432e5), firstIdx(t));
  if (v === 'vse') {
    for (let y = first0.getFullYear(); y <= now.getFullYear(); y++) out.bars.push({ x: String(y), n: 'Rok ' + y, v: sum(t, D(y, 0, 1), D(y + 1, 0, 1)), go: ['rok', D(y, 0, 1)] });
    out.title = 'Všetky roky'; out.total = out.bars.reduce((s, b) => s + (b.v || 0), 0);
    out.note = first0.getMonth() || first0.getDate() > 1 ? 'Merané od ' + dm(first0) + ' ' + first0.getFullYear() : ''; return out;
  }
  const b = shift(v, a, 1); let c;
  if (v === 'rok') {
    c = D(a.getFullYear() - 1, 0, 1); out.title = 'Rok ' + a.getFullYear(); out.cl = String(c.getFullYear()); out.nl = String(a.getFullYear());
    for (let m = 0; m < 12; m++) out.bars.push({ x: MS[m], n: MON[m], v: sum(t, D(a.getFullYear(), m, 1), D(a.getFullYear(), m + 1, 1)), c: sum(t, D(c.getFullYear(), m, 1), D(c.getFullYear(), m + 1, 1)), go: ['mes', D(a.getFullYear(), m, 1)] });
  } else if (v === 'mes') {
    c = D(a.getFullYear() - 1, a.getMonth(), 1); out.title = MON[a.getMonth()][0].toUpperCase() + MON[a.getMonth()].slice(1) + ' ' + a.getFullYear(); out.cl = MON[c.getMonth()] + ' ' + c.getFullYear(); out.nl = MON[a.getMonth()] + ' ' + a.getFullYear();
    for (let d = a; d < b; d = add(d, 1)) { const q = D(c.getFullYear(), c.getMonth(), d.getDate()); out.bars.push({ x: String(d.getDate()), n: DS[d.getDay()] + ' ' + dm(d), v: sum(t, d, add(d, 1)), c: q.getMonth() === c.getMonth() ? sum(t, q, add(q, 1)) : null, go: hourVal(t, d, 12) !== null ? ['den', d] : null }); }
  } else if (v === 'tyz') {
    c = add(a, -7); out.title = dm(a) + ' – ' + dm(add(a, 6)) + ' ' + add(a, 6).getFullYear(); out.cl = 'týždeň predtým'; out.nl = 'vybraný týždeň';
    for (let i = 0; i < 7; i++) { const d = add(a, i), q = add(c, i); out.bars.push({ x: DS[d.getDay()] + ' ' + dm(d), n: DS[d.getDay()] + ' ' + dm(d), v: sum(t, d, add(d, 1)), c: sum(t, q, add(q, 1)), go: hourVal(t, d, 12) !== null ? ['den', d] : null }); }
  } else {
    c = add(a, -1); out.title = sameDay(a, now) ? 'Dnes' : sameDay(a, add(now, -1)) ? 'Včera' : DS[a.getDay()] + ' ' + dm(a); out.cl = 'deň predtým'; out.nl = out.title.toLowerCase();
    for (let h = 0; h < 24; h++) out.bars.push({ x: h % 3 ? '' : h + ' h', n: h + ':00 – ' + (h + 1) + ':00', v: hourVal(t, a, h), c: hourVal(t, c, h) });
  }
  out.total = sum(t, a, b);
  if (v === 'rok') { const q = out.bars.filter((x, i) => x.v === null && D(a.getFullYear(), i, 1) >= first0 && D(a.getFullYear(), i + 1, 1) <= now); if (q.length) out.note = q.map((x) => x.n).join(', ') + ': bez odpočtu, spotreba je v ďalšom mesiaci'; }
  /* Nedokončené obdobie sa porovnáva iba s rovnako dlhou časťou predošlého. */
  const run = now >= a && now < b, end = run ? add(c, Math.round((utc(now) - utc(a)) / DAY) + 1) : v === 'rok' || v === 'mes' ? shift(v, c, 1) : a;
  if (v !== 'den' && !run && c >= first0) out.ct = sum(t, c, end);
  if (v !== 'den' && run && c >= first0 && utc(now) > utc(a)) { out.ct = sum(t, c, add(end, -1)); out.cv = sum(t, a, now); }
  if (v === 'den' && !run && c >= first0) out.ct = sum(t, c, a);
  if (!out.bars.some((q) => q.c !== null && q.c !== undefined)) out.cl = '';
  out.next = b <= now; out.prev = a > first0 && (v !== 'den' || hourVal(t, c, 12) !== null);
  return out;
}
const num = (v, t) => !ok(v) ? '–' : f(v, v < 10 ? 1 : 0);
const pct = (a, b) => { const p = Math.round((a / b - 1) * 100); return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + ' %'; };
const COL = { e: 'linear-gradient(180deg,#FFC37A,#F0813A)', g: 'linear-gradient(180deg,#7CC4FF,#3F7FF0)' };
function devs(y, m) { /* spotrebiče za mesiac; bez mesiaca posledný s rozumným množstvom údajov */
  if (!H || !H.dev) return [[], ''];
  const p = H.ds.split('-'), n = today(), i = (yy, mm) => (yy - p[0]) * 12 + mm - (p[1] - 1);
  if (y === undefined) { const q = n.getDate() < 4 ? D(n.getFullYear(), n.getMonth() - 1, 1) : n; y = q.getFullYear(); m = q.getMonth(); }
  return [H.dev.map((r) => [r[0], r[1][i(y, m)]]).filter((r) => ok(r[1]) && r[1] >= 0.05).sort((a, b) => b[1] - a[1]), MON[m], y, m];
}
const DC = ['#FFB765', '#F06BC0', '#8A94FF', '#5CB8FF', '#5BE49B', '#FF9C8F', '#B6A2FF'];
function drawEnergy() {
  const box = $('f-en'); if (!H) return redraw(box, '<header><h1 class="big">Energie</h1></header><button class="btn" data-k="x">História sa načítava z Home Assistanta</button>', (b) => wireAct(b, () => { asked = 0; wantHistory(0); }));
  const q = period(), { t, v } = E, hi = Math.max(0.1, ...q.bars.flatMap((b) => [b.v || 0, b.c || 0])), many = q.bars.length > 12;
  const B = (k, l, c) => `<button class="btn ${c || ''}" data-k="${k}">${l}</button>`;
  let h = `<header><div class="hr"><h1 class="big">Energie</h1><div class="btns">${B('t:e', 'Elektrina', t === 'e' ? 'e' : '')}${B('t:g', 'Plyn', t === 'g' ? 'g' : '')}</div></div><div class="tabs">${[['den', 'Deň'], ['tyz', 'Týždeň'], ['mes', 'Mesiac'], ['rok', 'Rok'], ['vse', 'Všetko']].map(([k, l]) => B('v:' + k, l, v === k ? 'on' : '')).join('')}</div></header>`;
  h += `<div class="en"><div class="card main"><div class="sp" style="align-items:center"><div class="btns">${q.prev ? B('s:-1', svg('left', 34), 'sq') : ''}<span style="font-size:32px;font-weight:500">${q.title}</span>${q.next ? B('s:1', svg('right', 34), 'sq') : ''}</div>${ok(q.ct) && q.ct > 0 ? `<div style="text-align:right"><span class="m">oproti: ${q.cl}${ok(q.cv) ? ', rovnaké dni' : ''}</span><div style="font-size:40px;font-weight:500">${pct(ok(q.cv) ? q.cv : q.total || 0, q.ct)}</div></div>` : ''}</div>`;
  h += `<div class="sp"><div class="tot">${f(q.total, q.total < 100 ? 1 : 0)} ${U[t]}</div><div id="ro" class="m" style="font-size:28px;color:#fff;text-align:right"></div></div><div class="ch">`;
  q.bars.forEach((b, i) => { h += `<button data-k="b:${i}">${many ? '' : `<span class="n">${num(b.v, t)}</span>`}<span class="p">${q.cl ? `<i class="c" style="height:${Math.round((b.c || 0) / hi * 100)}%"></i>` : ''}<i style="height:${b.v ? Math.max(1, Math.round(b.v / hi * 100)) : 0}%;background:${COL[t]}"></i></span><span class="x">${b.x}</span></button>`; });
  h += `</div><div class="m">${q.cl ? `<i class="dot" style="background:${t === 'e' ? '#FFA64D' : '#5CA4FF'}"></i>${q.nl}&emsp;<i class="dot" style="background:#5870A8"></i>${q.cl}${q.note ? '&emsp;' + q.note : ''}` : q.note || ''}</div></div><div class="side">`;
  const ny = today().getFullYear(), ys = []; for (let y = ny; y > ny - 4; y--) { const s = sum(t, D(y, 0, 1), D(y + 1, 0, 1)); if (s !== null && idx(D(y, 0, 1)) >= firstIdx(t) - 31) ys.push([y, s]); }
  const yh = Math.max(0.1, ...ys.map((y) => y[1]));
  h += `<div class="card pn"><h2>Roky</h2>${ys.map((y) => `<div><div class="sp"><span class="m">${y[0]}${y[0] === ny ? ', doteraz' : ''}</span><span style="font-weight:500">${f(y[1], y[1] < 100 ? 1 : 0)} ${U[t]}</span></div><div class="bar" style="margin-top:8px"><i style="width:${y[1] / yh * 100}%;background:${y[0] === q.a.getFullYear() ? (t === 'e' ? '#FFA64D' : '#5CA4FF') : '#7D95CC'}"></i></div></div>`).join('')}</div>`;
  if (t === 'e') {
    const [l, mn] = v === 'mes' ? devs(q.a.getFullYear(), q.a.getMonth()) : devs(), top = l.slice(0, 6);
    h += `<div class="card pn" style="flex:1;justify-content:flex-start;gap:16px"><div class="sp"><h2>Spotrebiče</h2><span class="m">${mn}, kWh</span></div>${top.map((r, i) => `<div class="dv"><span>${esc(r[0])}</span><div class="bar"><i style="width:${r[1] / top[0][1] * 100}%;background:${DC[i]}"></i></div><b>${num(r[1])}</b></div>`).join('') || '<div class="m">Za tento mesiac sa spotrebiče nemerali.</div>'}</div>`;
  } else {
    const k = v === 'rok' ? q.bars.reduce((a, b) => (b.v || 0) > (a.v || 0) ? b : a) : null;
    h += `<div class="card pn" style="flex:1"><h2>${k ? 'Najsilnejší mesiac' : 'Dnes'}</h2><div><div class="tot" style="font-size:60px">${k ? k.n : f(dayVal('g', idx(today())), 2) + ' m³'}</div><div class="m" style="font-size:28px">${k ? f(k.v, 1) + ' m³' : ''}</div></div></div>`;
  }
  const sal = H.saldo && H.saldo[t];
  if (ok(sal)) h += `<div class="card pn"><div class="sp" style="align-items:center"><h2>${sal >= 0 ? 'Preplatok' : 'Nedoplatok'}</h2><span style="font-size:40px;font-weight:500;color:${sal >= 0 ? '#7CF0B2' : '#FFB0A0'}">${f(Math.abs(sal), 2)} €</span></div></div>`;
  redraw(box, h + '</div></div>', (b) => {
    wireAct(b, (k) => {
      const [a, x] = k.split(':');
      if (a === 't') E.t = x; else if (a === 'v') { if (x === 'den' || x === 'tyz') E.d = today(); else if (E.v === 'den' || E.v === 'tyz' || E.v === 'vse') E.d = x === 'rok' ? startDate() : today(); E.v = x; }
      else if (a === 's') E.d = shift(E.v, startOf(E.v, E.d), +x); else if (a === 'b') { const g = q.bars[x].go; if (!g) return; E.v = g[0]; E.d = g[1]; }
      drawEnergy();
    });
    b.querySelectorAll('.ch button').forEach((n, i) => { n.onfocus = () => { const r = q.bars[i]; $('ro').innerHTML = `${r.n}: <b style="font-weight:600">${f(r.v, 1)} ${U[t]}</b>${ok(r.c) ? `<br><span class="m">${q.cl}: ${f(r.c, 1)} ${U[t]}</span>` : ''}`; }; n.onblur = () => { const o = $('ro'); if (o) o.textContent = ''; }; });
    const a = document.activeElement; if (a && a.onfocus) a.onfocus();
  });
}

/* ---------- odpad ---------- */
const WASTE = [[/komun/i, 'Komunál', '#C9D6EE'], [/plast/i, 'Plasty', '#FFD45E'], [/sklo/i, 'Sklo', '#5BE49B'], [/papier/i, 'Papier', '#7CC4FF'], [/olej/i, 'Oleje a tuky', '#FFB765'], [/nebezp/i, 'Nebezpečný', '#FF9C8F']];
function waste() {
  const n = today();
  return ((H && H.w) || []).map(([d, name, note]) => { const p = d.split('-'), a = D(p[0], p[1] - 1, p[2]), c = WASTE.find((w) => w[0].test(name)) || [0, name, '#B6A2FF'], k = Math.round((utc(a) - utc(n)) / DAY); return { d: a, name, note, s: c[1], c: c[2], k, in: k === 0 ? 'dnes' : k === 1 ? 'zajtra' : 'o ' + k + (k < 5 ? ' dni' : ' dní') }; }).filter((w) => w.k >= 0);
}
const wday = (d) => d.toLocaleDateString('sk-SK', { weekday: 'long' });
const wrow = (w, full) => `<div class="wr"><span class="ic" style="background:${w.c}">${svg('bin')}</span><span class="d"><div class="l">${esc(full ? w.name : w.s)}</div><div class="m l">${wday(w.d)} ${dm(w.d)}</div></span><span>${w.in}</span></div>`;

/* ---------- dlaždice ---------- */
const head = (icon, color, title, right) => `<div class="h"><span class="ic" style="background:${color}">${svg(icon)}</span><span>${title}</span>${right ? `<span class="m r">${right}</span>` : ''}</div>`;
const small = (icon, color, title, value, sub, right) => head(icon, color, title, right) + `<div><div class="v${String(value).length > 11 ? ' s' : ''}">${value}</div><div class="m l">${sub || '&nbsp;'}</div></div>`;
const LOCK = { locked: 'Zamknuté', unlocked: 'Odomknuté', locking: 'Zamyká sa', unlocking: 'Odomyká sa', jammed: 'Zaseknuté' };
const EAT = ['#FFC46B,#FF6F91', '#FF8FC7,#9B6BFF', '#8FA0FF,#4CC3FF', '#4CC3FF,#4FE3A8'];
/* Dvojica farieb prelivu a žiary pre každú dlaždicu. */
const GLOW = { energy: ['255,160,90', '214,84,190'], weather: ['84,190,255', '92,104,255'], waste: ['70,220,160', '60,130,255'], heat: ['255,122,110', '150,90,255'], lights: ['120,160,255', '160,100,255'], door: ['80,225,150', '60,150,255'], sonos: ['245,110,190', '120,95,255'], temps: ['255,140,120', '90,120,255'], power: ['255,176,80', '255,95,125'], net: ['70,215,190', '70,120,255'] };
const BIG = 'Veľká', WIDE = 'Široká', SM = 'Malá';
const T = {
  energy: { t: 'Energie', s: [[4, 3, BIG], [6, 3, 'Extra široká'], [4, 1, WIDE]], go: () => jump('en'), html(w, h) {
    if (!H) return small('bolt', '#FFB765', 'Energie', S ? f(S.day, 1) + ' kWh' : '–', 'elektrina dnes');
    const n = today(), early = n.getDate() < 4, a = D(n.getFullYear(), n.getMonth() - (early ? 1 : 0), 1), b = D(a.getFullYear(), a.getMonth() + 1, 1);
    const one = (t, l, c) => { const v = sum(t, a, b), o = sum(t, D(a.getFullYear() - 1, a.getMonth(), 1), D(a.getFullYear() - 1, a.getMonth() + 1, 1)); return `<div><div style="color:${c};font-size:24px">${l}</div><div class="v">${f(v, v < 10 ? 1 : 0)} ${U[t]}</div><div class="m">${early && o ? Math.abs(v / o - 1) < 0.005 ? 'ako v ' + (a.getFullYear() - 1) : pct(v, o) + ' oproti ' + (a.getFullYear() - 1) : 'dnes ' + f(dayVal(t, idx(n)), 1) + ' ' + U[t]}</div></div>`; };
    const two = `<div class="cols">${one('e', 'Elektrina', '#FFC58A')}${one('g', 'Plyn', '#8CC7FF')}</div>`;
    if (h === 1) return two;
    const d = devs()[0].slice(0, 4), hi = d.length ? d[0][1] : 1;
    return head('bolt', 'linear-gradient(135deg,#FFC46B,#FF7E5F)', 'Energie', MON[a.getMonth()]) + two + `<div class="eat"><div class="m">Najväčší žrúti</div>${d.map((x, i) => `<div><div class="sp"><span class="l">${esc(x[0])}</span><b>${num(x[1])} kWh</b></div><div class="bar"><i style="width:${x[1] / hi * 100}%;background:linear-gradient(90deg,${EAT[i]})"></i></div></div>`).join('')}</div>`;
  } },
  weather: { t: 'Počasie', s: [[4, 1, WIDE], [3, 1, SM]], go: () => openDet('weather'), html(w) {
    const sun = /sunny|partly/.test(S.sky || '');
    const ic = `<svg width="118" height="88" viewBox="0 0 150 112">${sun ? '<circle cx="98" cy="36" r="32" fill="#FFAA50"/>' : ''}${S.sky === 'sunny' ? '' : '<path d="M36 106h72a26 26 0 0 0 4-52 38 38 0 0 0-72-4 28 28 0 0 0-4 56z" fill="#A9DBFF"/>'}</svg>`;
    const now = `<div><div style="display:flex;align-items:center;gap:16px">${ic}<div class="v" style="font-size:58px">${f(S.out, 1)}°</div></div><div class="l" style="margin-top:12px">${SKY[S.sky] || ''}</div></div>`;
    const d = (X.days || []).slice(1, 4).map((r) => `<div><span class="m">${DS[new Date(r[0]).getDay()]}</span><span>${f(r[2], 0)}° / ${f(r[3], 0)}°</span></div>`).join('');
    return `<div class="sp" style="height:100%;align-items:center">${now}${w > 3 ? `<div class="wd" style="width:180px">${d}</div>` : ''}</div>`;
  } },
  waste: { t: 'Odvoz odpadu', s: [[4, 2, BIG], [3, 1, SM], [4, 1, WIDE]], go: () => openDet('waste'), hot: () => { const w = waste()[0]; return w && w.k < 2 ? 'hi' : ''; }, html(w, h) {
    const l = waste(), a = l[0]; if (!a) return small('bin', '#5BE49B', 'Odvoz odpadu', '–', H ? 'Žiadny termín v kalendári' : 'Načítava sa');
    return h === 1 ? small('bin', a.c, 'Odpad', a.s, wday(a.d) + ', ' + a.in) : `<div class="h">Odvoz odpadu${a.k === 1 ? '<span class="m r">vylož dnes večer</span>' : ''}</div>` + l.slice(0, 4).map((x) => wrow(x)).join('');
  } },
  heat: { t: 'Kúrenie', s: [[4, 2, BIG], [3, 1, SM]], go: () => openDet('heat'), html(w, h) {
    const st = S.burning ? 'kotol hreje' : 'kotol nehreje'; if (h === 1) return small('fire', '#FF9C8F', 'Kúrenie', f(S.room, 1) + '°', 'cieľ ' + f(S.target, 1) + '°, ' + st);
    const p = Math.max(0.02, Math.min(1, ((S.room || 15) - 15) / 13)), a = (135 + 270 * p) * Math.PI / 180, x = 145 + 108 * Math.cos(a), y = 145 + 108 * Math.sin(a), q = (g) => (145 + 108 * Math.cos(g * Math.PI / 180)).toFixed(1) + ' ' + (145 + 108 * Math.sin(g * Math.PI / 180)).toFixed(1);
    return `<div class="h">Kúrenie<span class="m r">${st}</span></div><div class="dial"><svg width="290" height="290" viewBox="0 0 290 290" fill="none" stroke-linecap="round"><defs><linearGradient id="dg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#59E3D2"/><stop offset=".45" stop-color="#5AA2FF"/><stop offset="1" stop-color="#FF5FB4"/></linearGradient></defs><circle cx="145" cy="145" r="136" stroke="#8FB0EE" stroke-opacity=".5" stroke-width="9" stroke-linecap="butt" stroke-dasharray="2.5 21"/><path d="M${q(135)}A108 108 0 1 1 ${q(45)}" stroke="#081430" stroke-width="18"/><path d="M${q(135)}A108 108 0 ${270 * p > 180 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}" stroke="url(#dg)" stroke-width="18"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="#fff"/></svg><div><b>${f(S.room, 1)}°</b><span class="m">cieľ ${f(S.target, 1)}°</span></div></div>`;
  } },
  lights: { t: 'Svetlá', s: [[2, 1, SM], [4, 1, WIDE]], go: () => jump('dom'), hot: () => (S && S.lights || []).length ? 'hi' : '', html(w) { const l = S.lights || []; return `${svg('bulb', 48)}<div><div class="v s">${w > 3 ? 'Svetlá' : l.length ? l.length + (l.length === 1 ? ' svieti' : l.length < 5 ? ' svietia' : ' svieti') : 'Svetlá'}</div><div class="m l">${w > 3 ? esc(l.join(', ')) || 'Všetko je zhasnuté' : l.length ? 'z ' + f(S.total, 0) : 'zhasnuté'}</div></div>`; } },
  door: { t: 'Dvere', s: [[2, 1, SM], [3, 1, WIDE]], go: () => openDet('nuki'), hot: () => S && /unlock|jam/.test(S.lock) ? 'hi' : '', html: () => `<span style="color:${S.lock === 'locked' ? '#5BE49B' : 'inherit'}">${svg('lock', 48)}</span><div><div class="v s">Dvere</div><div class="m l">${(LOCK[S.lock] || 'Neznáme').toLowerCase()}</div></div>` },
  sonos: { t: 'Sonos', s: [[3, 1, 'Stredná'], [4, 1, WIDE], [2, 1, SM]], go: () => jump('med'), hot: () => S && S.playing ? 'blue' : '', html: (w) => w < 3 ? `${svg('music', 48)}<div><div class="v s">Sonos</div><div class="m l">${S.playing ? 'hrá' : 'nehrá'}</div></div>` : small('music', '#F08BCB', 'Sonos', S.playing ? esc(S.song || 'Hrá') : 'Nehrá', S.playing ? esc(row('sonos', 2)) : '', ok(S.vol) ? f(S.vol * 100, 0) + ' %' : '') },
  temps: { t: 'Teploty', s: [[4, 1, WIDE], [3, 1, SM]], go: () => openDet('temps'), html: () => `<div class="wd" style="height:100%;justify-content:space-evenly;font-size:28px">${(S.rooms || []).slice(0, 3).map(([n, v]) => `<div><span style="color:var(--m)">${esc(n)}</span><span style="font-weight:500">${f(v, 1)}°</span></div>`).join('')}</div>` },
  power: { t: 'Elektrina teraz', s: [[4, 1, WIDE], [3, 1, SM]], go: () => openDet('power'), html() { const m = (S.dev || [])[0]; return small('bolt', '#FFB765', 'Elektrina teraz', f(S.power, 0) + ' W', m && m[1] > 1 ? 'najviac ' + esc(m[0]) + ', ' + f(m[1], 0) + ' W' : ''); } },
  net: { t: 'Sieť', s: [[4, 1, WIDE], [3, 1, SM]], go: () => openDet('net'), hot: () => S && S.net && S.net.ok === false ? 'hi' : '', html() { const N = S.net || {}; return small('net', N.ok ? '#5BE49B' : '#7CC4FF', 'Sieť', N.ok === true ? 'Online' : N.ok === false ? 'Výpadok' : '–', ok(N.rx) ? '↓ ' + f(N.rx, 1) + '  ↑ ' + f(N.tx, 1) + ' Mbit/s' : '', ok(N.ping) ? f(N.ping, 0) + ' ms' : ''); } }
};
const row = (k, i) => { const r = S && S.d && S.d[k] && S.d[k][i]; return r ? r[1] : ''; };
const camOf = (k) => (S && S.cams || []).find((c) => 'cam:' + c[0] === k);
const defOf = (k) => T[k] || (k.startsWith('cam:') && camOf(k) ? { t: 'Kamera ' + camOf(k)[1], s: [[3, 1, SM], [4, 2, BIG]], go: () => openCam(camOf(k)) } : null);
/* Rozloženie: [kľúč, stránka, šírka, výška]. Uloží sa až po prvej úprave. */
function defaults() {
  const l = [['energy', 4, 3], ['weather', 4, 1], ['heat', 4, 2], ['waste', 4, 2], ['lights', 2, 1], ['door', 2, 1]];
  (S && S.cams || []).slice(0, 4).forEach((c) => l.push(['cam:' + c[0], 3, 1]));
  return [...l, ['sonos', 3, 1], ['power', 3, 1], ['temps', 3, 1], ['net', 3, 1]].map(([k, w, h]) => [k, 'home', w, h]);
}
let layout = store('layout'), edit = null;
const L = () => layout || defaults();
let gridKey = '';
function grids() {
  const l = L().filter((t) => defOf(t[0])), key = JSON.stringify(l); if (key === gridKey) return; gridKey = key;
  const old = {}; document.querySelectorAll('.tl').forEach((e) => { old[e.dataset.k] = e; }); const a = document.activeElement;
  PAGES.forEach(([p]) => $('g-' + p).replaceChildren(...l.filter((t) => t[1] === p).map(([k, , w, h]) => {
    let e = old[k]; if (!e) {
      e = el('button', 'tl card'); e.dataset.k = k; e.onclick = () => { const d = defOf(k); if (d && S) d.go(); };
      if (k.startsWith('cam:')) { const c = camOf(k); e.classList.add('cam'); e.setAttribute('aria-label', c[1]); e.dataset.cam = c[0]; e.dataset.every = c[3] > 5 ? c[3] : 5; const m = el('img'); m.alt = ''; e.append(m); } else { e.append(el('div', 'in')); const c = GLOW[k]; if (c) { e.style.setProperty('--a', c[0]); e.style.setProperty('--b', c[1]); } }
    }
    e.w = w; e.h = h; e.style.gridColumn = 'span ' + w; e.style.gridRow = 'span ' + h; return e;
  })));
  if (a && a.classList.contains('tl') && a.isConnected && document.activeElement !== a) a.focus({ preventScroll: true });
}
function tiles() {
  grids(); if (!S) return;
  $('p-' + page).querySelectorAll('.tl').forEach((e) => {
    const d = T[e.dataset.k]; if (!d) return;
    const h = d.html(e.w, e.h), b = e.firstChild; if (b.html !== h) { b.html = h; b.innerHTML = h; }
    const c = d.hot ? d.hot() : ''; e.classList.toggle('hi', c === 'hi'); e.classList.toggle('blue', c === 'blue');
  });
}
/* ---------- presúvanie ---------- */
function startEdit(e) { edit = { k: e.dataset.k, old: layout }; layout = L().map((t) => t.slice()); document.body.classList.add('edit'); e.classList.add('lift'); $('hint').hidden = false; focus(e); }
function endEdit(keep) {
  if (!edit) return; const k = edit.k; if (keep) store('layout', layout); else layout = edit.old; edit = null;
  document.body.classList.remove('edit'); document.querySelectorAll('.lift').forEach((e) => e.classList.remove('lift')); $('hint').hidden = true; draw();
  const t = document.querySelector('.tl[data-k="' + k + '"]'); if (t && t.offsetParent !== null) focus(t); else if (!top_()) focus(firstIn(page)); cams();
}
function moveTile(d) {
  const e = document.querySelector('.lift'), to = e && near(e, [...e.parentNode.children], d, true); if (!to) return;
  const i = layout.findIndex((t) => t[0] === edit.k), j = layout.findIndex((t) => t[0] === to.dataset.k), [x] = layout.splice(i, 1); layout.splice(j, 0, x);
  draw(); focus(e);
}
function sheet(title, rows) {
  const b = $('sheetb'); b.textContent = ''; b.append(el('h2', '', title));
  rows.forEach(([l, fn]) => { const r = el('button', 'li', l); r.onclick = fn; b.append(r); });
  if ($('sheet').hidden) open('sheet', () => buttons(b)[0]); else focus(buttons(b)[0]);
}
const change = (fn) => { if (edit) fn(layout); else { layout = L().map((t) => t.slice()); fn(layout); store('layout', layout); } };
function menuKey() {
  fresh = false; if (top_() && top_() !== 'sheet') return; if (top_()) return close('sheet');
  const a = document.activeElement, k = edit ? edit.k : a && a.classList.contains('tl') ? a.dataset.k : null, rows = [];
  if (k) {
    const d = defOf(k), cur = L().find((t) => t[0] === k);
    d.s.filter((s) => s[0] !== cur[2] || s[1] !== cur[3]).forEach((s) => rows.push(['Veľkosť: ' + s[2].toLowerCase(), () => { change((l) => { const t = l.find((q) => q[0] === k); t[2] = s[0]; t[3] = s[1]; }); close('sheet'); draw(); const e = document.querySelector('.tl[data-k="' + k + '"]'); if (e) focus(e); }]));
    if (!edit) rows.push(['Presunúť šípkami', () => { close('sheet'); startEdit(document.querySelector('.tl[data-k="' + k + '"]')); }]);
    rows.push(['Dať na inú stránku', () => sheet('Na ktorú stránku?', PAGES.filter((p) => p[0] !== cur[1]).map((p) => [p[1], () => { change((l) => { const i = l.findIndex((q) => q[0] === k), [t] = l.splice(i, 1); t[1] = p[0]; l.push(t); }); if (edit) endEdit(true); close('sheet'); go(p[0]); const e = document.querySelector('.tl[data-k="' + k + '"]'); if (e) focus(e); }]))]);
    rows.push(['Skryť dlaždicu', () => { change((l) => l.splice(l.findIndex((q) => q[0] === k), 1)); if (edit) endEdit(true); close('sheet'); draw(); if (document.activeElement === document.body) focus(firstIn(page)); }]);
  }
  if (!edit) {
    const shown = L().map((t) => t[0]), hid = [...Object.keys(T), ...(S && S.cams || []).map((c) => 'cam:' + c[0])].filter((q) => !shown.includes(q));
    if (hid.length) rows.push(['Pridať dlaždicu sem', () => sheet('Ktorú dlaždicu pridať?', hid.slice(0, 11).map((q) => [defOf(q).t, () => { const s = defOf(q).s[0]; change((l) => l.push([q, page, s[0], s[1]])); close('sheet'); draw(); const e = document.querySelector('.tl[data-k="' + q + '"]'); if (e) focus(e); }]))]);
    if (layout) rows.push(['Obnoviť pôvodné rozloženie', () => { layout = null; store('layout', null); close('sheet'); draw(); if (document.activeElement === document.body) focus(firstIn(page)); }]);
    rows.push(['Nastavenia Fire TV', () => { close('sheet'); TV.settings(); }]);
  }
  sheet(k ? defOf(k).t : 'Ponuka', rows);
}

/* ---------- dom ---------- */
const find = (id) => { for (const g of (S && S.ls) || []) for (const l of g[1]) if (l[0] === id) return l; return null; };
function lamp(id) { const l = find(id); if (!l) return null; const p = pend[id] && Date.now() < pend[id][1] ? pend[id] : null; return { id, n: l[1], st: p ? p[0] : l[2], b: l.length > 3 ? (p && p[2] ? p[2] : l[3]) : null }; }
let roomK = null;
function drawDom() {
  let h = `<header><div class="hl"><h1 class="big">Dom</h1><span class="m" style="font-size:28px">${S ? (S.lights || []).length ? 'Svieti: ' + (S.lights || []).length + ' z ' + f(S.total, 0) : 'Všetko je zhasnuté' : ''}</span></div><div class="clock sm">${$('clock').textContent}</div></header>`;
  const rm = (S && S.rm) || [];
  rm.forEach(([sec, rooms], si) => {
    const list = rooms.map((r, i) => {
      const on = r[2].filter((id) => !(r[3] || []).includes(id)).map(lamp).filter((l) => l && l.st === 'on'), one = on.length === 1 && on[0].b;
      return `<button class="card rt${on.length ? ' lit' : ''}" data-k="r:${si}:${i}" style="grid-column:span ${rooms.length + (si ? 0 : 1) > 8 || rooms.length === 6 ? 2 : 3}"><span class="sp" style="align-items:center">${svg('bulb', 46)}<span style="font-size:36px;font-weight:500">${ok(r[1]) ? f(r[1], 1) + '°' : ''}</span></span><span><span class="l" style="display:block;font-size:29px;font-weight:500">${esc(r[0])}</span><span class="m">${on.length ? (on.length > 1 ? 'svietia ' + on.length : 'svieti' + (one ? ', ' + one + ' %' : '')) : 'zhasnuté'}</span></span></button>`;
    });
    if (!si) list.push(`<button class="card rt dark" data-k="off" style="grid-column:span 3"><span style="color:#FF9C8F">${svg('power', 46)}</span><span><span style="display:block;font-size:29px;font-weight:500">Zhasnúť všetko</span><span class="m">${S.lights && S.lights.length ? 'svieti ' + S.lights.length : 'nič nesvieti'}</span></span></button>`);
    h += `<div class="sec">${esc(sec)}</div><div class="grid">${list.join('')}</div>`;
  });
  redraw($('f-dom'), h, (b) => wireAct(b, (k) => {
    if (k === 'off') return ask('Zhasnúť všetky svetlá v dome?', 'lights_off');
    const [, s, i] = k.split(':'), r = S.rm[s][1][i], l = r[2].map(lamp).filter(Boolean);
    if (l.length === 1) tap(l[0]); else { roomK = [+s, +i]; drawRoom(); open('room', () => buttons($('roomb'))[0]); }
  }));
}
function tap(l) {
  if (l.st !== 'on' && l.st !== 'off') return toast(l.n + ' je nedostupné'); if (l.b !== null) return openDim(l.id);
  const n = l.st === 'on' ? 'off' : 'on'; pend[l.id] = [n, Date.now() + 5000]; act('light:' + l.id + ':' + n); draw();
}
function drawRoom() {
  if (!roomK || !S.rm[roomK[0]]) return; const r = S.rm[roomK[0]][1][roomK[1]], l = r[2].map(lamp).filter(Boolean), on = l.filter((q) => q.st === 'on' && !(r[3] || []).includes(q.id));
  redraw($('roomb'), `<h2>${esc(r[0])}</h2>` + l.map((q) => `<button class="li${q.st === 'on' ? ' lit' : ''}" data-k="${esc(q.id)}">${svg('bulb')}${esc(q.n)}<span class="m">${q.st === 'on' ? q.b ? q.b + ' %' : 'svieti' : q.st === 'off' ? 'zhasnuté' : 'nedostupné'}</span></button>`).join('') + (on.length > 1 ? `<button class="li" data-k="off">${svg('power')}Zhasnúť miestnosť</button>` : ''),
    (b) => wireAct(b, (k) => { if (k !== 'off') return tap(lamp(k)); on.forEach((q) => { pend[q.id] = ['off', Date.now() + 8000]; act('light:' + q.id + ':off'); }); draw(); }));
}
let dimId = null, dimV = 0, dimLast = 60, dimT = 0, dimOwn = 0;
function openDim(id) { const l = find(id); if (!l) return; dimId = id; dimOwn = 0; dimV = l[2] === 'on' ? Math.max(1, l[3]) : 0; if (dimV) dimLast = dimV; set('dn', l[1]); open('dim', $('dt')); drawDim(); }
function drawDim() { set('dp', dimV ? dimV + ' %' : 'Zhasnuté'); $('db').firstChild.style.width = dimV + '%'; set('dt', dimV ? 'Zhasnúť' : 'Rozsvietiť'); }
function setDim(v) {
  dimV = Math.max(0, Math.min(100, v)); if (dimV) dimLast = dimV; dimOwn = Date.now() + 5000; drawDim();
  pend[dimId] = [dimV ? 'on' : 'off', Date.now() + 5000, dimV];
  clearTimeout(dimT); const id = dimId, n = dimV; dimT = setTimeout(() => act(n ? 'dim:' + id + ':' + n : 'light:' + id + ':off'), 300);
}
$('dt').onclick = () => setDim(dimV ? 0 : dimLast);
function stepDim(d) { if (!dimV && d < 0) return; setDim(d > 0 ? (dimV < 10 ? 10 : Math.floor(dimV / 10) * 10 + 10) : dimV <= 10 ? 1 : Math.ceil(dimV / 10) * 10 - 10); }

/* ---------- kamery ---------- */
/* Voľba sa uloží v zariadení a platí, kým ju Home Assistant nepotvrdí. Nepotvrdená sa pošle znova, aj po ďalšom spustení. */
let hdW = store('hd'), hdT = 0;
const hdOn = () => hdW ? hdW.v : !!(S && S.hd);
function sendHd() { hdT = Date.now(); act('cam:' + (hdW.v ? 'hd' : 'sd')); }
function syncHd() {
  if (!hdW || !S || Date.now() - hdT < 1500) return;
  if (S.hd === hdW.v) { hdW = null; store('hd', null); } else if (!stale() && Date.now() - hdT > 15000) sendHd();
}
['hd', 'hdh'].forEach((i) => { $(i).onclick = () => { hdW = { v: !hdOn() }; store('hd', hdW); sendHd(); drawCams(); }; });
function openCam([id, , hd]) { const i = el('iframe'), q = hd && hdOn(); i.src = S.cam + '/stream.html?src=' + encodeURIComponent(q ? hd : id) + (q ? '&mode=mse' : '&mode=mse,mjpeg'); i.allow = 'autoplay'; open('video'); document.activeElement.blur(); $('video').append(i); }
function drawCams() {
  ['hd', 'hdh'].forEach((i) => { $(i).hidden = !S || typeof S.hd !== 'boolean'; $(i).className = 'seg ' + (hdOn() ? 'on' : 'off'); });
  const l = (S && S.cams || []).slice(0, 6), big = l.find((c) => c[2]), list = big ? [big, ...l.filter((c) => c !== big)] : l, key = JSON.stringify(list);
  if ($('cams').key === key) return; $('cams').key = key; $('cams').textContent = '';
  list.forEach((c) => { const b = el('button', 'cam'), m = el('img'); m.alt = ''; b.append(m); b.setAttribute('aria-label', c[1]); b.dataset.k = 'c:' + c[0]; b.dataset.cam = c[0]; b.dataset.every = c[3] > 5 ? c[3] : 5; b.onclick = () => openCam(c); $('cams').append(b); });
}
/* Snímka raz za 5 sekúnd (alebo podľa štvrtej hodnoty), iba pre kamery, ktoré práve vidno. Ďalšia sa pýta až po načítaní predošlej. */
const shot = {};
function cams() {
  if (!active || top_() || edit || !S || !S.cam) return;
  $('p-' + page).querySelectorAll('[data-cam]').forEach((b) => {
    const r = b.getBoundingClientRect(); if (r.top > 1060 || r.bottom < 20) return;
    const id = b.dataset.cam, q = shot[id] || (shot[id] = { next: 0, busy: 0 }), now = Date.now();
    if (q.src && !b.firstChild.src) b.firstChild.src = q.src;
    if (now < q.next || (q.busy && now - q.busy < 20000)) return;
    const n = new Image(); q.busy = now; q.next = now + b.dataset.every * 1000; q.img = n; n.alt = '';
    n.onload = () => { if (q.img !== n) return; q.busy = 0; q.src = n.src; const o = b.querySelector('img'); if (o) o.replaceWith(n); };
    n.onerror = () => { if (q.img === n) { q.busy = 0; q.next = Date.now() + 15000; } };
    n.src = S.cam + '/api/frame.jpeg?src=' + encodeURIComponent(id) + '&t=' + now;
  });
}
setInterval(cams, 700);

/* ---------- médiá ---------- */
function drawMed() {
  const p = S && S.playing, rb = (k, i, c) => `<button class="rb ${c || ''}" data-k="${k}">${svg(i, c ? 54 : 42)}</button>`;
  const h = `<header><h1 class="big">Médiá</h1><div class="clock sm">${$('clock').textContent}</div></header><div class="med"><div class="card np"><div class="sp" style="font-size:32px;font-weight:500"><span>Sonos</span><span class="m">${p ? 'hrá' : S ? esc(String(row('sonos', 0)).toLowerCase()) : ''}</span></div><div style="display:flex;align-items:center;gap:36px"><div class="art">${svg('music', 90, 2)}${S && S.art ? `<img src="${esc(S.art)}" alt="" onerror="this.remove()">` : ''}</div><div style="min-width:0"><div class="song">${S && S.song ? esc(S.song) : 'Nič nehrá'}</div><div class="m l" style="font-size:28px;margin-top:10px">${esc(row('sonos', 2))}</div></div></div><div class="btns" style="justify-content:center;gap:34px">${rb('sonos_prev', 'prev')}${rb('sonos', p ? 'pause' : 'play', 'pl')}${rb('sonos_next', 'next')}</div><div class="btns" style="gap:24px">${rb('sonos_down', 'minus')}<div style="flex:1"><div class="sp" style="margin-bottom:12px"><span class="m">Hlasitosť</span><span style="font-weight:500">${S && ok(S.vol) ? f(S.vol * 100, 0) + ' %' : '–'}</span></div><div class="bar" style="height:26px;border-radius:13px"><i style="height:26px;border-radius:13px;width:${S && ok(S.vol) ? S.vol * 100 : 0}%;background:linear-gradient(90deg,#59E3D2,#5AA2FF)"></i></div></div>${rb('sonos_up', 'plus')}</div></div><div class="side"><div class="card pn" style="flex:1.2"><h2>Aplikácie</h2><div class="ag" id="ag"></div></div><div class="card pn" style="flex:1"><h2>Zariadenia</h2><div style="flex:1;display:grid;grid-template-columns:1fr 1fr;align-content:space-evenly;gap:20px">${((S && S.tv) || []).map(([n, s, on, i]) => `<div class="wr"><span class="ic" style="${on ? 'background:linear-gradient(150deg,#7CC4FF,#4A8FF0)' : 'background:var(--in);color:var(--m)'}">${svg(i === 'music' ? 'music' : 'tv')}</span><span class="d"><div class="l">${esc(n)}</div><div class="m">${esc(s)}</div></span></div>`).join('')}</div></div></div></div>`;
  redraw($('f-med'), h, (b) => { wireAct(b, (k) => act(k)); $('ag').append(...[...FAV, ...MORE].map((a) => appButton(...a)), iconButton('Všetky', 'rooms', openAll)); });
}

/* ---------- podrobnosti ---------- */
const INFO = { weather: ['Počasie', 'cloud', '#7CC4FF'], temps: ['Teploty', 'temp', '#FF9C8F'], heat: ['Kúrenie', 'fire', '#FF9C8F'], power: ['Elektrina teraz', 'bolt', '#FFB765'], nuki: ['Dvere a okná', 'lock', '#5BE49B'], net: ['Sieť', 'net', '#7CC4FF'], waste: ['Odvoz odpadu', 'bin', '#5BE49B'] };
function openDet(k) { det = k; $('det').html = ''; drawDet(); open('det', () => buttons($('det'))[0]); refresh(); }
const val = (t) => typeof t[1] === 'number' ? f(t[1], t[2] || 0) + (t[3] ? (t[3] === '°' ? '' : ' ') + t[3] : '') : (t[1] == null || t[1] === '' ? '–' : String(t[1]));
const panel = (t, h, st) => `<div class="card pan" style="${st || ''}"><h2>${t}</h2><div class="a">${h}</div></div>`;
function graph(pts, W, Hh, color) {
  if (pts.length < 2) return ''; const lo = Math.min(...pts), hi = Math.max(...pts);
  const l = pts.map((p, i) => (i * W / (pts.length - 1)).toFixed(1) + ',' + (Hh - 6 - (p - lo) / ((hi - lo) || 1) * (Hh - 44)).toFixed(1));
  return `<svg width="${W}" height="${Hh}"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="M0,${Hh} L${l.join(' L')} L${W},${Hh}Z" fill="url(#gg)"/><polyline points="${l.join(' ')}" fill="none" stroke="${color}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function drawDet() {
  if (!det || !S) return; const [name, icon, color] = INFO[det], d = (S.d || {})[det] || [];
  let h = `<header>${head(icon, color, name)}<div class="btns">${stale() ? `<span class="old">${S.ts ? 'Údaje sú z ' + new Date(S.ts * 1000).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Bez údajov'}</span>` : ''}${det === 'nuki' && S.lock !== 'locked' ? '<button class="btn on" data-k="lock">Zamknúť</button>' : ''}<button class="btn" data-k="back">Späť</button></div></header>`;
  if (det === 'waste') {
    const l = waste(); h += l.length ? `<div class="m" style="font-size:28px">${esc(l[0].note || '')}</div><div class="wl">${l.slice(0, 12).map((w) => `<div class="card">${wrow(w, true)}</div>`).join('')}</div>` : '<div class="m">V kalendári nie je žiadny ďalší termín.</div>';
  } else h += `<div class="tiles${['temps', 'heat', 'nuki'].includes(det) ? ' xl' : ''}">${d.map((r) => `<div class="card tile"><div class="m l">${esc(r[0])}</div><div class="v">${esc(val(r))}</div></div>`).join('')}</div>`;
  if (det === 'weather') {
    h += `<div class="week">${(X.days || []).slice(0, 6).map((r, i) => `<div class="card"><div class="m">${i ? wday(new Date(r[0])) : 'dnes'}</div><div class="v">${f(r[2], 0)}° / ${f(r[3], 0)}°</div><div class="m l">${SKY[r[1]] || ''}</div><div class="m">${r[4] ? f(r[4], 1) + ' mm' : 'bez zrážok'}</div></div>`).join('')}</div>`;
    if ((X.ht || []).length > 1) h += panel('Vonkajšia teplota za 24 hodín, od ' + f(Math.min(...X.ht), 1) + '° do ' + f(Math.max(...X.ht), 1) + '°', graph(X.ht, 1730, 400, '#7CC4FF'));
  }
  if (det === 'power') {
    const dv = (S.dev || []).filter((r) => r[1] > 0.5).slice(0, 12), hi = Math.max(1, ...dv.map((r) => r[1]));
    h += panel('Čo práve odoberá', `<div class="devs">${dv.map((r, i) => `<div class="dv"><span>${esc(r[0])}</span><div class="bar"><i style="width:${r[1] / hi * 100}%;background:${DC[i % 7]}"></i></div><b>${f(r[1], 0)} W</b></div>`).join('')}</div>`);
    if ((X.hp || []).length > 1) h += panel('Posledných 24 hodín, najviac ' + f(Math.max(...X.hp), 0) + ' W', graph(X.hp, 1730, 190, '#FFB765'), 'flex:none');
  }
  if (det === 'net') h += `<div class="two2">${(S.nl || []).map(([t, r]) => panel(esc(t), `<div class="stat${r.length > 6 ? ' x2' : ''}">${r.map(([n, st, x]) => `<div><i class="${st === 'on' ? 'k' : st === 'off' ? 'r' : ''}"></i><span>${esc(n)}</span><b>${esc(x)}</b></div>`).join('')}</div>`)).join('')}</div>`;
  redraw($('det'), h, (b) => wireAct(b, (k) => k === 'back' ? close('det') : ask('Zamknúť dvere?', 'lock')));
}

/* ---------- údaje ---------- */
function draw() {
  grids(); tiles();
  if (page === 'en') drawEnergy(); if (page === 'dom') drawDom(); drawCams(); if (page === 'med') drawMed();
  if (det) drawDet(); if (roomK) drawRoom();
}
function onState() {
  try { S = JSON.parse(TV.state()); } catch (e) { S = null; }
  if (!S) return;
  if (S.x) { X = S.x; store('x', X); }
  const st = $('st'); st.textContent = '';
  (S.st || []).forEach((r) => { const a = Array.isArray(r) ? r : [r, '']; if (a[0]) st.append(el('span', a[1] || '', a[0])); });
  syncHd(); tick(); draw(); wantHistory(360);
  if (top_() === 'dim' && Date.now() > dimOwn) { const l = find(dimId); if (l) { dimV = l[2] === 'on' ? Math.max(1, l[3]) : 0; drawDim(); } }
}
function onHist() { try { H = JSON.parse(TV.hist()).hist || null; } catch (e) { H = null; } draw(); }
function tick() {
  const d = new Date(), t = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  document.querySelectorAll('.clock').forEach((c) => { if (c.textContent !== t) c.textContent = t; });
  $('date').innerHTML = d.toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' }) + (stale() ? ', <span class="old">bez spojenia s Home Assistantom</span>' : '');
}
setInterval(tick, 5000);
function pause() { active = false; clearTimeout(okT); okEl = null; if (edit) endEdit(true); if (!$('video').hidden) close('video'); }
function resume() { active = true; tick(); cams(); refresh(); if (!top_() && page === 'home') first(); }

/* ---------- ovládač ---------- */
/* Kurzor si pamätá stĺpec pri pohybe hore a dole a riadok pri pohybe do strán, preto ho opačná šípka vráti tam, odkiaľ prišiel.
   Do vysokej karty vstupuje zhora pri jej hornom okraji, zdola pri spodnom, takže ďalší pohyb do strany vedie na kartu vedľa. */
let spot = null;
const rel = (e, o) => { const q = e.getBoundingClientRect(); return { l: q.left - o.left, r: q.right - o.left, t: q.top - o.top, b: q.bottom - o.top, w: q.width, h: q.height }; };
const edgeIn = (n, m = 110) => Math.min(n / 2, m);
function near(cur, items, d, plain) {
  const o = (cur.closest('.page') || cur.parentNode).getBoundingClientRect(), c = rel(cur, o), same = !plain && spot && (spot.e === cur || (spot.k && spot.k === cur.dataset.k));
  const x = same ? spot.x : c.l + edgeIn(c.w, 200), y = same ? spot.y : c.t + edgeIn(c.h);
  const box = (e) => e.parentNode.closest('.card'); let best = null, score = Infinity, far = null, farS = Infinity;
  items.forEach((e) => {
    if (e === cur) return; const q = rel(e, o);
    const gap = d[0] ? (d[0] > 0 ? q.l - c.r : c.l - q.r) : (d[1] > 0 ? q.t - c.b : c.t - q.b); if (gap < -24) return;
    const off = d[0] ? Math.max(0, q.t - y, y - q.b) : Math.max(0, q.l - x, x - q.r), cross = d[0] ? Math.max(0, q.t - c.b, c.t - q.b) : 0;
    const v = gap + off * 0.6;
    if (!cross) { if (v < score) { score = v; best = e; } }
    else if (!plain && cross < 200 && v < farS && box(e) && box(cur) && box(e) !== box(cur)) { farS = v; far = e; }
  });
  best = best || far; if (!best) return null;
  const q = rel(best, o);
  if (!plain) spot = d[0] ? { x: d[0] > 0 ? q.l + edgeIn(q.w, 200) : q.r - edgeIn(q.w, 200), y } : { x, y: d[1] > 0 ? q.t + edgeIn(q.h) : q.b - edgeIn(q.h) };
  if (!plain) { spot.e = best; spot.k = best.dataset.k; }
  return best;
}
function arrow(d) {
  fresh = false; if (!$('video').hidden) return;
  const t = top_(), a = document.activeElement;
  if (t === 'dim') { if (d[0]) stepDim(d[0]); return; }
  if (!t && edit) return moveTile(d);
  if (!t && a && a.dataset.page) {
    if (d[0] > 0) { const q = firstIn(page); if (q) focus(q); }
    if (d[1]) { const b = d[1] > 0 ? a.nextElementSibling : a.previousElementSibling; if (b) { b.focus(); go(b.dataset.page); } }
    return;
  }
  const items = buttons(t ? $(t) : $('p-' + page)), cur = items.includes(a) ? a : null;
  if (!cur) { if (items[0]) focus(items[0]); return; }
  const b = near(cur, items, d); if (b) focus(b); else if (!t && d[0] < 0) railBtn(page).focus();
}
/* OK: krátke stlačenie vyberie, dlhé na dlaždici ju zdvihne. Posiela ho MainActivity. */
let okT = 0, okEl = null, held = false;
function okDown() { fresh = false; okEl = document.activeElement; held = false; clearTimeout(okT); okT = setTimeout(() => { if (okEl && okEl.classList.contains('tl') && !edit && !top_()) { held = true; startEdit(okEl); } }, 600); }
function okUp() {
  clearTimeout(okT); if (!okEl) return; okEl = null; if (held) return;
  if (!$('video').hidden) return; if (edit && !top_()) return endEdit(true);
  const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.click();
}
document.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); arrow(d); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) okDown(); } else if (e.key === 'ContextMenu') { e.preventDefault(); menuKey(); }
});
document.addEventListener('keyup', (e) => { if (e.key === 'Enter') { e.preventDefault(); okUp(); } });

FAV.forEach((a) => $('apps').append(appButton(...a)));
$('hdi').innerHTML = svg('cam', 32);
X = store('x') || {};
window.ready = true;
railBtn('home').classList.add('on');
onHist(); onState(); tick(); first();
