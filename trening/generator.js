/* Układa plan z profilu: szablon → wzorce ruchu → ćwiczenia z bazy. Liczy objętość i ostrzeżenia. Bez dostępu do ekranu, więc da się go testować. */
(function (G) {
'use strict';
const J = G.JC, B = () => G.BAZA;

/* cele: wz = wzorce, które je budują, dod = ćwiczenia dokładane, gdy celu brakuje w planie */
const CELE = {
  baza: { n: 'Baza siły', po: 'Silniejsze całe ciało, z którego korzysta każda inna umiejętność.', wz: ['przysiad', 'wykrok', 'zawias', 'pchh', 'ciagh', 'ciagv', 'pchv', 'biodro'], dod: [] },
  tasma: { n: 'Mocny tył nogi', po: 'Trzymasz piętę na chwycie i nie boisz się haczenia.', wz: ['zawias', 'kolano', 'biodro'], dod: ['ham-curl', 'leg-curl', 'skrzynia-izo', 'rdl-1', 'most-1'] },
  stopnie: { n: 'Wysokie stopnie', po: 'Stawiasz nogę wyżej i wstajesz z niej bez ciągnięcia rękami.', wz: ['wykrok', 'przysiad'], dod: ['step-up', 'hip-flex', 'pistol', 'split'] },
  bark: { n: 'Stabilny bark', po: 'Bark trzyma chwyt, gdy ciało leci.', wz: ['rotator', 'cap'], dod: ['er', 'face-pull', 'er-lezac', 'ytw'] },
  ciag: { n: 'Siła ciągnięcia', po: 'Łatwiej przyciągasz ciało do ściany i trzymasz pozycję.', wz: ['ciagv', 'ciagh'], dod: ['row', 'podc', 'pulldown', 'row-trx'] },
  moc: { n: 'Dynamika', po: 'Szybciej wystrzelasz do dalekiego chwytu.', wz: ['mocd', 'mocg'], dod: ['cmj', 'slam', 'podc-szybkie', 'pogo'] },
  brzuch: { n: 'Napięcie ciała', po: 'Nogi zostają na ścianie w przewieszeniu.', wz: ['corep', 'coreb', 'corer'], dod: ['deadbug', 'rollout', 'side-plank', 'hollow', 'bear'] },
  rece: { n: 'Stanie na rękach', po: 'Bark i brzuch utrzymują ciało w linii.', wz: ['pchv', 'corep'], dod: ['ohp', 'hollow', 'landmine', 'deadbug'] },
  sylwetka: { n: 'Sylwetka', po: 'Więcej mięśni tam, gdzie chcesz je widzieć.', wz: ['bok', 'ramie', 'biodro', 'lydka'], dod: ['lateral', 'hip-thrust', 'curl', 'triceps'] }
};
/* pozycja w szablonie: [wzorzec, ćwiczenia od najlepszego, ćwiczenia dla zaawansowanych] */
const A = [['przysiad', ['goblet', 'box-squat'], ['zercher', 'goblet']], ['ciagv', ['podc', 'podc-guma', 'pulldown']], ['pchh', ['db-press', 'pompka', 'pompka-skos'], ['bench', 'db-press']], ['zawias', ['rdl', 'rdl-hantle', 'rdl-1']], ['rotator', ['er', 'er-lezac', 'face-pull']], ['corep', ['deadbug', 'hollow'], ['rollout', 'hollow', 'deadbug']]];
const Bd = [['wykrok', ['split', 'step-up'], ['bulgar', 'split']], ['pchv', ['ohp', 'landmine', 'incline']], ['biodro', ['hip-thrust', 'most-1']], ['ciagh', ['row', 'row-wyciag', 'row-trx']], ['bok', ['lateral', 'lean-lateral']], ['coreb', ['side-plank', 'copenhagen'], ['copenhagen', 'side-plank']]];
const C = [['wykrok', ['step-up', 'wykrok', 'split'], ['step-up', 'wykrok']], ['pchh', ['pompka', 'pompka-skos', 'db-press'], ['pompka-kolka', 'pompka']], ['zawias', ['rdl-1', 'rdl-hantle']], ['rotator', ['face-pull', 'er', 'er-lezac']], ['lydka', ['calf']], ['corer', ['pallof', 'bear']]];
const SZ = {
  2: [['Dzień A', 'Całe ciało: przysiad i podciąganie', A], ['Dzień B', 'Całe ciało: jedna noga i wyciskanie w górę', Bd]],
  3: [['Dzień A', 'Całe ciało: przysiad i podciąganie', A], ['Dzień B', 'Całe ciało: jedna noga i wyciskanie w górę', Bd], ['Dzień C', 'Całe ciało: wejścia i stabilizacja', C]],
  4: [['Góra 1', 'Góra: siła ciągnięcia i wypychania', [A[1], A[2], Bd[3], Bd[1], A[4], A[5]]], ['Dół 1', 'Nogi: przysiad i tył nogi', [A[0], A[3], C[0], ['kolano', ['ham-curl', 'leg-curl', 'skrzynia-izo']], C[4], Bd[5]]],
    ['Góra 2', 'Góra: łopatka i objętość', [['ciagv', ['pulldown', 'podc-guma', 'podc']], C[1], ['ciagh', ['row-wyciag', 'row-trx', 'row']], ['pchv', ['landmine', 'incline', 'ohp']], C[3], Bd[4]]], ['Dół 2', 'Nogi: jedna noga i pośladek', [Bd[0], Bd[2], C[2], ['coreb', ['copenhagen', 'side-plank']], ['corer', ['pallof', 'bear', 'deadbug']]]]]
};
SZ[1] = [SZ[2][0]];
const ROZ = [['bear-dog'], ['seated-gm'], ['skretka', 'rot-drazek'], ['hip-flex']];

/* te ruchy uczy się tylko przy trenerze: automat ich nie wstawia */
const ZYWO = ['fallout', 'drop-catch', 'snatch', 'skin-cat'];
/* czy wolno: sprzęt, zakazane ruchy, testy, ćwiczenia, których klient nie znosi */
function wolno(id, pr) {
  const c = J.cw(id); if (c.brak) return 'nie ma karty';
  const s = c.sp.find(x => !(pr.sprzet || []).includes(x)); if (s) return 'brak: ' + s;
  const o = c.og.find(x => (pr.unik || []).includes(x)); if (o) return 'zakaz: ' + B().ruchy[o];
  if (pr.bark === 'nie' && c.og.includes('gora') && !['ciagv', 'corep'].includes(c.wz)) return 'test barku';
  if (pr.sklon === 'nie' && (c.wz === 'zawias' && !['rdl-hantle', 'seated-gm'].includes(id) || ['airplane', 'snatch'].includes(id))) return 'test skłonu';
  if (id === 'podc' && +(pr.podc || 0) < 4 || id === 'podc-szybkie' && +(pr.podc || 0) < 5) return 'test podciągania'; /* brak testu = 0 */
  if (id === 'podc-guma' && +pr.podc > 3) return 'za łatwe, umie się podciągnąć';
  if (ZYWO.includes(id)) return 'ucz tylko na żywo';
  if ((pr.nielubi || []).includes(id)) return 'nie lubi';
  return '';
}
/* dawka zależy od roli ćwiczenia i akcentu */
function dawka(id, ak, pr, poz) {
  const c = J.cw(id), r = { i: id, s: 2, lo: 8, hi: 10, kg: null, lim: c.lim, pr: poz < 4 ? 120 : 60, ss: 0, u: '', c: null, pg: 'zakres', f: [], alt: [] }, d = o => Object.assign(r, o);
  if (c.jm === 'min') return d({ s: id === 'palce-roz' ? 1 : 2, lo: id === 'palce-roz' ? 15 : 8, hi: id === 'palce-roz' ? 15 : 10, pr: id === 'palce-roz' ? 0 : 180, pg: 'brak' });
  if (id === 'lift') return d({ s: 4, lo: 8, hi: 10, pr: 150 });
  if (id === 'baldy') return d({ s: 5, lo: 1, hi: 3, pr: 180, pg: 'brak' });
  if (id === 'pogo') return d({ s: 3, lo: 10, hi: 15, pr: 60, pg: 'brak' });
  if (c.lim === 'maksymalna siła' && c.jm === 's') return d({ s: 4, lo: 5, hi: 8, pr: 120, pg: 'brak' });
  if (id === 'copenhagen') return d({ lo: 10, hi: 20, pr: 60 });
  if (c.typ === 'moc') return d({ s: 3, lo: 3, hi: 5, pr: 120, pg: 'brak' });
  if (c.typ === 'mob') return d({ lo: 6, hi: 8, pr: 60, pg: 'brak' });
  if (c.typ === 'cap') return d({ lo: 20, hi: 25, pr: 60 });
  if (c.jm === 's') return d({ lo: 20, hi: 30, pr: 60 });
  if (['rotator', 'bok', 'ramie', 'lydka'].includes(c.wz)) return d({ s: ak === 'masa' ? 3 : 2, lo: 12, hi: 15, pr: 60 });
  if (/^core/.test(c.wz)) return d({ lo: 8, hi: 10, pr: 60 });
  if (id === 'podc' && +pr.podc <= 10) { const n = +pr.podc || 6; d({ lo: Math.max(3, n - 3), hi: Math.max(4, n - 1) }); return ak === 'masa' || ak === 'sila' ? d({ s: 3 }) : r; }
  if (id === 'podc' || id === 'podc-guma') d({ lo: 6, hi: 8 });
  if (c.jm === 'mc') d({ lo: 8, hi: 12 });
  if (ak === 'masa') return d({ s: 3, lo: Math.min(r.lo, 8), hi: 12, pr: 90, lim: c.lim.startsWith('RIR') ? 'RIR 1–2' : c.lim });
  if (ak === 'sila' && c.jm === 'kg' && poz < 3 && c.lim.startsWith('RIR')) return d({ s: 3, lo: 4, hi: 6, pr: 180 });
  if (ak === 'fala' && c.jm === 'kg' && poz < 4 && c.lim.startsWith('RIR')) return d({ s: 3, lo: 6, hi: 8, pg: 'fala', f: [6, 7, 8, 6], pr: 120 });
  return r;
}
const zamienniki = (id, pr) => { const c = J.cw(id), z = [...(c.lat || []), ...Object.keys(B().cw).filter(k => B().cw[k].wz === c.wz && !(c.tru || []).includes(k) && !(B().cw[k].lat || []).includes(id))]; return [...new Set(z)].filter(k => k !== id && !wolno(k, pr) && J.cw(k).typ === c.typ && (J.cw(k).jm === 's') === (c.jm === 's')).slice(0, 2); };
const kolidują = (a, b) => { a = J.cw(a); b = J.cw(b); return a.gl === b.gl || (a.pom || []).includes(b.gl) || (b.pom || []).includes(a.gl); };

function uloz(pr) {
  const uw = [], uzyte = new Set(), cele = (pr.cele || []).map(k => CELE[k]).filter(Boolean), dni = [], n = Math.min(4, Math.max(1, (pr.dt || []).length || 3)), zaaw = pr.staz === '3+';
  const wiersz = (id, i) => { const r = dawka(id, pr.akcent || 'baza', pr, i); const pas = cele.map((c, g) => c.wz.includes(J.cw(id).wz) ? g : -1).filter(g => g >= 0), g = pas.find(g => cele[g] !== CELE.baza) ?? pas[0]; r.c = g ?? null; /* cel węższy przed bazą */
    if (id === 'goblet' && pr.piety === 'nie') r.u = 'Podłóż pod pięty 1–2 cm.'; if (id === 'rdl-hantle' && pr.sklon === 'nie') r.u = 'Na razie schodź tylko do kolan.'; r.alt = zamienniki(id, pr); return r; };
  const wybierz = (wz, pref, w) => { const inne = Object.keys(B().cw).filter(k => B().cw[k].wz === wz && !B().cw[k].typ), l = [...new Set([...pref, ...inne])].filter(k => !wolno(k, pr) && !w.has(k)); return l.find(k => !uzyte.has(k)) || l[0]; };
  for (const [nazwa, tem, sl] of SZ[n]) {
    const cw = [], w = new Set();
    for (const [wz, p, z] of sl) { const id = wybierz(wz, zaaw && z ? [...z, ...p] : p, w); if (!id) { uw.push(nazwa + ': nie ma dozwolonego ćwiczenia na „' + B().wzorce[wz] + '”.'); continue; } w.add(id); uzyte.add(id); cw.push(wiersz(id, cw.length)); }
    dni.push({ n: nazwa, tem, roz: [], cw });
  }
  /* każdy cel przynajmniej raz w tygodniu, cel główny w każdym dniu */
  cele.forEach((c, g) => { if (!c.dod.length) return; const gl = g === (pr.gl || 0);
    dni.forEach((d, i) => { const ma = x => x.cw.some(r => c.wz.includes(J.cw(r.i).wz) || c.dod.includes(r.i)); if (ma(d) || !gl && dni.some(ma) || !gl && i !== dni.reduce((a, x, k) => x.cw.length < dni[a].cw.length ? k : a, 0)) return;
      const l = c.dod.filter(k => !wolno(k, pr) && !d.cw.some(r => r.i === k)), id = l.find(k => !uzyte.has(k)) || l[0]; if (!id) { uw.push('Cel „' + c.n + '” nie ma dozwolonego ćwiczenia w: ' + d.n + '.'); return; }
      uzyte.add(id); const m = J.cw(id).typ === 'moc', r = wiersz(id, m ? 0 : d.cw.length); r.c = g; if (m) d.cw.unshift(r); else d.cw.push(r); }); });
  /* ćwiczenie z celu głównego dostaje jego kolor, nawet gdy pasuje też do innego */
  const gl = cele[pr.gl || 0]; if (gl && gl !== CELE.baza) for (const d of dni) for (const r of d.cw) if (gl.wz.includes(J.cw(r.i).wz) || gl.dod.includes(r.i)) r.c = pr.gl || 0;
  const plan = { dni }, min = +pr.min || 60;
  for (const d of dni) {
    d.roz = ROZ.map(l => l.find(k => !wolno(k, pr) && !d.cw.some(r => r.i === k))).filter(Boolean).slice(0, 3);
    /* za długo: najpierw pary, potem skreślanie od końca, ale nie cel główny */
    for (let i = d.cw.length - 1; i > 0 && (pr.pary || J.czas(d, plan) > min); i--) { const a = d.cw[i - 1], b = d.cw[i]; if (a.ss || b.ss || J.cw(a.i).typ === 'moc' || kolidują(a.i, b.i) || i < 3) continue; b.ss = 1; i--; }
    while (J.czas(d, plan) > min && d.cw.length > 4) { let k = d.cw.length - 1; while (k > 2 && d.cw[k].c === (pr.gl || 0) && d.cw.filter(r => r.c === (pr.gl || 0)).length === 1) k--; uw.push(d.n + ': bez „' + J.cw(d.cw[k].i).n + '”, bo trening trwałby ponad ' + min + ' min.'); d.cw.splice(k, 1); if (d.cw[k]) d.cw[k].ss = 0; }
  }
  return { dni, cele: cele.map((c, i) => ({ n: c.n, k: J.KOL[i % 5], po: c.po })), uw };
}

/* serie efektywne: limitujący 1, pomocniczy 0,5; moc, mobilność i rozgrzewka się nie liczą */
function objetosc(plan) {
  const m = {}, wz = {}; for (const d of plan.dni) for (const r of d.cw) { if (r.off) continue; const c = J.cw(r.i, plan); wz[c.wz] = (wz[c.wz] || 0) + r.s; if (c.typ === 'moc' || c.typ === 'mob' || !c.gl) continue; m[c.gl] = (m[c.gl] || 0) + r.s; for (const p of c.pom || []) m[p] = (m[p] || 0) + r.s / 2; }
  const s = (...k) => k.reduce((a, x) => a + (wz[x] || 0), 0);
  return { m: Object.entries(m).sort((a, b) => b[1] - a[1]), pch: s('pchh', 'pchv'), ciag: s('ciagv', 'ciagh'), kolano: s('przysiad', 'wykrok'), biodro: s('zawias', 'biodro', 'kolano') };
}
/* ostrzeżenia: [poziom, tekst], poziom 1 = blokuje wysyłkę */
function kontrola(plan, pr, karty) {
  const w = [], ob = objetosc(plan), min = +pr.min || 60, pelny = pr.bark && pr.sklon; /* bez testów profil jest niepełny */
  if (!pelny) w.push([0, 'Profil jest nieuzupełniony, więc nie sprawdzam zakazów i sprzętu.']);
  plan.cele.forEach((c, i) => { if (!plan.dni.some(d => d.cw.some(r => !r.off && r.c === i))) w.push([0, 'Cel „' + c.n + '” nie ma żadnego ćwiczenia.']); });
  for (const d of plan.dni) { const cw = d.cw.filter(r => !r.off), t = J.czas({ cw }, plan); if (!cw.length) w.push([1, d.n + ' jest pusty.']); if (cw.length > 9) w.push([0, d.n + ': ' + cw.length + ' ćwiczeń, to dużo.']); if (t > min) w.push([0, d.n + ': ok. ' + t + ' min, a klient ma ' + min + '.']);
    if (pelny) for (const [ids, gdzie] of [[d.roz, 'rozgrzewka'], [cw.flatMap(r => r.alt || []), 'zamiennik']]) for (const id of new Set(ids)) { const z = J.cw(id).og ? wolno(id, pr) : ''; if (/^(zakaz|test)/.test(z)) w.push([1, d.n + ', ' + gdzie + ' ' + J.cw(id, plan).n + ': ' + z + '.']); }
    for (const r of cw) { const c = J.cw(r.i, plan), z = c.og && pelny ? wolno(r.i, pr) : ''; if (z.startsWith('zakaz') || z.startsWith('test')) w.push([1, c.n + ': ' + z + '.']); else if (z && z !== 'nie ma karty') w.push([0, c.n + ': ' + z + '.']);
      if (r.lo > r.hi) w.push([1, c.n + ': dolna liczba powtórzeń jest większa od górnej.']); if (r.pg === 'fala' && !r.f.length) w.push([1, c.n + ': wpisz falę, np. 6-7-8-6.']);
      if (c.jm === 'kg' && c.typ !== 'mob' && (r.kg === null || r.kg === '')) w.push([0, c.n + ': brak ciężaru startowego.']); if (r.i === 'podc' && +pr.podc > 10 && !r.kg) w.push([0, c.n + ': klient robi ponad 10, wpisz dodatkowe kg.']); if (!c.film) w.push([2, c.n + ': brak filmu.']);
      const sl = [r.u].filter(t => J.ZDROWIE.test(t || '')); if (sl.length) w.push([1, c.n + ': uwaga brzmi jak informacja o zdrowiu.']); } }
  for (const t of [plan.sc?.t, ...plan.cele.flatMap(c => [c.n, c.po]), ...plan.dni.flatMap(d => [d.n, d.tem])]) if (J.ZDROWIE.test(t || '')) w.push([1, '„' + t.slice(0, 50) + '” brzmi jak informacja o zdrowiu.']);
  if (ob.ciag > ob.pch * 1.5 + 2) w.push([0, 'Ciągnięcia jest dużo więcej niż wypychania: ' + ob.ciag + ' i ' + ob.pch + ' serii.']);
  if (ob.pch > ob.ciag * 1.5 + 2) w.push([0, 'Wypychania jest dużo więcej niż ciągnięcia: ' + ob.pch + ' i ' + ob.ciag + ' serii.']);
  const szk = [...new Set(plan.dni.flatMap(d => d.cw.filter(r => !r.off).flatMap(r => [r.i, ...(r.alt || [])])))].filter(id => (karty[id]?.st || 'szkic') !== 'ok');
  return { w, szk };
}
/* co się zmieniło od ostatnio wysłanego planu; wynik trafia do klienta jako „ZMIANA” */
function zmiany(stary, nowy) {
  const z = []; for (const d of nowy.dni) { const s = stary && stary.dni.find(x => x.n === d.n); for (const r of d.cw) { r.z = ''; if (!stary || r.off) continue; const o = s && s.cw.find(x => x.i === r.i), t = [];
      if (!o) t.push('nowe ćwiczenie'); else { if (r.kg !== null && (o.kg ?? null) !== r.kg) t.push((o.kg === null || o.kg === undefined ? '' : J.liczba(o.kg) + ' → ') + J.liczba(r.kg) + ' kg' + (J.cw(r.i, nowy).lp ? ' lewa' : '')); if ((r.kp ?? null) !== null && (o.kp ?? null) !== r.kp) t.push((o.kp ? J.liczba(o.kp) + ' → ' : '') + J.liczba(r.kp) + ' kg prawa'); if (o.s !== r.s) t.push(o.s + ' → ' + r.s + (r.s === 1 ? ' seria' : r.s < 5 ? ' serie' : ' serii')); if (o.lo !== r.lo || o.hi !== r.hi) t.push(o.lo + '–' + o.hi + ' → ' + r.lo + '–' + r.hi + (J.jedn(J.cw(r.i, nowy)) || ' powt.')); if ((o.pg || 'zakres') !== r.pg || String(o.f || []) !== String(r.f || [])) t.push('inna progresja'); if ((o.u || '') !== (r.u || '')) t.push('nowa uwaga'); if (!!o.ss !== !!r.ss) t.push(r.ss ? 'teraz w parze' : 'już nie w parze'); }
      r.z = t.join(', ').slice(0, 80); if (r.z) z.push({ d: d.n, n: J.cw(r.i, nowy).n, t: r.z, skok: Math.round(Math.max(0, ...['kg', 'kp'].map(k => o && o[k] && r[k] && r[k] / o[k] > 1.101 ? (r[k] / o[k] - 1) * 100 : 0))) }); }
    for (const o of s ? s.cw : []) if (!d.cw.some(r => r.i === o.i && !r.off)) z.push({ d: d.n, n: J.cw(o.i, stary).n, t: 'na razie wypada', skok: 0 }); }
  for (const d of stary ? stary.dni : []) if (!nowy.dni.some(x => x.n === d.n)) z.push({ d: d.n, n: 'Cały dzień', t: 'wypada', skok: 0 });
  return z;
}
/* decyzja po raporcie dla jednego wiersza. odp = {bol, zm, sen, sc}: 1 tak, 0 nie, null brak odpowiedzi */
function decyzja(r, plan, wpisy, odp, i) {
  /* wynik sprzed ostatniej zmiany tego ćwiczenia (zn) nie może drugi raz podnieść ciężaru */
  /* w fali liczy się ostatni trening ukończonej fali, a nie ostatni w ogóle */
  const c = J.cw(r.i, plan), zr = J.zrobione(wpisy, plan, r), ile = zr.length, k = r.pg === 'fala' && r.f.length ? Math.floor(ile / r.f.length) * r.f.length : 0;
  const ost = J.ostatni(k ? [zr[k - 1]] : wpisy, r.i), o = ost && (ost.p !== plan.id || ost.nr < (r.zn || 1)) ? null : ost, ciag = c.wz === 'ciagv' || c.wz === 'ciagh';
  const znane = Object.values(odp).every(x => x !== null), stop = odp.bol || odp.zm || odp.sen;
  if (r.off) return { typ: 'bez', t: 'dalej wypada' }; /* powrót to zawsze decyzja Jana */
  if (odp.sc && ciag && r.s > 1) return { typ: 'serie', s: r.s - 1, t: 'seria mniej, bo ściana była ciężka' };
  if (odp.zm && !odp.sc && (r.s > 2 || r.s > 1 && i > 3)) return { typ: 'serie', s: r.s - 1, t: 'seria mniej, bo zmęczenie' };
  const p = J.propozycja(r, c, o, ile), w = p.typ === 'kg' && p.kg > (o?.kg || 0) || p.typ === 'powt';
  if (w && r.kg && o.kg && o.kg < r.kg) return { typ: 'bez', t: 'bez zmian, na treningu było lżej niż w planie' };
  if (w && !znane) return { typ: 'bez', t: 'najpierw odpowiedz na 4 pytania', czeka: 1 };
  if (w && stop) return { typ: 'bez', t: 'nie dokładamy: ' + [odp.bol && 'ból', odp.zm && 'zmęczenie', odp.sen && 'zły sen'].filter(Boolean).join(', ') };
  if (r.s0 && r.s < r.s0 && znane && !stop && !odp.sc) return { typ: 'serie', s: r.s0, t: 'wraca do ' + r.s0 + ' serii' };
  if (p.typ === 'kg' && o.kgp) { const P = Math.min(...o.kgp); if (w && r.kp && P < r.kp) return { typ: 'bez', t: 'bez zmian, na treningu było lżej niż w planie' }; p.kp = Math.max(0, P + p.kg - o.kg); p.t = 'L ' + J.liczba(o.kg) + ' → ' + J.liczba(p.kg) + ', P ' + J.liczba(P) + ' → ' + J.liczba(p.kp) + ' kg'; }
  /* klient sam podniósł ciężar w granicach 10%: plan go dogania */
  if (p.typ === 'bez' && o && o.kg && !o.kgs && r.kg && o.kg !== r.kg && o.kg / r.kg <= 1.1001) return { typ: 'kg', kg: o.kg, tylkoKg: 1, t: 'ciężar jak na treningu: ' + J.liczba(o.kg) + ' kg' };
  return p;
}
function zastosuj(r, d) {
  if (d.typ === 'kg') { r.kg = d.kg; if (d.kp !== undefined) r.kp = d.kp; if (!d.tylkoKg && r.h0) { r.hi = r.h0; r.h0 = 0; } }
  else if (d.typ === 'powt') { if (J.cw(r.i).jm !== 's' && !r.h0) r.h0 = r.hi; r.lo = d.lo; r.hi = d.hi; }
  else if (d.typ === 'serie') { if (d.s < r.s) r.s0 = r.s0 || r.s; else delete r.s0; r.s = d.s; }
  else if (d.typ === 'wraca') { delete r.off; if (r.s > 1) { r.s0 = r.s0 || r.s; r.s = 1; } }
  else if (d.typ === 'off') r.off = 1;
}
/* odpowiedzi z wklejonej wiadomości klienta; null = nie ma ich w tekście */
function odpowiedzi(t) {
  const tn = (re) => { const m = t.match(re); return m ? m[1] : null; }, b = tn(/Ból:\s*(tak|nie)/i), z = tn(/Zmęczenie:\s*(\d+)/i), s = tn(/Sen:\s*(dobry|średni|zły)/i), w = tn(/Ściana:[^\n]*?(ciężko|średnio|lekko|bez ściany)/i);
  return { bol: b ? +(b.toLowerCase() === 'tak') : null, zm: z !== null ? +(+z >= 7) : null, sen: s ? +(s.toLowerCase() === 'zły') : null, sc: w ? +(w.toLowerCase() === 'ciężko') : null };
}
G.GEN = { CELE, uloz, wolno, dawka, zamienniki, objetosc, kontrola, zmiany, decyzja, zastosuj, odpowiedzi };
})(typeof window !== 'undefined' ? window : globalThis);
