STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Rozstrzygnąć zarzuty 1–4 wobec rundy 5 (odpowiedzi w 28-obrona-r5.md), zmierzyć K1–K3 ponownie na e03c5b337471066056eba90fd1806c441d298e25 i wydać werdykt Final Control.
ZMIANY/COMMIT: brak zmian w kodzie i commitów. Zapisany tylko ten raport. Worktree FC `fc-1-PANELE-MONTAZ-20261231-r5` (detached na e03c5b3374) usunięty. Zakres diffu: baza 45642ad8c9acbe0afa4d58f06ee129507a2dde03 .. e03c5b3374 (14 plików): `locales/en/ui-city.ftl`, `locales/en/ui-city2.ftl`, `src-tauri/frontend-v2/src/main.cityPanel.test.mjs`, katalog runu. Allowlista (frontend-v2, locales pl/en, katalog runu) zachowana; `gra/` nietknięte; brak zmian w `src/` poza testem. Merge-base z `origin/main` = a6133784413cbb61ae141f427957c72627bfbce8.
ŹRÓDŁA: dispatch `00-dispatch.md` odczytany z lokalnej gałęzi `claude-wip/d5-panel-miasta` (na `origin/rust-port-wip/civ3-claude-20261220` katalog runu nie istnieje). Plik zawiera tylko dopisek rundy 2 (brak dopisków rund 3–5). Kryteria: K1–K3 z dispatchu oraz dopisek r2.

WERYFIKACJA ZARZUTÓW (numer = numer zarzutu):

1. NAPRAW. Zarzut jest częściowo nietrafny i częściowo prawdziwy. Pozycja „wizualna weryfikacja w przeglądarce nie była wykonana” nie zniknęła z `26-operator-r5.md` (jest w BLOKADY pkt 4, linia 52), ale została zlana z decyzją o wartości `Output:`/`Production`, nie jest oznaczona jako otwarta blokada i nie wskazuje R-PROC-AUTOBOT §9 pkt 6. Odpowiedź w 28 (B1) przywraca ją jako OTWARTĄ. Tego jednak nie wystarcza: patrz ustalenie 1 poniżej (§9 pkt 6 nie jest spełniony).
2. NAPRAW. Zarzut trafny. `26-operator-r5.md` pkt 2 nie mówi wprost, że wartość EN `Output:` ma dowód tylko z przeglądu. Zweryfikowano: `main.cityPanel.test.mjs:784-785` deklaruje brak klucza w stanie testu; zrzut `23-d5-dump-K1-PO.json` ma EN `Output:` 0 wystąpień; `src/gpu3d/testdata/city-panel.json` nie zawiera `"conv` (grep: 0); `k01b-r.ts:301` renderuje `k01b-r-prod` tylko przy konwerterze. Odpowiedź 28 (B2) dopisuje to wprost.
3. NAPRAW. Zarzut trafny: r4 BLOKADA 5 (znacznik `tools/dom-harness/i18n-dto-marker-entry.ts`) nie pojawia się w r5 bez wyjaśnienia. Dispatch r2 dopuszcza zrzut DOM jako alternatywę („albo zrzuć tekst DOM z testu montażu”). Zrzut istnieje: test `dump:` w `main.cityPanel.test.mjs:832`, pliki `19-d5-dump-K1-PRZED.json` (108482 B) i `23-d5-dump-K1-PO.json` (108528 B). Odpowiedź 28 (B5) zamyka to jawnie.
4. NAPRAW (nit). Łańcuch potwierdzony: `controller/cityPanelMount.ts` → `controller/cityPanelWiring.ts:26` → `controller/k09aWiring.ts:25` (`setMapHudChromeSuppressed` z `ui/hud`) → `ui/hud.ts` importuje `diplomacyAudience` (:77), `scienceHubHud` (:82), `empireOverlayHud` (:112). Te moduły są ewaluowane w runtime bez montażu. Odpowiedź 28 (B6) dopisuje to.

USTALENIE GŁÓWNE (przyczyna FAIL):
- R-PROC-AUTOBOT §9 pkt 6(a) (granica nienaruszalna, „bezwarunkowo, na każdej ścieżce”): temat wizualny/UX bez realnej weryfikacji w przeglądarce jest FAIL. Zrzut ma być z żywego Chromium przez Playwright, nie sam jsdom ani test kontraktowy. Temat zmienia widoczny tekst panelu miasta w EN (`Prod.` → `Production` w zakładkach produkcji, `Output:` w karcie konwertera), czyli układ UI. Jedyny dowód to test JSDOM (`main.cityPanel.test.mjs:4` importuje `jsdom`) i zrzut tekstu, nie zrzut ekranu. Operator (26 pkt 4, 22 BLOKADA 7) i Obrona (28 B1) stwierdzają, że weryfikacji nie wykonano.
- Dopuszczenie B1 „jawnie przyjęte przez właściciela jako ryzyko” (28 B1) jest sprzeczne z §9 pkt 6, który jest bezwarunkowy. Właściciel nie może zwolnić z tej granicy w tym temacie. Może najwyżej uznać temat za niewizualny, a to wymaga uzasadnienia i nie jest zrobione.
- Mutacja (wymagana przez §9 pkt 6 „dowód nietautologiczności”) jest wykonana i działa: patrz TESTY. To nie zastępuje zrzutu z przeglądarki.

WYNIK K1–K3 (pomiar na e03c5b3374):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: pomiar PRZED panelu miasta EN i PL (liczby i lista tekstów) | `python3 -I` na `19-d5-dump-K1-PRZED.json`: PL unikalnych 157 (594 tekstów z polskimi znakami), EN unikalnych 155 (0 z polskimi znakami), EN `Prod.` 9 wystąpień. Wariant DOM zamiast znacznika, dopuszczony dispatchem r2 | spełnione (wariant DOM) |
| K1: spis paneli zamontowanych (plik:linia) | `git show e03c5b3374:src-tauri/frontend-v2/src/main.ts`: `:34` import `createCityPanelHost`, `:365` `createCityPanelHost(...)`, `:167`/`:311` lista dyplomacji (`createDiploListPanel`), `:325` `cityPanelHost.open`, `:161` komentarz „Other panels stay unmounted”. Grep po `main.ts` na `mountEmpireDetailPanel`, `showDiplomacyPanel`, `showSciencePicker`, `scienceHubHud`, `showCultureOverlay`, `showHud` daje 0 trafień. Imperium, dyplomacja pełna i nauka: niezamontowane | spełnione |
| K2: teksty frontendu przeniesione na klucze (PL dosłownie z weba) | Dump PO, EN: 0 tekstów z polskimi znakami; test `the EN panel repeats no Polish text…` (CITY_WITH_UNITS, 9 zakładek) przechodzi. Polskie stałe `AUTO_BUILD_DISABLED_HINT` i `CITY_SIEGE_RECRUIT_BLOCK_PL` (`k-ui3e-web.ts:37,50`) są mapowane przez `valueLabel` (`i18nValues.ts:37-38`). W diffie zakresu tematu NIE ma zmian w `src/` poza testem: przeniesienie kluczy poprzedza ten temat (baza 45642ad). Zgodności PL z webem (`gra/`) nie zmierzono (zgodnie z zakazem tematu nie czytano `gra/` poza `git show`, a sprawdzenia nie wykonano) | częściowo: pomiar EN spełniony dla jednego stanu miasta; „PL z weba” niezmierzone |
| K2: teksty z silnika spisane z plik:linia | Zweryfikowano w `e03c5b3374`: `rust-port/engine/data/units.json:3` (Wojownik), `:299` (Zwiadowca), `buildings.json:3` (stolarnia), `city-names-pools.json:120` (Rzym), `civs.json:181` (Rzym). Wszystkie zgodne z raportem | spełnione |
| K3: test PL/EN | `node --test src/main.cityPanel.test.mjs`: tests 28, pass 27, fail 0, skipped 1 (dump bez `D5_DUMP_FILE`) | spełnione |
| K3: mutacja czerwieni | Tymczasowo `cityPanelSections.ts:234` `t('k07b-p1-szczegoly')` → `'Szczegóły'`; `--test-name-pattern="the EN panel repeats no Polish"`: `not ok 1`, fail 1. Przywrócono (`git checkout`, `git status` czysty) | spełnione |
| K3: `npm run typecheck` | exit 0 | spełnione |
| K3: `npm run check` | exit 0 | spełnione |
| K3: `npm run test:i18n` | exit 0 | spełnione |
| K3: `npm run harness:i18n` | exit 0, `WYNIK: PASS` | spełnione |
| K3: `npm run harness:newgame` | exit 0; `run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0` | spełnione |
| K3: `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs` | tests 280, pass 275, fail 0, skipped 5 | spełnione |
| K3: KOD-EN (`tools/i18n/check-new-code-en.test.mjs`) | tests 122, pass 122, fail 0 | spełnione |
| K3: `git diff --check` | exit 0 dla 45642ad..e03c5b3374 | spełnione |
| r2: liczby przed i po | EN unikalnych 155 → 154; EN `Prod.` 9 → 0; EN `Production` 104 → 113; PL bez zmian (157; `Prod.` 9 bez zmian). Odczyt z plików dump | spełnione |
| Granica §9 pkt 6(a): weryfikacja w przeglądarce (Playwright, Chromium) | Nie wykonana (potwierdzone w 22 BLOKADA 7, 26 BLOKADY 4, 28 B1). FC nie wykonuje poprawek i nie uruchamiał Playwright | NIESPEŁNIONE |
| Granica §9 pkt 1 (brak `npm run build/dev` w `gra/`) | Diff zakresu nie dotyka `gra/`; uruchomiono wyłącznie skrypty `npm` w `src-tauri/frontend-v2` (bez `build`/`dev`). cargo nie uruchamiano | spełnione |

Kryteria niezmierzone: zrzut z przeglądarki (Playwright) nie był mierzony przez FC; to nie jest kryterium K1–K3, ale wymóg §9 pkt 6 (patrz wyżej). Zgodność PL z webem (K2) nie była mierzona. Powód: wymaga porównania z `gra/` przez `git show` i nie była częścią zakresu weryfikacji tego etapu.

WERDYKT PER ZARZUT:
- Zarzut 1: NAPRAW (przywrócono jako otwartą B1), ale wymaga wykonania weryfikacji, a nie akceptacji ryzyka.
- Zarzut 2: NAPRAW (B2 wprost).
- Zarzut 3: NAPRAW (B5, zrzut DOM).
- Zarzut 4: NAPRAW (B6, nit).
- Decyzje właściciela (nie są zarzutami, lecz otwartymi pozycjami): B2 (akceptacja `Output:`), B3 (nazwy z danych silnika: Rzym, Wojownik, Zwiadowca, stolarnia), B4 (zakres jednego stanu miasta) → DO DECYZJI CZŁOWIEKA.

WERDYKT ZBIORCZY: FAIL, z powodu §9 pkt 6(a). Pozostałe bramki K3 i pomiary K1 są zielone i zgodne z raportami.

USTALENIA DO NAPRAWY (dla Operatora, ten sam ID, kolejna runda):
1. Wykonać weryfikację w żywym Chromium przez Playwright dla zakładek produkcji EN (`Production`, `Output:`, układ) na tym samym stanie CITY_WITH_UNITS albo na stanie z konwerterem; zapisać zrzut ekranu w katalogu runu i wskazać plik:linia. Wykazać nietautologiczność mutacją widoczną na zrzucie. Bez tego nie ma PASS (§9 pkt 6(a)). Nie przyjmować „ryzyka właściciela” jako zastępstwa.
2. Usunąć z 28 B1 wariant „albo jawnie przyjęte przez właściciela jako ryzyko”, bo §9 pkt 6 jest bezwarunkowy.
3. Dopisać do BLOKADY w raporcie rundy 6 wprost: K2 w zakresie tego tematu nie zmienia `src/` (przeniesienie kluczy poprzedza temat), a zgodność PL z webem nie była mierzona.
4. Dopisać w raporcie, że Playwright nie był uruchamiany w r5 i że JSDOM ma brak layoutu (komentarz w `main.cityPanel.test.mjs:33`), więc zrzut tekstu nie dowodzi układu.
5. Nit (B6): już uwzględnione; nie wymaga zmiany kodu.

BLOKADY (do decyzji i wykonania, nie ukrywać):
- B1 (§9 pkt 6): brak weryfikacji w przeglądarce. OTWARTA, blokuje PASS.
- B2 (decyzja właściciela): wartość EN `Output:` dla `k01b-r-prod` (`locales/en/ui-city.ftl:62`, `k01b-r.ts:301`) ma dowód tylko z przeglądu. DO DECYZJI CZŁOWIEKA.
- B3 (decyzja właściciela): nazwy z danych silnika (Rzym: `city-names-pools.json:120`, `civs.json:181`; Wojownik: `units.json:3`; Zwiadowca: `units.json:299`; stolarnia: `buildings.json:3`) zostają po polsku w EN. DO DECYZJI CZŁOWIEKA.
- B4 (decyzja właściciela): pomiar obejmuje jeden stan miasta (CITY_WITH_UNITS), bez konwerterów i kolejki. DO DECYZJI CZŁOWIEKA.
- B5 (zamknięta): pomiar znacznikiem nie wykonany; K1 zamknięte zrzutem DOM (wariant z dispatchu r2).
- B6 (nit, informacyjnie): łańcuch `hud.ts` (`diplomacyAudience`, `scienceHubHud`, `empireOverlayHud`) ewaluowany w runtime bez montażu.

RUNDY: 5/10 (ta runda to Final Control rundy 5; limit nie osiągnięty).

NASTĘPNY KROK: Runda 6 Operatora (ten sam ID): zrzut Playwright EN z mutacją (B1) i poprawki z pkt 2–4 powyżej. Potem Evaluator i Final Control. Decyzje właściciela B2–B4 przed integracją. Orkiestrator nie integruje.

DEPLOY/PUSH: NIE WYKONANO
