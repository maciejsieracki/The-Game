> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-I18N-EN-GB-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-GB-20261224
GOAL: Każdy angielski tekst widoczny dla gracza ma pisownię brytyjską, a krótki test pilnuje tego w nowych tekstach (kryteria G1–G6 z dispatchu).
ZMIANY/COMMIT: Badany stan d3d4b15846ddd777a3060286653eab9cc42e3656 (gałąź claude-wip/d5-en-gb). Merge-base z bazą 7ad1707bb zgodny z dispatchem. Diff 25 plików, +417/−165, w allowliście: locales/en (15 plików .ftl, 123 zmienione linie); src-tauri/frontend-v2: src/controller/newGameCatalog.ts, src/controller/newGameQueries.ts, src/controller/newGameCatalog.test.mjs, src/i18n/i18n-en-gb.test.mjs (nowy, 57 linii), tools/dom-harness/i18n-dto-marker.test.mjs, tools/i18n-plural-odmiana.test.mjs, tools/i18n-dto-text-fields.klasy.json; 3 pliki runs/ (00, 10, 12). Brak zmian w locales/pl, rust-port/ i gra/. FC nie zmienił kodu; jedynym zapisem FC jest ten raport.
TESTY: patrz sekcja 2 (kryteria K1) i sekcja 3 (bramki). Wszystkie wymienione bramki przechodzą; jedyne pominięcie to G6 (CI po pushu, push nie wykonany).
BLOKADY: Brak blokad technicznych. Niemierzalne na tym etapie: G6 (przebieg CI po pushu; push zakazany dla FC/Operatora, CI prowadzi dział), patrz sekcja 2.
RUNDY: 1/5. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: nie.
NASTĘPNY KROK: Integracja orkiestratora po bazie wskazanej w dispatchu (gałąź poz. 62; FC tej gałęzi nie sprawdzał), bez push i deployu bez osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## 1. Orzeczenie per zarzut

Zarzut 1 — NAPRAW (zarzut trafny, poprawka obecna w badanym stanie).
- Ścieżka potwierdzona: src-tauri/frontend-v2/src/ui/newGameFlow.ts:2591-2594 (`t('ng-load-error', { message })` z `error.message`), locales/en/newgame.ftl:24 (`ng-load-error = Could not read the start data from the engine: { $message }`). Komunikaty z newGameCatalog.ts i newGameQueries.ts docierają do ekranu gracza w stanie błędu.
- Korekta zdania G3 Operatora: teza „nie znaleziono zaszytych widocznych literałów” była fałszywa, bo przed poprawką takie literały istniały w tych dwóch plikach. Treść raportu Operatora nie była czytana (katalog raportów poza zakresem FC), więc sam zapis korekty w raporcie nie został zweryfikowany.
- Numery linii z odpowiedzi zgadzają się z diffem: newGameCatalog.ts 176, 214, 217, 221, 224, 226, 310, 410, 420, 422, 428, 432, 546, 552; newGameQueries.ts 94, 124, 132, 135, 138, 142, 146, 150, 154, 158, 162, 166, 174, 181, 189, 194. Identyfikatory (civilizationId, civilizationName, civKey, get_new_game_catalog) nietknięte.
- Testy: newGameCatalog.test.mjs linie 602, 631, 666-669, 673 zsynchronizowane; newGameQueries.test.mjs bez zmian; 22/22 przechodzi.
- Po poprawce w tekstach tych plików nie ma „civiliz” ani „catalog”. Zostały wyłącznie identyfikatory i komentarze.

Zarzut 2 — ODDAL (zmiana kodu Rust poza zakresem; jawna lista poprawna).
- Allowlista dispatchu wyklucza zmiany Rust poza testami porównującymi tekst EN, więc kod nie był zmieniany (git diff rust-port/ pusty).
- Lista z odpowiedzi zweryfikowana w repo: bridge.rs:643, 735, 757 (civilization); bridge.rs:1060, 2313 (catalog); types.rs:77, 84, 90, 94, 97, 103, 107, 294 (civilization). Każda pozycja jest realnym angielskim tekstem z US-pisownią lub „catalog”.
- Test bridge.rs:2656 porównuje prefiks z komunikatem z bridge.rs:757 i nie był zmieniany.
- Uwaga, nie blokuje: w pięciu innych plikach engine są trafienia „civilization” (civ_matrix.rs:1365, city_capture_apply.rs:226, playable_owner_labels.rs:6 i :44, playable.rs:1121, ai_turn_purchase.rs:138). To identyfikatory, komentarze doc lub wpis tabeli diagnostycznej, nie tekst gracza. Nie wymagają wpisu na liście.
- Rekomendacja (osobny temat, poza tym): komunikaty bridge.rs i types.rs mogą trafić na ekran gracza przez ścieżkę ng-load-error przy błędzie odczytu startu. Warto zaplanować osobną zmianę pisowni w Rust.

Zarzut 3 — NAPRAW (zarzut trafny, poprawka obecna w badanym stanie).
- tools/i18n-dto-text-fields.klasy.json:104, pole dowod: „Stone Age — civilisations available: 15”. JSON poprawny (json.load bez błędu).
- tools/dom-harness/i18n-dto-marker.test.mjs:40 oczekuje „civilisations”; test przechodzi w przebiegu 79 plików.
- Nit: json:26 cytuje stary tekst („Normal civilization parameters”) jako dowód „przed poprawką”. To historia, nie oczekiwany tekst, więc nie wymaga zmiany.

## 2. Kryteria końca K1 zmierzone na d3d4b15846ddd777a3060286653eab9cc42e3656

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| G1: wszystkie wartości locales/en przejrzane; Labour, Defence, Armour, favour, colour, honour, centre, neighbour, grey, travelled, catalogue; -ise/-isation; bez zmian nazw własnych, kluczy, zmiennych, tytułu | Słownik 2034 unikalnych słów z 21499 tokenów wartości (24 pliki .ftl, bez komentarzy i placeholderów `{...}`). Przegląd ręczny plus grep wzorców US (-ize, -yze, -or, -ense, -og, -ll, -er, -ter, -ogue). Wynik: 0 amerykańskich form. Trafienia to już formy brytyjskie: armour, defence, labour, honour, favourable, neighbouring, centre, grey, catalogue, civilisation, realised. Słowa travelled i colour nie występują w wartościach. Pary z diffu nie dotykają kluczy ani zmiennych (g2.py). Tytuł gry bez zmian. | spełnione |
| G2: zmienia się tylko pisownia, każda różnica to para z listy; PL bez zmian | `python3 -I g2.py` (przed 7ad1707bb, po d3d4b158): 24 pliki, identyczna liczba linii, 123 zmienione linie, 6 typów par: civilization→civilisation 75, civilizations→civilisations 25, labor→labour 15, defense→defence 8, armor→armour 2, catalog→catalogue 2. Cztery linie z `civilization's` skrypt zgłosił jako anomalię; ręcznie potwierdzono, że to tylko pisownia. `git diff --stat` dla locales/pl: 0 plików. | spełnione |
| G3: angielskie teksty poza locales/en widoczne dla gracza ujednolicone albo wypisane z powodem | grep bez limitu po src/ (bez testów) pod kątem civiliz i catalog w tekstach: 0 widocznych. newGameCatalog.ts i newGameQueries.ts: 0 w tekstach. Literały US w src (bez CSS, id i kluczy): 0. Ścieżka ng-load-error potwierdzona (zarzut 1). Rust: 10 pozycji z zarzutu 2 wypisanych z powodem; pozostałe 5 plików engine to identyfikatory i komentarze. | spełnione (Rust poza allowlistą, wypisane z powodem) |
| G4: test krótkiej listy par po całych słowach, komunikat plik/klucz/słowo/forma, do 80 linii, mutacja czerwieni, słowa podobne nie są trafieniami | `node --test src/i18n/i18n-en-gb.test.mjs`: 2/2 pass. Plik 57 linii, tablica PAIRS 69 par, bez słownika zewnętrznego i bez listy wyjątków. Mutacja: dopisanie „Labor and Defense and civilization in colour” na końcu locales/en/common.ftl, test czerwony: `common.ftl:81 key "fc-mutation-1" word "Labor" -> use "Labour"` (oraz Defense i civilization). Plik przywrócony kopią; `git status locales` czysty. Test 2 potwierdza brak trafień dla laboratory, size, raise, defensive. | spełnione |
| G5: testy i manifesty z oczekiwanymi tekstami EN zaktualizowane, bez poluzowania porównań | `node --test` na 79 plikach *.test.mjs: 724 testy, 723 pass, 0 fail, 1 skipped (diff frontendu nie dodaje „skip”). Zmiany asercji wyłącznie podmiany EN: newGameCatalog.test.mjs (602, 631, 666-669, 673); i18n-dto-marker.test.mjs (2 asercje); i18n-plural-odmiana.test.mjs (2 linie). Brak zmian regex i tolerancji. `harness:newgame`: oczekiwane=139 known_bug=6 nieoczekiwane=0. | spełnione |
| G6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO | Niemierzalne na tym etapie: push zakazany dla FC i Operatora, CI prowadzi dział. Wpisane NIE WYKONANO; nie jest to powód DECISION_REQUIRED. | niemierzalne (powód: brak pushu z zakresu FC) |
| Procedura: korekta zdania G3 w raporcie Operatora | Niemierzalne przez FC: katalog raportów poza zakresem tej weryfikacji. Merytoryczną tezę korekty potwierdzono (zarzut 1). | niemierzalne (powód: zakres FC) |

## 3. Bramki z dispatchu (wszystkie na d3d4b158)

- `npm run typecheck` (tsc --noEmit): rc 0.
- `npm run typecheck:harness`: rc 0.
- `npm run check`: rc 0. Obejmuje check-no-logic-imports, verify-pin-copies, verify-repin-ui2-copies, verify-repin-ui3-copies (pin 9b019a7d8, kopii 11, niezgodnych 0), verify-repin-r4-exclusions (2296 wyłączeń, niezgodnych 0), verify-port-completeness (bez wpisu 0). Repiny ui2 i ui3 sprawdzone tymi skryptami.
- `npm run test:i18n`: 7/7 pass.
- `npm run harness:i18n` (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright): WYNIK PASS.
- `npm run harness:i18n:mutate`: 32 mutacje, wszystkie CZERWONE zgodnie z oczekiwaniem, 0 zielonych.
- `npm run harness:newgame`: oczekiwane=139 known_bug=6 nieoczekiwane=0.
- `node --test` wszystkich 79 plików *.test.mjs: 724 testy, 723 pass, 0 fail, 1 skipped.
- newGameCatalog.test.mjs + newGameQueries.test.mjs: 22/22 pass.
- `cargo +1.100.1 test --locked` w rust-port/i18n (prywatny CARGO_TARGET_DIR, usunięty po bramce): 6 passed, 0 failed.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 7ad1707bb…`: 0 trafień, 98 dodanych linii w 6 plikach. Uwaga: bez --base skrypt kończy się kodem 2 („--base is required”), to nie jest błąd kodu. Jego test check-new-code-en.test.mjs: 60/60.
- `git diff --check 7ad1707bb..HEAD`: rc 0.
- Nie uruchamiano rust-port/engine (poza zakresem bramek dispatchu).

## 4. Uwagi (nie wymagają poprawki przed integracją)

- Lista PAIRS ma 69 par w 25 liniach. Mieści się w „krótkiej liście” z dispatchu; nie ma listy wyjątków.
- Komentarze w locales/en nadal używają US („# Civilization step.”, newgame.ftl:42, 59, 165). To nie są wartości widoczne dla gracza, więc G1 ich nie obejmuje.
- Test G4 łapie tylko słowa z PAIRS. Pełną kontrolę wartości wykonano osobno (słownik 2034 słów, sekcja 2, G1).
- Asercje w dom-harness przepisano na angielskie komunikaty (np. „starting epoch translated”). Zgodne z zasadą „kod i komentarze po angielsku”.
- Baza integracji wg dispatchu to gałąź poz. 62. FC tej gałęzi nie sprawdzał; orkiestrator musi potwierdzić zgodność przed integracją.
- Rekomendacja: osobny temat na pisownię w komunikatach Rust (zarzut 2).

## 5. Ślady

- Logi bramek: /tmp/claude-0/s/978716030049/scratchpad/fc-e-d5/ (alltests.log, cargo-i18n.log, cne2.log, harness-newgame.log, h18n.log, h18nm.log, g2.py, words.txt).
- Worktree FC /tmp/claude-0/s/978716030049/scratchpad/fc-E-D5-I18N-EN-GB-20261224-r1 (detached d3d4b158) usunięty po zakończeniu weryfikacji.
