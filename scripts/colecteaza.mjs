#!/usr/bin/env node
/*
 * Tablou cripto — colectorul de date. Rulează în GitHub Actions (.github/workflows/actualizare.yml).
 *
 *   node scripts/colecteaza.mjs --out=site [--vechi=brut.json]   citește sursele și scrie fișierele aplicației
 *   node scripts/colecteaza.mjs --out=site --din=brut.json       doar recalculează, fără rețea
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { colecteaza } from './surse.mjs';
import { calculeaza } from './calcul.mjs';

const ARG = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split(/=(.*)/s); return [k, v ?? true]; }));
const OUT = ARG.out || 'site', citeste = async (f) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return {}; } };
const acum = ARG.acum ? Date.parse(ARG.acum) : Date.now();

const brut = ARG.din ? await citeste(ARG.din) : await colecteaza(await citeste(ARG.vechi || 'brut.json'), { acum, tot: Boolean(ARG.tot) });
const { date, pagini } = calculeaza(brut, ARG.din && !ARG.acum ? Date.parse(brut.la) : acum);
const bune = date.monede.filter((m) => m.scor != null);
console.log(`Scor pentru ${bune.length} din ${date.monede.length} monede, ziua ${date.zi}: ` + [...bune].sort((a, b) => b.scor - a.scor).map((m) => `${m.t} ${m.scor.toFixed(1)}`).join(', '));
if (bune.length < 8) { console.error('Prea puține date ca să schimb pagina; rămâne cea de la rularea trecută.'); process.exit(1); }

await mkdir(`${OUT}/m`, { recursive: true });
await writeFile(`${OUT}/date.json`, JSON.stringify(date));
for (const [t, p] of Object.entries(pagini)) await writeFile(`${OUT}/m/${t}.json`, JSON.stringify(p));
if (!ARG.din) await writeFile(`${OUT}/brut.json`, JSON.stringify(brut));
