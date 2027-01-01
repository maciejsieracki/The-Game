# Final Control, runda 3/10: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101

STATUS: FAIL (wada dokumentu tabela.md, kod bez zastrzeżeń; naprawa ograniczona do tabela.md)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (D2-72)
GOAL: Klik widocznego obcego miasta bez zaznaczonej jednostki otwiera w main to samo okno wyboru co web; oba przyciski działają jak w web.
ZMIANY/COMMIT: zakres cccb9d81e3 względem 1c7bfe1f5e (5 plików, wszystkie w allowliście): controller/foreignCityPick.ts, controller/hexInfoSlot.ts, main.mapState.test.mjs, ui/hexInfoPanel.test.mjs, gpu3d/foreign_city_pick.rs. Poza zakresem (sprawdzone): gra/ bez zmian, lib.rs bez zmian, package.json i lock bez zmian. Względem bazy 92c0d6b7c6 w gałęzi są pliki z wip (rust-port/, .github/, runs innych tematów) wniesione scaleniem z rundy 3, zgodnie z dispatchem liczone względem wip.
Świeży worktree fc-BCE-MIASTO-KLIK-20270101-r3 (detached cccb9d81e3) usunięty po pomiarach.

## Odpowiedzi na zarzuty

1. NAPRAW (zrealizowane w cccb9d81e3). Pomiar: `node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD` → exit 0, "new-code-en: 0 hit(s); 0 warning(s)". `grep -rn MIASTO` w trzech wskazanych plikach → 0 trafień. Uwaga niebloku jąca (nit): nowy zapis ID `R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101` nie istnieje w repo (`grep -rl FOREIGN-CITY-CLICK dyspozycje` → brak). To wymyślony identyfikator w komentarzach. Właściwe ID (OBCE-MIASTO-KLIK) zawiera polski rdzeń, więc do komentarzy należy wpisać numer pozycji `D2-72`, który jest poprawny i nie łamie reguły KOD-EN.

2. NAPRAW (kod naprawiony, test czerwieni się po cofnięciu). Pick nie wywołuje onPicked: `hexInfoSlot.ts:78-81` (`pick` → `showAt`, bez `onPicked`). `hexSelection.select()` nie emituje `onHexSelected` (hexSelection.ts:62-73), więc brak ukrytej ścieżki. Mutacja `pick` → `pickAt` w kopii: `node --test src/ui/hexInfoPanel.test.mjs` → `not ok 10`, fail 1. Mutacja `deps.showHex(...)` w `controller/foreignCityPick.ts:96` → `node --test src/main.mapState.test.mjs` → `not ok 22` ("information" at a foreign city...), fail 1. Oba pliki przywrócone, git status czysty.

   Zastrzeżenie do tabela.md (wiersz 6 i akapit "Zgodne"), patrz ustalenie 1 poniżej. Sam kod jest zgodny z zarzutem, dokument nie.

## Ustalenia do naprawy

1. tabela.md, wiersz 6 (Port PO), jest fałszywy w opisie mechanizmu. Pisze: "`main.ts` `showForeignCityHex` -> `hexOutline.select(hex)` + `pickHex(hex)` (ten sam kod co klik w heks: obrys, `fillHexInfo`)". Na cccb9d81e3 nie istnieją `hexOutline` ani `pickHex` (`grep -rn 'pickHex\|hexOutline' src-tauri/frontend-v2/src` → tylko `hexOutlinePath` w hexSelection.ts). Rzeczywisty łańcuch: `main.ts:783` `showForeignCityHex = (hex) => hexSlot?.pick(hex)` → `hexInfoSlot.ts` `pick` → `selection.select(hex)` + `showAt` bez `onPicked`. Wiersz mówi też "ten sam kod co klik", a po poprawce 22ff/cccb9 to już nieprawda: klik wywołuje `onPicked`, Informacja nie. Poprawka: przepisać wiersz 6 na rzeczywisty łańcuch z plik:linia i wpisać, że Informacja nie ustawia celu zakładania (test w hexInfoPanel.test.mjs, test w mapState).
2. tabela.md, akapit "Zgodne" (po sekcji "RÓŻNICE"), pisze "panel pokazuje wiersz miasta (nazwa, właściciel, ludność)". Ta sama tabela w wierszu 6 mówi, że test nie sprawdza wiersza miasta, bo fixture nie ma obcego miasta w klatce. Teza "Zgodne" jest niesprawdzona i sprzeczna z wierszem 6. Poprawka: albo zachować tylko "heks miasta zostaje wybrany", albo dopisać, że wiersz miasta jest sprawdzony tylko w warunku "miasto w klatce" i nie ma na to testu.
3. Komentarze z ID `R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101` (foreignCityPick.ts:3, main.mapState.test.mjs:703, foreign_city_pick.rs:2) odwołują się do nieistniejącego tematu. Zamienić na `D2-72` (nit, nie blokuje kodu).
4. Integracja (informacja, nie blokada tej rundy): wip `origin/rust-port-wip/civ3-claude-20261220` jest teraz na ee23989aed, 91 commitów za parentem scalenia 9d26067210. Przed integracją potrzebne kolejne scalenie z bieżącym wipem. Obecne scalenie 22ff00ffbe zostaje zgodne z dispatchem rundy 3.

## Kryteria końca (K1), pomiar na cccb9d81e3b029ad20fc24cf3d76a91e55a60c83

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1.1 tabela.md: element web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK | `tabela.md` istnieje, 12 wierszy ze statusami ZROBIONE / BRAK (wiersz 7, D6-98) / ZROBIONE z RÓŻNICAMI (wiersz 6). Wiersz 6 opisuje nieistniejące identyfikatory `hexOutline`, `pickHex` i nieprawdziwy mechanizm (ustalenie 1) | NIESPEŁNIONE (treść wiersza 6 i akapitu "Zgodne" niezgodna z kodem) |
| K1.2 test przez prawdziwą trasę (klik okna 3D → zdarzenie → okno w main → przyciski) | `node --test src/main.mapState.test.mjs`: test "information at a foreign city..." przechodzi; mutacja `deps.showHex` → not ok 22 | SPEŁNIONE |
| K1.2a miasto we mgle nic nie zdradza | `cargo test --features gpu3d --lib foreign_city`: 6 passed, w tym `click_on_a_visible_foreign_city_without_selection_offers_the_choice` (asercja `w.refuses(city, "city in the fog")`, map_click.rs:1639) | SPEŁNIONE |
| K1.2b z zaznaczoną jednostką jak dziś | `cargo test ... click_on_a_foreign_city_marches_next_to_it`: ok | SPEŁNIONE |
| K1.2c test czerwieni się po cofnięciu | mutacje jw.: hexInfoPanel not ok 10; mapState not ok 22 | SPEŁNIONE |
| K2 teksty z locales PL i EN | `locales/pl/ui-notices.ftl` i `locales/en/ui-notices.ftl`: po 10 kluczy `cfp-*` (cfp-population, cfp-kicker, cfp-prompt, cfp-info-desc, cfp-no-diplomacy, cfp-audience, cfp-unavailable, cfp-diplomacy, cfp-info, cfp-cancel); `npm run harness:i18n` exit 0 (WYNIK: PASS); `npm run harness:i18n:mutate` exit 0; `npm run test:i18n` exit 0 | SPEŁNIONE |
| K3 istniejące testy nie usunięte ani nie osłabione | względem wip 9d26067210: jedyna zmiana w plikach testowych to rozszerzenie linii `reads` w main.mapState.test.mjs (dodano `openForeignCity`), żaden `test(` nie usunięty. Usunięcie testu "zaznaczenie zasila panel kafla" leży poza tematem (commit 9f284c89, D2-13) | SPEŁNIONE |
| K4 bramki zielone | `node tools/bramki-przed-push.mjs` exit 0 (wszystkie wypisane bramki ZIELONA, w tym i18n-kod-en, frontend-v2-szybkie, frontend-v2-testy-node); `npm run check` exit 0; `npm run typecheck:harness` exit 0; `npx tsc --noEmit` exit 0; `node --test tools/i18n/check-new-code-en.test.mjs` 133 pass 0 fail; `cargo fmt --check` exit 0; `cargo test --features gpu3d --lib` 500 passed, 0 failed, 14 ignored (exit 0); `git diff --check 1c7bfe1f5e HEAD` czysto | SPEŁNIONE (z wyjątkiem clippy, patrz niżej) |
| R3-a scalenie wip --no-ff, konflikt w main.ts rozwiązany | merge 22ff00ffbe, parenty ea791b90 i 9d26067210 (wip w chwili scalenia). Obecny wip jest 91 commitów dalej (ustalenie 4) | SPEŁNIONE |
| R3-b bez nowych funkcji | zakres rundy 3 (1c7bf..HEAD) to 5 plików: poprawka zarzutów, brak nowych tekstów | SPEŁNIONE |

Nie udało się zmierzyć lub pominięto:
- `cargo clippy` z cechą i bez niej: NIE_ZMIERZONO w tej rundzie FC (czas i limit blokady cargo). Zmiana rundy 3 w Rust to dwa komentarze; pełne lib test zielone.
- `cargo test --test bridge_contract`: niewymagany, bo src-tauri/src/lib.rs nie zmieniony (0 zmian względem bazy).
- Natywna aplikacja Tauri i Windows: NIE_ZMIERZONO (zakaz z dispatchu, brak uruchamiania natywnego).

## Dowody narzędziowe (logi)

- /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/fc-r3-bramki.log
- /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/fc-r3-cargo-full.log
- /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/kodEN-r3.txt (ścieżka: /tmp/claude-0/s/463370339795/scratchpad/kodEN-r3.txt)

## Werdykt

FAIL, defenseNeeded=true. Kod obu zarzutów jest poprawny i testowany (w tym mutacje). Wada to fałszywa teza w wymaganym artefakcie tabela.md (wiersz 6 z nieistniejącymi identyfikatorami i mechanizmem sprzecznym z kodem, akapit "Zgodne"). Obrona ma poprawić wyłącznie tabela.md (ustalenia 1-2) oraz komentarze (ustalenie 3) i nie zmienia kodu. Po poprawce: ponowny pomiar K1.1 i `node tools/i18n/check-new-code-en.mjs` (0 warning).

DO DECYZJI CZŁOWIEKA: brak. Integracja wip (ustalenie 4) to zwykła czynność orkiestratora.

ZAKAZY: DEPLOY/PUSH: NIE WYKONANO. Brak push, PR i merge do main. gra/ nietknięte. Kod nie był zmieniany (poza tymczasowymi mutacjami, cofniętymi przez kopię pliku).

NASTĘPNY KROK: Obrona (runda 4 na tym samym ID) → poprawka tabela.md i komentarzy → Final Control rundy 4.
RUNDY: 3/10
