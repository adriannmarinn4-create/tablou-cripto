// Încearcă sursele gratuite și scrie pe scurt ce răspund.
const T0 = Math.floor(Date.now() / 1000), ZI = 86400;
const somn = (ms) => new Promise((r) => setTimeout(r, ms));
async function cere(url, o = {}) {
  const t = Date.now(), c = new AbortController(), tm = setTimeout(() => c.abort(), o.timeout || 60000);
  try {
    const r = await fetch(url, { ...o, signal: c.signal, headers: { 'User-Agent': 'tablou-cripto/0.1', Accept: 'application/json', ...(o.headers || {}) } });
    const x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {}
    return { s: r.status, n: x.length, ms: Date.now() - t, j, x, h: r.headers };
  } catch (e) { return { s: 'ERR ' + (e.cause?.code || e.name), n: 0, ms: Date.now() - t, j: null, x: String(e.message) }; } finally { clearTimeout(tm); }
}
const kb = (n) => (n / 1024).toFixed(0) + 'KB';
const scurt = (v, n = 150) => JSON.stringify(v)?.slice(0, n);
async function p(nume, url, f, o) {
  const r = await cere(url, o); let d = '';
  try { d = r.j != null ? f(r.j, r) : r.x.slice(0, 120).replace(/\s+/g, ' '); } catch (e) { d = 'altă formă: ' + scurt(r.j); }
  console.log(`${nume} | ${r.s} ${kb(r.n)} ${r.ms}ms | ${d}`); return r;
}
const sarcini = {
  async coingecko() {
    const ids = 'bitcoin,uniswap,aave,ethereum,tron,zcash,hyperliquid,sky,chainlink,derive,geodnet,lighter,venice-token,pancakeswap-token,sui,near';
    await p('CG markets', `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&price_change_percentage=30d,1y`, (j) => j.length + ' monede ' + j.map((c) => c.symbol).join(','));
    for (const id of ['lighter', 'uniswap', 'hyperliquid', 'sky', 'derive']) {
      await p('CG istoric ' + id, `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=365&interval=daily`, (j) => `${j.prices.length} zile, prima ${new Date(j.prices[0][0]).toISOString().slice(0, 10)}, oferta prima/ultima ${(j.market_caps[0][1] / j.prices[0][1]).toFixed(0)}/${(j.market_caps.at(-1)[1] / j.prices.at(-1)[1]).toFixed(0)}`);
      await somn(1500);
    }
  },
  async preturi() {
    const l = ['bitcoin', 'uniswap', 'aave', 'ethereum', 'tron', 'zcash', 'hyperliquid', 'sky', 'chainlink', 'derive', 'geodnet', 'lighter', 'venice-token', 'pancakeswap-token', 'sui', 'near'].map((x) => 'coingecko:' + x);
    const st = (n) => Math.floor(T0 / ZI) * ZI - n * ZI;
    await p('Llama prețuri 16x400', `https://coins.llama.fi/chart/${l.join(',')}?start=${st(400)}&span=400&period=1d`, (j) => Object.entries(j.coins).map(([k, v]) => k.slice(10, 16) + ':' + v.prices.length).join(' '));
    await p('Llama prețuri 1x500', `https://coins.llama.fi/chart/${l[0]}?start=${st(500)}&span=500&period=1d`, (j) => Object.entries(j.coins).map(([k, v]) => k.slice(10, 16) + ':' + v.prices.length + ' ultima ' + new Date(v.prices.at(-1).timestamp * 1000).toISOString()).join(' '));
  },
  async stablecoins() {
    const c = await p('Stablecoin lanțuri', 'https://stablecoins.llama.fi/stablecoinchains', (j) => j.filter((x) => /hyperliquid|near|^sui|tron|^ethereum$/i.test(x.name)).map((x) => x.name + '=' + (x.totalCirculatingUSD?.peggedUSD / 1e6).toFixed(0) + 'M').join(', '));
    for (const n of ['Ethereum', 'Tron', 'Sui', 'Near', 'Hyperliquid L1']) await p('Stablecoin ' + n, 'https://stablecoins.llama.fi/stablecoincharts/' + encodeURIComponent(n), (j) => `${j.length} zile, ultima ${new Date(j.at(-1).date * 1000).toISOString().slice(0, 10)} ${(j.at(-1).totalCirculatingUSD.peggedUSD / 1e6).toFixed(0)}M`);
  },
  async tvl() {
    for (const s of ['uniswap', 'aave', 'sky', 'lighter', 'pancakeswap', 'derive', 'hyperliquid', 'chainlink', 'geodnet', 'venice']) await p('TVL ' + s, 'https://api.llama.fi/protocol/' + s, (j) => `${j.name}; tvl ${j.tvl?.length} zile, ultima ${j.tvl?.length ? new Date(j.tvl.at(-1).date * 1000).toISOString().slice(0, 13) + ' ' + (j.tvl.at(-1).totalLiquidityUSD / 1e6).toFixed(0) + 'M' : '-'}`, { timeout: 120000 });
    await p('Oracole', 'https://api.llama.fi/oracles', (j) => Object.keys(j) + ' ' + scurt(Object.entries(j.chart || {}).at(-1)?.[1]?.Chainlink));
  },
  async utilizatori() {
    for (const u of ['https://api.llama.fi/activeUsers', 'https://api.llama.fi/userData/activeUsers/chain$sui', 'https://api.llama.fi/userData/activeUsers/chain$near', 'https://api.llama.fi/userData/activeUsers/2269', 'https://d2v1fiwobg9w6.cloudfront.net/daily_unique_users', 'https://d2v1fiwobg9w6.cloudfront.net/cumulative_new_users', 'https://stats-data.hyperliquid.xyz/Mainnet/daily_unique_users', 'https://api.growthepie.com/v1/master.json', 'https://api.growthepie.com/v1/fundamentals.json', 'https://api.nearblocks.io/v3/stats', 'https://api.nearblocks.io/v3/charts', 'https://api.nearblocks.io/v3/stats/daily'])
      await p('Utiliz. ' + u.slice(8, 80), u, (j) => Array.isArray(j) ? `${j.length} rânduri; prima ${scurt(j[0], 90)} ultima ${scurt(j.at(-1), 90)}` : `chei ${Object.keys(j).slice(0, 12)}; ${j.chart_data ? j.chart_data.length + ' ' + scurt(j.chart_data.at(-1), 100) : ''} ${j.chains ? Object.keys(j.chains).join(',') : ''}`);
    const rpc = (m, prm = []) => ({ method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: m, params: prm }), headers: { 'Content-Type': 'application/json' } });
    for (const m of ['suix_getLatestAddressMetrics', 'suix_getAllEpochAddressMetrics', 'suix_getNetworkMetrics']) await p('SUI ' + m, 'https://fullnode.mainnet.sui.io:443', (j) => scurt(j, 260), rpc(m));
    await p('ZEC blockchair', 'https://api.blockchair.com/zcash/stats', (j) => scurt(j.data, 200));
  },
  async santiment() {
    const de = new Date(Date.now() - 500 * ZI * 1000).toISOString().slice(0, 10) + 'T00:00:00Z', la = new Date().toISOString().slice(0, 10) + 'T00:00:00Z';
    const q = (m, sl, i, agg) => `{${sl.map((s, k) => `a${k}:getMetric(metric:"${m}"){timeseriesDataJson(slug:"${s}",from:"${de}",to:"${la}",interval:"${i}"${agg ? ',aggregation:' + agg : ''})}`).join(' ')}}`;
    const u = (x) => 'https://api.santiment.net/graphql?query=' + encodeURIComponent(x);
    const arata = (j, r) => (j.errors ? 'erori: ' + scurt(j.errors, 300) : '') + Object.entries(j.data || {}).map(([k, v]) => { const t = v?.timeseriesDataJson || []; return `${k}:${t.length}${t.length ? ' ' + String(t.at(-1).datetime ?? t.at(-1).d).slice(0, 10) + '=' + (t.at(-1).value ?? t.at(-1).v) : ''}`; }).join(' ') + ' | rămase ' + (r.h?.get('x-ratelimit-remaining-month') || r.h?.get('x-ratelimit-remaining') || '?');
    await p('SAN contributori', u(q('dev_activity_contributors_count', ['uniswap', 'aave', 'ethereum', 'tron', 'zcash', 'chainlink', 'sui', 'near-protocol', 'sky'], '7d')), arata);
    await p('SAN adrese', u(q('daily_active_addresses', ['sky', 'lighter', 'uniswap', 'aave'], '1d')), arata);
    await p('SAN altele', u(q('dev_activity_contributors_count', ['hyperliquid', 'lighter', 'derive', 'pancakeswap', 'venice-token'], '7d')), arata);
  },
  async coinmetrics() {
    const de = new Date(Date.now() - 500 * ZI * 1000).toISOString().slice(0, 10);
    await p('CM', `https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=eth,trx,zec,uni,aave,link&metrics=AdrActCnt,AdrBalCnt,TxCnt,SplyCur,FeeTotNtv&frequency=1d&start_time=${de}&page_size=10000&ignore_unsupported_errors=true&ignore_forbidden_errors=true`, (j) => { const o = {}; for (const r of j.data) (o[r.asset] ??= []).push(r); return Object.entries(o).map(([k, v]) => `${k}:${v.length} ${v.at(-1).time.slice(0, 10)} ${Object.keys(v.at(-1)).slice(2)}`).join(' | '); });
  },
  async github() {
    const h = { headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN } };
    for (const o of ['derivexyz', 'lyra-finance', 'pancakeswap', 'elliottech', 'lighter-xyz', 'veniceai', 'geodnet', 'hyperliquid-dex', 'aave-dao', 'aave', 'Uniswap', 'sky-ecosystem', 'smartcontractkit'])
      await p('GH ' + o, `https://api.github.com/orgs/${o}/repos?per_page=100&sort=pushed`, (j) => { const a = j.filter((r) => !r.fork && Date.now() - Date.parse(r.pushed_at) < 365 * ZI * 1000), l = j.filter((r) => !r.fork && Date.now() - Date.parse(r.pushed_at) < 30 * ZI * 1000); return `${j.length} repo-uri, ${a.length} active într-un an, ${l.length} în 30 zile: ${a.slice(0, 6).map((r) => r.name).join(', ')}`; }, h);
    await p('GH participation', 'https://api.github.com/repos/elliottech/lighter-python/stats/participation', (j) => scurt(j, 200), h);
    for (const r of ['ethereum/go-ethereum', 'tronprotocol/java-tron', 'ZcashFoundation/zebra', 'zcash/zcash', 'MystenLabs/sui', 'near/nearcore', 'Uniswap/v4-core', 'aave-dao/aave-v3-origin', 'aave/aave-v4', 'smartcontractkit/chainlink', 'pancakeswap/pancake-frontend', 'derivexyz/v2-core', 'hyperliquid-dex/node', 'elliottech/lighter-python', 'sky-ecosystem/dss-allocator'])
      await p('GH versiuni ' + r, `https://api.github.com/repos/${r}/releases?per_page=5`, (j) => j.map((x) => `${x.tag_name} ${x.published_at?.slice(0, 10)}`).join(', '), h);
  },
  async okx() {
    for (const c of ['ETH', 'UNI', 'AAVE', 'LINK', 'TRX', 'NEAR', 'ZEC', 'HYPE', 'SUI', 'SKY', 'LIT', 'VVV', 'CAKE', 'DRV', 'GEOD']) { await p('OKX ' + c, `https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=${c}&period=1D`, (j) => `${j.code} ${j.msg} ${j.data?.length} zile, ultima ${j.data?.[0] ? new Date(+j.data[0][0]).toISOString().slice(0, 13) + ' ' + (j.data[0][1] / 1e6).toFixed(1) + 'M' : '-'}`); await somn(450); }
  },
  async altele() {
    await p('Fear & Greed', 'https://api.alternative.me/fng/?limit=400', (j) => `${j.data.length} zile, azi ${j.data[0].value}`);
    for (const [t, u] of [['SKY', 'eth.blockscout.com/api/v2/tokens/0x56072c95faa701256059aa122697b133aded9279'], ['LIT', 'eth.blockscout.com/api/v2/tokens/0x232ce3bd40fcd6f80f3d55a522d03f25df784ee2'], ['DRV', 'eth.blockscout.com/api/v2/tokens/0xb1d1eae60eea9525032a6dcb4c1ce336a1de71be'], ['GEOD', 'polygon.blockscout.com/api/v2/tokens/0xac0f66379a6d7801d7726d5a943356a172549adb'], ['VVV', 'base.blockscout.com/api/v2/tokens/0xacfe6019ed1a7dc6f7b508c02d1b04ec88cc21bf']]) await p('Deținători ' + t, 'https://' + u, (j) => `${j.symbol} ${j.holders_count ?? j.holders}`);
    for (const s of ['geodnet', 'lighter', 'chainlink']) await p('Taxe ' + s, `https://api.llama.fi/summary/fees/${s}?excludeTotalDataChartBreakdown=true`, (j) => `${j.totalDataChart.length} zile din ${new Date(j.totalDataChart[0][0] * 1000).toISOString().slice(0, 10)}, ultimele ${scurt(j.totalDataChart.slice(-9).map((x) => x[1]), 150)}`);
  },
};
for (const [n, f] of Object.entries(sarcini)) { console.log('\n### ' + n); try { await f(); } catch (e) { console.log('oprit: ' + e.message); } }
