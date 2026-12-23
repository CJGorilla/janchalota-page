/* Wspólne dla strony Jana i strony klienta: bezpieczne HTML, linki, walidacja, progresja, kalendarz. */
(function (G) {
'use strict';
const B = () => G.BAZA;

/* ── HTML: wszystko, co wstawiasz w h`…`, jest samo zabezpieczone ── */
class Raw { constructor(s) { this.s = s; } }
const esc = s => String(s).replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
const wst = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(wst).join('') : v === null || v === undefined || v === false || v === true ? '' : esc(v);
const h = (t, ...v) => new Raw(t.reduce((a, s, i) => a + s + (i < v.length ? wst(v[i]) : ''), ''));
const put = (el, r) => { el.innerHTML = wst(r); };

/* ── walidacja: nowy obiekt tylko ze znanych pól ── */
const txt = (v, m) => typeof v === 'string' ? v.slice(0, m) : '';
const num = (v, a, b, d = 0) => { v = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const lista = (v, m) => Array.isArray(v) ? v.slice(0, m) : [];
const czyId = v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/i.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
const czyData = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T12:00'));
const czyKod = v => typeof v === 'string' && /^K-[A-Z0-9]{2,6}$/.test(v);
const czyYt = v => typeof v === 'string' && /^[\w-]{11}$/.test(v);
const ytZ = u => { const m = String(u || '').match(/(?:youtu\.be\/|shorts\/|embed\/|[?&]v=)([\w-]{11})/) || String(u || '').trim().match(/^([\w-]{11})$/); return m ? m[1] : null; };
const KOL = ['#3E8BFF', '#F5D90A', '#46A758', '#B57BFF', '#E5484D'];

const sprFilm = f => f && czyYt(f.yt) ? { yt: f.yt } : f && typeof f.mp4 === 'string' && /^[\w-]+\.mp4$/.test(f.mp4) ? { mp4: f.mp4 } : undefined;
function sprPlan(o) {
  if (!o || typeof o !== 'object' || !czyId(o.id) || !czyKod(o.kod)) throw Error('To nie jest plan z tej aplikacji.');
  const x = {};
  for (const k of Object.keys(o.x || {}).slice(0, 60)) if (czyId(k)) { const e = o.x[k] || {}; x[k] = { n: txt(e.n, 80), kom: lista(e.kom, 3).map(t => txt(t, 60)), bl: lista(e.bl, 2).map(t => txt(t, 200)), ust: lista(e.ust, 6).map(t => txt(t, 200)), ruch: lista(e.ruch, 6).map(t => txt(t, 200)), jm: ['kg', 'mc', 's', 'min'].includes(e.jm) ? e.jm : 'kg', kr: num(e.kr, 0, 20, 2), str: e.str ? 1 : 0, lp: e.lp ? 1 : 0, stop: txt(e.stop, 200), film: sprFilm(e.film) }; }
  const p = { id: o.id, kod: o.kod, nr: num(o.nr, 1, 999, 1), od: czyData(o.od) ? o.od : iso(new Date()), tyg: num(o.tyg, 1, 26, 8), pap: o.pap ? 1 : 0, tel: txt(String(o.tel || '').replace(/\D/g, ''), 15),
    dt: lista(o.dt, 7).map(n => num(n, 1, 7, 1)), sc: { t: txt(o.sc?.t, 400), d: lista(o.sc?.d, 7).map(n => num(n, 1, 7, 1)) },
    cele: lista(o.cele, 5).map((c, i) => ({ n: txt(c.n, 60), k: KOL.includes(c.k) ? c.k : KOL[i % 5], po: txt(c.po, 200) })), gl: num(o.gl, 0, 4, 0), x,
    dni: lista(o.dni, 7).map(d => ({ n: txt(d.n, 40), tem: txt(d.tem, 80), roz: lista(d.roz, 6).filter(czyId), cw: lista(d.cw, 14).filter(r => r && czyId(r.i)).map(r => ({ i: r.i, s: num(r.s, 1, 10, 2), lo: num(r.lo, 0, 300, 8), hi: num(r.hi, 0, 300, 10), kg: r.kg === null || r.kg === undefined || r.kg === '' ? null : num(r.kg, 0, 500), kp: r.kp === null || r.kp === undefined || r.kp === '' ? null : num(r.kp, 0, 500), lim: txt(r.lim, 40), pr: num(r.pr, 0, 600, 90), ss: r.ss ? 1 : 0, u: txt(r.u, 240), c: r.c === null || r.c === undefined ? null : num(r.c, 0, 4), pg: ['zakres', 'fala', 'brak'].includes(r.pg) ? r.pg : 'zakres', f: lista(r.f, 8).map(n => num(n, 1, 60, 6)), z: txt(r.z, 80), h0: num(r.h0, 0, 300, 0), f0: num(r.f0, 0, 999, 0), zn: num(r.zn, 0, 999, 0), alt: lista(r.alt, 3).filter(czyId) })) })) };
  if (!p.dni.length) throw Error('Plan jest pusty.');
  return p;
}
function sprWpis(w) {
  if (!w || !czyId(w.id) || !czyData(w.d)) return null;
  return { id: w.id, p: czyId(w.p) ? w.p : '', nr: num(w.nr, 0, 999), dz: num(w.dz, 0, 6), d: w.d, z: num(w.z, 0, 9e15), kon: w.kon ? 1 : 0,
    w: lista(w.w, 20).filter(c => Array.isArray(c) && czyId(c[0])).map(c => [c[0], c[1] === null ? null : num(c[1], 0, 500), lista(c[2], 12).map(n => num(n, 0, 600)), ['', 'pom', 'inna'].includes(c[3]) ? c[3] : '', ...(Array.isArray(c[4]) && c[4].length === lista(c[2], 12).length ? [c[4].map(n => num(n, 0, 500, 0)), ...(Array.isArray(c[5]) && c[5].length === c[4].length ? [c[5].map(n => num(n, 0, 500, 0))] : [])] : [])]) };
}
function sprRaport(o) {
  if (!o || !czyId(o.id)) throw Error('To nie jest raport z tej aplikacji.');
  return { id: o.id, d: czyData(o.d) ? o.d : iso(new Date()), sc: num(o.sc, 0, 7), plan: sprPlan(o.plan), wpisy: lista(o.wpisy, 40).map(sprWpis).filter(Boolean) };
}
/* scalanie po id: wygrywa późniejsza zmiana */
const scal = (a, b) => { const m = new Map(a.map(w => [w.id, w])); for (const w of b) { const s = m.get(w.id); if (!s || w.z > s.z) m.set(w.id, w); } return [...m.values()].sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : x.z - y.z); };

/* ── link: #p1.<gzip w base64url>.k (p plan, r raport, k cały klient do panelu); końcówka .k wykrywa ucięcie ── */
const MAX = 200000;
async function koduj(typ, o) {
  if (!G.CompressionStream) throw Error('Ta przeglądarka jest za stara. Zaktualizuj ją.');
  const b = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return '#' + typ + '1.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.k';
}
async function dekoduj(tekst) {
  const t = String(tekst || ''), m = t.match(/#([prk])1\.([\w-]+)\.k(?![\w-])/);
  if (!m) throw Error(/#[prk]1\./.test(t) ? 'Link jest ucięty. Poproś o nowy.' : 'Nie widzę tu linku z planem ani raportem.');
  if (m[2].length > 20000) throw Error('Ten link jest za duży.');
  if (!G.DecompressionStream) throw Error('Ta przeglądarka jest za stara. Zaktualizuj ją.');
  try {
    const b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), cz = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > MAX) { r.cancel().catch(() => {}); throw Error('Ten link jest za duży.'); } cz.push(value); }
    return { typ: m[1], o: JSON.parse(await new Blob(cz).text()) };
  } catch (e) { throw Error(/za duży/.test(e.message) ? e.message : 'Link jest uszkodzony. Poproś o nowy.'); }
}
/* w link idą tylko pola z listy; bez profilu, ograniczeń i ankiety */
function planDoLinku(p) {
  const q = sprPlan(p), czysc = o => { for (const k of Object.keys(o)) { const v = o[k]; if (v === '' || v === 0 && !['gl', 'lo', 'hi', 'c', 'pr', 'kg', 'kp'].includes(k) || v === null || v === undefined || Array.isArray(v) && !v.length) delete o[k]; } return o; };
  q.cele = q.cele.map(czysc);
  q.dni = q.dni.map(d => czysc({ ...d, cw: d.cw.map(r => czysc({ ...r, pg: r.pg === 'zakres' ? '' : r.pg, f: r.pg === 'fala' ? r.f : [] })) }));
  if (!Object.keys(q.x).length) delete q.x;
  return czysc(q);
}

/* czy klient dostałby to samo: porównuje wszystko poza numerem i oznaczeniami zmian */
const odcisk = p => { const q = sprPlan(planDoLinku(p)); q.nr = 1; for (const d of q.dni) for (const r of d.cw) { r.z = ''; r.zn = 0; } return JSON.stringify(q); };

/* ── ćwiczenia ── */
const wlasne = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null;
function cw(id, plan) {
  const b = wlasne(B().cw, id), x = wlasne(plan && plan.x, id);
  if (x) return { ...b, ...Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length))) };
  return b || { n: id, kom: [], bl: [], ust: [], ruch: [], jm: 'kg', kr: 2, brak: 1 };
}
const jedn = c => c.jm === 's' ? ' s' : c.jm === 'min' ? ' min' : '';
const liczba = n => n === null || n === undefined ? '' : String(Math.round(n * 100) / 100).replace('.', ',');

/* ile razy zrobiono już to ćwiczenie w tym planie: fala idzie po zrobionych treningach, od wersji planu f0 */
const zrobione = (wpisy, plan, r) => wpisy.filter(w => w.p === plan.id && w.nr >= (r.f0 || 0) && w.kon && w.w.some(c => c[0] === r.i && c[2].length));
function cel(r, ile) { if (r.pg === 'fala' && r.f.length) { const n = r.f[ile % r.f.length]; return { lo: n, hi: n, nr: ile % r.f.length + 1, z: r.f.length }; } return { lo: r.lo, hi: r.hi }; }
const opisCelu = (r, c, k) => r.s + ' × ' + (k.lo === k.hi ? k.lo : k.lo + '–' + k.hi) + jedn(c) + (c.str ? ' na stronę' : '');
const ostatni = (wpisy, id) => { for (let i = wpisy.length - 1; i >= 0; i--) { const c = wpisy[i].w.find(c => c[0] === id && c[2].length && c[3] !== 'inna'); if (c) return { d: wpisy[i].d, kg: c[1], r: c[2], kgs: c[4], kgp: c[5], nr: wpisy[i].nr, p: wpisy[i].p }; } return null; };

/* kg = najmniejszy ciężar z serii, kgs = ciężar każdej serii, tylko gdy były różne */
const rowne = l => l.every(x => x === l[0]);
/* kgp = prawa ręka w każdej serii; wtedy kgs to lewa */
const wynik = (kg, r, kgs, kgp) => kgp && kgs ? (rowne(kgs) && rowne(kgp) ? 'L ' + liczba(kgs[0]) + ', P ' + liczba(kgp[0]) + ' kg × ' + r.join(', ') : r.map((x, i) => 'L ' + liczba(kgs[i]) + ', P ' + liczba(kgp[i]) + ' kg × ' + x).join('; ')) : kgs && kgs.length === r.length ? r.map((x, i) => (kgs[i] ? liczba(kgs[i]) + ' kg × ' : '') + x).join(', ') : (kg ? liczba(kg) + ' kg × ' : '') + r.join(', ');

const ciezar = (r, c) => c.lp && (r.kg || r.kp) ? 'L ' + (liczba(r.kg) || '–') + ', P ' + (liczba(r.kp) || '–') + ' kg' : r.kg ? liczba(r.kg) + ' kg' : '';
/* wykres postępu ćwiczenia; przy osobnych ciężarach dwa: lewa i prawa */
const postep = (wpisy, id, n) => { const w = wpisy.flatMap(w => w.w.filter(c => c[0] === id && c[2].length && c[3] !== 'inna').map(c => ({ d: w.d, c }))), l = w.filter(x => x.c[5]);
  return l.length ? h`<p class="mut ma" style="margin:0">Lewa, kg</p>${wykres(l.map(x => ({ d: x.d, v: Math.min(...x.c[4]) })), n + ', lewa')}<p class="mut ma" style="margin:8px 0 0">Prawa, kg</p>${wykres(l.map(x => ({ d: x.d, v: Math.min(...x.c[5]) })), n + ', prawa')}` : wykres(w.map(x => ({ d: x.d, v: x.c[1] || Math.max(...x.c[2]) })), n); };

/* Propozycja na następny trening. Nic nie zmienia sama.
   zasada: we wszystkich seriach górna liczba powtórzeń → najmniejszy skok, ale najwyżej 10%; większy skok → najpierw 2 powtórzenia więcej */
function propozycja(r, c, o, ile) {
  if (c.jm === 's' && c.kr && o && !o.kg) return { typ: 'bez', t: 'brak ciężaru w wyniku' };
  if (!o || r.pg === 'brak' || !o.r.length) return { typ: 'bez', t: 'bez zmian' };
  const kg = o.kg, kr = c.kr || 0, pelne = o.r.length >= r.s;
  const wyzej = () => {
    if (kg && kr) { const n = kg + kr; if (kr / kg <= 0.1001) return { typ: 'kg', kg: n, t: liczba(kg) + ' → ' + liczba(n) + ' kg' }; return null; }
    return null;
  };
  if (r.pg === 'fala') {
    if (!r.f.length || ile < r.f.length) return { typ: 'bez', t: 'fala trwa' };
    if (!pelne || Math.min(...o.r) < r.f[r.f.length - 1]) return { typ: 'bez', t: 'powtórz falę z tym samym ciężarem' };
    return wyzej() || { typ: 'bez', t: 'nowa fala, skok ciężaru jest za duży' };
  }
  const min = Math.min(...o.r);
  if (pelne && min >= r.hi) {
    const w = wyzej(); if (w) return w;
    if (c.jm === 's') return r.hi >= 60 ? { typ: 'trudniej', t: 'czas na trudniejszą wersję' } : { typ: 'powt', lo: r.lo + 5, hi: r.hi + 5, t: 'do ' + (r.hi + 5) + ' s' };
    if (kg && kr && r.h0 && r.hi >= r.h0 + 2) return { typ: 'kg', kg: kg + kr, t: liczba(kg) + ' → ' + liczba(kg + kr) + ' kg' };
    if (r.hi >= 15) return kg && kr ? { typ: 'kg', kg: kg + kr, t: liczba(kg) + ' → ' + liczba(kg + kr) + ' kg, od ' + r.lo + ' powtórzeń' } : { typ: 'trudniej', t: 'czas na trudniejszą wersję' };
    return { typ: 'powt', lo: r.lo, hi: r.hi + 2, t: 'najpierw ' + r.s + ' × ' + (r.hi + 2) + (kg ? ', skok ciężaru jest za duży' : '') };
  }
  if (o.r.length && Math.max(...o.r) < r.lo - 1 && kg && kr && kg > kr) return { typ: 'kg', kg: kg - kr, t: liczba(kg) + ' → ' + liczba(kg - kr) + ' kg, bo było za ciężko' };
  return { typ: 'bez', t: 'bez zmian' };
}

/* bloki treningu: superseria to jeden blok */
const bloki = cwl => { const b = []; cwl.forEach((r, i) => { if (r.ss && b.length) b[b.length - 1].push(i); else b.push([i]); }); return b; };
/* krótka wersja: pierwsze 4 ćwiczenia bez przecinania par i zawsze cel główny */
function krotka(d, gl) { const b = bloki(d.cw), w = []; let n = 0; for (const x of b) if (n < 4) { w.push(x); n += x.length; } if (gl !== null && !w.flat().some(i => d.cw[i].c === gl)) { const g = b.find(x => x.some(i => d.cw[i].c === gl)); if (g) w.push(g); } return w; }

/* czas treningu w minutach: seria + przerwa, w superserii przerwa po parze */
function czas(d, plan) {
  let s = 300;
  for (const b of bloki(d.cw)) { const r = b.map(i => d.cw[i]), n = Math.max(...r.map(x => x.s)), pr = Math.max(...r.map(x => x.pr));
    for (const x of r) { const c = cw(x.i, plan), jeden = c.jm === 's' ? x.hi : c.jm === 'min' ? x.hi * 60 : c.typ === 'moc' ? 15 : Math.min(60, (x.pg === 'fala' && x.f.length ? Math.max(...x.f) : x.hi) * 3.5); s += x.s * jeden * (c.str ? 2 : 1) + 45; }
    s += (n - 1) * pr + Math.min(pr, 60); }
  return Math.round(s / 60);
}

/* ── daty i kalendarz ── */
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dat = s => new Date(s + 'T12:00');
const plus = (s, n) => { const d = dat(s); d.setDate(d.getDate() + n); return iso(d); };
const dzienTyg = s => (dat(s).getDay() + 6) % 7 + 1;
const pon = s => plus(s, 1 - dzienTyg(s));
const roznica = (a, b) => Math.round((dat(b) - dat(a)) / 864e5);
const DT = ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'];
const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const ladnie = s => DT[dzienTyg(s) - 1] + ' ' + dat(s).getDate() + '.' + String(dat(s).getMonth() + 1).padStart(2, '0');
function miesiac(rm, fn) { // rm = 'RRRR-MM', fn(data) → {k: klasa, t: znacznik, o: opis}
  const p = rm + '-01', st = pon(p), kon = iso(new Date(+rm.slice(0, 4), +rm.slice(5), 0, 12)), dni = []; let d = st;
  while (d <= kon || dzienTyg(d) !== 1) { const f = fn(d) || {}; dni.push(h`<button type="button" class="kd ${f.k || ''} ${d.slice(0, 7) !== rm ? 'poza' : ''} ${d === iso(new Date()) ? 'dzis' : ''}" data-a="dzien" data-d="${d}" aria-label="${ladnie(d)}${f.o ? ': ' + f.o : ''}"><b>${dat(d).getDate()}</b><span>${f.t || ''}</span></button>`); d = plus(d, 1); }
  return h`<div class="kal-g"><button type="button" class="btn ik" data-a="mies" data-n="-1" aria-label="Poprzedni miesiąc">‹</button><h2>${MIES[+rm.slice(5) - 1]} ${rm.slice(0, 4)}</h2><button type="button" class="btn ik" data-a="mies" data-n="1" aria-label="Następny miesiąc">›</button></div><div class="kal">${DT.map(x => h`<i>${x}</i>`)}${dni}</div>`;
}
const przesun = (rm, n) => iso(new Date(+rm.slice(0, 4), +rm.slice(5) - 1 + n, 15, 12)).slice(0, 7);
/* .ics: ev = {uid, d, g:'18:00'|null, min, t, o, co: ile tygodni powtarzać, alarm: minuty przed} */
function ics(ev) {
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&'), st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jan Chalota//Trening//PL', 'CALSCALE:GREGORIAN'];
  for (const x of ev) { const d = x.d.replace(/-/g, ''); L.push('BEGIN:VEVENT', 'UID:' + x.uid + '@jan-chalota', 'DTSTAMP:' + st, 'SEQUENCE:' + Math.floor(Date.now() / 6e4) % 1e9);
    if (x.g) L.push('DTSTART:' + d + 'T' + x.g.replace(':', '') + '00', 'DURATION:PT' + (x.min || 60) + 'M'); else L.push('DTSTART;VALUE=DATE:' + d);
    if (x.co > 1) L.push('RRULE:FREQ=WEEKLY;COUNT=' + x.co); L.push('SUMMARY:' + e(x.t)); if (x.o) L.push('DESCRIPTION:' + e(x.o));
    if (x.alarm !== undefined) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(x.t), 'TRIGGER:-PT' + x.alarm + 'M', 'END:VALARM'); L.push('END:VEVENT'); }
  L.push('END:VCALENDAR');
  return L.map(l => { let o = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; }).join('\r\n') + '\r\n';
}

/* ── słowa, które wyglądają na zdrowie: nie mogą iść w link ── */
const ZDROWIE = /(^|[^\p{L}])(ból|bol[ieąu]|boli|bolał|kontuzj|uraz|zwyrodn|chorob|chor[yaąe]|operac|zapalen|lek(i|ów|ami|arz)|ciąż|depresj|astm|cukrzyc|nadciśn|przepuklin|dyskopat|rehabilit|diagnoz|skręcen|skręci|zwichn|naderw|zerwan|zerwał|złama|opuch|padacz|ciśnieni|zawał|zakrzep|rwa kulsz|rwę kulsz|serc[eau]|tendinopat)/iu;

/* ── plik i kopiowanie ── */
async function kopiuj(t) { try { await navigator.clipboard.writeText(t); return true; } catch { } const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok; }
async function plik(nazwa, tresc, typ) {
  const f = new File([tresc], nazwa, { type: typ || 'text/plain' }), tel = matchMedia('(pointer:coarse)').matches;
  if (tel && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { return e.name === 'AbortError' ? false : pobierz(f); } }
  return pobierz(f);
}
function pobierz(f) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return true; }
const rnd = (n, z = 'abcdefghijkmnpqrstuvwxyz23456789') => [...crypto.getRandomValues(new Uint8Array(n))].map(x => z[x % z.length]).join('');
let tt; const toast = t => { const e = document.getElementById('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 4200); };

/* film: własny plik gra od razu, YouTube dopiero po kliknięciu */
function film(c, id) {
  if (c.film?.mp4 && /^[\w-]+\.mp4$/.test(c.film.mp4)) return h`<video class="film" src="filmy/${c.film.mp4}" controls loop muted playsinline preload="metadata"></video>`;
  if (czyYt(c.film?.yt)) return h`<div class="film yt" data-yt="${c.film.yt}"><button type="button" class="btn" data-a="yt" data-y="${c.film.yt}">▶ Pokaż film</button><a href="https://www.youtube.com/watch?v=${c.film.yt}" target="_blank" rel="noopener">Otwórz w YouTube</a></div>`;
  return '';
}
function grajYt(b) { const y = b.dataset.y; if (!czyYt(y)) return; const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + y + '?playsinline=1&rel=0'; f.allow = 'encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Film z ćwiczeniem'; b.replaceWith(f); }
/* wykres: sama linia, bez biblioteki */
function wykres(pkt, opis) { if (pkt.length < 2) return h`<p class="mut">Wykres pojawi się po dwóch treningach.</p>`; const v = pkt.map(p => p.v), a = Math.min(...v), b = Math.max(...v), W = 320, H = 96, X = i => 8 + i * (W - 16) / (pkt.length - 1), Y = n => b === a ? H / 2 : H - 14 - (n - a) / (b - a) * (H - 28);
  return h`<svg class="wyk" viewBox="0 0 ${W} ${H}" role="img" aria-label="${opis}: od ${liczba(v[0])} do ${liczba(v[v.length - 1])}"><polyline points="${pkt.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}"/>${pkt.map((p, i) => h`<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3.5"><title>${ladnie(p.d)}: ${liczba(p.v)}</title></circle>`)}</svg>`; }

G.JC = { h, put, esc, Raw, sprFilm, wlasne, txt, num, lista, czyId, czyData, czyKod, czyYt, ytZ, KOL, sprPlan, sprWpis, sprRaport, scal, koduj, dekoduj, planDoLinku, odcisk, cw, jedn, liczba, zrobione, cel, opisCelu, ostatni, wynik, ciezar, postep, propozycja, bloki, krotka, czas, iso, dat, plus, dzienTyg, pon, roznica, DT, MIES, ladnie, miesiac, przesun, ics, ZDROWIE, kopiuj, plik, rnd, toast, film, grajYt, wykres };
})(typeof window !== 'undefined' ? window : globalThis);
