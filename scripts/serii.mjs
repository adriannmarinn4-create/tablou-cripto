// Serii zilnice: { z0: numărul primei zile (de la 1 ian. 1970, UTC), v: [valori sau null] }
export const ZI = 86400000;
export const ziua = (t) => Math.floor(t / ZI);
export const iso = (z) => new Date(z * ZI).toISOString().slice(0, 10);

export function dinHarta(h) {
  const k = [...h.keys()].filter((z) => Number.isFinite(h.get(z))).sort((a, b) => a - b);
  if (!k.length) return null;
  const v = Array(k.at(-1) - k[0] + 1).fill(null);
  for (const z of k) v[z - k[0]] = h.get(z);
  return { z0: k[0], v };
}
export function uneste(vechi, nou) { // unde există ambele, câștigă valoarea nouă
  if (!vechi) return nou || null;
  if (!nou) return vechi;
  const h = new Map();
  for (const s of [vechi, nou]) s.v.forEach((x, i) => { if (x != null) h.set(s.z0 + i, x); });
  return dinHarta(h);
}
export function taie(s, de) {
  if (!s || s.z0 >= de) return s;
  const v = s.v.slice(de - s.z0);
  return v.length ? { z0: de, v } : null;
}
export const rot = (x, c = 5) => (x == null || !Number.isFinite(x) ? null : Number(x.toPrecision(c)));
export const aliniaza = (s, z0, z1) => Array.from({ length: z1 - z0 + 1 }, (_, i) => (s ? s.v[z0 + i - s.z0] ?? null : null));
export function mediana(a) {
  const s = a.filter((x) => x != null).sort((x, y) => x - y), n = s.length;
  return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null;
}
export const media = (a) => { const s = a.filter((x) => x != null); return s.length ? s.reduce((p, x) => p + x, 0) / s.length : null; };
export function umple(a, max) { // duce ultima valoare mai departe, cel mult `max` zile
  let u = null, d = 0;
  return a.map((x) => { if (x != null) { u = x; d = 0; return x; } d++; return d <= max ? u : null; });
}
