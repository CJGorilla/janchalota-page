/* Strona klienta. Dane tylko w tym telefonie, klucz jc-plan. Plan przychodzi w linku, wyniki wracają w raporcie. */
(function () {
'use strict';
const J = JC, { h, put, liczba: L, iso, cw } = J, $ = id => document.getElementById(id), POD = location.search === '?podglad', KEY = POD ? 'jc-podglad' : 'jc-plan', dzis = () => iso(new Date());
const PUSTY = () => ({ plan: null, wpisy: [], sciana: [], przen: {}, trwa: null, rap: '', ust: { g: '18:00' } });
let S = PUSTY(), ekran = 'dzis', mies = dzis().slice(0, 7), wyb = null, krok = 0, krotka = false, rap = {}, zegar = null, blok = null, komunikat = '';

/* ── pamięć ── */
function czytaj(o) { const s = PUSTY(); if (!o || typeof o !== 'object') return s; try { s.plan = o.plan ? J.sprPlan(o.plan) : null; } catch { s.plan = null; }
  s.wpisy = J.lista(o.wpisy, 3000).map(J.sprWpis).filter(Boolean); s.sciana = [...new Set(J.lista(o.sciana, 3000).filter(J.czyData))]; s.rap = J.czyData(o.rap) ? o.rap : '';
  for (const [k, v] of Object.entries(o.przen || {}).slice(0, 400)) if (J.czyData(k) && J.czyData(v)) s.przen[k] = v;
  if (o.trwa) { const w = J.sprWpis(o.trwa.w); if (w && s.plan && s.plan.dni[w.dz]) s.trwa = { w, krok: J.num(o.trwa.krok, 0, 20), kr: o.trwa.kr ? 1 : 0, zam: Object.fromEntries(Object.entries(o.trwa.zam || {}).filter(([k, v]) => /^\d+$/.test(k) && J.czyId(v))), kon: J.num(o.trwa.kon, 0, 9e15), ile: J.num(o.trwa.ile, 0, 900), inna: o.trwa.inna ? 1 : 0 }; }
  try { if (o.czeka) s.czeka = J.sprPlan(o.czeka); } catch { }
  if (/^\d\d:\d\d$/.test(o.ust?.g)) s.ust.g = o.ust.g; return s; }
let uszk = false; /* podgląd z panelu Jana ma osobną pamięć i zaczyna od zera */
if (POD && /^#p\d\./.test(location.hash)) try { localStorage.removeItem(KEY); } catch { }
let zapis = ''; /* co ostatnio było w pamięci; inna treść = pisała druga karta */
try { const t = localStorage.getItem(KEY); if (t) { zapis = t; try { S = czytaj(JSON.parse(t)); } catch { uszk = true; localStorage.setItem(KEY + '-uszk', t); } } } catch { }
function dolacz() { const t = localStorage.getItem(KEY); if (!t || t === zapis) return; let n; try { n = czytaj(JSON.parse(t)); } catch { return; }
  S.wpisy = J.scal(S.wpisy, n.wpisy); S.sciana = [...new Set([...S.sciana, ...n.sciana])]; if (n.plan && S.plan && n.plan.id === S.plan.id && n.plan.nr > S.plan.nr) { if (S.trwa) S.czeka = n.plan; else S.plan = n.plan; } }
function zapisz() { try { dolacz(); const t = JSON.stringify(S); localStorage.setItem(KEY, t); zapis = t; return true; } catch { komunikat = 'Telefon nie zapisuje danych. Wyłącz tryb prywatny albo zwolnij miejsce.'; J.toast(komunikat); return false; } }
const ikona = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad/.test(navigator.userAgent);

/* ── plan z linku ── */
async function przyjmij(t, reczny) {
  const { typ, o } = await J.dekoduj(t); if (typ !== 'p') throw Error('To nie jest link z planem.'); const p = J.sprPlan(o), s = S.plan;
  if (s && s.id === p.id && p.nr <= s.nr) { if (reczny) J.toast(p.nr === s.nr ? 'Masz już ten plan.' : 'To starszy plan. Zostaje nowszy.'); return false; }
  if (s && s.id !== p.id && !reczny) { komunikat = 'Ten link prowadzi do innego planu. Jeśli chcesz go użyć, wklej go w Zasadach.'; return false; }
  if (s && s.id !== p.id && !confirm('To plan od nowa. Zastąpić obecny? Twoje wyniki zostaną.')) return false;
  if (S.trwa) { zakoncz(true); } S.plan = p; zapisz(); J.toast(s ? 'Masz nowy plan.' : 'Plan zapisany w tym telefonie.'); return true;
}

/* ── pomocnicze ── */
const P = () => S.plan, moje = () => S.wpisy.filter(w => w.p === P().id && w.kon);
const nast = () => { const w = moje(), o = w[w.length - 1]; return o ? (o.dz + 1) % P().dni.length : 0; };
/* zmiana jest świeża, dopóki klient nie zrobi ćwiczenia z nowego planu */
const swieza = r => { const o = J.ostatni(S.wpisy, r.i); return r.z && !(o && o.p === P().id && o.nr >= (r.zn || 1)); };
const kropka = c => P().cele[c] ? h`<span class="kr" style="background:${P().cele[c].k}"></span>` : '';
const LIM = l => /^RIR/.test(l) ? 'Po serii masz mieć siłę na jeszcze ' + l.replace('RIR ', '') + ' takie powtórzenia.' : { technika: 'Skończ serię, gdy ruch zaczyna się psuć.', 'maksymalna prędkość': 'Skończ serię przy pierwszym wolnym powtórzeniu.', 'maksymalna siła': 'Ciśnij z pełną siłą, ale dochodź do niej powoli.', czas: 'Pracuj spokojnie i równo do końca.' }[l] || '';
const planDni = () => { /* przewidywane treningi od dziś, z przeniesieniami */
  const m = new Map(); if (!P()) return m; let n = nast(), d = dzis(); const byl = moje().some(w => w.d === d), kon = J.plus(P().od, P().tyg * 7), lista = [];
  for (let x = J.pon(d); x < kon && lista.length < 200; x = J.plus(x, 1)) if (P().dt.includes(J.dzienTyg(x)) || !P().dt.length && [1, 3, 5].includes(J.dzienTyg(x))) { const c = S.przen[x] || x; if (c >= d && c >= P().od && !(c === d && byl)) lista.push([c, x]); }
  for (const [c, x] of lista.sort((a, b) => a[0] < b[0] ? -1 : 1)) if (!m.has(c)) { m.set(c, { dz: n, z: x }); n = (n + 1) % P().dni.length; } return m; };
const tydz = () => { const od = J.pon(dzis()); return { tr: moje().filter(w => w.d >= od).length, sc: S.sciana.filter(d => d >= od).length }; };

/* ── ekrany ── */
const NAV = [['dzis', 'Dziś'], ['kal', 'Kalendarz'], ['post', 'Postępy'], ['rap', 'Raport'], ['zas', 'Zasady']];
function rysuj(gora) {
  if (!P()) { put($('nav'), ''); return put($('ek'), start()); }
  const tr = ekran === 'tr' && S.trwa; $('nav').hidden = !!tr; $('nav').style.display = tr ? 'none' : '';
  put($('nav'), h`${NAV.map(([k, n]) => h`<button type="button" data-a="ek" data-k="${k}" ${new J.Raw(k === ekran ? 'aria-current="page"' : '')}>${n}</button>`)}`);
  put($('ek'), h`${POD && !tr ? h`<p class="zn ak" style="margin-bottom:12px">Podgląd Jana: nic stąd nie idzie do klienta</p>` : ''}${komunikat ? h`<div class="karta uwaga" role="alert"><p>${komunikat}</p><button type="button" class="btn sm" data-a="okkom">Rozumiem</button></div>` : ''}${tr ? trening() : { dzis: ekDzis, kal: ekKal, post: ekPost, rap: ekRap, zas: ekZas, tr: ekDzis }[ekran]()}`);
  if (gora) scrollTo(0, 0); tik();
}
const wklej = h`<label class="pole"><span>Wklej całą wiadomość albo sam link</span><textarea id="wkl" autocomplete="off"></textarea></label><button type="button" class="btn gl sz" data-a="wklej">Wczytaj plan</button>`;
const start = () => h`<h1>Twój trening</h1><br>${uszk ? h`<div class="karta uwaga"><p>Zapis w tym telefonie jest uszkodzony. Wklej ostatni link od Jana, a potem kopię, jeśli ją masz.</p></div>` : ''}<div class="karta"><p>${komunikat || 'Nie ma tu jeszcze planu. Skopiuj wiadomość od Jana i wklej ją poniżej.'}</p>${wklej}</div>`;

function ekDzis() {
  const p = P(), n = wyb ?? nast(), d = p.dni[n], t = J.czas(d, p), kr = J.krotka(d, p.gl).flat(), tk = J.czas({ cw: d.cw.filter((_, i) => kr.includes(i)) }, p), tw = tydz(), zm = d.cw.filter(swieza), bylo = moje().find(w => w.d === dzis()), sc = S.sciana.includes(dzis());
  return h`<div class="gora"><div><p class="mut" style="margin:0">${J.ladnie(dzis())}</p><h1>${d.n}</h1><p class="mut" style="margin:6px 0 0">${d.tem}</p></div></div>
  ${!ikona() && ios && !moje().length && !S.trwa ? h`<div class="karta uwaga"><h2>Najpierw dodaj ikonę</h2><ol><li>Kliknij Udostępnij na dole Safari.</li><li>Wybierz „Do ekranu początkowego”.</li><li>Jeśli ikona poprosi o plan, wklej w niej tę samą wiadomość od Jana.</li><li>Otwieraj trening zawsze z tej ikony.</li></ol><p class="mut ma">Safari i ikona mają osobną pamięć. Z ikony wyniki są bezpieczniejsze.</p></div>` : ''}
  ${S.trwa ? h`<div class="karta uwaga"><h2>Masz zaczęty trening</h2><p>${p.dni[S.trwa.w.dz].n}, ${J.ladnie(S.trwa.w.d)}</p><button type="button" class="btn gl sz" data-a="wroc">Wróć do treningu</button></div>` : ''}
  ${bylo && !S.trwa ? h`<div class="karta"><h2>Trening na dziś zrobiony</h2><p>${p.dni[bylo.dz]?.n || ''}. Następny z listy: ${d.n}.</p></div>` : ''}
  <div class="karta"><h2>${d.cw.length} ${d.cw.length === 1 ? 'ćwiczenie' : d.cw.length < 5 ? 'ćwiczenia' : 'ćwiczeń'}, ok. ${t} min</h2>${d.roz.length ? h`<p class="mut">Rozgrzewka: ${d.roz.map(i => cw(i, p).n).join(', ')}</p>` : ''}
    ${J.bloki(d.cw).map((b, k) => b.map((i, j) => { const r = d.cw[i], c = cw(r.i, p), o = J.ostatni(S.wpisy, r.i); return h`<button type="button" class="li" data-a="opis" data-i="${r.i}"><span><b>${kropka(r.c)} ${k + 1}${b.length > 1 ? 'ab'[j] || j + 1 : ''}. ${c.n}</b><small>${J.ciezar(r, c) ? J.ciezar(r, c) + ', ' : ''}${J.opisCelu(r, c, J.cel(r, J.zrobione(S.wpisy, p, r).length))}${o ? '. Ostatnio: ' + J.wynik(o.kg, o.r, o.kgs, o.kgp) : ''}</small></span>${swieza(r) ? h`<span class="zn ak">ZMIANA</span>` : ''}</button>`; }))}
    <br>${S.trwa ? '' : h`<button type="button" class="btn gl sz" data-a="start" data-n="${n}">Zacznij trening</button>${kr.length < d.cw.length ? h`<button type="button" class="btn sz" style="margin-top:8px" data-a="start" data-n="${n}" data-kr="1">Mam mało czasu: ok. ${tk} min</button>` : ''}`}</div>
  ${zm.length ? h`<div class="karta uwaga"><h2>Co się zmieniło</h2><ul>${zm.map(r => h`<li><b>${cw(r.i, p).n}:</b> ${r.z}</li>`)}</ul></div>` : ''}
  ${p.dni.length > 1 && !S.trwa ? h`<div class="karta"><h3>Inny dzień</h3><p class="mut">Wypadł trening? Zrób następny z listy. Nic nie nadrabiaj.</p><div class="rz">${p.dni.map((x, i) => h`<button type="button" class="btn sm ${i === n ? 'on' : ''}" data-a="wyb" data-n="${i}">${x.n}</button>`)}</div></div>` : ''}
  ${p.cele.length ? h`<div class="karta"><h3>Po co to robisz</h3>${p.cele.map((c, i) => h`<p>${kropka(i)} <b>${c.n}.</b> ${c.po}</p>`)}</div>` : ''}
  <div class="karta"><h3>Ściana</h3>${p.sc.t ? h`<p class="pre">${p.sc.t}</p>` : ''}<button type="button" class="btn sz ${sc ? 'on' : ''}" data-a="sciana" data-d="${dzis()}" aria-pressed="${sc ? 'true' : 'false'}">${sc ? '✓ Byłem dziś na ścianie' : 'Byłem dziś na ścianie'}</button></div>
  <p class="mut">W tym tygodniu: treningi ${tw.tr} z ${p.dni.length}, ściana ${tw.sc}.</p>`;
}

function opis(id) { const p = P(), c = cw(id, p); return h`<div class="dg"><h2>${c.n}</h2><button type="button" class="btn sm" data-a="zam">Zamknij</button></div>${J.film(c, id)}${opisT(c)}`; }
const opisT = c => h`${c.po ? h`<p>${c.po}</p>` : ''}${c.ust.length ? h`<h3>Ustawienie</h3><ul>${c.ust.map(x => h`<li>${x}</li>`)}</ul>` : ''}${c.ruch.length ? h`<h3>Ruch</h3><ol>${c.ruch.map(x => h`<li>${x}</li>`)}</ol>` : ''}${c.bl[0] ? h`<h3>Częsty błąd</h3><p>${c.bl[0]} <b>${c.bl[1] || ''}</b></p>` : ''}${c.stop ? h`<h3>Przerwij, gdy</h3><p>${c.stop}</p>` : ''}${(c.sp || []).includes('stojak') ? h`<p><b>Ćwiczysz sam? Tylko w stojaku z podpórkami tuż pod najniższą pozycją. Nie ma ich? Weź hantle.</b></p>` : ''}${c.brak ? h`<p class="mut">To ćwiczenie nie ma opisu. Zapytaj Jana.</p>` : ''}`;

/* ── trening ── */
function bl() { const d = P().dni[S.trwa.w.dz]; return S.trwa.kr ? J.krotka(d, P().gl) : J.bloki(d.cw); }
const wpisCw = id => S.trwa.w.w.find(c => c[0] === id);
const idW = i => S.trwa.zam[i] || P().dni[S.trwa.w.dz].cw[i].i;
let pola = {}; /* bieżące wartości pól: id → {kg, r} */
function domyslne(id, r) { const w = wpisCw(id), o = J.ostatni(S.wpisy, id), k = J.cel(r, J.zrobione(S.wpisy, P(), r).length); if (!pola[id]) pola[id] = { kg: w && w[1] !== null ? w[4]?.at(-1) ?? w[1] : swieza(r) && r.kg !== null && id === r.i ? r.kg : o && o.kg !== null ? o.kg : id === r.i ? r.kg : null, kp: w?.[5]?.length ? w[5].at(-1) : swieza(r) && (r.kp ?? null) !== null && id === r.i ? r.kp : o?.kgp ? o.kgp.at(-1) : id === r.i ? r.kp ?? null : null, r: w && w[2].length ? w[2][w[2].length - 1] : k.lo }; return pola[id]; }
function trening() {
  const p = P(), T = S.trwa, d = p.dni[T.w.dz], B = bl(); krok = Math.min(krok, B.length + 1);
  const post = h`<div class="post" aria-hidden="true">${Array.from({ length: B.length + 2 }, (_, i) => h`<i class="${i < krok ? 'z' : i === krok ? 't' : ''}"></i>`)}</div>`;
  const gora = h`<div class="gora" style="margin-bottom:10px"><b>${d.n}${T.kr ? ', krótko' : ''}</b><button type="button" class="btn sm" data-a="wyjdz">Wyjdź, zapisane</button></div>${post}`;
  const gotowe = krok === 0 || krok > B.length || B[krok - 1].every(i => { const q = wpisCw(idW(i)); return q && (q[3] === 'pom' || q[2].length >= d.cw[i].s); });
  const dol = (t, dalej) => h`<div class="rz" style="margin-top:16px;flex-wrap:nowrap">${krok ? h`<button type="button" class="btn" data-a="krok" data-n="-1">Wstecz</button>` : ''}<button type="button" class="btn ${gotowe ? 'gl' : ''}" style="flex:1" data-a="${dalej || 'krok'}" data-n="1">${t}</button></div>`;
  const stop = h`<div class="stoper" id="stoper" hidden></div>`;
  if (krok === 0) return h`<div class="tr">${gora}<h1>Rozgrzewka</h1><br><div class="karta"><p>5 minut ruchu, potem lżejsza seria przed pierwszymi ćwiczeniami.</p>${d.roz.map(i => { const c = cw(i, p); return h`<button type="button" class="li" data-a="opis" data-i="${i}"><span><b>${c.n}</b><small>6–8 powolnych powtórzeń${c.str ? ' na stronę' : ''}</small></span><span class="mut">opis</span></button>`; })}</div><label class="zaz"><input type="checkbox" data-c="inna" ${new J.Raw(T.inna ? 'checked' : '')}><span>Dziś inna siłownia. Ciężary nie będą porównywane.</span></label>${dol('Zaczynamy')}${stop}</div>`;
  if (krok > B.length) { const ile = T.w.w.filter(c => c[2].length).length; return h`<div class="tr">${gora}<h1>${ile ? 'Dobra robota' : 'Pusty trening'}</h1><br><div class="karta">${T.w.w.filter(c => c[2].length || c[3] === 'pom').map(c => h`<p><b>${cw(c[0], p).n}:</b> <span class="num">${c[2].length ? J.wynik(c[1], c[2], c[4], c[5]) : 'pominięte'}</span></p>`)}${ile ? '' : h`<p>Nie ma żadnej serii. Wróć do ćwiczeń albo usuń ten trening.</p>`}</div>${ile ? dol('Zapisz trening', 'koniec') : h`<div class="rz"><button type="button" class="btn" data-a="krok" data-n="-1">Wstecz</button><button type="button" class="btn" data-a="usunT">Usuń trening</button></div>`}${stop}</div>`; }
  const b = B[krok - 1];
  return h`<div class="tr">${gora}${b.length > 1 ? h`<p><b>Para:</b> zrób serię pierwszego, potem drugiego. Przerwa po parze.</p>` : ''}${b.map((i, j) => karta(i, b, j))}${dol(krok === B.length ? 'Podsumowanie' : 'Następne ćwiczenie')}${stop}</div>`;
}
function karta(i, b, j) {
  const p = P(), T = S.trwa, r = p.dni[T.w.dz].cw[i], id = idW(i), c = cw(id, p), w = wpisCw(id), v = domyslne(id, r), o = J.ostatni(S.wpisy, id), k = J.cel(r, J.zrobione(S.wpisy, p, r).length), ser = w ? w[2] : [], pom = w && w[3] === 'pom', sek = c.jm === 's', min = c.jm === 'min', sk = sek && !c.kr ? 5 : 1, ma = c.jm === 'kg' || c.kr > 0;
  return h`<article class="karta cwk" id="cw${i}"><div class="rz mi" style="flex-wrap:nowrap;align-items:flex-start"><h2>${b.length > 1 ? 'ab'[j] + '. ' : ''}${c.n}</h2>${swieza(r) && id === r.i ? h`<span class="zn ak">ZMIANA</span>` : ''}</div>
  ${p.cele[r.c] ? h`<p class="mut ma">${kropka(r.c)} ${p.cele[r.c].n}</p>` : ''}${swieza(r) && id === r.i ? h`<p><b>${r.z}</b></p>` : ''}
  ${J.film(c, id)}<ul class="kom">${c.kom.map(x => h`<li>${x}</li>`)}</ul>
  <p class="num" style="font-size:21px;font-weight:700;margin-bottom:4px">${J.opisCelu(r, c, k)}${k.nr ? h` <small class="mut">trening ${k.nr} z ${k.z} w fali</small>` : ''}</p>
  <p class="mut">${o ? h`Ostatnio, ${J.ladnie(o.d)}: <span class="num">${J.wynik(o.kg, o.r, o.kgs, o.kgp)}</span>` : 'Pierwszy raz. Zacznij lekko.'}<br>${LIM(r.lim)}</p>
  ${r.u ? h`<p class="pre"><b>Od Jana:</b> ${r.u}</p>` : ''}${(c.sp || []).includes('stojak') ? h`<p><b>Ćwiczysz sam? Tylko w stojaku z podpórkami tuż pod najniższą pozycją. Nie ma ich? Weź hantle.</b></p>` : ''}
  ${pom ? h`<p><b>${ser.length ? 'Przerwane. Zapisane serie: ' + J.wynik(w[1], ser, w[4], w[5]) + '.' : 'Pominięte.'}</b></p><button type="button" class="btn sm" data-a="przywroc" data-i="${id}">Jednak robię</button>` : h`
  <div class="ser" aria-label="Zrobione serie">${ser.map((x, n) => h`<button type="button" data-a="cofnij" data-i="${id}" data-n="${n}" aria-label="Seria ${n + 1}: ${x}. Usuń">${w[5] ? 'L ' + L(w[4][n]) + ' P ' + L(w[5][n]) + ' × ' : w[4] ? L(w[4][n]) + ' × ' : ''}${x}${J.jedn(c)}</button>`)}${Array.from({ length: Math.max(0, r.s - ser.length) }, () => h`<span class="mut">–</span>`)}</div>
  <div class="wp" ${new J.Raw(ma ? '' : 'style="grid-template-columns:1fr"')}>${ma && c.lp ? [['kg', 'Lewa, kg'], ['kp', 'Prawa, kg']].map(([f, n]) => h`<div><span class="et">${n}</span><div class="krok"><button type="button" data-a="kr" data-i="${id}" data-p="${f}" data-n="${-(c.kr || 1)}" aria-label="${n}: mniej">−</button><input inputmode="decimal" data-i="${id}" data-p="${f}" value="${L(v[f])}" placeholder="kg" aria-label="${n}"><button type="button" data-a="kr" data-i="${id}" data-p="${f}" data-n="${c.kr || 1}" aria-label="${n}: więcej">+</button></div></div>`) : ma ? h`<div><span class="et">${(c.sp || []).includes('hantle') && !['goblet', 'rdl-1'].includes(id) ? 'Kg, jeden hantel' : c.jm !== 'mc' ? 'Kilogramy' : 'Dodatkowe kg'}</span><div class="krok"><button type="button" data-a="kr" data-i="${id}" data-p="kg" data-n="${-(c.kr || 1)}" aria-label="Mniej kilogramów">−</button><input inputmode="decimal" data-i="${id}" data-p="kg" value="${L(v.kg)}" placeholder="kg" aria-label="Kilogramy"><button type="button" data-a="kr" data-i="${id}" data-p="kg" data-n="${c.kr || 1}" aria-label="Więcej kilogramów">+</button></div></div>` : ''}
  <div ${new J.Raw(ma && c.lp ? 'style="grid-column:1/-1"' : '')}><span class="et">${sek ? 'Sekundy' : min ? 'Minuty' : 'Powtórzenia'}${c.str ? ', słabsza strona' : ''}</span><div class="krok"><button type="button" data-a="kr" data-i="${id}" data-p="r" data-n="${-sk}" aria-label="Mniej">−</button><input inputmode="numeric" data-i="${id}" data-p="r" value="${v.r}" aria-label="${sek ? 'Sekundy' : min ? 'Minuty' : 'Powtórzenia'}"><button type="button" data-a="kr" data-i="${id}" data-p="r" data-n="${sk}" aria-label="Więcej">+</button></div></div></div>
  <button type="button" class="btn ${ser.length < r.s ? 'gl' : ''} sz" style="min-height:58px;font-size:18px" data-a="seria" data-n="${i}">${ser.length < r.s ? 'Seria zrobiona' : 'Dodatkowa seria'}</button>${sek ? h`<button type="button" class="btn sz" style="margin-top:8px" data-a="odlicz" data-i="${id}">Odlicz ${v.r} s</button>` : ''}
  <div class="rz" style="margin-top:12px">${r.alt.length || T.zam[i] ? h`<button type="button" class="btn sm" data-a="zamien" data-n="${i}">Zajęte, zamień</button>` : ''}<button type="button" class="btn sm" data-a="boli" data-n="${i}">Boli</button><button type="button" class="btn sm" data-a="pomin" data-n="${i}">Pomiń</button></div>`}
  <details style="margin-top:12px"><summary>Jak to zrobić</summary><div>${opisT(c)}</div></details></article>`;
}
function wezCw(id) { let c = wpisCw(id); if (!c) { c = [id, null, [], '']; S.trwa.w.w.push(c); } return c; }
/* ciężar każdej serii pamiętam tylko, gdy serie się różnią; do progresji liczy się najmniejszy */
const kgW = w => w[4] || w[2].map(() => w[1]), kpW = w => w[5] || kgW(w);
function ustawKg(w, kgs, kgp) { w.length = 4; if (!kgs.length) return; if (kgp) { w[4] = kgs.map(k => k || 0); w[5] = kgp.map(k => k || 0); w[1] = Math.min(...w[4]) || null; return; } if (kgs.every(k => k === kgs[0])) w[1] = kgs[0]; else { w[4] = kgs.map(k => k || 0); w[1] = Math.min(...w[4]) || null; } }
function zapT() { S.trwa.krok = krok; S.trwa.w.z = Date.now(); return zapisz(); }
function zakoncz(cicho) { const T = S.trwa; if (!T) return; T.w.w = T.w.w.filter(c => c[2].length || c[3] === 'pom'); if (T.w.w.some(c => c[2].length)) { T.w.kon = 1; T.w.z = Date.now(); S.wpisy = J.scal(S.wpisy, [T.w]); } S.trwa = null; if (S.czeka) { if (S.czeka.id === S.plan.id && S.czeka.nr > S.plan.nr) S.plan = S.czeka; delete S.czeka; } pola = {}; wyb = null; krok = 0; pusc(); if (!zapisz()) return; if (!cicho) { ekran = 'dzis'; rysuj(1); J.toast('Trening zapisany w telefonie.'); } }

/* ── przerwa: liczona z zegara, więc nie gubi się po zablokowaniu ekranu ── */
async function trzymaj() { try { if (!blok && navigator.wakeLock) { blok = await navigator.wakeLock.request('screen'); blok.addEventListener('release', () => { blok = null; }); } } catch { } }
function pusc() { try { blok?.release(); } catch { } blok = null; }
/* krótki dźwięk na koniec przerwy; iPhone pozwala na dźwięk dopiero po kliknięciu, więc odblokowuję go przy starcie przerwy */
let dzw = null;
function odblDzw() { try { dzw ||= new (window.AudioContext || window.webkitAudioContext)(); dzw.resume(); } catch { } }
function pik() { try { for (const t of [0, .25, .5]) { const o = dzw.createOscillator(), g = dzw.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(dzw.destination); o.start(dzw.currentTime + t); o.stop(dzw.currentTime + t + .13); } } catch { } }
function przerwa(s, t) { if (!s) return; odblDzw(); S.trwa.kon = Date.now() + s * 1000; S.trwa.ile = s; S.trwa.napis = t || 'Przerwa'; zapisz(); trzymaj(); tik(); }
function tik() {
  clearTimeout(zegar); const e = $('stoper'); if (!e || !S.trwa) return; const z = S.trwa.kon - Date.now();
  if (!S.trwa.kon || z < -60000) { e.hidden = true; return; } e.hidden = false; const s = Math.max(0, Math.ceil(z / 1000)), po = z <= 0;
  if (po && !e.classList.contains('min') && z > -1500) { pik(); try { navigator.vibrate?.([200, 100, 200]); } catch { } }
  e.classList.toggle('min', po); put(e, h`<div class="rz mi" style="flex-wrap:nowrap"><span><span class="ma">${po ? 'Czas minął' : S.trwa.napis || 'Przerwa'}</span><br><span class="cz">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span></span><span class="rz" style="flex-wrap:nowrap">${po ? '' : h`<button type="button" class="btn sm" data-a="plus30">+30 s</button>`}<button type="button" class="btn sm" data-a="stopP">${po ? 'Dalej' : 'Koniec'}</button></span></div>`);
  zegar = setTimeout(tik, 250);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tik(); if (S.trwa?.kon > Date.now()) trzymaj(); } });

/* ── kalendarz ── */
function ekKal() {
  const pl = planDni(), p = P(); return h`<h1>Kalendarz</h1><br><div class="karta">${J.miesiac(mies, d => { const w = S.wpisy.find(x => x.d === d && x.kon), sc = S.sciana.includes(d), q = pl.get(d), dn = w && w.p === p.id && p.dni[w.dz] ? p.dni[w.dz].n : w ? 'Trening' : q ? p.dni[q.dz].n : ''; return { k: w ? 'zrob' : q ? 'plan' : '', t: h`${dn.replace('Dzień ', '')}${sc ? h`<br>ściana` : p.sc.d.includes(J.dzienTyg(d)) && d >= dzis() && d < J.plus(p.od, p.tyg * 7) ? h`<br><span class="mut">ściana</span>` : ''}`, o: [w ? 'zrobione: ' + dn : q ? 'w planie: ' + dn : '', sc ? 'ściana' : ''].filter(Boolean).join(', ') }; })}
  <p class="mut ma" style="margin-top:12px">Jasny dzień: zrobiony. Ramka: w planie. Pomarańczowa ramka: dziś. Kliknij dzień, żeby zobaczyć wyniki albo przenieść trening.</p></div>
  <div class="karta"><h3>Dodaj do kalendarza w telefonie</h3><label class="pole"><span>O której trenujesz?</span><input type="time" id="godz" value="${S.ust.g}"></label><button type="button" class="btn sz" data-a="ics">Treningi i raport w niedzielę 19:00</button><p class="mut ma" style="margin-top:10px">Plik dodaj raz. Po zmianie dni usuń stare wpisy w kalendarzu.</p></div>`;
}
function dzienDlg(d) { const p = P(), w = S.wpisy.filter(x => x.d === d && x.kon), q = planDni().get(d), sc = S.sciana.includes(d);
  return h`<div class="dg"><h2>${J.ladnie(d)}</h2><button type="button" class="btn sm" data-a="zam">Zamknij</button></div>${w.map(x => h`<div class="karta"><h3>${x.p === p.id && p.dni[x.dz] ? p.dni[x.dz].n : 'Trening'}</h3>${x.w.map(c => h`<p><b>${cw(c[0], p).n}:</b> <span class="num">${c[2].length ? J.wynik(c[1], c[2], c[4], c[5]) : 'pominięte'}</span></p>`)}<button type="button" class="btn sm" data-a="usun" data-i="${x.id}">Usuń ten trening</button></div>`)}
  ${q ? h`<div class="karta"><h3>W planie: ${p.dni[q.dz].n}</h3><p class="mut">${p.dni[q.dz].tem}</p><label class="pole"><span>Przenieś na</span><input type="date" id="przen" min="${dzis()}" value="${d}"></label><button type="button" class="btn sz" data-a="przen" data-z="${q.z}">Przenieś</button></div>` : ''}
  ${d <= dzis() ? h`<button type="button" class="btn sz ${sc ? 'on' : ''}" data-a="sciana" data-d="${d}">${sc ? '✓ Ściana' : 'Zaznacz ścianę'}</button>` : !q ? h`<p>Nic tu nie ma.</p>` : ''}`; }

/* ── postępy ── */
function ekPost() {
  const ids = [...new Set(S.wpisy.flatMap(w => w.w.filter(c => c[2].length).map(c => c[0])))], p = P(), kol = [...new Set([...p.dni.flatMap(d => d.cw.map(r => r.i)), ...ids])].filter(i => ids.includes(i));
  const tyg = moje().length, ocz = Math.max(1, Math.ceil((J.roznica(p.od, dzis()) + 1) / 7)) * p.dni.length;
  return h`<h1>Postępy</h1><br><div class="karta"><p style="margin:0">Zrobione treningi: <b class="num">${tyg}</b>${dzis() >= p.od ? h` z <b class="num">${ocz}</b> do końca tego tygodnia` : ''}.</p></div>${kol.length ? kol.map(id => { const pk = S.wpisy.flatMap(w => w.w.filter(c => c[0] === id && c[2].length && c[3] !== 'inna').map(c => ({ d: w.d, kg: c[1], r: c[2], kgs: c[4], kgp: c[5], v: c[1] ? c[1] : Math.max(...c[2]) }))), f = pk[0], l = pk[pk.length - 1], c = cw(id, p); return !l ? '' : h`<div class="karta"><h3>${c.n}</h3>${J.postep(S.wpisy, id, c.n)}<p class="num" style="margin:0">${pk.length > 1 ? h`Start: ${J.wynik(f.kg, f.r, f.kgs, f.kgp)}<br>` : ''}Teraz: ${J.wynik(l.kg, l.r, l.kgs, l.kgp)}</p></div>`; }) : h`<div class="karta"><p>Po pierwszym treningu zobaczysz tu swoje wyniki.</p></div>`}`;
}

/* ── raport ── */
const wyb1 = (n, o) => h`<div class="ch" role="group">${o.map(x => h`<label><input type="radio" name="${n}" data-r="${n}" value="${x}" ${new J.Raw(rap[n] === x ? 'checked' : '')}>${x}</label>`)}</div>`;
let rapD = ''; /* odpowiedzi z innego dnia nie mogą wyjść w nowym raporcie */
function ekRap() {
  if (rapD !== dzis()) { rap = {}; rapD = dzis(); }
  const p = P(), od = J.plus(dzis(), -6), tr = moje().filter(w => w.d >= od).length, sc = S.sciana.filter(d => d >= od && d <= dzis()).length;
  return h`<h1>Raport</h1><p class="mut" style="margin-top:8px">Wyślij w niedzielę. Zajmie Ci minutę.${S.rap ? ' Ostatni: ' + J.ladnie(S.rap) + '.' : ''}</p>
  <div class="karta"><h3>1. Treningi</h3><p style="margin:0">Zrobione w 7 dni: <b class="num">${tr} z ${p.dni.length}</b>. Wyniki dołączą się same.</p></div>
  ${p.pap ? h`<div class="karta"><h3>2. Bolało coś inaczej niż zmęczone mięśnie?</h3>${wyb1('bol', ['nie', 'tak'])}${rap.bol === 'tak' ? h`<label class="pole"><span>Gdzie i ile w skali 0–10?</span><input data-r="gdzie" maxlength="120" value="${rap.gdzie || ''}" autocomplete="off"></label>` : ''}</div>` : ''}
  <div class="karta"><h3>${p.pap ? 3 : 2}. Ściana: ${sc} ${sc === 1 ? 'dzień' : 'dni'} w 7 dni</h3>${sc ? wyb1('sciana', ['lekko', 'średnio', 'ciężko']) : h`<p class="mut">Byłeś? Zaznacz dni w kalendarzu.</p>`}${p.pap ? h`<span class="et">Zmęczenie: 0 świeży, 10 padam</span>${wyb1('zm', Array.from({ length: 11 }, (_, i) => String(i)))}<span class="et">Sen</span>${wyb1('sen', ['dobry', 'średni', 'zły'])}` : ''}</div>
  <div class="karta"><h3>${p.pap ? 4 : 3}. Co było niejasne i co zmienia się w przyszłym tygodniu?</h3>${p.pap ? '' : h`<p class="mut">Nie pisz tu o zdrowiu.</p>`}<textarea data-r="inne" maxlength="600" aria-label="Uwagi">${rap.inne || ''}</textarea></div>
  <button type="button" class="btn gl sz" data-a="wyslij">Otwórz w WhatsAppie</button><button type="button" class="btn sz" style="margin-top:8px" data-a="kopR">Skopiuj raport</button>
  <p class="mut ma" style="margin-top:12px">Raport idzie zwykłą wiadomością do Jana. Odpowiedzi nie zostają na tej stronie, a w linku są tylko plan i wyniki. Boli teraz? Nie czekaj na niedzielę, napisz od razu.</p>`;
}
async function raport() {
  const p = P(), br = []; if (p.pap) { if (!rap.bol) br.push('ból'); if (rap.zm === undefined) br.push('zmęczenie'); if (!rap.sen) br.push('sen'); } const od = J.plus(dzis(), -6), sc = S.sciana.filter(d => d >= od && d <= dzis()).length; if (sc && !rap.sciana) br.push('ściana'); if (br.length) { J.toast('Uzupełnij: ' + br.join(', ') + '.'); return null; }
  const odW = !S.rap ? '' : S.rap < J.plus(dzis(), -14) ? S.rap : J.plus(dzis(), -14), wp = S.wpisy.filter(w => w.p === p.id && w.kon && w.d >= odW).slice(-40), l = await J.koduj('r', { id: 'r' + p.nr + '-' + dzis(), d: dzis(), sc, plan: J.planDoLinku({ ...p, dni: p.dni.map(d => ({ ...d, cw: d.cw.map(r => ({ ...r, z: '' })) })) }), wpisy: wp });
  let n = 1; const t = [`Raport ${p.kod}, ${J.ladnie(dzis())}`, `${n++}. Treningi: ${moje().filter(w => w.d >= od).length} z ${p.dni.length}`]; if (p.pap) t.push(`${n++}. Ból: ${rap.bol}${rap.bol === 'tak' && rap.gdzie ? ', ' + rap.gdzie : ''}`);
  t.push(`${n++}. Ściana: ${sc} ${sc === 1 ? 'dzień' : 'dni'}, ${sc ? rap.sciana : 'bez ściany'}.${p.pap ? ` Zmęczenie: ${rap.zm}/10. Sen: ${rap.sen}` : ''}`, `${n}. ${(rap.inne || 'Wszystko jasne').replace(/#/g, '')}`, '', new URL('index.html', location.href).href.split('#')[0] + l); return t.join('\n');
}

/* ── zasady i kopia ── */
const Z1 = ['Rozgrzewka: 5 minut ruchu, potem lżejsza seria przed ćwiczeniami 1–4.', 'Boli inaczej niż zmęczone mięśnie? Pomiń to ćwiczenie.', 'Ruch się sypie albo tracisz równowagę? Kończ serię.', 'Dołóż, gdy we wszystkich seriach zrobisz górną liczbę powtórzeń bez bólu: najwyżej 10%, i wróć do dolnej liczby. Najbliższy ciężar to większy skok? Najpierw zrób po 2 powtórzenia więcej.', 'Sprzęt zajęty? Zrób następne i wróć. Nadal zajęty? Zamień albo pomiń.', 'Siłownia i ściana jednego dnia? Najpierw ściana.', 'Wypadł trening? Zrób następny z listy. Nic nie nadrabiaj.'];
const ALARM = h`<p><b>Ból w klatce, duszność, omdlenie: <a href="tel:112">112</a>.</b></p><p><b>Trzask, zniekształcenie, drętwienie albo nie możesz stanąć? SOR, dziś.</b> Szybki obrzęk albo nie możesz zgiąć palca? Lekarz dziś, nie za 7 dni.</p><p>To samo miejsce boli ponad 7 dni? Lekarz lub fizjoterapeuta.</p>`;
const waJ = t => 'https://wa.me/' + (P().tel || '') + '?text=' + encodeURIComponent(t);
const ekZas = () => h`<h1>Zasady</h1><br><div class="karta"><h2>Na sali</h2><ul>${Z1.map(x => h`<li>${x}</li>`)}</ul></div><div class="karta uwaga"><h2>Gdy coś nie gra</h2>${ALARM}<p>Gorączka albo choroba z bólem mięśni? Nie trenuj. Wróć 7 dni po ostatnim objawie i zacznij lżej. Objawy ponad 3 dni albo chcesz wrócić szybciej? Zapytaj lekarza.</p><p style="margin:0">Zły sen albo zmęczenie 7/10 i więcej? Nie dokładaj. Idzie ciężej niż zwykle? Weź lżej.</p></div>
  <div class="karta"><h2>Nowy plan od Jana</h2><p class="mut">Skopiuj całą wiadomość i wklej ją tutaj. Wyniki zostaną.</p>${wklej}<p class="mut ma" style="margin-top:10px">Teraz: ${P().kod}, plan nr ${P().nr}.</p></div>
  <div class="karta"><h2>Kopia wyników</h2><p>Wyniki są tylko w tym telefonie. Kopię zrób raz w miesiącu.</p><div class="rz"><button type="button" class="btn" data-a="kopia">Zapisz plik</button><button type="button" class="btn" data-a="kopiaT">Skopiuj tekst</button></div><label class="pole" style="margin-top:14px"><span>Wczytaj kopię z pliku</span><input type="file" id="plik" accept=".txt,.json,text/plain"></label></div>`;

/* ── akcje ── */
const dlg = r => { put($('dlg'), r); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }, zam = () => $('dlg').close();
function wczytajPole(e) { const v = pola[e.dataset.i]; if (!v) return; const f = e.dataset.p; if (f === 'kg' || f === 'kp') v[f] = e.value.trim() === '' ? null : J.num(e.value, 0, 500, v[f]); else v.r = Math.round(J.num(e.value, 0, 600, v.r)); }
const A = {
  ek(e) { ekran = e.dataset.k; komunikat = ''; rysuj(1); }, okkom() { komunikat = ''; rysuj(); }, zam, opis(e) { dlg(opis(e.dataset.i)); }, yt(e) { J.grajYt(e); },
  async wklej() { if ($('wkl').value.trim().startsWith('{')) return kopiaZ($('wkl').value); try { if (await przyjmij($('wkl').value, 1)) { ekran = 'dzis'; wyb = null; komunikat = ''; history.replaceState(null, '', location.pathname + location.search); rysuj(1); } } catch (e) { J.toast(e.message); } },
  wyb(e) { wyb = +e.dataset.n; rysuj(1); },
  start(e) { const n = +e.dataset.n; S.trwa = { w: { id: J.rnd(12), p: P().id, nr: P().nr, dz: n, d: dzis(), z: Date.now(), kon: 0, w: [] }, krok: 0, kr: e.dataset.kr ? 1 : 0, zam: {}, kon: 0, ile: 0, inna: 0 }; krok = 0; pola = {}; zapisz(); ekran = 'tr'; navigator.storage?.persist?.().catch(() => {}); rysuj(1); },
  wroc() { krok = S.trwa.krok; ekran = 'tr'; rysuj(1); }, wyjdz() { zapT(); ekran = 'dzis'; pusc(); rysuj(1); },
  krok(e) { krok = Math.max(0, krok + +e.dataset.n); zapT(); rysuj(1); },
  koniec() { zakoncz(); }, usunT() { if (confirm('Usunąć ten pusty trening?')) { S.trwa = null; pola = {}; krok = 0; ekran = 'dzis'; zapisz(); rysuj(1); } },
  kr(e) { const v = pola[e.dataset.i], k = e.dataset.p; v[k] = Math.max(0, Math.round(((v[k] || 0) + +e.dataset.n) * 100) / 100); const i = e.parentNode.querySelector('input'); i.value = L(v[k]); },
  seria(e) { const i = +e.dataset.n, r = P().dni[S.trwa.w.dz].cw[i], id = idW(i), v = pola[id], c = cw(id, P()); if ((c.jm === 'kg' && c.typ !== 'mob' || c.jm === 's' && c.kr) && !v.kg && (v.kg === null || c.jm === 's')) { J.toast('Wpisz ciężar.'); return; } if (c.lp && (!v.kg || !v.kp)) { J.toast('Wpisz ciężar na lewą i prawą rękę.'); return; } if (!v.r) { J.toast('Wpisz powtórzenia.'); return; } const w = wezCw(id); if (w[2].length >= 12) return; { const k = [...kgW(w), v.kg], q = c.lp ? [...kpW(w), v.kp] : null; w[2].push(v.r); ustawKg(w, k, q); } w[3] = S.trwa.inna ? 'inna' : ''; if (!zapT()) return;
    const b = bl()[krok - 1], ost = b[b.length - 1] === i, wsz = b.every(x => { const q = wpisCw(idW(x)); return q && (q[3] === 'pom' || q[2].length >= P().dni[S.trwa.w.dz].cw[x].s); });
    if (b.length > 1 && !ost && !wsz) { S.trwa.kon = 0; zapisz(); rysuj(); $('cw' + b[b.indexOf(i) + 1])?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } przerwa(wsz ? Math.min(r.pr, 90) : r.pr, wsz ? 'Przerwa przed następnym' : 'Przerwa'); rysuj(); if (b.length > 1 && !wsz) $('cw' + b[0])?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  cofnij(e) { const w = wpisCw(e.dataset.i), n = +e.dataset.n; if (!confirm(`Usunąć serię ${n + 1}: ${w[2][n]}?`)) return; const k = [...kgW(w)], q = w[5] ? [...w[5]] : null; k.splice(n, 1); q?.splice(n, 1); w[2].splice(n, 1); ustawKg(w, k, q); zapT(); rysuj(); J.toast('Seria usunięta.'); },
  odlicz(e) { przerwa(pola[e.dataset.i].r, 'Trzymaj'); }, plus30() { S.trwa.kon += 30000; zapisz(); tik(); }, stopP() { S.trwa.kon = 0; zapisz(); pusc(); tik(); },
  pomin(e) { const id = idW(+e.dataset.n), w = wezCw(id); w[3] = 'pom'; zapT(); rysuj(); }, przywroc(e) { wpisCw(e.dataset.i)[3] = S.trwa.inna ? 'inna' : ''; zapT(); rysuj(); },
  boli(e) { dlg(h`<div class="dg"><h2>Pomiń to ćwiczenie</h2><button type="button" class="btn sm" data-a="zam">Zamknij</button></div><p>Resztę zrób, jeśli nie boli. <b>Jan jeszcze o tym nie wie.</b></p>${ALARM}<div class="rz"><button type="button" class="btn gl" data-a="boliP" data-n="${e.dataset.n}">Pomiń</button><a class="btn" target="_blank" rel="noopener" href="${waJ('Hej, coś mnie zabolało na treningu. Możesz się odezwać?')}">Napisz do Jana</a></div><p class="mut ma" style="margin-top:12px">Strona nie zapisuje, że bolało. Zapisuje tylko „pominięte”.</p>`); }, boliP(e) { zam(); A.pomin(e); },
  zamien(e) { const i = +e.dataset.n, r = P().dni[S.trwa.w.dz].cw[i]; dlg(h`<div class="dg"><h2>Zamień na</h2><button type="button" class="btn sm" data-a="zam">Zamknij</button></div>${[r.i, ...r.alt].filter(x => x !== idW(i)).map(x => { const c = cw(x, P()); return h`<button type="button" class="li" data-a="zamT" data-n="${i}" data-i="${x}"><span><b>${c.n}</b><small>${c.po}</small></span></button>`; })}<p class="mut ma">Zamiennik ma własną historię ciężarów. Zacznij lekko.</p>`); }, zamT(e) { const i = e.dataset.n, x = e.dataset.i; if (x === P().dni[S.trwa.w.dz].cw[i].i) delete S.trwa.zam[i]; else S.trwa.zam[i] = x; zapT(); zam(); rysuj(); },
  sciana(e) { const d = e.dataset.d; S.sciana = S.sciana.includes(d) ? S.sciana.filter(x => x !== d) : [...S.sciana, d]; zapisz(); if ($('dlg').open) dlg(dzienDlg(d)); rysuj(); },
  mies(e) { mies = J.przesun(mies, +e.dataset.n); rysuj(); }, dzien(e) { dlg(dzienDlg(e.dataset.d)); },
  przen(e) { const n = $('przen').value; if (!J.czyData(n) || n < dzis()) return J.toast('Wybierz dziś albo późniejszy dzień.'); if (planDni().has(n) && !confirm('Tego dnia masz już trening. Trening z tego dnia wypadnie. Przenieść mimo to?')) return; S.przen[e.dataset.z] = n; zapisz(); zam(); rysuj(); J.toast('Przeniesione na ' + J.ladnie(n) + '.'); },
  usun(e) { if (!confirm('Usunąć ten trening? Tego nie da się cofnąć.')) return; S.wpisy = S.wpisy.filter(w => w.id !== e.dataset.i); zapisz(); zam(); rysuj(); },
  async ics() { const p = P(), g = $('godz').value || '18:00', od = dzis() > p.od ? dzis() : p.od, kon = J.plus(p.od, p.tyg * 7), ev = []; if (kon <= od) return J.toast('Ten plan już się skończył. Poproś Jana o nowy.'); S.ust.g = g; zapisz(); const pierwszy = t => { let d = od; while (J.dzienTyg(d) !== t) d = J.plus(d, 1); return d; }, ile = d => Math.max(1, Math.ceil(J.roznica(d, kon) / 7));
    for (const t of p.dt) { const d = pierwszy(t); if (d < kon) ev.push({ uid: 'tr' + t + '-' + p.id, d, g, min: 60, t: 'Trening', o: 'Następny z listy. Otwórz ikonę Trening.', co: ile(d), alarm: 60 }); } for (const t of p.sc.d) { const d = pierwszy(t); if (d < kon) ev.push({ uid: 'sc' + t + '-' + p.id, d, t: 'Ściana', o: p.sc.t, co: ile(d) }); } const n = pierwszy(7); ev.push({ uid: 'rap-' + p.id, d: n, g: '19:00', min: 10, t: 'Raport dla Jana', o: 'Otwórz ikonę Trening → Raport.', co: ile(n), alarm: 0 }); await J.plik('treningi.ics', J.ics(ev), 'text/calendar'); },
  async wyslij() { const w = window.open('', '_blank'); const t = await raport(); if (!t) { w?.close(); return; } S.rap = dzis(); zapisz(); const u = waJ(t); if (w) { w.opener = null; w.location.href = u; } else location.href = u; }, async kopR() { const t = await raport(); if (!t) return; const ok = await J.kopiuj(t); if (ok) { S.rap = dzis(); zapisz(); } J.toast(ok ? 'Skopiowane. Wklej Janowi w całości.' : 'Nie udało się skopiować. Użyj przycisku WhatsApp.'); },
  kopia() { J.plik('trening-' + dzis() + '.txt', JSON.stringify(S)); }, async kopiaT() { J.toast(await J.kopiuj(JSON.stringify(S)) ? 'Skopiowane. Wklej do notatek.' : 'Nie udało się skopiować.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && Object.hasOwn(A, b.dataset.a)) A[b.dataset.a](b); else if (e.target === $('dlg')) zam(); });
document.addEventListener('input', e => { const t = e.target; if (t.dataset.p) wczytajPole(t); if (t.dataset.r) { rap[t.dataset.r] = t.value; } });
document.addEventListener('change', async e => { const t = e.target; if (t.dataset.r === 'bol') rysuj(); if (t.dataset.c === 'inna') { S.trwa.inna = t.checked ? 1 : 0; zapT(); }
  if (t.id === 'plik' && t.files[0]) kopiaZ(t.files[0].size > 5e6 ? '' : await t.files[0].text()); });
function kopiaZ(t) { try { const n = czytaj(JSON.parse(t)); if (!n.plan && !n.wpisy.length) throw 0; if (!confirm(`W kopii są treningi: ${n.wpisy.length}. Dołączyć je do obecnych?`)) return; S.wpisy = J.scal(S.wpisy, n.wpisy); S.sciana = [...new Set([...S.sciana, ...n.sciana])]; if (n.plan && (!S.plan || n.plan.id === S.plan.id && n.plan.nr > S.plan.nr)) S.plan = n.plan; zapisz(); rysuj(1); J.toast('Kopia wczytana.'); } catch { J.toast('To nie jest kopia z tej strony.'); } }
/* iPhone ucina długi link zapisany w ikonie. Link w ikonie jest zawsze ten sam, więc gdy plan już jest, nie strasz nim przy każdym otwarciu. */
async function zLinku() {
  if (!/^#p\d\./.test(location.hash)) return; const cicho = ikona() && S.plan, przed = komunikat; let nowy = false;
  try { nowy = await przyjmij(location.hash, 0); } catch (e) { komunikat = ikona() ? 'Ikona nie przeniosła planu. Skopiuj wiadomość od Jana i wklej ją poniżej.' : e.message; }
  if (cicho && !nowy) komunikat = przed;
}
addEventListener('hashchange', async () => { await zLinku(); rysuj(1); });
addEventListener('storage', e => { if (e.key === KEY && !S.trwa && e.newValue) { try { zapis = e.newValue; S = czytaj(JSON.parse(e.newValue)); rysuj(); } catch { } } });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
zLinku().then(() => rysuj());
})();
