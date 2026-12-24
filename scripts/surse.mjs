// Citește sursele gratuite. Fiecare sursă pornește de la ce era salvat și adaugă ce e nou;
// dacă nu răspunde, rămân datele vechi și se notează de când.
import { MONEDE } from './monede.mjs';
import { ZI, ziua, iso, dinHarta, uneste, taie, rot, mediana } from './serii.mjs';

const ISTORIC = 800; // zile păstrate
const somn = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = `tablou-cripto/1.0 (+https://github.com/${process.env.GITHUB_REPOSITORY || 'tablou-cripto'})`;
const GH = process.env.GH_TOKEN ? { Authorization: `Bearer ${process.env.GH_TOKEN}` } : {};

async function cere(url, { incercari = 3, pauza = 3000, timeout = 90000, post, antet = {} } = {}) {
  let ultima;
  for (let i = 0; i < incercari; i++) {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), timeout);
    try {
      const r = await fetch(url, {
        method: post ? 'POST' : 'GET', body: post ? JSON.stringify(post) : undefined, signal: c.signal,
        headers: { 'User-Agent': UA, Accept: 'application/json', ...(post ? { 'Content-Type': 'application/json' } : {}), ...antet },
      });
      if (r.status === 202) throw Object.assign(new Error('HTTP 202'), { reia: true });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { reia: r.status === 429 || r.status >= 500 });
      return JSON.parse(await r.text());
    } catch (e) {
      ultima = e.name === 'AbortError' ? new Error('timp depășit') : e;
      if (e.reia === false) break;
      if (i < incercari - 1) await somn(pauza * (i + 1));
    } finally { clearTimeout(tm); }
  }
  throw new Error(`${new URL(url).host}: ${ultima.message}`);
}

export async function colecteaza(b, { acum = Date.now(), log = console.log, tot = false } = {}) {
  const AZI = ziua(acum), IERI = AZI - 1, DE = AZI - ISTORIC;
  for (const k of ['surse', 'piata', 'pret', 'oferta', 'ofertaPlina', 'taxe', 'capital', 'adrese', 'tranzactii', 'cuSold', 'detinatori', 'devs', 'oi', 'versiuni', 'cumulat']) b[k] ??= {};
  const pune = (ce, t, h) => { const s = h instanceof Map ? dinHarta(h) : h; if (s) b[ce][t] = taie(uneste(b[ce][t], { z0: s.z0, v: s.v.map((x) => rot(x, 6)) }), DE); };

  // O sursă se citește doar dacă datele ei au trecut de `ore`. Întoarce câte monede au mers.
  async function sursa(nume, ore, f) {
    const s = (b.surse[nume] ??= {});
    if (!tot && s.la && !s.err && acum - Date.parse(s.la) < ore * 3600e3) return;
    const erori = [];
    try { await f((e) => erori.push(e)); } catch (e) { erori.push(e.message); }
    if (erori.length) { s.err = erori.slice(0, 4).join(' | '); s.errDe ??= new Date(acum).toISOString(); } else { delete s.err; delete s.errDe; }
    if (!erori.length || erori.length < MONEDE.length / 2) s.la = new Date(acum).toISOString();
    log(`${nume}: ${erori.length ? 'probleme la ' + erori.length + ' — ' + s.err : 'în regulă'}`);
  }
  const fiecare = async (lista, f, raporteaza, pauza = 0) => {
    for (const m of lista) { try { await f(m); } catch (e) { raporteaza(`${m.t}: ${e.message}`); } if (pauza) await somn(pauza); }
  };

  // ------------------------------------------------------------ preț, capitalizare, ofertă
  await sursa('CoinGecko', 0, async () => {
    const ids = ['bitcoin', ...MONEDE.map((m) => m.cg)].join(',');
    const j = await cere(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&price_change_percentage=24h,7d,30d,1y`, { incercari: 5, pauza: 15000 });
    for (const m of [{ t: 'BTC', cg: 'bitcoin' }, ...MONEDE]) {
      const c = j.find((x) => x.id === m.cg);
      if (!c) continue;
      b.piata[m.t] = { p: c.current_price, cap: c.market_cap, circ: c.circulating_supply, tot: c.total_supply, max: c.max_supply, vol: c.total_volume, d24: rot(c.price_change_percentage_24h, 4), varf: c.ath, la: c.last_updated };
      if (m.t !== 'BTC' && c.circulating_supply > 0) pune('oferta', m.t, new Map([[AZI, c.circulating_supply]]));
    }
  });
  await sursa('CoinGecko, istoricul ofertei', 20, async (e) => { // un an înapoi, o singură dată pentru fiecare monedă
    for (const m of MONEDE.filter((x) => !b.ofertaPlina[x.t])) {
      try {
        const j = await cere(`https://api.coingecko.com/api/v3/coins/${m.cg}/market_chart?vs_currency=usd&days=365&interval=daily`, { incercari: 4, pauza: 30000 });
        const h = new Map();
        j.market_caps.forEach(([t, cap], i) => { const p = j.prices[i]?.[1]; if (cap > 0 && p > 0) h.set(ziua(t), cap / p); });
        b.oferta[m.t] = uneste(dinHarta(h), b.oferta[m.t]);
        b.ofertaPlina[m.t] = iso(AZI);
      } catch (x) { e(`${m.t}: ${x.message}`); }
      await somn(13000);
    }
  });
  await sursa('DefiLlama, prețuri', 5, (e) => fiecare([{ t: 'BTC', cg: 'bitcoin' }, ...MONEDE], async (m) => {
    const j = await cere(`https://coins.llama.fi/chart/coingecko:${m.cg}?start=${(AZI - 499) * 86400}&span=500&period=1d`);
    const h = new Map(); // prețul de la miezul nopții (UTC) încheie ziua dinainte
    for (const x of j.coins[`coingecko:${m.cg}`]?.prices || []) h.set(Math.round(x.timestamp / 86400) - 1, x.price);
    if (!h.size) throw new Error('fără prețuri');
    pune('pret', m.t, h);
  }, e));

  // ------------------------------------------------------------ taxe și bani în rețea
  await sursa('DefiLlama, taxe', 5, (e) => fiecare(MONEDE, async (m) => {
    const j = await cere(`https://api.llama.fi/summary/fees/${m.taxe}?excludeTotalDataChartBreakdown=true`);
    const a = (j.totalDataChart || []).filter(([t]) => ziua(t * 1000) < AZI && ziua(t * 1000) >= DE);
    const obisnuit = mediana(a.slice(-40).map((x) => x[1]));
    for (let k = 0; k < 5 && a.length && a.at(-1)[1] <= 0 && obisnuit > 0; k++) a.pop(); // zile încă neraportate
    if (!a.length) throw new Error('fără taxe');
    b.taxe[m.t] = null; pune('taxe', m.t, new Map(a.map(([t, v]) => [ziua(t * 1000), v])));
  }, e));
  await sursa('DefiLlama, stablecoin-uri', 5, (e) => fiecare(MONEDE.filter((m) => m.lant), async (m) => {
    const j = await cere(`https://stablecoins.llama.fi/stablecoincharts/${encodeURIComponent(m.lant)}`);
    pune('capital', m.t, new Map(j.map((x) => [ziua(x.date * 1000), Object.values(x.totalCirculatingUSD || {}).reduce((p, y) => p + (y || 0), 0)]).filter(([z, v]) => z >= DE && v > 0)));
  }, e));
  await sursa('DefiLlama, bani depuși', 11, (e) => fiecare(MONEDE.filter((m) => m.tvl), async (m) => {
    const j = await cere(`https://api.llama.fi/protocol/${m.tvl}`, { timeout: 180000 });
    pune('capital', m.t, new Map((j.tvl || []).map((x) => [ziua(x.date * 1000), x.totalLiquidityUSD]).filter(([z, v]) => z >= DE && v > 0)));
  }, e));

  // ------------------------------------------------------------ activitate pe blockchain
  await sursa('Coin Metrics', 5, async () => {
    const l = MONEDE.filter((m) => m.cm);
    const j = await cere(`https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${l.map((m) => m.cm).join(',')}&metrics=AdrActCnt,AdrBalCnt,TxCnt&frequency=1d&start_time=${iso(DE)}&page_size=10000&ignore_unsupported_errors=true&ignore_forbidden_errors=true`);
    for (const m of l) {
      const r = j.data.filter((x) => x.asset === m.cm);
      for (const [ce, camp] of [['adrese', 'AdrActCnt'], ['tranzactii', 'TxCnt'], ['cuSold', 'AdrBalCnt']]) pune(ce, m.t, new Map(r.filter((x) => x[camp] != null).map((x) => [ziua(Date.parse(x.time)), +x[camp]])));
    }
  });
  await sursa('Santiment', 20, async (e) => {
    const de = iso(AZI - 725) + 'T00:00:00Z', la = iso(AZI) + 'T00:00:00Z';
    const q = (l, camp, metrica, pas) => cere('https://api.santiment.net/graphql?query=' + encodeURIComponent(`{${l.map((m) => `${m.t}:getMetric(metric:"${metrica}"){timeseriesDataJson(slug:"${m[camp]}",from:"${de}",to:"${la}",interval:"${pas}")}`).join(' ')}}`));
    const citeste = (j, t) => (j.data?.[t]?.timeseriesDataJson || []).map((x) => [ziua(Date.parse(x.datetime ?? x.d)), x.value ?? x.v]);
    const ld = MONEDE.filter((m) => m.san), jd = await q(ld, 'san', 'dev_activity_contributors_count', '7d');
    for (const m of ld) { // o săptămână se notează în ultima ei zi
      const h = new Map(citeste(jd, m.t).filter(([z]) => z + 7 <= AZI).map(([z, v]) => [z + 6, v]));
      if (h.size) pune('devs', m.t, h); else e(`${m.t}: fără dezvoltatori`);
    }
    const la2 = MONEDE.filter((m) => m.sanAdr), ja = await q(la2, 'sanAdr', 'daily_active_addresses', '1d');
    for (const m of la2) { const h = new Map(citeste(ja, m.t).filter(([z]) => z < AZI)); if (h.size) pune('adrese', m.t, h); else e(`${m.t}: fără adrese`); }
  });
  await sursa('Sui GraphQL', 5, async () => {
    const h = new Map(), are = b.adrese.SUI ? IERI - 5 : DE; let inainte = null;
    for (let p = 0; p < 20; p++) {
      const j = await cere('https://graphql.mainnet.sui.io/graphql', { post: { query: `{ epochs(last: 50${inainte ? `, before: "${inainte}"` : ''}) { pageInfo { hasPreviousPage startCursor } nodes { startTimestamp endTimestamp totalTransactions } } }` } });
      const e = j.data?.epochs; if (!e) throw new Error(JSON.stringify(j.errors || j).slice(0, 160));
      for (const n of e.nodes) if (n.endTimestamp && n.totalTransactions) h.set(ziua(Date.parse(n.startTimestamp) + 43200000), n.totalTransactions); // o epocă ține cam o zi
      if (!e.pageInfo.hasPreviousPage || Math.min(...h.keys()) <= are) break;
      inainte = e.pageInfo.startCursor;
    }
    pune('adrese', 'SUI', h);
  });
  // Contoare care merg doar înainte: se salvează totalul, iar diferența dintre zile dă activitatea.
  await sursa('NearBlocks', 2, async () => {
    const n = +(await cere('https://api.nearblocks.io/v3/stats')).data.total_txns;
    if (!(n > 0)) throw new Error('fără total');
    (b.cumulat.NEAR ??= []).push([acum, n]);
  });
  await sursa('Hyperliquid', 2, async () => {
    const j = await cere('https://api.hyperliquid.xyz/info', { post: { type: 'globalStats' } });
    if (!(j.nUsers > 0)) throw new Error('fără utilizatori');
    pune('detinatori', 'HYPE', new Map([[AZI, j.nUsers]]));
  });
  await sursa('Ethplorer', 20, (e) => fiecare(MONEDE.filter((m) => m.erc), async (m) => {
    const n = (await cere(`https://api.ethplorer.io/getTokenInfo/${m.erc}?apiKey=freekey`)).holdersCount;
    if (!(n > 0)) throw new Error('fără deținători');
    pune('detinatori', m.t, new Map([[AZI, n]]));
  }, e, 1200));

  // ------------------------------------------------------------ dezvoltatori și versiuni, din GitHub
  await sursa('GitHub, comituri', 20, (e) => fiecare(MONEDE.filter((m) => m.org), async (m) => {
    const r = (await cere(`https://api.github.com/orgs/${m.org}/repos?per_page=100&sort=pushed`, { antet: GH })).filter((x) => !x.fork && acum - Date.parse(x.pushed_at) < 372 * ZI);
    const s = Array(52).fill(0);
    let rest = r.map((x) => x.full_name);
    for (let p = 0; p < 5 && rest.length; p++) { // GitHub calculează statistica la prima cerere și o dă la următoarea
      if (p) await somn(6000);
      const iar = [];
      for (const n of rest) {
        try { (await cere(`https://api.github.com/repos/${n}/stats/participation`, { antet: GH, incercari: 1 })).all?.forEach((c, i) => { s[i] += c; }); } catch (x) { if (/202/.test(x.message)) iar.push(n); }
      }
      rest = iar;
    }
    if (rest.length) e(`${m.t}: fără statistici la ${rest.length} repo-uri`);
    pune('devs', m.t, new Map(s.map((c, i) => [IERI - 7 * (51 - i), c])));
    m.gasite = r.map((x) => x.full_name);
  }, e));
  await sursa('GitHub, versiuni', 5, (e) => fiecare(MONEDE.filter((m) => m.repo || m.gasite), async (m) => {
    const out = [];
    for (const r of m.repo || m.gasite.slice(0, 12)) {
      for (const x of await cere(`https://api.github.com/repos/${r}/releases?per_page=${m.repo ? 20 : 5}`, { antet: GH }).catch(() => [])) {
        if (x.draft || x.prerelease || (m.filtru && !new RegExp(m.filtru).test(x.tag_name))) continue;
        out.push({ tag: x.tag_name, nume: x.name || x.tag_name, z: ziua(Date.parse(x.published_at)), url: x.html_url, repo: r, plan: planuri(x.body || '', acum) });
      }
    }
    b.versiuni[m.t] = out.sort((x, y) => y.z - x.z).slice(0, 8);
  }, e));

  // ------------------------------------------------------------ sentiment
  await sursa('OKX', 5, (e) => fiecare(MONEDE.filter((m) => m.okx), async (m) => {
    const j = await cere(`https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=${m.okx}&period=1D`);
    if (!j.data?.length) throw new Error(j.msg || 'fără date');
    pune('oi', m.t, new Map(j.data.map((x) => [ziua(+x[0]), +x[1]])));
  }, e, 450));
  await sursa('Fear & Greed', 5, async () => {
    const h = new Map((await cere('https://api.alternative.me/fng/?limit=400')).data.map((x) => [ziua(x.timestamp * 1000), +x.value]));
    b.fng = taie(uneste(b.fng, dinHarta(h)), DE);
  });

  // NEAR: tranzacțiile pe zi din contorul salvat la fiecare rulare
  const c = (b.cumulat.NEAR || []).filter(([t]) => t > acum - 420 * ZI);
  if (c.length > 1) {
    const la = (t) => { const i = c.findIndex(([x]) => x >= t); return i < 1 ? null : c[i - 1][1] + ((c[i][1] - c[i - 1][1]) * (t - c[i - 1][0])) / (c[i][0] - c[i - 1][0]); };
    const h = new Map();
    for (let z = ziua(c[0][0]) + 1; z <= IERI; z++) { const x = la(z * ZI), y = la((z + 1) * ZI); if (x != null && y != null) h.set(z, y - x); }
    if (h.size) pune('adrese', 'NEAR', h);
    b.cumulat.NEAR = c.filter((x, i) => i === c.length - 1 || ziua(x[0]) !== ziua(c[i + 1][0]) || acum - x[0] < 3 * ZI); // un punct pe zi
  }
  b.la = new Date(acum).toISOString();
  return b;
}

// Caută în notele unei versiuni data la care pornește un upgrade pe rețeaua principală.
const LUNI = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12, jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
export function planuri(text, acum) {
  const L = Object.keys(LUNI).join('|'), gasite = [];
  const re = new RegExp(`\\b(?:(${L})\\.? (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d\\d)|(\\d{1,2})(?:st|nd|rd|th)? (${L})\\.?,? (20\\d\\d)|(20\\d\\d)-(\\d\\d)-(\\d\\d))(?:[T, ]*(?:at )?(\\d{1,2}):(\\d\\d)(?::\\d\\d)? ?(am|pm)?)?`, 'gi');
  for (const rand of text.split(/\n+/)) {
    if (!/mainnet|main net/i.test(rand)) continue;
    for (const f of rand.split(/(?<=[.!?])\s+(?=[A-Z])/)) { // data și cuvântul care spune că pornește trebuie să fie în aceeași propoziție
      if (!/\bfork|network upgrade|activat|go(?:es)? live/i.test(f) || /testnet|hoodi|sepolia|holesky|end.of.support|deprecat/i.test(f)) continue;
      for (const x of f.matchAll(re)) {
        const [an, l, z] = x[3] ? [+x[3], LUNI[x[1].toLowerCase()], +x[2]] : x[6] ? [+x[6], LUNI[x[5].toLowerCase()], +x[4]] : [+x[7], +x[8], +x[9]];
        const h = x[10] ? (+x[10] % 12 === +x[10] || !x[12] ? +x[10] : 0) + (/pm/i.test(x[12] || '') && +x[10] < 12 ? 12 : 0) : 0;
        const t = Date.UTC(an, l - 1, z, h, +(x[11] || 0));
        if (t > acum && t < acum + 400 * ZI) gasite.push({ t, ora: Boolean(x[10]), nume: /\b([A-Z][A-Za-z0-9.-]+) (?:hard ?|network )?(?:fork|upgrade)\b/.exec(rand)?.[1] || null });
      }
    }
  }
  return gasite.slice(0, 3);
}
