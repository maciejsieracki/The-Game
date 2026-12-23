# 14-operator-r2 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
RUNDA: 2/5
BAZA: 5e86f9b9484c86486a0246e4ef2dfdc02740c215; HEAD przed rundą: ef8383e6f (gałąź claude-wip/d5-i18n-manifest-2)
COMMIT: patrz pole `commit` wyniku (commit tej rundy na gałęzi claude-wip/d5-i18n-manifest-2)

## ZMIANY/COMMIT

Naprawa dwóch ustaleń Final Control r1 (werdykt FAIL, zakres K3). Nie zmieniono kodu src/, locales/, gra/, dom-harness, package.json, i18n-visible-text.allow.json ani WERSJE.md.

1. `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`:
   - `portDomUI3B[newGameFlow]`: nowe pola `onlyPortKlasa` (467 wpisów, ta sama kolejność co `onlyPort`) i `onlyPortUzasadnienia` (25 kluczy: 16 klas z konkretnym powodem, 9 klas regułowych z r1). Dopisek r2 w `note`.
   - `portDomUI3B[siegeMapPanel]`: `onlyPortKlasa` (5 wpisów) i `onlyPortUzasadnienia` (3 klasy). Potrzebne, bo nowa bramka obejmuje cały `portDomUI3B`.
   - Zmiany w strukturze JSON (przecinki, `onlyPortCount` na końcu wpisu siegeMapPanel) wynikają wyłącznie z dopisanych kluczy. Wartości sha256, bytes, onlyPort i onlyPortCount bez zmian.
2. `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs`: nowa bramka K3 dla `portDomUI3B`. Każda linia `onlyPort` ma klasę; każda użyta klasa ma uzasadnienie co najmniej 40 znaków; etykieta „pozostałość” jest błędem; klasa w uzasadnieniach nieużywana w `onlyPortKlasa` jest błędem.
3. `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs`: dwie nowe mutacje. M8: linia `onlyPort` bez klasy czerwieni UZASADNIENIE z liczbami (466 vs 467). M9: uzasadnienie zastąpione etykietą „pozostałość” czerwieni UZASADNIENIE z nazwą klasy.
4. `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/12-obrona-r1.md`: sekcja K3 przepisana (tabela klas z uzasadnieniami, korekta zarzutu 3). Odpowiedź 3 uzupełniona o odwołanie do korekty r2.
5. `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/14-operator-r2.md`: ten raport.

## USTALENIA FC r1 — CO NAPRAWIONO

Ustalenie 1 (K3, newGameFlow.ts, 122 linie LOGIKA bez powodu): każda z 467 linii `onlyPort` ma klasę i każda użyta klasa ma konkretne uzasadnienie (z nazwą funkcji i numerami linii). Suma klas = 467. Linie realnej różnicy zachowania są w klasach `RZ-*`: 17 linii łącznie (4 istniejące `RZ-renderGenStep` plus 13 kandydatów). Pozostałe linie LOGIKA rozpisano na klasy z powodem: ADAPT-async-load-web (7), ADAPT-async-flow-port (15), ADAPT-async-wyscig-guard (4), ADAPT-async-blad-ui (9), ADAPT-zapytanie-wejscie (16), KONTRAKT-rust-start (13), TR-para-klucz-i18n (10), FORM-zapis-ta-sama-wartosc (14), ADAPT-dto-tlumaczenie-wartosci (12), BEZP-dom-helper (7), WALIDACJA-kolorHex (1), GUARD-multizbior-return (1). Klasy regułowe z r1 (DOM-adapt, DTO-typ, DTO-dane, TR-dyn, KLUCZE-ng, KOMENT, STRUKT, IMP, WRAP) zachowują powód regułowy z liczbami, który FC zaakceptował w r1.

Ustalenie 2 (zarzut 6, różnice w onlyPort): oznaczono jako kandydatów RZ albo wykazano jako pokryte. Kod nie usunięty.
- `migrateAdvLandFractionFromLegacy` (web @453 i @476-481, brak w porcie): klasa `RZ-migracja-legacy-kandydat`, 6 linii. Analiza: web wywołuje po migracji `syncAdvLandFromWorldType` bezwarunkowo (@454), więc prawdopodobnie bez zmiany wyniku. Do potwierdzenia przez Evaluatora.
- `ensureSelCivForEpoch` (web 7 trafień, port 3) i `syncMapScaleOptions` (web 5, port 3): wywołania web w handlerach epoki, ustawień, Dalej i resetu są w porcie pokryte przez `load()` (`ADAPT-async-load-web`, 7 linii). Produkcja zawsze podaje `prepareQueries` (`src/main.ts:450`), więc ścieżka bez `prepare` nie jest w grze używana.
- Jedyna różnica kolejności: zmiana epoki zapisuje prefs przed korektą `selCiv` (`RZ-kolejnosc-zapisu-prefs`, 3 linie, z resetem typu świata). Stan w pamięci po `load()` jest zgodny z webem; zawartość zapisanego pliku prefs może być nieaktualna do następnego zapisu.
- Fallback epok (`RZ-latentny-fallback-epok`, 4 linie): latentny. W `gra/data/civs.json` @9b019a7d8 wszystkie 15 cywilizacji ma niepusty `epokiStartowe`. Nie sprawdzono, czy katalog Rust pochodzi z tego samego pliku.

Dodatkowe, poza ustaleniami: wpis `siegeMapPanel.ts` (5 linii `onlyPort`, UI-3-B) też wymaga klas w nowej bramce. Dopisano `KOMENT-adaptacji-UI3B` (2), `RZ-zalozenie-U3B-Z2` (1: ułamek głodu z DTO, otwarte założenie, zamknąć przy P6; w bieżącym `gra/src` nie ma wywołania providera) i `ADAPT-DTO-atrycjaNext` (2). Pierwsza wersja bramki czerwieniła się właśnie na tym wpisie, co potwierdza, że bramka działa.

## TESTY (PRZED → PO)

- `npm run typecheck`: EXIT 0 (bez zmian).
- `npm run check`: EXIT 0. `verify-repin-ui3-copies`: portDomUI3B plików=5, overlayDomPorts plików=14 wyłączeń=287 (bez zmian), `niezgodnych=0`. Przed rundą: EXIT 0, ale bramka K3 nie istniała.
- `npm run test:i18n`: EXIT 0.
- `npm run harness:i18n`: WYNIK PASS, EXIT 0.
- `npm run harness:newgame`: EXIT 0. `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`. PRZED (wg FC r1): te same wartości.
- `node --test $(find src tools -name '*.test.mjs')`: PRZED 226/226 (wg FC r1), PO 228/228 (+M8, M9); fail 0, skipped 0.
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 10/10 (kontrola + M1–M9).
- `git diff --check`: EXIT 0.
- Mutacje M8 i M9 działają na kopii w katalogu tymczasowym; repo nietknięte.
- Cargo nie uruchamiano (zmiany tylko w narzędziach JS), więc nie było prywatnego `CARGO_TARGET_DIR` do usuwania.

## BLOKADY / UWAGI

- Bramka wzrostu nie jest w CI (uwaga FC r1 1). Poza zakresem tematu, zgłoszenie do osobnego zadania.
- Klasy `RZ-*` to kandydaci do rejestru, nie zostały zgłoszone (rejestr poza allowlistą). Zgłoszenia do założenia przez orchestratora: patrz NASTĘPNY KROK.
- Dwie identyczne linie `syncAdvLandFromWorldType();` (wcięcie 4, web @454 i @479) są w jednej klasie, bo identyczny tekst nie rozstrzyga, które wystąpienie należy do którego miejsca.
- Atrybucja commita: dispatch podał `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej wraz z linią `Claude-Session`. Do decyzji orchestratora.

## RUNDY

2/5. Ostatni werdykt: FC r1 FAIL (K3, ustalenia 1 i 2). Obie pozycje naprawione w tej rundzie; bez zmiany liczby 467 i bez podnoszenia wyłączeń.

## NASTĘPNY KROK

Evaluator: weryfikacja tabeli K3 w 12-obrona-r1, pól `onlyPortKlasa` i `onlyPortUzasadnienia` w manifeście, testów M8–M9 i ustaleń 1–2. Potem Final Control r2.
Orchestrator (zgłoszenia do rejestru): RZ-renderGenStep (pkt 6), RZ-migracja-legacy-kandydat (ustalenie 2, do potwierdzenia), RZ-kolejnosc-zapisu-prefs, RZ-latentny-fallback-epok (sprawdzić katalog Rust), KONTRAKT-rust-start (znane różnice kontraktu), WALIDACJA-kolorHex, RZ-zalozenie-U3B-Z2 (zamknąć przy P6), zadanie CI dla bramki wzrostu. Bez deployu i pushu.

DEPLOY/PUSH: NIE WYKONANO
