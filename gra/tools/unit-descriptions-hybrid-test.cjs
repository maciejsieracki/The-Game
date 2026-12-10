'use strict';
/**
 * unit-descriptions-hybrid-test.cjs — R-WEB-TEXT-HYBRID-RANGED-UNIT-DESCRIPTIONS-Q1.
 *
 * Pilnuje, ze opisy (pola tekstowe units.json: Historia, Uwagi, Opis) konkretnych
 * jednostek zgadzaja sie z ustaleniami wlasciciela:
 *  - hybrydy „jak Hastati” (rzuty wszystkich pociskow, potem walka wrecz):
 *    Hastati, Evocati (pilum), Wojownik germanski (framea), Thorakites, Gaesatae, Druzynnik;
 *  - Medzaj: lucznik (lok), w zwarciu krotkie wloznie, palki i sztylety, rola dystansowa;
 *  - Gwardzista z champi: tylko maczuga, bez oszczepow.
 * Nie zmienia wartosci liczbowych — liczby z units.json sa kontrolowane osobno (units-battle-rules-data-test).
 *
 * Uruchomienie z katalogu gra:  node tools/unit-descriptions-hybrid-test.cjs
 * Mutacja (kopia pliku):        UNITS_JSON=/sciezka/kopii.json node tools/unit-descriptions-hybrid-test.cjs
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const UNITS_PATH = process.env.UNITS_JSON || path.join(GRA, 'data', 'units.json');
const units = JSON.parse(fs.readFileSync(UNITS_PATH, 'utf8'));

let passed = 0, failed = 0;
function assert(c, msg) { if (c) { passed++; } else { failed++; console.error('  FAIL:', msg); } }

const byName = {};
for (const u of units) {
  if (u && typeof u['Jednostka'] === 'string') byName[u['Jednostka']] = u;
}

function text(name) {
  const u = byName[name];
  if (!u) { assert(false, `brak wpisu "${name}" w units.json`); return ''; }
  return [u['Historia'], u['Uwagi'], u['Opis']].map((x) => String(x || '')).join(' \n ');
}
function opis(name) {
  const u = byName[name];
  if (!u) { assert(false, `brak wpisu "${name}" w units.json`); return ''; }
  return String(u['Opis'] || '');
}

const HYBRID_SENTENCE = 'najpierw rzuca wszystkie';

// (1) Hybrydy: opis bitwy zawiera zdanie o zachowaniu „rzuty, potem wrecz”
const hybrydy = {
  'Hastati': 'oszczep',
  'Evocati': 'oszczep',
  'Wojownik germański': 'frame',
  'Thorakites': 'oszczep',
  'Gaesatae': 'oszczep',
  'Drużynnik': 'oszczep',
};
for (const [name, kw] of Object.entries(hybrydy)) {
  const o = opis(name);
  assert(o.includes(HYBRID_SENTENCE), `${name}: Opis bez zdania „najpierw rzuca wszystkie … potem walczy wręcz”`);
  assert(o.includes('walczy wręcz'), `${name}: Opis bez „walczy wręcz”`);
  assert(text(name).toLowerCase().includes(kw), `${name}: brak slowa kluczowego „${kw}”`);
  // R-WEB-BATTLE-TEXTS-UI-B6-Q1: rubryka zasięgu (zwarcie zasięgiem 1 + rzut z pociskami).
  assert(o.includes('Zasięg wręcz: 1; rzut: siła '), `${name}: Opis bez rubryki „Zasięg wręcz: 1; rzut: siła …”`);
  assert(o.includes('po wyczerpaniu pocisków walczy wręcz'), `${name}: Opis bez „po wyczerpaniu pocisków walczy wręcz”`);
}

// (2) Thorakites: oszczepy + dluga wloznia (dory) + miecz + tarcza thureos + pancerz
{
  const t = text('Thorakites');
  assert(t.includes('oszczep'), 'Thorakites: brak oszczepow');
  assert(t.includes('długą włócznię') || t.includes('długa włócznia') || t.includes('długą włócznią'), 'Thorakites: brak dlugiej wloznii');
  assert(t.includes('miecz'), 'Thorakites: brak miecza');
  assert(t.includes('thureos'), 'Thorakites: brak tarczy thureos');
  assert(t.includes('pancerz'), 'Thorakites: brak pancerza');
  assert(!/krótsz[aą] włóczni/.test(t), 'Thorakites: pozostala stara wzmianka o krotszej wloznii');
}

// (3) Gaesatae: oszczepy jako podstawowa bron, dlugi miecz celtycki, duza tarcza, bez pancerza
{
  const t = text('Gaesatae');
  assert(t.includes('oszczep'), 'Gaesatae: brak oszczepow');
  assert(t.includes('miecz'), 'Gaesatae: brak miecza');
  assert(t.includes('duż') && t.includes('tarcz'), 'Gaesatae: brak duzej tarczy');
  assert(t.includes('bez pancerza') || t.includes('pancerza nie nosili'), 'Gaesatae: brak informacji o braku pancerza');
  assert(!t.includes('owalną tarczą') && !t.includes('owalne tarcze'), 'Gaesatae: pozostala stara wzmianka o owalnej tarczy');
}

// (4) Evocati i Hastati: pilum (rzut przed zwarciem)
assert(text('Evocati').includes('pila') || text('Evocati').includes('pilum'), 'Evocati: brak pilum/pila');
assert(text('Hastati').includes('pila') || text('Hastati').includes('pilum'), 'Hastati: brak pilum/pila');

// (5) Wojownik germanski: framea (rzut i pchniecie)
assert(text('Wojownik germański').includes('framea') || text('Wojownik germański').includes('frameą'), 'Wojownik germanski: brak framei');

// (6) Medzaj: lucznik, w zwarciu krotkie wloznie, palki i sztylety, rola dystansowa
{
  const u = byName['Medżaj (Gwardia Faraona)'];
  const o = opis('Medżaj (Gwardia Faraona)');
  assert(!!u, 'brak Medżaj w units.json');
  if (u) assert(u['Rola (linia)'] === 'Dystans', `Medżaj: Rola (linia) ${JSON.stringify(u['Rola (linia)'])} zamiast "Dystans"`);
  assert(o.includes('łuk'), 'Medżaj: Opis bez łuku');
  assert(o.includes('strzela dopóki nie zostanie zaatakowany wręcz'), 'Medżaj: Opis bez zachowania dystansowego');
  const t = text('Medżaj (Gwardia Faraona)');
  assert(t.includes('krótkie włócznie') || t.includes('krótkimi włóczniami'), 'Medżaj: brak krotkich wloznii w zwarciu');
  assert(t.includes('pałk') && t.includes('sztylet'), 'Medżaj: brak palek i sztyletow');
  assert(!t.includes('łuk+miecz+tarcza'), 'Medżaj: pozostal stary opis łuk+miecz+tarcza');
}

// (7) Gwardzista z champi: tylko maczuga, bez oszczepow
{
  const o = opis('Gwardzista z champi');
  assert(o.includes('Walczy wyłącznie wręcz, bez oszczepów'), 'Gwardzista z champi: brak zdania „bez oszczepow”');
  assert(text('Gwardzista z champi').includes('bez oszczepów'), 'Gwardzista z champi: Uwagi bez „bez oszczepów”');
  assert(!o.includes('najpierw rzuca'), 'Gwardzista z champi: nie powinien miec zdania o rzutach');
}

// (8) Teksty zgodne z wartosciami po Q92 (sila rzutu, Medzaj jako dystans, fieldPower w dokumentacji).
{
  const top3Hastati = (byName['Hastati'] && byName['Hastati']['Top3']) || [];
  assert(top3Hastati.some((t) => t.tytul === 'Atak dystansowy 6'), 'Hastati: Top3 nie podaje „Atak dystansowy 6” (dane: 6)');
  assert(!top3Hastati.some((t) => /Atak dystansowy 3/.test(t.tytul || '')), 'Hastati: Top3 nadal podaje stary „Atak dystansowy 3”');
  const top3Medzaj = (byName['Medżaj (Gwardia Faraona)'] && byName['Medżaj (Gwardia Faraona)']['Top3']) || [];
  assert(top3Medzaj.some((t) => /Jako super-jednostka dodatkowo razi na dystans/.test(t.tekst || '')), 'Medżaj: Top3 nie opisuje dystansu super-jednostki bez liczby');
  assert(!top3Medzaj.some((t) => /jedna z (dwóch|trzech) super-jednostek/.test(t.tekst || '')), 'Medżaj: Top3 nadal podaje liczbę super-jednostek w „partii” (zakres niezweryfikowany)');

  const ROOT_DOCS = path.resolve(GRA, '..');
  const readDoc = (rel) => fs.readFileSync(path.join(ROOT_DOCS, rel), 'utf8');
  const enc = 'docs/encyklopedia/jednostki/';
  const medzaj = readDoc(enc + 'medzaj-gwardia-faraona.md');
  assert(medzaj.includes('**Siła w polu:** **65**'),'Medżaj encyklopedia: Siła w polu nie zgodna z danymi (65)');
  assert(!medzaj.includes('64.5') && !medzaj.includes('64,5'), 'Medżaj encyklopedia: pozostała stara siła 64.5');
  assert(!medzaj.includes('masowe dystansowce z tyłu'), 'Medżaj encyklopedia: pozostała szablonowa linia „masowe dystansowce z tyłu”');
  assert(medzaj.includes('Słabsza od strony: kawaleria w zwarciu, flanki'), 'Medżaj encyklopedia: brak linii „Słabsza od strony” dla jednostki dystansowej');
  assert(readDoc(enc + 'hastati.md').includes('**Siła w polu:** **58.5**'), 'Hastati encyklopedia: Siła w polu nie zgodna z danymi (58.5)');
  assert(readDoc(enc + 'gaesatae.md').includes('**Siła w polu:** **31.5**'), 'Gaesatae encyklopedia: Siła w polu nie zgodna z danymi (31.5)');
  const cyw = readDoc('docs/PORADNIK-GRACZA/13-cywilizacje.md');
  assert(!cyw.includes('elitarna piechota ochrony centrum'), 'Poradnik 13: Medżaj nadal opisany jako piechota');
  assert(cyw.includes('elitarny łucznik (jednostka dystansowa) ochrony centrum'), 'Poradnik 13: brak opisu Medżaja jako łucznika dystansowego');
}

console.log(`unit-descriptions-hybrid-test: ${passed} pass / ${failed} fail`);
if (failed > 0) process.exit(1);
