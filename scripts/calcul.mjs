/*
 * Scorul și fișierele citite de aplicație.
 *
 * Fiecare semnal compară ultimele 30 de zile cu ultimul an al aceleiași monede:
 *   nota = 100 · r² / (1 + r²), unde r = nivelul din ultimele 30 de zile / nivelul obișnuit din ultimul an
 *   la fel ca de obicei = 50 · dublu = 80 · jumătate = 20
 * Monedele noi țin scorul jos: nota vine din ritmul ultimelor 6 luni, cu stă pe loc = 50 · +20% pe an = 20 · −20% pe an = 80.
 * Scorul e media notelor, cu ponderile din monede.mjs; un semnal fără date gratuite nu intră în medie.
 * Nivelul recent e o mediană, iar cel obișnuit o medie geometrică, ca zilele de panică să nu strice scorul;
 * fiecare notă e netezită pe 7 zile.
 */
import { MONEDE, PONDERI } from './monede.mjs';
import { ziua, iso, rot, aliniaza, mediana, media, umple } from './serii.mjs';

export const nota = (x) => 100 / (1 + 4 ** -x);
const fereastra = (a, i, n) => a.slice(Math.max(0, i - n + 1), i + 1);
const plin = (a) => a.reduce((n, x) => n + (x != null), 0);

// raportul dintre nivelul recent și cel obișnuit, pentru fiecare zi
const neted = (a, flux) => (flux ? a.map((_, i) => { const f = fereastra(a, i, 7); return plin(f) >= 4 ? media(f) : null; }) : umple(a, 5));
function obisnuit(an) { // media geometrică: o zi de panică abia o mișcă, iar o schimbare de durată intră treptat
  const jos = mediana(an) / 100;
  return jos > 0 ? Math.exp(media(an.map((x) => (x == null ? null : Math.log(Math.max(x, jos)))))) : null;
}
function raport(a, { flux, minRecent = 20, minAn = 120 }) {
  const s = neted(a, flux);
  return s.map((_, i) => {
    const r = fereastra(s, i, 30), an = fereastra(s, i, 365);
    if (plin(r) < minRecent || plin(an) < minAn) return null;
    const o = obisnuit(an);
    return o > 0 ? mediana(r) / o : null;
  });
}
function raportDevs(a) { // oameni activi pe săptămână: ultimele 4 săptămâni față de ultimele 52
  const s = umple(a, 7);
  return s.map((_, i) => {
    const r = fereastra(s, i, 28), an = fereastra(s, i, 364);
    return plin(r) < 21 || plin(an) < 182 ? null : media(r) / media(an);
  });
}
// Oferta din CoinGecko are uneori salturi care se întorc după câteva zile (greșeli) și salturi de peste 25%
// într-o zi (corecții de metodă). Primele le șterge mediana pe 30 de zile, celelalte se leagă fără să conteze.
const SALT = Math.log(1.25);
function ofertaLegata(a) {
  let u = null, f = 1; const salturi = [];
  const s = umple(a, 10).map((x, i) => { if (!(x > 0)) return null; if (u && Math.abs(Math.log(x / u)) > SALT) { salturi.push([i, (x / u - 1) * 100]); f *= u / x; } u = x; return x * f; });
  return { s, salturi };
}
function ritmOferta(s) { // procent pe an, după ultimele 6 luni; monedele se deblochează în trepte, deci fereastra e lungă
  const m = s.map((_, i) => { const f = fereastra(s, i, 30); return plin(f) >= 15 ? mediana(f) : null; }), i0 = m.findIndex((x) => x > 0);
  const r = m.map((x, i) => (i0 >= 0 && x > 0 && i - i0 >= 60 ? ((x / m[Math.max(i0, i - 180)]) ** (365 / 180) - 1) * 100 : null));
  return r.map((x, i) => (x == null ? null : media(fereastra(r, i, 30))));
}
const neteda7 = (a) => a.map((x, i) => (x == null ? null : media(fereastra(a, i, 7)))); // fără trepte de la o zi la alta
const laZi = (a, i) => (i >= 0 ? a[i] ?? null : null);

export function calculeaza(b, acum = Date.now()) {
  const Z1 = ziua(acum) - 1, N = 366, L = 800, Z0 = Z1 - L + 1, P = [30, 90, 365];
  const al = (s) => aliniaza(s, Z0, Z1), coada = (a, c) => a.slice(-N).map((x) => rot(x, c));
  const btc = al(b.pret.BTC), monede = [], pagini = {};

  for (const m of MONEDE) {
    const pret = al(b.pret[m.t]), taxe = al(b.taxe[m.t]), adrese = al(b.adrese[m.t]), capital = al(b.capital[m.t]), oferta = al(b.oferta[m.t]);
    const devs = al(b.devs[m.t]);
    const r = {
      taxe: raport(taxe, { flux: true }), adrese: raport(adrese, { flux: true }), capital: raport(capital, { flux: false }),
      devs: m.san ? raportDevs(devs) : devs.map(() => null), // comiturile publice sunt prea puține ca să spună ceva despre proiect
    };
    const { s: legata, salturi } = ofertaLegata(oferta), ritm = ritmOferta(legata), note = { oferta: neteda7(ritm.map((x) => (x == null ? null : nota(-x / 20)))) };
    for (const k of Object.keys(r)) note[k] = neteda7(r[k].map((x) => (x > 0 ? nota(Math.log2(x)) : null)));

    // Contează semnalele care au date acum. Unde istoricul e mai scurt, semnalul rămâne la prima valoare cunoscută,
    // ca apariția lui să nu pară o creștere sau o scădere.
    const active = Object.keys(PONDERI).filter((k) => umple(note[k], 10).at(-1) != null);
    const pline = Object.fromEntries(active.map((k) => { const u = umple(note[k], 10), i = u.findIndex((x) => x != null); return [k, u.map((x, j) => (j < i ? u[i] : x))]; }));
    const greutate = active.reduce((p, k) => p + PONDERI[k], 0), primaTaxe = note.taxe.findIndex((x) => x != null);
    const scor = pret.map((_, i) => (primaTaxe < 0 || i < primaTaxe ? null : active.reduce((p, k) => p + PONDERI[k] * (pline[k][i] ?? 50), 0) / greutate));
    const u = L - 1;

    const semnale = Object.keys(PONDERI).map((k) => active.includes(k) ? {
      k, w: Math.round((100 * PONDERI[k]) / greutate), s: rot(pline[k][u], 4),
      d: P.map((n) => (scor[u - n] == null ? null : rot((PONDERI[k] * (pline[k][u] - pline[k][u - n])) / greutate, 3))), // cu cât a mișcat scorul
      r: k === 'oferta' ? rot(umple(ritm, 10).at(-1), 4) : rot((umple(r[k], 10).at(-1) - 1) * 100, 4),
      niv: rot(k === 'oferta' ? null : k === 'devs' ? media(fereastra(umple(devs, 7), u, 28)) : mediana(fereastra(neted({ taxe, adrese, capital }[k], k !== 'capital'), u, 33).slice(0, 30)), 4),
    } : { k, w: 0, s: null });

    const rel = pret.map((x, i) => (x > 0 && btc[i] > 0 ? x / btc[i] : null)), rp = umple(rel, 4);
    const f7 = media(fereastra(taxe, taxe.findLastIndex((x) => x != null), 7));
    const x = b.piata[m.t] || {}, sold = al(b.cuSold[m.t]), det = al(b.detinatori[m.t]), oi = al(b.oi[m.t]).map((v, i) => (v > 0 && pret[i] > 0 ? v / pret[i] : null));
    const sch = (a, n) => { const s = umple(a, 5), v = s.at(-1), w = laZi(s, u - n); return v != null && w ? rot((v / w - 1) * 100, 4) : null; };
    monede.push({
      t: m.t, n: m.n, g: m.g, cg: m.cg, p: x.p, cap: x.cap, circ: x.circ, tot: x.max > 0 && x.max >= x.tot ? x.max : x.tot, d24: x.d24,
      rel: P.map((n) => sch(rel, n)), baza: P.map((n) => rot(laZi(rp, u - n), 8)), // raportul față de BTC de acum n zile, pentru calculul live
      scor: rot(scor[u], 4), ds: P.map((n) => (scor[u] == null || scor[u - n] == null ? null : rot(scor[u] - scor[u - n], 3))),
      ss: coada(scor, 3), sr: rp.slice(-N).filter((_, i) => (N - 1 - i) % 5 === 0).map((y) => rot(y / (laZi(rp, u - 365) || rp.find((q) => q != null)), 4)),
      semnale, taxeZi: rot(f7, 4), fc: m.lant ? 'stablecoin' : 'depuși', fd: m.org ? 'comituri' : 'oameni',
    });
    const tranz = al(b.tranzactii[m.t]);
    pagini[m.t] = {
      t: m.t, z0: Z1 - N + 1, pret: coada(pret, 5), btc: coada(btc, 6), scor: coada(scor, 4),
      note: Object.fromEntries(active.map((k) => [k, coada(pline[k], 3)])),
      taxe: coada(taxe, 4), adrese: plin(adrese) ? coada(adrese, 5) : null, felAdrese: m.t === 'SUI' || m.t === 'NEAR' ? 'tranzacții' : 'adrese',
      tranzactii: plin(tranz) && m.t !== 'SUI' ? coada(tranz, 5) : null, sold: plin(sold) ? coada(umple(sold, 5), 6) : null, detinatori: plin(det) ? coada(det, 7) : null,
      devs: plin(devs) ? coada(devs, 4) : null, felDevs: m.org ? 'comituri' : 'oameni', capital: plin(capital) ? coada(umple(capital, 5), 5) : null, felCapital: m.lant ? 'stablecoin' : 'depuși',
      oferta: coada(umple(oferta, 10), 7), salturi: salturi.filter(([i]) => i >= L - N).map(([i, p]) => [Z0 + i, Math.round(p)]), oi: plin(oi) ? coada(oi, 5) : null, versiuni: b.versiuni[m.t] || [],
    };
  }
  const btcSch = P.map((n) => { const s = umple(btc, 4); return rot((s.at(-1) / s[L - 1 - n] - 1) * 100, 4); });
  const date = {
    v: 1, la: b.la, zi: iso(Z1), z0: Z1 - N + 1, perioade: P, ponderi: PONDERI,
    btc: { p: b.piata.BTC?.p, cap: b.piata.BTC?.cap, d24: b.piata.BTC?.d24, sch: btcSch, baza: P.map((n) => rot(laZi(umple(btc, 4), L - 1 - n), 8)) },
    fng: b.fng ? { v: b.fng.v.at(-1), z: b.fng.z0 + b.fng.v.length - 1 } : null,
    monede, surse: Object.fromEntries(Object.entries(b.surse).map(([k, s]) => [k, { la: s.la, err: s.err, errDe: s.errDe }])),
  };
  return { date, pagini };
}
