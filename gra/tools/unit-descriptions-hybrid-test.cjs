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

{
  // R-WEB-BATTLE-TEXTS-UI-B6-Q1 r3 (zarzuty FC 1–6): rubryki WRĘCZ/RZUT, poprawna odmiana pocisków,
  // podpowiedzi zasięgu w UI, pokrycie testem etykiet UI.
  const hybrydy = ['Hastati', 'Gaesatae', 'Wojownik germański', 'Thorakites', 'Evocati', 'Drużynnik'];
  const dataRaw = fs.readFileSync(path.join(GRA, 'data', 'units.json'), 'utf8');
  for (const nazwa of hybrydy) {
    const rec = (byName[nazwa]) || null;
    assert(rec != null || dataRaw.includes(nazwa), `hybryda ${nazwa}: brak w units.json`);
  }
  assert(!/\d+ pocisków\b/.test(dataRaw.split('"Opis"').slice(1).filter((x) => /rzut: siła/.test(x)).join('"Opis"')),
    'units.json: w opisach hybryd zostało „N pocisków” zamiast „N pociski” (odmiana po 2–4)');
  assert(!/siła \d+, \d+ pocisków/.test(dataRaw), 'units.json: wciąż „siła N, M pocisków” (błąd odmiany)');
  // Zgodność liczb z danymi (zarzut FC 2): siła i liczba pocisków w Opisie = Atak dystansowy / Ilość pocisków.
  const unitsArr = JSON.parse(dataRaw);
  for (const u of unitsArr) {
    const m = /rzut: siła (\d+), (\d+) pocisk/.exec(u.Opis || '');
    if (!m) continue;
    assert(Number(m[1]) === Number(u['Atak dystansowy']),
      `${u.Jednostka}: Opis podaje siłę rzutu ${m[1]}, dane Atak dystansowy=${u['Atak dystansowy']}`);
    assert(Number(m[2]) === Number(u['Ilość pocisków']),
      `${u.Jednostka}: Opis podaje ${m[2]} pocisków, dane Ilość pocisków=${u['Ilość pocisków']}`);
  }

  const uiFiles = {
    unitInfoCard: fs.readFileSync(path.join(GRA, 'src', 'ui', 'unitInfoCard.ts'), 'utf8'),
    cityPanel: fs.readFileSync(path.join(GRA, 'src', 'ui', 'cityPanel.ts'), 'utf8'),
    unitAdapter: fs.readFileSync(path.join(GRA, 'src', 'ui', 'entityCards', 'unitAdapter.ts'), 'utf8'),
    hexContextTooltip: fs.readFileSync(path.join(GRA, 'src', 'ui', 'hexContextTooltip.ts'), 'utf8'),
    main: fs.readFileSync(path.join(GRA, 'src', 'main.ts'), 'utf8'),
  };
  assert(uiFiles.unitInfoCard.includes("'Zasięg wręcz'") && uiFiles.unitInfoCard.includes("'Rzut (siła)'"),
    'unitInfoCard: brak etykiet „Zasięg wręcz” / „Rzut (siła)” dla hybryd');
  assert(uiFiles.cityPanel.includes("'Zasięg wręcz'") && uiFiles.cityPanel.includes("'Rzut (siła)'"),
    'cityPanel: brak etykiet hybryd (panel miasta)');
  assert(uiFiles.unitAdapter.includes("'Zasięg wręcz'") && uiFiles.unitAdapter.includes("'Rzut (siła)'"),
    'unitAdapter: brak etykiet hybryd (karta jednostki)');
  assert(uiFiles.hexContextTooltip.includes("'Zasięg wręcz'") && uiFiles.hexContextTooltip.includes("'Rzut (siła)'")
    && uiFiles.hexContextTooltip.includes('po wyczerpaniu walka wręcz'),
    'hexContextTooltip: brak podpowiedzi zasięgu wręcz vs rzut (K2 pkt 2)');
  assert(uiFiles.main.includes('rzut,') && uiFiles.main.includes('isHybridThrower('),
    'main.ts: tooltip bitwy nie dostaje rzutu hybrydy');
  assert(!/function isHybridThrower/.test(uiFiles.unitInfoCard), 'unitInfoCard: kopia isHybridThrower zamiast wspólnego helpera');

  const ROOT_DOCS2 = path.resolve(GRA, '..');
  const rd = (rel) => fs.readFileSync(path.join(ROOT_DOCS2, rel), 'utf8');
  assert(rd('docs/encyklopedia/jednostki/gaesatae.md').includes('**Zasięg wręcz:** 1 heks') , 'Gaesatae encyklopedia: brak rubryki zasięgu wręcz');
  assert(rd('docs/encyklopedia/jednostki/gaesatae.md').includes('siła 4, 4 pociski'), 'Gaesatae encyklopedia: brak rubryki rzutu');
  assert(rd('docs/encyklopedia/jednostki/wojownik-germanski.md').includes('siła 4, 4 pociski'), 'Wojownik germański encyklopedia: brak rubryki rzutu');
  assert(rd('docs/encyklopedia/jednostki/hastati.md').includes('siła 6, 2 pociski'), 'Hastati encyklopedia: brak rubryki rzutu');
  assert(rd('docs/PORADNIK-GRACZA/57-katalog-jednostek.md').includes('**Rzut:** siła 6, 2 pociski'), 'Katalog: brak rubryki rzutu Hastati');
  assert(rd('docs/PORADNIK-GRACZA/57-katalog-jednostek.md').includes('**Rzut:** siła 4, 4 pociski'), 'Katalog: brak rubryki rzutu Gaesatae/Wojownika');
}

console.log(`unit-descriptions-hybrid-test: ${passed} pass / ${failed} fail`);
if (failed > 0) process.exit(1);
