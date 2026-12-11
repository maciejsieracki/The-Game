'use strict';
/**
 * wiki-rules-text-guard-test.cjs — strażnik tekstów dla gracza zgodnych z regułami (temat
 * R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1, pozycje audytu R08, R19 (P1) oraz R01, R02, R04, R07,
 * R10, R15, R17, R24, R27, R28 (P2)).
 *
 * Pilnuje, żeby wikiBundle.json (poradnik + encyklopedia) zawierał kluczowe frazy nowych tekstów:
 *  - R08: wyjątek dla okna ataku AI przy zapisie przed bitwą (poradnik §100.1),
 *  - R19: zerwanie umowy handlowej i paktu o nieagresji po 5 kolejnych turach zerowego zaufania,
 *         osobno wojna po 3–7 turach (hasło Zaufanie + poradnik §79.2),
 *  - R01/R02: limit wojen komputera, rozejm liczy się do limitu (poradnik §79.1),
 *  - R04: limit 2 sojuszy naraz z innymi stronami (poradnik §81.2),
 *  - R07/R10: komunikaty blokady zapisu w oknie ataku i w trakcie bitwy (poradnik §100.1),
 *  - R14/R15: wzrost miast-państw bez premii cywilizacyjnych (poradnik §75.2),
 *  - R17: komunikaty pełnego pola stolicy (poradnik §61),
 *  - R24: kara za długie sąsiedztwo, łącznie nie więcej niż −6 (hasło Zaufanie),
 *  - R27: opcja testowa klawisza F (poradnik §100.5),
 *  - R28: autozapis co 1 turę zamiast notatki technicznej (poradnik §100.2).
 *
 * Opcjonalny argument: ścieżka do innego wikiBundle.json (test mutacji — na bazie bez nowych tekstów
 * ma wyjść RED). Domyślnie: src/data/wikiBundle.json.
 * Run from gra/: node tools/wiki-rules-text-guard-test.cjs [sciezka-bundle]
 */

const path = require('path');
const fs = require('fs');

const GRA_DIR = path.resolve(__dirname, '..');
const BUNDLE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(GRA_DIR, 'src', 'data', 'wikiBundle.json');

const WYMAGANE = [
  { opis: 'R08 wyjątek ataku AI przy zapisie przed bitwą', frag: 'gdy to komputer zaatakował i tura AI czeka na rozstrzygnięcie bitwy' },
  { opis: 'R07 komunikat blokady zapisu w oknie ataku AI', frag: 'Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy' },
  { opis: 'R10 blokada zapisu w trakcie bitwy i podsumowania', frag: 'Zapis niedostępny w trakcie bitwy' },
  { opis: 'R19 zerwanie umowy handlowej i NAP po 5 kolejnych turach zerowego zaufania', frag: '5 kolejnych tur**, komputer zrywa z tobą' },
  { opis: 'R19 umowa handlowa i pakt o nieagresji wymienione przy zerwaniu', frag: 'umowę handlową** i **pakt o nieagresji**' },
  { opis: 'R19 sojusz i pokój zostają', frag: 'sojusz i pokój zostają' },
  { opis: 'ALLY3 koalicja przeciw liderowi w encyklopedii (limity epok)', frag: '**Kamień do 2**, **Brąz do 3**, **Żelazo do 4**' },
  { opis: 'Q128 koalicja przeciw liderowi w encyklopedii: próg niskiego zaufania (poniżej 10 ze 100)', frag: 'cywilizacje z **niskim Zaufaniem** do ciebie (poniżej 10 ze 100)' },
  { opis: 'Q128 koalicja przeciw liderowi w poradniku: próg niskiego zaufania (poniżej 10 ze 100)', frag: 'ma do ciebie niskie zaufanie (poniżej 10 ze 100)' },
  { opis: 'ALLY3 koalicja przeciw liderowi: próg sumy sił', frag: 'suma ich sił przekracza **80%** twojej siły' },
  { opis: 'ALLY3 koalicja: ostrzeżenie 3 tury przed wojną i bramka tury 40', frag: 'ostrzeżenie** w dzienniku zdarzeń na **3 tury**' },
  { opis: 'ALLY3 poradnik: koalicja przeciw liderowi i ochrona relacjami', frag: '**Koalicja przeciw liderowi:** jeśli jesteś wyraźnie najsilniejszy' },
  { opis: 'ALLY3 poradnik: limity uczestników', frag: '**2 w Kamieniu, 3 w Brązie, 4 w Żelazie**' },
  { opis: 'R19 osobny licznik wojny 3–7 tur', frag: 'po **3–7** turach' },
  { opis: 'R01 limit wojen epoki komputera', frag: 'najwyżej **1** wojnę wymuszoną przez epokę' },
  { opis: 'R02 rozejm liczy się do limitu wojen', frag: '**Rozejm liczy się do limitu**' },
  { opis: 'R04 limit 2 sojuszy komputera', frag: 'najwyżej **2** sojusze naraz z innymi stronami' },
  { opis: 'R15 wzrost miast-państw bez premii cywilizacyjnych', frag: 'bez premii cywilizacyjnych' },
  { opis: 'R17 komunikat pełnego pola stolicy', frag: 'Pole stolicy jest pełne (N jednostek)' },
  { opis: 'R17 komunikat opłaconego generała czekającego na miejsce', frag: 'Narodziny wstrzymane do zwolnienia miejsca' },
  { opis: 'R24 kara za długie sąsiedztwo', frag: '−1 za każde pełne 10 tur' },
  { opis: 'R24 limit łącznej kary −6', frag: 'nie więcej niż −6' },
  { opis: 'R27 opcja testowa klawisza F', frag: 'Odkrywanie mapy klawiszem F (tryb testowy)' },
  { opis: 'R28 autozapis co 1 turę zamiast notatki technicznej', frag: 'Co **1** turę (domyślnie)' },
  { opis: 'B6 zasada zwarcia: nazwa i zdefiniowanie w pojęciach', frag: 'Zwarcie (zablokowanie)' },
  { opis: 'B6 zasada zwarcia: zwarta jednostka walczy do śmierci lub rozbicia', frag: 'walczy do śmierci lub rozbicia' },
  { opis: 'B6 zasada zwarcia (D2 USTALENIA): dystansowa zaatakowana wręcz nie strzela, walczy wręcz', frag: 'Jednostka dystansowa zaatakowana wręcz **nie strzela**' },
  { opis: 'B6 zasada zwarcia: rozbita jednostka w zwarciu zwykle ginie (Q107=A)', frag: 'Jednostka rozbita w zwarciu zwykle ginie' },
  { opis: 'B6 Dystans w katalogu jednostek opisuje zasadę zwarcia', frag: 'zwarty z wrogiem zostaje związany i walczy do śmierci lub rozbicia' },
  { opis: 'R16 brak surowców obywateli w magazynie państwa obniża Rozwój o 1 pkt %', frag: 'obniża **Rozwój** każdego miasta imperium o **1 pkt %** za każdy brakujący surowiec' },
];

const ZABRONIONE = [
  { opis: 'B6 Medżaj „z mocnym zwarciem” zastąpione danymi walki wręcz', frag: 'elitarny łucznik (jednostka dystansowa) ochrony centrum, z mocnym zwarciem' },
  { opis: 'B6 Evocati nie jest „jedyną” super-jednostką', frag: 'Jedyna super-jednostka w tej partii' },
  { opis: 'B6 zasada zwarcia wbrew USTALENIA D2: dystansowe „strzelają” do atakującego wręcz', frag: 'Jednostki dystansowe strzelają do atakującego je wręcz' },
  { opis: 'R28 notatka techniczna usunięta z poradnika', frag: 'Status v1 — verify w buildzie' },
  { opis: 'R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1: obóz łowiecki nie wymaga już ukończonego tartaku', frag: 'ukończony Tartak na tym samym własnym heksie' },
  { opis: 'Q128 stary warunek koalicji: zerowe Zaufanie w encyklopedii nie może wrócić', frag: 'cywilizacje z **zerowym Zaufaniem** do ciebie, bez żadnych umów' },
  { opis: 'Q128 stary warunek koalicji: zerowe Zaufanie w poradniku nie może wrócić', frag: 'a kilka cywilizacji komputera nie ma do ciebie zaufania' },
  { opis: 'R08 stare zdanie bez wyjątku nie może zostać', frag: 'Na **ekranie przed bitwą** (preBattle — Część X §57) możesz użyć **szybkiego zapisu** przed ryzykowną walką ręczną. Slot' },
];

// R14 (TXTFIX2): podpowiedź UI „Trudność miast-państw” (src/ui/newGameFlow.ts) opisuje wzrost
// miast-państw tej samej cywilizacji co gracz (bez premii cywilizacyjnych), zgodnie z poradnikiem §75.2.
const UI_PLIK = path.resolve(GRA_DIR, 'src/ui/newGameFlow.ts');
const UI_WYMAGANE = [
  { opis: 'R14 podpowiedź miast-państw opisuje wzrost bez premii cywilizacyjnych', frag: 'rośnie bez premii cywilizacyjnych (wartości neutralne)' },
  { opis: 'R14/R-LIMIT podpowiedź obejmuje wzrost i limit ludności miast-państw', frag: 'Wzrost i limit ludności miast-państw' },
];
// TXTFIX3: stopka panelu imperium (gra/src/ui/empireDetailPanel.ts) — brak surowców obywateli w magazynie
// centralnym obniża Rozwój (kod: gra/src/game/citizen-resource-upkeep.ts, growthPctDelta).
const EMPIRE_PLIK = path.resolve(GRA_DIR, 'src/ui/empireDetailPanel.ts');
const EMPIRE_WYMAGANE = [
  { opis: 'TXTFIX3 stopka panelu imperium: brak surowców obywateli obniża Rozwój', frag: 'Brak surowców budowlanych obywateli w magazynie centralnym obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec' },
];
// TXTFIX3: spis treści poradnika (docs/PORADNIK-GRACZA-SPIS-TRESCI.md) — ta sama teza co 03-pasek-zasobow.md; nie jest w bundle.
const TOC_PLIK = path.resolve(GRA_DIR, '..', 'docs', 'PORADNIK-GRACZA-SPIS-TRESCI.md');
const TOC_WYMAGANE = [
  { opis: 'TXTFIX3 spis treści: brak surowców obywateli obniża Rozwój o 1 pkt %', frag: 'osobno brak surowców budowlanych obywateli w magazynie państwa obniża Rozwój każdego miasta imperium o 1 pkt % za każdy brakujący surowiec' },
  { opis: 'MEM spis treści: towarzysze broni — pamięć wspólnej wojny zapisuje się od 10 tur', frag: 'Pamięć zapisuje się tylko wtedy, gdy wspólna wojna trwała co najmniej 10 tur' },
];

function main() {
  const failures = [];
  const check = (cond, label) => { if (!cond) failures.push(label); };

  const raw = fs.readFileSync(BUNDLE, 'utf8');
  const bundle = JSON.parse(raw);
  check(bundle && typeof bundle === 'object', 'wikiBundle.json jest poprawnym JSON');

  for (const w of WYMAGANE) {
    check(raw.includes(w.frag), `bundle zawiera (${w.opis}): „${w.frag}”`);
  }
  for (const z of ZABRONIONE) {
    check(!raw.includes(z.frag), `bundle NIE zawiera (${z.opis})`);
  }
  const uiRaw = fs.readFileSync(UI_PLIK, 'utf8');
  for (const u of UI_WYMAGANE) {
    check(uiRaw.includes(u.frag), `UI newGameFlow.ts zawiera (${u.opis}): „${u.frag}”`);
  }
  const empireRaw = fs.readFileSync(EMPIRE_PLIK, 'utf8');
  for (const e of EMPIRE_WYMAGANE) {
    check(empireRaw.includes(e.frag), `panel imperium zawiera (${e.opis}): „${e.frag}”`);
  }
  const tocRaw = fs.readFileSync(TOC_PLIK, 'utf8');
  for (const t of TOC_WYMAGANE) {
    check(tocRaw.includes(t.frag), `spis treści zawiera (${t.opis}): „${t.frag}”`);
  }

  if (failures.length > 0) {
    console.error('RED: ' + failures.length + ' FAIL: ' + failures.join(' | '));
    process.exitCode = 1;
  } else {
    console.log('GREEN: wiki-rules-text-guard-test: ' + WYMAGANE.length + ' fraz PASS, '
      + ZABRONIONE.length + ' zakazanych nieobecnych PASS, 0 FAIL');
  }
}

main();
