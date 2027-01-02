/* Tablou cripto — aplicația. Citește date.json și m/<monedă>.json (scrise de colector) și prețul live de la CoinGecko. */
const app = document.getElementById('app'), ZI = 86400000;
const LS = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const PER = [30, 90, 365], NPER = ['30 de zile', '90 de zile', '1 an'], INPER = ['în 30 de zile', 'în 90 de zile', 'într-un an'], ACUM = ['acum 30 de zile', 'acum 90 de zile', 'acum un an'];
const tine = { ia(k, d) { try { return JSON.parse(localStorage.getItem('tc-' + k)) ?? d; } catch { return d; } }, pune(k, v) { try { localStorage.setItem('tc-' + k, JSON.stringify(v)); } catch { /* fără memorie locală */ } } };
const S = { date: null, pag: {}, viu: null, per: tine.ia('per', 1), sel: tine.ia('sel', 'ETH'), grup: 'Toate', sort: 'scor' };

// ---------------------------------------------------------------- scrierea numerelor
const NB = '\u00a0', nf = (v, d = 0) => { const t = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v); return /^-[0.,]*$/.test(t) ? t.slice(1) : t.replace('-', '−'); };
const de = (n) => { const a = Math.abs(n) % 100; return Math.abs(n) >= 20 && (a >= 20 || a === 0) ? ' de' : ''; };
const puncte = (n) => (Math.abs(n) === 1 ? '1 punct' : `${nf(Math.abs(n))}${de(n)} puncte`);
const cifre = (v) => (v >= 100 ? 0 : v >= 10 ? 1 : 2);
const mare = (v, un = '') => { const u = un ? NB + un : '', a = Math.abs(v); return a >= 999.5e6 ? nf(v / 1e9, cifre(a / 1e9)) + NB + 'mld.' + u : a >= 999.5e3 ? nf(v / 1e6, cifre(a / 1e6)) + NB + 'mil.' + u : a >= 9995 ? nf(v / 1e3, 0) + NB + 'mii' + u : nf(v, a < 10 && a % 1 ? 1 : 0) + u; };
const pretTxt = (v) => (v == null ? '–' : nf(v, v >= 1 ? 2 : Math.min(8, 3 - Math.floor(Math.log10(v))))) + NB + '$';
const btcTxt = (v) => nf(v, Math.min(10, 3 - Math.floor(Math.log10(v))));
const pct = (v) => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), Math.abs(v) < 0.95 && Math.abs(v) >= 0.05 ? 1 : 0) + '%');
const dz = (z, an, lung) => { const d = new Date(z * ZI); return `${d.getUTCDate()} ${(lung ? LUNI : LS)[d.getUTCMonth()]}${an ? ' ' + d.getUTCFullYear() : ''}`; };
const ora = (t) => new Date(t).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tri = (v) => (v > 0 ? '<svg class="tri sus" viewBox="0 0 12 11" aria-hidden="true"><path d="M6 0L12 11H0Z" fill="currentColor"/></svg>' : v < 0 ? '<svg class="tri jos" viewBox="0 0 12 11" aria-hidden="true"><path d="M6 11L0 0H12Z" fill="currentColor"/></svg>' : '<svg class="tri" viewBox="0 0 12 11" aria-hidden="true"><path d="M1 4.5H11V6.5H1Z" fill="currentColor"/></svg>');
const cul = (v) => (v > 0 ? 'sus' : v < 0 ? 'jos' : 'neutru');
const fata = (r) => (Math.abs(r) < 1.5 ? 'cât de obicei' : r >= 150 ? `de ${nf(1 + r / 100, 1)} ori mai mult decât de obicei` : `cu ${nf(Math.abs(r))}% ${r > 0 ? 'peste' : 'sub'} obișnuit`);
const pc = (t) => (t.endsWith('.') ? t : t + '.'), lista = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' și ' + a.at(-1));
const numeV = (x) => { const n = (x.nume.length > 48 ? x.tag : x.nume).replace(/-[0-9a-f]{8}-[0-9a-f-]{20,}/, ''); return /^v?\d/.test(n) ? `${x.repo.split('/')[1]} ${n}` : n; };

// ---------------------------------------------------------------- valori calculate
const dScor = (m, i = S.per) => (m.ds[i] == null ? null : Math.round(m.scor) - Math.round(m.scor - m.ds[i]));
const pretAcum = (m) => S.viu?.[m.cg]?.usd ?? m.p, capAcum = (m) => S.viu?.[m.cg]?.usd_market_cap || m.cap;
const btcAcum = () => S.viu?.bitcoin?.usd ?? S.date.btc.p, btcCap = () => S.viu?.bitcoin?.usd_market_cap || S.date.btc.cap;
const relAcum = (m, i = S.per) => (m.baza[i] ? (pretAcum(m) / btcAcum() / m.baza[i] - 1) * 100 : null);
const SEMNAL = {
  taxe: { n: () => 'Taxe', v: (s) => `${mare(s.niv, '$')} pe zi, ${fata(s.r)}`, sus: 'l-au ridicat taxele', jos: 'l-au tras în jos taxele' },
  adrese: { n: (m) => (tranz(m) ? 'Tranzacții' : 'Adrese active'), v: (s) => `${mare(s.niv)} pe zi, ${fata(s.r)}`, sus: (m) => `l-au ridicat ${tranz(m) ? 'tranzacțiile' : 'adresele active'}`, jos: (m) => `l-au tras în jos ${tranz(m) ? 'tranzacțiile' : 'adresele active'}` },
  capital: { n: (m) => (m.fc === 'stablecoin' ? 'Stablecoin-uri în rețea' : 'Bani depuși'), v: (s) => `${mare(s.niv, '$')}, ${fata(s.r)}`, sus: (m) => `l-au ridicat ${m.fc === 'stablecoin' ? 'stablecoin-urile din rețea' : 'banii depuși'}`, jos: (m) => `l-au tras în jos ${m.fc === 'stablecoin' ? 'stablecoin-urile din rețea' : 'banii depuși'}` },
  devs: { n: () => 'Dezvoltatori', v: (s, m) => `${nf(s.niv, s.niv < 10 ? 1 : 0)}${de(Math.round(s.niv))} ${m.fd === 'oameni' ? 'oameni activi' : 'modificări de cod'} pe săptămână, ${fata(s.r)}`, sus: 'l-au ridicat dezvoltatorii', jos: 'l-au tras în jos dezvoltatorii' },
  oferta: { n: () => 'Monede noi', v: (s) => (Math.abs(s.r) < 0.25 ? 'Oferta stă pe loc' : `Oferta ${s.r > 0 ? 'crește' : 'scade'} cu ${nf(Math.abs(s.r), Math.abs(s.r) < 10 ? 1 : 0)}% pe an`), sus: 'l-a ridicat oferta', jos: 'l-au tras în jos monedele noi' },
};
const tranz = (m) => m.t === 'SUI' || m.t === 'NEAR';
const spune = (x, m) => (typeof x === 'function' ? x(m) : x);
const LIPSA = { taxe: 'taxe', adrese: 'adrese active', capital: 'bani depuși', devs: 'dezvoltatori', oferta: 'ofertă' };

const putine = (m) => m.semnale.filter((q) => q.s != null).length < 3;
function poveste(m) {
  const d = dScor(m), r = Math.round(relAcum(m) ?? 0), s = Math.round(m.scor);
  const miscare = d == null ? '' : d === 0 ? `, la fel ca ${ACUM[S.per]}` : `, cu ${puncte(d)} mai ${d > 0 ? 'sus' : 'jos'} decât ${ACUM[S.per]}`;
  let cauza = '';
  if (d) { const x = m.semnale.filter((q) => q.s != null && Math.sign(q.d[S.per]) === Math.sign(d)).sort((a, b) => Math.abs(b.d[S.per]) - Math.abs(a.d[S.per]))[0]; if (x) cauza = ` Cel mai mult ${spune(SEMNAL[x.k][d > 0 ? 'sus' : 'jos'], m)}.`; }
  const pret = r === 0 ? ` Prețul a mers la fel ca Bitcoin ${deCand(m)}` : r >= 300 ? ` Prețul a crescut de ${nf(1 + r / 100)}${de(Math.round(1 + r / 100))} ori față de Bitcoin` : ` Prețul a mers cu ${nf(Math.abs(r))}% mai ${r > 0 ? 'bine' : 'slab'} decât Bitcoin`;
  const fin = s > 52 && r < -4 ? ', deci a rămas în urma proiectului.' : s < 48 && r > 4 ? ', deci a luat-o înaintea proiectului.' : '.';
  return `are scorul ${s}${miscare}.${cauza}${pret}${fin}`;
}

// ---------------------------------------------------------------- bucăți comune
const butoanePer = () => `<div class="per" role="group" aria-label="Perioada">${NPER.map((n, i) => `<button data-per="${i}" aria-pressed="${i === S.per}">${n}</button>`).join('')}</div>`;
const semnViu = () => `<span class="viu${S.viu ? ' da' : ''}" data-viu><i></i>${S.viu ? 'Preț live, ' + ora(S.viuLa) : 'Preț din ' + ora(S.date.la)}</span>`;
function spark(ss, n) {
  const a = ss.slice(-n - 1), W = 118, H = 44, y = (v) => Math.max(2, Math.min(H - 2, H / 2 - ((v - 50) / 27) * (H / 2)));
  const pas = Math.max(1, Math.floor(a.length / 60)), p = [];
  for (let i = a.length - 1; i >= 0; i -= pas) if (a[i] != null) p.unshift([(W - 6) * (i / (a.length - 1)), y(a[i])]);
  if (p.length < 2) return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`;
  const l = p.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), u = p.at(-1);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M${p[0][0].toFixed(1)} ${H / 2}L${l}L${u[0].toFixed(1)} ${H / 2}Z" fill="url(#ap)"/><path d="M0 ${H / 2}H${W}" stroke="#F4F8F9" stroke-opacity=".45"/><path d="M${l}" fill="none" stroke="#F4F8F9" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${u[0]}" cy="${u[1]}" r="3.6" fill="${a.at(-1) >= 50 ? '#F6D77C' : '#8FD3E6'}" stroke="#0B3553" stroke-width="1.5"/></svg>`;
}
const GRADIENT = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="ap" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="44"><stop offset=".5" stop-color="#F6D77C" stop-opacity=".75"/><stop offset=".5" stop-color="#3F97B8" stop-opacity=".9"/></linearGradient></defs></svg>';
const BENZI = [[70, 100, 'cer1'], [60, 70, 'cer2'], [50, 60, 'cer3'], [40, 50, 'apa1'], [30, 40, 'apa2'], [0, 30, 'apa3']];

// ---------------------------------------------------------------- prima pagină
function acasa() {
  const M = S.date.monede.filter((m) => m.scor != null), n = M.filter((m) => m.scor > 50).length, T = M.length;
  const cap = n === 0 ? 'Nicio monedă nu plutește' : n === T ? `Toate cele ${T} plutesc` : n === 1 ? `Doar una din ${T} plutește` : `${n <= T / 3 ? 'Doar ' : ''}${n} din ${T} plutesc`;
  app.innerHTML = `${GRADIENT}<header class="cer lat"><div class="bara"><span>Criptomonedele mele</span>${semnViu()}</div>
<h1 class="titlu">${cap}</h1><p class="intro">Linia apei e scorul 50, adică proiectul merge ca de obicei. Deasupra merge mai bine decât în ultimul an, dedesubt mai slab. Linia subțire arată de unde a venit fiecare.</p>${butoanePer()}</header>
<section class="mare" id="harta" aria-label="Harta monedelor după scor și preț"></section>
<section class="poveste lat" aria-live="polite" id="poveste"></section>
<section class="sect lat" id="scoruri"></section>
<section class="sect lat" id="tabel"></section>
<footer class="lat jos-pag" id="note"></footer>`;
  harta(); alege(S.sel, false); listaScoruri(); tabel(); note();
}

function harta() {
  const el = document.getElementById('harta'); if (!el) return;
  const W = el.clientWidth, mareE = W >= 900, k = mareE ? 1.6 : 1, M = S.date.monede.filter((m) => m.scor != null);
  const trecut = (m) => (m.ds[S.per] == null ? null : m.scor - m.ds[S.per]), toate = M.flatMap((m) => [m.scor, trecut(m) ?? m.scor]);
  const sus = Math.max(66, Math.max(...toate) + 5), jos = Math.min(34, Math.min(...toate) - 5), H = Math.round((sus - jos) * (mareE ? 9.4 : 10.6)) + 44, y = (v) => ((sus - v) / (sus - jos)) * (H - 44);
  const lg = (m) => { const v = Math.max(-2.2, Math.min(2.2, Math.log2(1 + (relAcum(m) ?? 0) / 100))); return Math.sign(v) * Math.abs(v) ** 0.6; }, // mai mult loc lângă zero, unde se strâng cele mai multe
     X = M.map(lg), x0 = Math.min(-0.25, ...X), x1 = Math.max(0.25, ...X), ml = mareE ? 130 : 38, mr = mareE ? 130 : 40, x = (v) => ml + ((v - x0) / (x1 - x0)) * (W - ml - mr);
  el.style.height = H + 'px';
  const masor = harta.c ??= document.createElement('canvas').getContext('2d'); masor.font = "700 16px 'Barlow Semi Condensed',sans-serif";
  const B = M.map((m) => ({ m, x: x(lg(m)), y: y(m.scor), r: Math.max(5, 5.2 * (capAcum(m) / 1e9) ** 0.25 * k), txt: mareE ? `${m.t} ${Math.round(m.scor)}` : m.t })).sort((a, b) => b.r - a.r);
  for (const b of B) { b.w = masor.measureText(b.txt).width + 1; b.h = 18; }
  const cutii = B.map((b) => ({ b, c: [b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r] })), supra = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
  cutii.push({ c: [0, y(50) - 2, W, y(50) + 2], f: 6 }, { c: [W - 150, y(50) - 24, W, y(50) - 2], f: 3 });
  for (const b of B) { const v = trecut(b.m); if (v != null) cutii.push({ c: [b.x - 1, Math.min(y(v), b.y), b.x + 1, Math.max(y(v), b.y)], f: 3, b }); }
  for (const v of [70, 60, 40, 30]) cutii.push({ c: [8, y(v), 34, y(v) + 20], f: 2 });
  for (const b of B) {
    const g = 7, q = b.r * 0.75, poz = [[b.x + b.r + g, b.y - 9], [b.x - b.r - g - b.w, b.y - 9], [b.x + q + g, b.y + q - 3], [b.x + q + g, b.y - q - 15], [b.x - q - g - b.w, b.y + q - 3], [b.x - q - g - b.w, b.y - q - 15], [b.x - b.w / 2, b.y - b.r - 23], [b.x - b.w / 2, b.y + b.r + 5]];
    if (b.r * 2 > b.w + 6 && !mareE) poz.push([b.x - b.w / 2, b.y - 9]);
    let bun = Infinity;
    poz.forEach(([lx, ly], i) => {
      const c = [lx, ly, lx + b.w, ly + b.h]; let cost = (i === 8 ? -5 : i * 3) + (lx < 4 || lx + b.w > W - 4 ? 4000 : 0) + (ly < 2 || ly + 18 > H - 26 ? 4000 : 0);
      for (const o of cutii) if (o.b !== b) cost += supra(c, o.c) * (o.f || 5);
      if (cost < bun) { bun = cost; b.lx = lx; b.ly = ly; b.in = i === 8; }
    });
    cutii.push({ c: [b.lx, b.ly, b.lx + b.w, b.ly + b.h], f: 6 });
  }
  const benzi = BENZI.map(([a, z, c]) => { const t = Math.max(0, y(Math.min(z, 200))), j = a <= jos ? H : y(a); return z > jos && a < sus ? `<div class="banda" style="top:${(z === 100 ? 0 : t).toFixed(1)}px;height:${(j - (z === 100 ? 0 : t)).toFixed(1)}px;background:var(--${c})"></div>` : ''; }).join('');
  const cozi = B.map((b) => { const v = trecut(b.m); if (v == null || Math.abs(v - b.m.scor) < 0.5) return ''; const ys = y(v), dir = Math.sign(ys - b.y), y1 = b.y + dir * b.r; return Math.abs(ys - b.y) <= b.r ? '' : `<g class="coada" data-c="${b.m.t}"><path d="M${b.x.toFixed(1)} ${y1.toFixed(1)}V${ys.toFixed(1)}"/><circle cx="${b.x.toFixed(1)}" cy="${ys.toFixed(1)}" r="3"/></g>`; }).join('');
  el.innerHTML = `${benzi}<div class="linia" style="top:${(y(50) - 1.5).toFixed(1)}px"></div>
<svg aria-hidden="true"><path d="M${x(0).toFixed(1)} 0V${H - 40}" stroke="#0A2233" stroke-opacity=".5" stroke-dasharray="3 4"/>${cozi}</svg>
${[70, 60, 40, 30].filter((v) => v < sus - 3 && v > jos + 3).map((v) => `<div class="prag" style="top:${(y(v) + 1).toFixed(1)}px${v <= 30 ? ';color:var(--creta)' : ''}">${v}</div>`).join('')}
<div class="colt" style="right:12px;top:${(y(50) - 22).toFixed(1)}px;font-weight:600">scor 50, ca de obicei</div>
${B.map((b) => `<button class="bula${b.m.scor > 50 && (dScor(b.m) ?? 0) > 0 ? ' bine' : ''}" data-m="${b.m.t}" aria-pressed="${b.m.t === S.sel}" aria-label="${esc(b.m.n)}, scor ${Math.round(b.m.scor)}, ${pct(relAcum(b.m))} față de Bitcoin" style="left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px"><b style="width:${(b.r * 2).toFixed(1)}px;height:${(b.r * 2).toFixed(1)}px"></b><span style="left:${(b.lx - b.x + 22).toFixed(1)}px;top:${(b.ly - b.y + 22).toFixed(1)}px;${!b.in && b.ly + 9 > y(30) ? 'color:var(--creta)' : ''}">${b.m.t}${mareE ? ` <em>${Math.round(b.m.scor)}</em>` : ''}</span></button>`).join('')}
<div class="colt" style="left:12px;bottom:10px;${jos < 33 ? 'color:var(--creta)' : ''}">mai slab decât Bitcoin</div><div class="colt" style="right:12px;bottom:10px;${jos < 33 ? 'color:var(--creta)' : ''}">mai bine decât Bitcoin, ${INPER[S.per]}</div>`;
}

function alege(t, tineMinte = true) {
  const m = S.date.monede.find((x) => x.t === t && x.scor != null) || S.date.monede.find((x) => x.scor != null); S.sel = m.t;
  if (tineMinte) tine.pune('sel', m.t);
  document.querySelectorAll('.bula').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m.t));
  document.querySelectorAll('.coada').forEach((c) => c.classList.toggle('ales', c.dataset.c === m.t));
  document.getElementById('poveste').innerHTML = `<p><strong>${m.t}</strong> ${poveste(m)}</p><a class="buton" href="#${m.t}">Deschide pagina ${esc(m.n)}</a>`;
}

function listaScoruri() {
  const M = S.date.monede.filter((m) => m.scor != null).sort((a, b) => (dScor(b) ?? -99) - (dScor(a) ?? -99) || b.scor - a.scor), sus = M.filter((m) => dScor(m) > 0).length, jos = M.filter((m) => dScor(m) < 0).length;
  document.getElementById('scoruri').innerHTML = `<h2>${sus === 0 ? 'Niciun scor nu a urcat' : sus === 1 ? 'Un scor a urcat' : `${sus} scoruri au urcat`}, ${jos === 0 ? 'niciunul nu a coborât' : jos === 1 ? 'unul a coborât' : `${jos} au coborât`}</h2><p class="sub">Schimbarea ${INPER[S.per]}, de la cea mai mare creștere la cea mai mare scădere. Galben înseamnă peste 50, albastru sub 50.</p>
<ul class="scoruri">${M.map((m) => { const d = dScor(m); return `<li><a href="#${m.t}" aria-label="${esc(m.n)}: scor ${Math.round(m.scor)}, ${d == null ? 'fără istoric' : (d > 0 ? 'a urcat cu ' : 'a coborât cu ') + puncte(d)}"><span><span class="t">${m.t}</span><span class="n">${esc(m.n)}${putine(m) ? ' *' : ''}</span></span>${spark(m.ss, PER[S.per])}<span class="s">${Math.round(m.scor)}</span><span class="d ${cul(d)}">${d == null ? '–' : tri(d) + Math.abs(d)}</span></a></li>`; }).join('')}</ul>${M.some(putine) ? '<p class="nota">* Scor făcut din doar 2 semnale, de luat cu rezervă.</p>' : ''}`;
}

function tabel() {
  const val = { cap: capAcum, rel: (m) => relAcum(m) ?? -1e9, scor: (m) => m.scor ?? -1 }[S.sort], cap = (k, t) => `<button data-sort="${k}" aria-pressed="${S.sort === k}">${t}</button>`;
  const R = S.date.monede.filter((m) => S.grup === 'Toate' || m.g === S.grup).sort((a, b) => val(b) - val(a)), sm = (m, k) => m.semnale.find((s) => s.k === k && s.s != null)?.r ?? null;
  const cel = (v, c = '') => `<td class="d ${c} ${v == null ? 'sters' : ''}">${pct(v)}</td>`;
  document.getElementById('tabel').innerHTML = `<h2>Toate cifrele</h2><div class="chips" role="group" aria-label="Grupa">${['Toate', ...new Set(S.date.monede.map((m) => m.g))].map((g) => `<button data-grup="${g}" aria-pressed="${g === S.grup}">${g}</button>`).join('')}</div>
<table class="tab"><thead><tr><th scope="col" class="c1">Moneda</th><th scope="col" class="c2">${cap('cap', 'Preț și capitalizare')}</th><th scope="col" class="d d3">Din cap. Bitcoin</th><th scope="col" class="c5">${cap('rel', 'Față de Bitcoin')}</th><th scope="col" class="c6">${cap('scor', 'Scor')}</th><th scope="col" class="d d7">Taxe pe zi</th><th scope="col" class="d d8">Taxe față de obișnuit</th><th scope="col" class="d d9">Adrese active</th><th scope="col" class="d d10">Dezvoltatori</th><th scope="col" class="d d11">În circulație</th></tr></thead>
<tbody>${R.map((m) => { const d = dScor(m), r = relAcum(m); return `<tr><th scope="row"><a href="#${m.t}"><span class="t">${m.t}</span><span class="mic">${esc(m.n)}</span></a></th><td><span data-pret="${m.t}">${pretTxt(pretAcum(m))}</span><span class="mic" data-cap="${m.t}">${mare(capAcum(m), '$')}</span></td><td class="d">${nf((capAcum(m) / btcCap()) * 100, capAcum(m) / btcCap() > 0.01 ? 1 : 2)}%</td><td class="${cul(Math.round(r ?? 0))}" data-rel="${m.t}">${pct(r == null ? null : Math.round(r))}</td><td>${m.scor == null ? '–' : Math.round(m.scor)}<span class="mic ${cul(d)}">${d == null ? '' : d === 0 ? 'la fel' : (d > 0 ? '+' : '−') + Math.abs(d)}</span></td><td class="d">${m.taxeZi == null ? '–' : mare(m.taxeZi, '$')}</td>${cel(sm(m, 'taxe'))}${cel(sm(m, 'adrese'))}${cel(sm(m, 'devs'))}<td class="d">${m.tot ? nf((m.circ / m.tot) * 100) + '%' : '–'}</td></tr>`; }).join('')}</tbody></table>`;
}

function note() {
  const p = S.date.ponderi, cad = Object.entries(S.date.surse).filter(([, s]) => s.err), f = S.date.fng, b = S.date.btc.sch[S.per];
  document.getElementById('note').innerHTML = `<p class="nota"><b>Cum se face scorul.</b> Fiecare semnal compară ultimele 30 de zile cu ultimul an al aceleiași monede: la fel înseamnă 50, dublu 80, jumătate 20. Contează taxele (${p.taxe}%), adresele active (${p.adrese}%), banii din rețea (${p.capital}%), dezvoltatorii (${p.devs}%) și monedele noi (${p.oferta}%). Un semnal fără date gratuite nu intră în calcul. Prețul nu intră în scor, dar taxele și banii sunt în dolari, deci scad și când cade toată piața.</p>
<p class="nota">Scorul arată cum merge proiectul, nu încotro merge prețul. Nu e un sfat de investiții.</p>
<p class="nota">${b == null ? '' : `Bitcoin ${b > 0 ? 'a crescut' : 'a scăzut'} cu ${nf(Math.abs(b))}% ${INPER[S.per]}.`}${f ? ` Indicele Fear & Greed e la ${f.v}, ${f.v < 25 ? 'frică extremă' : f.v < 45 ? 'frică' : f.v <= 55 ? 'neutru' : f.v <= 75 ? 'lăcomie' : 'lăcomie extremă'}.` : ''} Datele de pe blockchain sunt până pe ${dz(Date.parse(S.date.zi) / ZI, false, true)} și se verifică singure la 3 ore; ultima dată la ${ora(S.date.la)}.</p>
<p class="nota">Surse: CoinGecko, DefiLlama, Coin Metrics, Santiment, OKX, GitHub, Sui, NearBlocks, Hyperliquid, Ethplorer și alternative.me.${cad.length ? ' Acum au probleme: ' + cad.map(([n, s]) => `${n} (din ${dz(Date.parse(s.errDe) / ZI | 0)})`).join(', ') + '. Pentru ele se văd ultimele date bune.' : ''}</p>`;
}

// ---------------------------------------------------------------- grafice
const G = [];
const pune = (cfg) => `<div class="${cfg.scena ? 'scena' : 'cg'}" data-g="${G.push(cfg) - 1}" role="img" aria-label="${esc(cfg.aria)}" style="height:${cfg.h}px"></div>`;
const cale = (p) => { let s = '', sus = true; for (const q of p) { if (!q) { sus = true; continue; } s += (sus ? 'M' : 'L') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); sus = false; } return s; };
const taiat = (a) => a.slice(-Math.min(a.length, PER[S.per] + 1));
function trepte(a, b) { const d = b - a, p = 10 ** Math.floor(Math.log10(d / 2)), q = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => d / x <= 3.2), o = []; for (let v = Math.ceil(a / q) * q; v <= b + 1e-9; v += q) o.push(v); return o; }

function deseneaza(el) {
  const c = G[el.dataset.g], W = el.clientWidth, H = c.h; if (!W || !c) return;
  if (c.scena) return scena(el, c, W, H);
  const n = c.n, jos = H - 22;
  const val = c.serii.flatMap((s) => s.v.filter((v) => v != null)); if (c.tine) val.push(...c.tine);
  let max = Math.max(...val), min = c.zero ? 0 : Math.min(...val); const varf = c.taie && max > c.taie ? c.taie : null; if (varf) max = varf;
  if (max === min) { max += Math.abs(max) * 0.05 || 1; min -= Math.abs(min) * 0.05; }
  if (!c.zero) { const p = (max - min) * 0.08; max += p; min -= p; }
  const sus = varf ? 24 : 6, Y = (v) => jos - ((Math.min(v, max) - min) / (max - min)) * (jos - sus);
  const tr0 = trepte(min, max).filter((v) => Y(v) > sus - 1 && Y(v) < jos - 6), L = W - Math.max(0, ...tr0.map((v) => c.fmt(v).length * 6.4 + 8)), X = (i) => (i / Math.max(1, n - 1)) * L; // la dreapta rămâne loc pentru scară
  const lin = tr0.map((v) => `<path d="M0 ${Y(v).toFixed(1)}H${L.toFixed(1)}" stroke="#F4F8F9" stroke-opacity=".12"/>`).join('');
  let s = tr0.map((v) => `<text x="${W}" y="${(Y(v) + 4.5).toFixed(1)}" text-anchor="end" font-size="12.5" fill="#A9C6D6">${c.fmt(v)}</text>`);
  const et0 = s.join(''); s = lin;
  for (const q of c.serii) {
    if (q.bare) {
      const l = L / n, g = l > 5 ? 2 : l > 2.4 ? 1 : 0, o = varf ? [...q.v.keys()].filter((i) => q.v[i] > varf) : [];
      const d = (f) => q.v.map((v, i) => (v == null || v <= 0 || !f(i) ? '' : `M${(i * l + g / 2).toFixed(1)} ${jos}V${Y(v).toFixed(1)}h${Math.max(0.6, l - g).toFixed(1)}V${jos}Z`)).join('');
      s += `<path d="${d((i) => !o.includes(i))}" fill="${q.c}" fill-opacity="${q.op ?? 1}"/>`;
      if (o.length) {
        s += `<path d="${d((i) => o.includes(i))}" fill="#F6D77C"/>`;
        const et = []; for (const i of [...o].sort((a, b) => q.v[b] - q.v[a])) { const x = Math.max(52, Math.min(L - 40, (i + 0.5) * l)); if (et.length < 2 && et.every((e) => Math.abs(e - x) > 116)) { et.push(x); s += `<text x="${x.toFixed(1)}" y="14" text-anchor="middle" font-size="13" fill="#F6D77C">${c.fmt(q.v[i])}, ${dz(c.zi(i))}</text>`; } }
      }
    } else {
      const p = q.v.map((v, i) => (v == null ? null : [X(i), Y(v)])), l = cale(q.sare ? p.filter(Boolean) : p), a = p.filter(Boolean);
      if (q.arie && a.length > 1) s += `<path d="${cale(a)}L${a.at(-1)[0].toFixed(1)} ${jos}L${a[0][0].toFixed(1)} ${jos}Z" fill="${q.c}" fill-opacity=".2"/>`;
      s += `<path d="${l}" fill="none" stroke="${q.c}" stroke-width="${q.g ?? 2.4}" stroke-linejoin="round" stroke-linecap="round"${q.p ? ' stroke-dasharray="2 5"' : ''}/>`;
    }
  }
  const an = c.zi(0) < c.zi(n - 1) - 200;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${s}${et0}<path d="M0 ${jos}H${L.toFixed(1)}" stroke="#A9C6D6" stroke-opacity=".6"/><text x="0" y="${H - 5}" font-size="13" fill="#A9C6D6">${dz(c.zi(0), an)}</text><text x="${L.toFixed(1)}" y="${H - 5}" text-anchor="end" font-size="13" fill="#A9C6D6">${dz(c.zi(n - 1))}</text><path class="fir" d="" stroke="#F4F8F9" stroke-opacity=".8"/></svg>`;
  urmareste(el, (x) => {
    const bare = c.serii[0].bare, i = Math.max(0, Math.min(n - 1, bare ? Math.floor((x / L) * n) : Math.round((x / L) * (n - 1)))), r = c.serii.filter((q) => q.nume && q.v[i] != null);
    if (!r.length) return null;
    return { x: bare ? ((i + 0.5) / n) * L : X(i), jos, t: r.map((q) => (r.length > 1 ? q.nume + ' ' : '') + c.fmt(q.v[i], true)).join(', '), z: c.saptamani ? `săptămâna până pe ${dz(c.zi(i), an)}` : dz(c.zi(i), an) };
  });
}
function urmareste(el, f) {
  const arata = (e) => {
    const b = el.getBoundingClientRect(), r = f(e.clientX - b.left); el.querySelector('.bula-info')?.remove(); if (!r) return;
    el.querySelector('.fir').setAttribute('d', `M${r.x.toFixed(1)} 0V${r.jos}`);
    const t = document.createElement('div'); t.className = 'bula-info'; t.innerHTML = `${r.t}<small>${r.z}</small>`; el.append(t);
    const l = t.offsetWidth / 2; t.style.left = Math.max(l + 4, Math.min(b.width - l - 4, r.x)) + 'px';
  };
  const ascunde = () => { el.querySelector('.bula-info')?.remove(); el.querySelector('.fir')?.setAttribute('d', ''); };
  el.onpointermove = arata; el.onpointerdown = (e) => { document.querySelectorAll('[data-g]').forEach((x) => x !== el && x.ascunde?.()); arata(e); };
  el.onpointerleave = (e) => e.pointerType === 'mouse' && ascunde(); el.onpointercancel = ascunde; el.ascunde = ascunde; // la atingere, balonul rămâne până atingi altceva
}

// graficul scorului: linia merge pe deasupra sau pe sub apă
function scena(el, c, W, H) {
  const v = c.v, n = v.length, pl = v.filter((x) => x != null), jp = H - 30, sus = Math.min(85, Math.max(66, Math.max(...pl) + 9)), jos = Math.max(0, Math.min(34, Math.min(...pl) - 9)), Y = (x) => ((sus - x) / (sus - jos)) * jp;
  const dr = W >= 900 ? 150 : 58, st = W >= 900 ? 64 : 0, X = (i) => st + (i / Math.max(1, n - 1)) * (W - dr - st), p = v.map((x, i) => (x == null ? null : [X(i), Y(x)])), u = p.findLast(Boolean), pr = p.find(Boolean), a = v.find((x) => x != null), z = pl.at(-1);
  const benzi = BENZI.map(([q, w, k]) => { const t = w === 100 ? 0 : Math.max(0, Y(w)), b = q <= jos ? H : Math.min(H, Y(q)); return b > t && w > jos ? `<rect x="0" y="${t.toFixed(1)}" width="${W}" height="${(b - t).toFixed(1)}" fill="var(--${k})"/>` : ''; }).join(''), an = n > 200;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${benzi}<path d="M0 ${Y(50).toFixed(1)}H${W}" stroke="#0A2233" stroke-width="3"/>
${[70, 60, 40, 30].filter((x) => x < sus - 4 && x > jos + 4 && Math.abs(Y(x) + 10 - u[1]) > 34).map((x) => `<text x="${W - 12}" y="${(Y(x) + 15).toFixed(1)}" text-anchor="end" font-size="13" font-weight="500" fill="${x <= 30 ? '#F4F8F9' : '#0A2233'}">${x}</text>`).join('')}
${Math.abs(Y(50) - 13 - u[1]) > 34 ? `<text x="${W - 12}" y="${(Y(50) - 8).toFixed(1)}" text-anchor="end" font-size="13" font-weight="600" fill="#0A2233">50</text>` : ''}
<path d="${cale(p)}" fill="none" stroke="#0A2233" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${Math.max(6, pr[0]).toFixed(1)}" cy="${pr[1].toFixed(1)}" r="5" fill="#F4F8F9" stroke="#0A2233" stroke-width="2"/><text x="${(Math.max(6, pr[0]) + 4).toFixed(1)}" y="${(pr[1] + (pr[1] < 40 || (pr[1] > Y(50) && pr[1] < Y(50) + 34) ? 26 : -13)).toFixed(1)}" font-family="Barlow Semi Condensed" font-weight="700" font-size="20" fill="${pr[1] - 16 > Y(30) ? '#F4F8F9' : '#0A2233'}">${Math.round(a)}</text>
<circle cx="${(u[0] + 22).toFixed(1)}" cy="${u[1].toFixed(1)}" r="23" fill="${z > 50 && z > a ? '#C21E73' : '#F4F8F9'}" stroke="#0A2233" stroke-width="2"/><text x="${(u[0] + 22).toFixed(1)}" y="${(u[1] + 7).toFixed(1)}" text-anchor="middle" font-family="Barlow Semi Condensed" font-weight="700" font-size="20" fill="${z > 50 && z > a ? '#F4F8F9' : '#0A2233'}">${Math.round(z)}</text>
<text x="${Math.max(12, st)}" y="${H - 10}" font-size="13" font-weight="500" fill="${jos < 30 ? '#F4F8F9' : '#0A2233'}">${dz(c.z0, an)}</text><text x="${(u[0]).toFixed(1)}" y="${H - 10}" text-anchor="end" font-size="13" font-weight="500" fill="${jos < 30 ? '#F4F8F9' : '#0A2233'}">${dz(c.z0 + n - 1)}</text><path class="fir" d="" stroke="#0A2233" stroke-width="1.5"/></svg>`;
  urmareste(el, (x) => { const i = Math.max(0, Math.min(n - 1, Math.round(((x - st) / (W - dr - st)) * (n - 1)))); return v[i] == null ? null : { x: X(i), jos: H, t: `Scor ${Math.round(v[i])}`, z: dz(c.z0 + i, an) }; });
}

// ---------------------------------------------------------------- pagina unei monede
const mv = (a, k) => a.map((_, i) => { const f = a.slice(Math.max(0, i - k + 1), i + 1).filter((x) => x != null); return f.length > k / 2 ? f.reduce((p, x) => p + x, 0) / f.length : null; });
function zileSauSaptamani(v, z0) { // peste un an de bare zilnice nu încape pe ecran: medie pe săptămână
  const a = taiat(v), d0 = z0 + v.length - a.length;
  if (S.per < 2) return { v: a, n: a.length, zi: (i) => d0 + i };
  const s = []; for (let j = a.length; j > 3; j -= 7) { const f = a.slice(Math.max(0, j - 7), j).filter((x) => x != null); s.unshift(f.length ? f.reduce((p, x) => p + x, 0) / f.length : null); }
  return { v: s, n: s.length, zi: (i) => z0 + v.length - 1 - 7 * (s.length - 1 - i), saptamani: true };
}
const cuantila = (a, q) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
const deCand = (m) => (m.tanara?.[S.per] ? `de la lansare, pe ${dz(m.tanara[S.per], true, true)}` : INPER[S.per]), mare1 = (t) => t[0].toUpperCase() + t.slice(1);
const cap2 = (r, sus, jos, la) => (Math.abs(r) < 5 ? la : r > 0 ? sus : jos);
const semn = (m, k) => m.semnale.find((s) => s.k === k && s.s != null);
const schimb = (v, n = PER[S.per]) => { const a = v.slice(-n - 1), x = a.find((q) => q != null), y = a.findLast((q) => q != null); return x > 0 && y != null ? (y / x - 1) * 100 : null; };

const ori = (x) => `${nf(1 + x / 100)}${de(Math.round(1 + x / 100))} ori`;
function titluPret(m) { const r = Math.round(relAcum(m) ?? 0); return r === 0 ? 'Prețul a mers ca Bitcoin' : r >= 300 ? `A crescut de ${ori(r)} față de Bitcoin` : r > 0 ? `A bătut Bitcoin cu ${nf(r)}%` : `A rămas în urma Bitcoin cu ${nf(-r)}%`; }
function sectiuni(m, d) {
  const o = [], z0 = d.z0, N = d.scor.length, bloc = (t, p, c, e = '') => o.push(`<section class="gr"><h2>${t}</h2><p>${p}</p>${c}${e}</section>`), linie = (v) => ({ n: taiat(v).length, zi: (i) => z0 + N - taiat(v).length + i });
  { // preț
    const a = taiat(d.pret), b = taiat(d.btc), i0 = a.findIndex((x) => x > 0), v = schimb(a), w = schimb(b.slice(i0));
    const misc = (x) => (x >= 300 ? `a crescut de ${ori(x)}` : `${x > 0 ? 'a câștigat' : 'a pierdut'} ${nf(Math.abs(x))}%`);
    bloc(`<span data-titlu="${m.t}">${titluPret(m)}</span>`, `Capitalizare ${mare(capAcum(m), '$')}, adică ${nf((capAcum(m) / btcCap()) * 100, capAcum(m) / btcCap() > 0.01 ? 1 : 2)}% din a lui Bitcoin. ${mare1(deCand(m))}, ${m.t} ${misc(v)}, iar Bitcoin ${misc(w)}.`,
      pune({ h: 190, aria: `Prețul ${m.t} și Bitcoin, pornind de la 100`, ...linie(d.pret), fmt: (x) => nf(x), serii: [{ v: b.map((x) => (x == null || i0 < 0 ? null : (x / b[i0]) * 100)), c: '#A9C6D6', g: 2, p: 1, sare: 1, nume: 'Bitcoin' }, { v: a.map((x) => (x == null ? null : (x / a[i0]) * 100)), c: '#F6D77C', sare: 1, nume: m.t }] }),
      `<div class="legenda"><span><i></i>${m.t}</span><span><i class="p"></i>Bitcoin</span><span class="sters">început = 100</span></div>`);
  }
  const st = semn(m, 'taxe');
  if (st) { const q = zileSauSaptamani(d.taxe, z0), p95 = cuantila(q.v, 0.93), mx = Math.max(...q.v.filter((x) => x != null)), taie = mx > 2.4 * p95 && p95 > 0 ? p95 * 1.35 : null;
    bloc(cap2(st.r, 'Strânge taxe mai mari decât de obicei', 'Strânge taxe mai mici decât de obicei', 'Taxele sunt cât de obicei'), `${SEMNAL.taxe.v(st)}.${m.t === 'VVV' ? ' La Venice se văd doar arderile de pe blockchain.' : ''}${taie ? ` Vârfurile sunt tăiate la ${mare(taie, '$')}.` : ''}`, pune({ h: 190, aria: 'Taxe pe zi, în dolari', ...q, zero: 1, taie, fmt: (x) => mare(x, '$'), serii: [{ bare: 1, v: q.v, c: '#8FD3E6', nume: 'Taxe' }] })); }
  const sa = semn(m, 'adrese');
  if (d.adrese) { const q = zileSauSaptamani(d.adrese, z0), t = tranz(m), ce = t ? 'tranzacții' : 'adrese active', tx = d.tranzactii && schimb(mv(d.tranzactii, 7));
    bloc(sa ? cap2(sa.r, `Mai multe ${ce} decât de obicei`, `Mai puține ${ce} decât de obicei`, t ? 'Tranzacții cât de obicei' : 'Adrese active cât de obicei') : 'Tranzacțiile din rețea', `${sa ? SEMNAL.adrese.v(sa) + '.' : 'Le număr din ziua în care a pornit tabloul, deci încă nu intră în scor.'}${tx != null ? ` Tranzacțiile ${Math.abs(tx) < 1 ? 'au stat pe loc' : tx > 0 ? `au crescut cu ${nf(tx)}%` : `au scăzut cu ${nf(-tx)}%`} ${INPER[S.per]}.` : ''}`,
      pune({ h: 180, aria: ce + ' pe zi', ...q, zero: 1, fmt: (x) => mare(x), serii: [{ bare: 1, v: q.v, c: '#8FD3E6', op: q.saptamani ? 1 : 0.42, nume: ce }, ...(q.saptamani ? [] : [{ v: taiat(mv(d.adrese, 7)), c: '#8FD3E6' }])] })); }
  const sd = semn(m, 'devs');
  if (d.devs) { const pas = [], om = d.felDevs === 'oameni'; let w = null; for (let i = d.devs.length - 1; i >= 0; i--) if (d.devs[i] != null && (w == null || w - i >= 7)) { pas.unshift([i, d.devs[i]]); w = i; } const k = pas.slice(-Math.max(13, Math.ceil(PER[S.per] / 7)));
    if (k.length > 3) bloc(!om ? 'Codul public de pe GitHub' : sd ? cap2(sd.r, om ? 'Mai mulți dezvoltatori decât de obicei' : 'Se scrie mai mult cod decât de obicei', om ? 'Mai puțini dezvoltatori decât de obicei' : 'Se scrie mai puțin cod decât de obicei', om ? 'Dezvoltatori cât de obicei' : 'Se scrie cod cât de obicei') : 'Dezvoltatori', om ? (sd ? SEMNAL.devs.v(sd, m) + '.' : '') : (() => { const x = Math.round(k.slice(-4).reduce((p, q) => p + q[1], 0)); return `${x === 1 ? 'O modificare' : `${x}${de(x)} modificări`} în ultimele 4 săptămâni. E prea puțin cod public ca să spună ceva despre proiect, așa că nu intră în scor.`; })(),
      pune({ h: 170, aria: om ? 'Dezvoltatori activi pe săptămână' : 'Modificări de cod pe săptămână', n: k.length, zi: (i) => z0 + k[i][0], saptamani: true, zero: 1, fmt: (x) => nf(x), serii: [{ bare: 1, v: k.map((x) => x[1]), c: sd && sd.r < 0 ? '#8FD3E6' : '#F6D77C', nume: 'Devs' }] })); }
  const sc = semn(m, 'capital');
  if (sc) { const sb = d.felCapital === 'stablecoin'; bloc(cap2(sc.r, sb ? 'Mai multe stablecoin-uri în rețea' : 'Mai mulți bani depuși', sb ? 'Mai puține stablecoin-uri în rețea' : 'Mai puțini bani depuși', sb ? 'Stablecoin-uri cât de obicei' : 'Bani depuși cât de obicei'), `${SEMNAL.capital.v(sc)}.`, pune({ h: 170, aria: sb ? 'Stablecoin-uri în rețea' : 'Bani depuși', ...linie(d.capital), zero: 1, fmt: (x) => mare(x, '$'), serii: [{ v: taiat(d.capital), c: sc.r < 0 ? '#8FD3E6' : '#F6D77C', arie: 1, sare: 1, nume: 'Bani' }] })); }
  const cont = d.sold || d.detinatori;
  if (cont) { const s = schimb(cont), v = cont.findLast((x) => x != null), hu = m.t === 'HYPE', ce = hu ? 'utilizatori' : 'adrese cu sold', k = taiat(cont).filter((x) => x != null).length;
    bloc(k < 3 || s == null ? (hu ? 'Câți utilizatori are' : 'Câte adrese au monede') : Math.abs(s) < 0.5 ? (hu ? 'Utilizatorii au stat pe loc' : 'Adresele cu sold au stat pe loc') : s > 0 ? `Tot ${hu ? 'mai mulți utilizatori' : 'mai multe adrese cu monede'}` : `Tot mai puține adrese cu monede`, `${mare(v)}${v < 9995 || v % 1 ? de(Math.round(v)) : ' de'} ${ce}${k < 3 ? '. Numărătoarea a pornit odată cu tabloul, graficul se umple zi de zi.' : `, cu ${nf(Math.abs(s), 1)}% mai ${hu ? (s >= 0 ? 'mulți' : 'puțini') : s >= 0 ? 'multe' : 'puține'} decât ${ACUM[S.per]}.`}`,
      k < 3 ? '' : pune({ h: 160, aria: ce, ...linie(cont), fmt: (x) => mare(x), serii: [{ v: taiat(cont), c: s >= 0 ? '#F6D77C' : '#8FD3E6', sare: 1, nume: ce }] })); }
  { const v = d.versiuni, plan = v.flatMap((x) => (x.plan || []).filter((p) => p.t > Date.now()).map((p) => ({ ...p, v: x }))).sort((a, b) => a.t - b.t)[0], azi = Math.floor(Date.now() / ZI);
    if (v.length) { const r = v.slice(0, 4).reverse(), u = v[0], zile = azi - u.z;
      bloc(plan ? `Urmează un upgrade pe ${dz(Math.floor(plan.t / ZI), false, true)}` : zile < 45 ? 'A lansat o versiune nouă' : 'Nicio versiune nouă de mult timp', plan ? `Data vine din notele versiunii ${esc(numeV(plan.v))}, pe GitHub.` : `Ultima, ${esc(numeV(u))}, a apărut ${zile <= 0 ? 'azi' : zile === 1 ? 'ieri' : `acum ${zile}${de(zile)} zile`}. Lista vine de pe GitHub.`,
        `<ol class="pasi">${r.map((x) => `<li><small>${dz(x.z, azi - x.z > 300, true)}</small><b><a href="${esc(x.url)}" rel="noopener">${esc(numeV(x))}</a></b></li>`).join('')}${plan ? `<li class="vine"><small>${dz(Math.floor(plan.t / ZI), true, true)}${plan.ora ? ', ora ' + ora(plan.t) : ''}</small><b>Upgrade${plan.nume ? ' ' + esc(plan.nume) : ''} pe rețeaua principală</b></li>` : ''}</ol>`); } }
  { const sl = (d.salturi || []).filter(([z]) => z > z0 + N - 200).at(-1), salt = sl ? ` Pe ${dz(sl[0], false, true)}, CoinGecko a schimbat oferta cu ${pct(sl[1])} într-o zi; pare o corecție, așa că nu o socotesc.` : '';
    const s = semn(m, 'oferta'), q = m.tot ? (m.circ / m.tot) * 100 : null, r = s?.r ?? 0;
    bloc(r > 5 ? 'Apar multe monede noi' : r > 0.5 ? 'Apar puține monede noi' : r < -0.5 ? 'Sunt tot mai puține monede' : 'Aproape deloc monede noi', `${s ? SEMNAL.oferta.v(s) : ''}, după ritmul din ultimele 6 luni.${salt} ${mare(m.circ)} ${m.t} sunt pe piață${q ? (q > 99.5 ? ', adică toate.' : `, din ${pc(mare(m.tot))}`) : '.'}`, q ? `<div class="plin"><div><i style="width:${q.toFixed(1)}%"></i></div><span class="nr" style="font-weight:600;font-size:20px">${nf(q)}%</span></div>` : ''); }
  if (d.oi) { const s = schimb(d.oi, Math.min(PER[S.per], 178)), v = d.oi.findLast((x) => x != null), f = S.date.fng, a = taiat(d.oi), i = a.findIndex((x) => x != null), k = a.slice(Math.max(0, i));
    bloc(s == null || Math.abs(s) < 5 ? 'Traderii stau pe loc' : s > 0 ? 'Mai multe contracte deschise' : 'Mai puține contracte deschise', `Pe OKX sunt deschise contracte de ${mare(v)} ${m.t}, ${s == null ? '' : `cu ${nf(Math.abs(s))}% mai ${s >= 0 ? 'mult' : 'puțin'} decât la începutul graficului. `}${f ? `Indicele Fear & Greed pentru toată piața e la ${f.v}.` : ''}`, pune({ h: 160, aria: 'Contracte deschise pe OKX', n: k.length, zi: (j) => z0 + N - k.length + j, zero: 1, fmt: (x) => mare(x), serii: [{ v: k, c: s >= 0 ? '#F6D77C' : '#8FD3E6', arie: 1, sare: 1, nume: 'Contracte' }] })); }
  return o.join('');
}

async function moneda(t) {
  const m = S.date.monede.find((x) => x.t === t); if (!m) { location.hash = ''; return; }
  if (!S.pag[t]) { try { S.pag[t] = await (await fetch(`m/${t}.json?${encodeURIComponent(S.date.la)}`)).json(); } catch { app.innerHTML = `<p class="incarca">Nu am putut încărca ${esc(m.n)}. Verifică internetul și încearcă din nou.</p>`; return; } if (location.hash.slice(1) !== t) return; }
  const d = S.pag[t], ds = dScor(m), s = Math.round(m.scor); G.length = 0; m.fc = d.felCapital; m.fd = d.felDevs;
  const act = m.semnale.filter((q) => q.s != null), lip = m.semnale.filter((q) => q.s == null), rand = (q) => { const x = SEMNAL[q.k], v = Math.round(q.s), p = q.d[S.per], pp = Math.round(p); return `<li><div class="cap">${tri(v >= 55 ? 1 : v <= 45 ? -1 : 0)}<span>${x.n(m)}</span><span class="nr">${v}</span></div><p>${x.v(q, m)}.${p == null ? '' : pp === 0 ? ` Scorul nu s-a schimbat din cauza asta ${INPER[S.per]}.` : ` ${mare1(INPER[S.per])}, a ${pp > 0 ? 'urcat' : 'coborât'} scorul cu ${puncte(pp)}.`}</p><div class="masura"><i style="background:var(--${v >= 50 ? 'sus' : 'jos'});${v >= 50 ? `left:50%;width:${v - 50}%` : `right:50%;width:${50 - v}%`}"></i></div></li>`; };
  const grupe = [['Ce îl ridică', act.filter((q) => q.s >= 55).sort((a, b) => b.s - a.s)], ['Ce îl trage în jos', act.filter((q) => q.s <= 45).sort((a, b) => a.s - b.s)], ['Ce merge ca de obicei', act.filter((q) => q.s > 45 && q.s < 55).sort((a, b) => b.s - a.s)]].filter(([, l]) => l.length), sir = taiat(d.scor);
  app.innerHTML = `<header class="cer lat"><div class="bara"><a class="inapoi" href="#"><svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 1.5L1.5 7.5L7.5 13.5"/></svg>Toate monedele</a>${semnViu()}</div>
<div class="capm"><div><h1 class="nume">${esc(m.n)}</h1><div class="pret"><span data-pret="${t}">${pretTxt(pretAcum(m))}</span><small><span data-btc="${t}">${btcTxt(pretAcum(m) / btcAcum())}</span> BTC, <span data-rel="${t}">${pct(relAcum(m) == null ? null : Math.round(relAcum(m)))}</span> față de Bitcoin ${deCand(m)}</small></div></div>
<div class="scormare"><div class="v" aria-label="Scor ${s} din 100">${m.scor == null ? '–' : s}</div><div><div class="x">${ds == null ? (S.per === 2 ? 'Nu are încă un an de istoric' : 'Încă fără istoric') : ds === 0 ? `La fel ca ${ACUM[S.per]}` : `<svg width="16" height="15" viewBox="0 0 12 11" aria-hidden="true"><path d="${ds > 0 ? 'M6 0L12 11H0Z' : 'M6 11L0 0H12Z'}" fill="currentColor"/></svg>${puncte(ds)} ${INPER[S.per]}`}</div><div class="c">Scor din 100. ${s > 55 ? 'Merge mai bine decât în ultimul an.' : s < 45 ? 'Merge mai slab decât în ultimul an.' : 'Merge cam ca în ultimul an.'}</div></div></div></div>${butoanePer()}</header>
${sir.some((x) => x != null) ? pune({ scena: 1, h: innerWidth >= 900 ? 420 : 330, v: sir, z0: d.z0 + d.scor.length - sir.length, aria: `Evoluția scorului ${m.t} ${INPER[S.per]}: de la ${Math.round(sir.find((x) => x != null))} la ${s}` }) : ''}
<div class="lat"><div class="grupuri">${grupe.map(([n, l]) => `<section class="grup"><h2>${n}</h2><ul class="semnale">${l.map(rand).join('')}</ul></section>`).join('')}</div>
${lip.length ? `<p class="nota">Scorul ${m.t} e făcut din ${act.length === 2 ? 'doar 2 semnale, deci ia-l cu rezervă' : act.length + ' semnale'}. Nu am încă date gratuite bune pentru ${lista(lip.map((q) => (q.k === 'adrese' && tranz(m) ? 'tranzacții' : LIPSA[q.k])))}.</p>` : ''}
<div class="grafice">${sectiuni(m, d)}</div></div>
<footer class="lat jos-pag"><p class="nota">Date până pe ${dz(d.z0 + d.scor.length - 1, true, true)}. Scorul arată cum merge proiectul, nu încotro merge prețul. Nu e un sfat de investiții.</p></footer>`;
  document.querySelectorAll('[data-g]').forEach(deseneaza);
}

// ---------------------------------------------------------------- mers
let locul = 0;
async function ruta() { const t = location.hash.slice(1); if (!S.date) return; document.title = t ? `${t}, Tablou cripto` : 'Tablou cripto'; if (t) { await moneda(t); scrollTo(0, 0); } else { acasa(); scrollTo(0, locul); } }
addEventListener('hashchange', (e) => ruta(e));
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a'); if (!b) return;
  if (b.tagName === 'A' && b.getAttribute('href')?.startsWith('#') && b.getAttribute('href').length > 1 && !location.hash.slice(1)) locul = scrollY;
  const D = b.dataset;
  if (D.per != null) { S.per = +D.per; tine.pune('per', S.per); const y = scrollY; if (location.hash.slice(1)) moneda(location.hash.slice(1)).then(() => scrollTo(0, y)); else { document.querySelectorAll('[data-per]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.per === S.per)); harta(); alege(S.sel, false); listaScoruri(); tabel(); note(); } }
  else if (D.m) alege(D.m);
  else if (D.grup) { S.grup = D.grup; tabel(); }
  else if (D.sort) { S.sort = D.sort; tabel(); }
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-g]')) document.querySelectorAll('[data-g]').forEach((x) => x.ascunde?.()); });
let latime = innerWidth, tr; addEventListener('resize', () => { if (innerWidth === latime) return; latime = innerWidth; clearTimeout(tr); tr = setTimeout(() => (location.hash.slice(1) ? document.querySelectorAll('[data-g]').forEach(deseneaza) : harta()), 120); });
document.fonts?.ready.then(() => { if (S.date && !location.hash.slice(1)) harta(); });

async function live() {
  if (document.hidden || !S.date) return;
  try {
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${['bitcoin', ...S.date.monede.map((m) => m.cg)].join(',')}&vs_currencies=usd&include_market_cap=true`); if (!r.ok) throw 0;
    S.viu = await r.json(); S.viuLa = Date.now();
    for (const m of S.date.monede) {
      const scrie = (k, v, c) => document.querySelectorAll(`[data-${k}="${m.t}"]`).forEach((e) => { e.textContent = v; if (c && e.tagName === 'TD') e.className = c; }), r2 = relAcum(m);
      scrie('pret', pretTxt(pretAcum(m))); scrie('cap', mare(capAcum(m), '$')); scrie('btc', btcTxt(pretAcum(m) / btcAcum())); scrie('titlu', titluPret(m)); scrie('rel', pct(r2 == null ? null : Math.round(r2)), cul(Math.round(r2 ?? 0)));
    }
  } catch { if (S.viuLa && Date.now() - S.viuLa > 600000) S.viu = null; }
  document.querySelectorAll('[data-viu]').forEach((e) => { e.outerHTML = semnViu(); });
}
async function incarca(prima) {
  try {
    const j = await (await fetch(`date.json?${Math.floor(Date.now() / 300000)}`)).json();
    if (!prima && j.la === S.date?.la) return;
    S.date = j; S.pag = {}; for (const m of j.monede) { m.fc = m.fc ?? j.fel?.[m.t]?.capital; m.fd = m.fd ?? j.fel?.[m.t]?.devs; }
    const y = scrollY; if (prima) await ruta(); else { if (location.hash.slice(1)) await moneda(location.hash.slice(1)); else acasa(); scrollTo(0, y); }
  } catch (e) { if (prima) app.innerHTML = '<p class="incarca">Nu am putut încărca datele. Verifică internetul și deschide din nou pagina.</p>'; console.error(e); }
}
await incarca(true); live();
setInterval(live, 60000); setInterval(() => !document.hidden && incarca(false), 600000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { live(); incarca(false); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
