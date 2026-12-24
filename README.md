# Tablou cripto

Aplicație pentru telefon care urmărește 15 criptomonede din surse gratuite, dă fiecăreia un scor de la 0 la 100 și arată cum evoluează scorul în timp.

**Aplicația:** https://adriannmarinn4-create.github.io/tablou-cripto/

## Cum o instalezi pe Android

1. Deschide linkul de mai sus în Chrome.
2. Meniul ⋮ → **Instalează aplicația** (sau **Adaugă pe ecranul de pornire**).

## Cum se face scorul

Fiecare semnal compară ultimele 30 de zile cu ultimul an al aceleiași monede:

`nota = 100 · r² / (1 + r²)`, unde `r` = nivelul recent / nivelul obișnuit. La fel ca de obicei = **50**, dublu = **80**, jumătate = **20**.

| Semnal | Pondere | Ce se măsoară | Sursa |
|---|---|---|---|
| Taxe | 35 | taxele plătite de utilizatori, în dolari pe zi | DefiLlama |
| Adrese active | 20 | adrese active pe zi (la SUI și NEAR, tranzacții pe zi) | Coin Metrics, Santiment, Sui, NearBlocks |
| Bani în rețea | 15 | stablecoin-uri pentru rețele, bani depuși pentru protocoale | DefiLlama |
| Dezvoltatori | 15 | oameni activi pe GitHub, pe săptămână | Santiment |
| Monede noi | 15 | cât crește oferta, după ultimele 6 luni: pe loc = 50, +20% pe an = 20 | CoinGecko |

- Scorul e media notelor, după ponderi. Un semnal fără date gratuite nu intră în medie; pagina monedei spune care lipsește.
- Nivelul recent e o mediană, iar cel obișnuit o medie geometrică, ca zilele de panică să nu strice scorul. Notele sunt netezite pe 7 zile.
- Salturile de peste 25% într-o zi ale ofertei din CoinGecko par corecții ale sursei și nu se socotesc.
- Unde un semnal are istoric mai scurt, în trecut rămâne la prima valoare cunoscută, ca apariția lui să nu pară o creștere.
- Prețul nu intră în scor. Taxele și banii sunt în dolari, deci scad și când cade toată piața.

**Scorul descrie proiectul, nu prezice prețul.** Verificat pe ETH, TRX, ZEC, UNI, AAVE și LINK, din iunie 2022 până în mai 2026, cu semnalele care au istoric lung: după 90 de zile, față de Bitcoin, monedele cu scor peste 50 au mers la fel ca cele sub 50 (mediană −7,5% și −6,4%).

## Cum funcționează

- `scripts/colecteaza.mjs` citește sursele, calculează scorurile pe ultimul an și scrie `date.json` și `m/<monedă>.json`.
- `.github/workflows/actualizare.yml` îl rulează la 3 ore, la fiecare modificare pe `main` și la cerere (**Actions** → **Actualizare date** → **Run workflow**).
- Rezultatul se publică pe ramura `site`, de unde îl servește GitHub Pages. `brut.json` păstrează istoricul de la o rulare la alta.
- Prețul live îl ia aplicația direct de la CoinGecko, în fiecare minut cât e deschisă.
- Dacă o sursă nu răspunde, rămân ultimele date bune, iar pagina spune ce sursă are probleme.

Recalculare fără rețea, din datele salvate: `node scripts/colecteaza.mjs --din=brut.json --out=/tmp/site`

## Cum adaugi o monedă

În `scripts/monede.mjs`, copiezi un rând și schimbi numele din surse. Restul se face singur la următoarea rulare.

Informații, nu sfaturi financiare.
