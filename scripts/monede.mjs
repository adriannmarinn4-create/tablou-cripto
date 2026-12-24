/*
 * Monedele din tablou și de unde se citește fiecare semnal.
 * Ca să adaugi o monedă, copiezi un rând și schimbi numele din surse.
 *
 *   cg     id CoinGecko (preț, capitalizare, ofertă)
 *   taxe   numele din DefiLlama, pagina Fees
 *   lant   rețeaua din DefiLlama ale cărei stablecoin-uri se numără ca „bani în rețea”
 *   tvl    protocolul din DefiLlama ai cărui bani depuși se numără
 *   cm     simbolul din Coin Metrics Community (adrese active, tranzacții, adrese cu sold)
 *   san    numele din Santiment pentru dezvoltatori; sanAdr pentru adrese active
 *   org    organizația GitHub din care se numără comiturile, dacă Santiment nu are moneda
 *   repo   de unde vin versiunile lansate; filtru = ce etichete contează
 */
export const PONDERI = { taxe: 35, adrese: 20, capital: 15, devs: 15, oferta: 15 };

export const MONEDE = [
  { t: 'ETH', n: 'Ethereum', g: 'Rețele', cg: 'ethereum', taxe: 'ethereum', lant: 'Ethereum', cm: 'eth', san: 'ethereum', okx: 'ETH', repo: ['ethereum/go-ethereum'] },
  { t: 'TRX', n: 'TRON', g: 'Rețele', cg: 'tron', taxe: 'tron', lant: 'Tron', cm: 'trx', san: 'tron', okx: 'TRX', repo: ['tronprotocol/java-tron'] },
  { t: 'HYPE', n: 'Hyperliquid', g: 'Tranzacționare', cg: 'hyperliquid', taxe: 'hyperliquid', lant: 'Hyperliquid L1', okx: 'HYPE', org: 'hyperliquid-dex' },
  { t: 'ZEC', n: 'Zcash', g: 'Rețele', cg: 'zcash', taxe: 'zcash', cm: 'zec', san: 'zcash', okx: 'ZEC', repo: ['ZcashFoundation/zebra'] },
  { t: 'LINK', n: 'Chainlink', g: 'Servicii', cg: 'chainlink', taxe: 'chainlink', tvl: 'chainlink', cm: 'link', san: 'chainlink', okx: 'LINK', repo: ['smartcontractkit/chainlink'] },
  { t: 'NEAR', n: 'NEAR', g: 'Rețele', cg: 'near', taxe: 'near', lant: 'Near', san: 'near-protocol', okx: 'NEAR', repo: ['near/nearcore'] },
  { t: 'UNI', n: 'Uniswap', g: 'Tranzacționare', cg: 'uniswap', taxe: 'uniswap', tvl: 'uniswap', cm: 'uni', san: 'uniswap', okx: 'UNI', repo: ['Uniswap/interface', 'Uniswap/v4-core'] },
  { t: 'SUI', n: 'Sui', g: 'Rețele', cg: 'sui', taxe: 'sui', lant: 'Sui', san: 'sui', okx: 'SUI', repo: ['MystenLabs/sui'], filtru: '^mainnet' },
  { t: 'VVV', n: 'Venice', g: 'Servicii', cg: 'venice-token', taxe: 'venice', okx: 'VVV', org: 'veniceai' },
  { t: 'AAVE', n: 'Aave', g: 'Împrumuturi', cg: 'aave', taxe: 'aave', tvl: 'aave', cm: 'aave', san: 'aave', okx: 'AAVE', repo: ['aave/aave-v4', 'aave-dao/aave-v3-origin'] },
  { t: 'SKY', n: 'Sky', g: 'Împrumuturi', cg: 'sky', taxe: 'sky', tvl: 'sky', sanAdr: 'sky', san: 'sky', okx: 'SKY', erc: '0x56072c95faa701256059aa122697b133aded9279' },
  { t: 'LIT', n: 'Lighter', g: 'Tranzacționare', cg: 'lighter', taxe: 'lighter', tvl: 'lighter', sanAdr: 'lighter', okx: 'LIT', org: 'elliottech', erc: '0x232ce3bd40fcd6f80f3d55a522d03f25df784ee2' },
  { t: 'CAKE', n: 'PancakeSwap', g: 'Tranzacționare', cg: 'pancakeswap-token', taxe: 'pancakeswap', tvl: 'pancakeswap', org: 'pancakeswap' },
  { t: 'DRV', n: 'Derive', g: 'Tranzacționare', cg: 'derive', taxe: 'derive', tvl: 'derive', org: 'derivexyz', erc: '0xb1d1eae60eea9525032a6dcb4c1ce336a1de71be' },
  { t: 'GEOD', n: 'Geodnet', g: 'Servicii', cg: 'geodnet', taxe: 'geodnet', org: 'geodnet' },
];
