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
const post = (b) => ({ method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'application/json' } });
const sarcini = {
  async sui() {
    for (const u of ['https://graphql.mainnet.sui.io/graphql', 'https://sui-mainnet.mystenlabs.com/graphql'])
      await p('SUI epoci ' + u.slice(8, 40), u, (j) => scurt(j, 700), post({ query: '{ epochs(last: 3) { nodes { epochId startTimestamp endTimestamp totalTransactions totalGasFees } } }' }));
    await p('SUI campuri', 'https://graphql.mainnet.sui.io/graphql', (j) => j.data?.__type?.fields?.map((f) => f.name).join(','), post({ query: '{ __type(name:"Epoch") { fields { name } } }' }));
    await p('SUI interogari', 'https://graphql.mainnet.sui.io/graphql', (j) => j.data?.__type?.fields?.map((f) => f.name).join(','), post({ query: '{ __type(name:"Query") { fields { name } } }' }));
  },
  async near() {
    await p('NEAR stats', 'https://api.nearblocks.io/v3/stats', (j) => scurt(j, 900));
    for (const u of ['openapi.json', 'api-docs', 'api-docs/openapi.json', 'api-docs/migration', 'v3/openapi.json', 'v3/stats/charts', 'v3/stats/txns', 'v3/charts/latest', 'v3/daily-stats', 'v3/stats/daily-stats', 'v1/charts'])
      await p('NEAR ' + u, 'https://api.nearblocks.io/' + u, (j) => (j.paths ? Object.keys(j.paths).filter((x) => /stat|chart|daily/i.test(x)).join(' ') : scurt(j, 200)));
  },
  async altele() {
    for (const [t, a] of [['SKY', '0x56072c95faa701256059aa122697b133aded9279'], ['LIT', '0x232ce3bd40fcd6f80f3d55a522d03f25df784ee2'], ['DRV', '0xb1d1eae60eea9525032a6dcb4c1ce336a1de71be']]) { await p('Ethplorer ' + t, `https://api.ethplorer.io/getTokenInfo/${a}?apiKey=freekey`, (j) => `${j.symbol} detinatori ${j.holdersCount} transferuri ${j.transfersCount}`); await somn(1200); }
    await p('Ethplorer istoric DRV', 'https://api.ethplorer.io/getTokenHistoryGrouped/0xb1d1eae60eea9525032a6dcb4c1ce336a1de71be?apiKey=freekey&period=90', (j) => `${j.countTxs?.length} zile ${scurt(j.countTxs?.at(-1))}`);
    await p('HYPE globalStats', 'https://api.hyperliquid.xyz/info', (j) => scurt(j, 300), post({ type: 'globalStats' }));
    for (const u of ['https://api.mainnet.cipherscan.app/api/network/stats', 'https://api.mainnet.cipherscan.app/api/privacy-stats', 'https://api.zecstats.com/', 'https://mainnet.zcashexplorer.app/api/v1/blockchain-info']) await p('ZEC ' + u.slice(8, 60), u, (j) => scurt(j, 500));
    await p('Chainlink tvl', 'https://api.llama.fi/protocol/chainlink', (j) => Object.entries(j.currentChainTvls || {}).map(([k, v]) => k + '=' + (v / 1e6).toFixed(0)).join(' ') + ' | ' + (j.otherProtocols || []).join(','));
    await p('Chainlink taxe', 'https://api.llama.fi/summary/fees/chainlink?excludeTotalDataChartBreakdown=true', (j) => scurt(j.totalDataChart.slice(-75).map((x) => Math.round(x[1] / 1000)), 700));
  },
};
for (const [n, f] of Object.entries(sarcini)) { console.log('\n### ' + n); try { await f(); } catch (e) { console.log('oprit: ' + e.message); } }
