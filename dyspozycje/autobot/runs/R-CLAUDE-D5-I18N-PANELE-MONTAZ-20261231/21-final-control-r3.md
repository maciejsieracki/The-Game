# 21 — Final Control, runda 3/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: W grze EN zamontowany panel miasta nie pokazuje polskich tekstów (pomiar znacznikiem, rejestr D5 poz. 66).
ZMIANY/COMMIT: badany stan 2135d81950ab47ba9d65d0cb4cbe692c28cc72fa (gałąź claude-wip/d5-panel-miasta). Merge-base z bazą 45642ad8c9 potwierdzony (baza jest przodkiem HEAD). Zakres diffu 45642ad8c9..HEAD mieści się w allowliście: locales/en/ui-city.ftl, locales/en/ui-city2.ftl, src-tauri/frontend-v2/src/main.cityPanel.test.mjs, katalog runu. Brak zmian w gra/. `git diff --check` czysty. Nic nie commitowano w ramach tej rundy.
TESTY: (wszystkie z worktree świeżo utworzonego na 2135d81950, po `npm ci` w src-tauri/frontend-v2)
- `npm run typecheck`: exit 0
- `npm run check`: exit 0
- `npm run test:i18n`: 7/7 pass
- `node --test src/main.cityPanel.test.mjs`: 27/27 pass (w tym test „EN panel repeats no Polish text … in every tab” i test „a new language changes every text …”)
- `npm run harness:i18n`: WYNIK PASS (wyjątki użyte 64, stale 64 — patrz uwagi)
- `npm run harness:i18n:mutate`: 32 mutantów, 32 CZERWONY (oczekiwane), 0 przeżyło
- `npm run harness:newgame`: exit 0 (liczniki RÓŻNICE to wartości bazowe, nie dotyczą zmienionych plików)
- `node --test tools/*.test.mjs`: tests 207, pass 202, fail 0 (wariant `node --test tools/` z katalogiem daje ERR_TEST_FAILURE przy wywołaniu Node; niezależne od diffu)
- KOD-EN (`node tools/i18n/check-new-code-en.mjs --mode error --base 45642ad8c9 … --push --check-merged-side`): exit 0, 0 trafień; `check-new-code-en.test.mjs`: 122 pass
- Cargo i aplikacja natywna: nie uruchamiane (brak zmian w Rust; zakaz natywnej aplikacji z dispatchu)

## Tabela K1 (kryteria z dispatchu i dopisków rund 2 i 3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: pomiar PRZED panelu miasta w EN i PL (liczby i lista tekstów) | `runs/…/19-d5-dump-K1-PRZED.json` w commicie 2135d81950: pl 9 zakładek / 1183 tekstów, en 9 zakładek / 1183 tekstów (zrzut PRZED, zapisany w runie) | spełnione (zrzut w repo; generator zrzutu nie jest zapisany — zob. zarzut 3) |
| K1: pomiar PO w EN i PL na stanie 2135d8 | test pary PL/EN (`main.cityPanel.test.mjs`, 9 zakładek, fixture CITY_WITH_UNITS): `shared=[]` i zbiór nazw silnika równy ENGINE_NAMES | spełnione dla jednego stanu fixture; patrz zarzut 2 i 4 (residuum k01b-r-prod poza fixture) |
| K1: spis zamontowanych paneli (plik:linia) | `grep` importów w `src-tauri/frontend-v2/src/main.ts`: zamontowany jest `createCityPanelHost` (import main.ts:34, wywołania `cityPanelHost.open/redraw/refresh` od main.ts:325). Imperium, dyplomacja i nauka nie mają importów montujących w main.ts (nie zweryfikowano szczegółowo każdego modułu). Spisu w commicie nie czytano (katalog raportów poza zakresem FC) | częściowo — panel miasta spisany; pozostałe panele do potwierdzenia przez operatora |
| K2: teksty frontendu przeniesione na klucze (PL dosłownie z weba) | test pary PL/EN przechodzi; harness:i18n PASS; ALE `locales/en/ui-city.ftl:62` = `k01b-r-prod = Prod.:` (ta sama wartość co PL `locales/pl/ui-city.ftl:62`); klucz używany w `src/ui/cityPanel/k01b-r.ts:301` (etykieta „bld-owned-conv-label”, gdy miasto ma budynek z konwersją) | niespełnione (residuum polskiego tekstu w EN) |
| K2: teksty z silnika spisane z plik:linia dla właściciela | zweryfikowano: Rzym `rust-port/engine/data/city-names-pools.json:120` (i `civs.json:181`), Wojownik `units.json:3`, Zwiadowca `units.json:299`, stolarnia `buildings.json:3` — zgodne z komentarzem testu | spełnione |
| K3: test PL/EN | 27/27 cityPanel, 7/7 test:i18n | spełnione |
| K3: mutacja czerwieni | harness:i18n:mutate 32/32 CZERWONY | spełnione |
| K3: npm typecheck | exit 0 | spełnione |
| K3: npm check | exit 0 | spełnione |
| K3: harness:i18n | WYNIK PASS | spełnione |
| K3: harness:newgame | exit 0 | spełnione |
| K3: node --test tools | 207 tests, 202 pass, 0 fail (wariant z katalogiem: ERR_TEST_FAILURE — wada wywołania, nie testów) | spełnione w wariancie z plikami |
| K3: KOD-EN | check-new-code-en exit 0, 0 trafień; testy 122 pass | spełnione |
| K3: git diff --check | czysto | spełnione |

Niemierzalne w zakresie FC: spis wszystkich paneli z dispatchu K1 (imperium, dyplomacja, nauka) w pełnej postaci plik:linia — wymaga przeczytania raportów w katalogu runu, czego FC nie robi.

## Orzeczenia per zarzut

1. ENGINE_NAMES (test zakłada, że nazwy silnika zostają w EN): DO DECYZJI CZŁOWIEKA. Teza zarzutu jest prawdziwa: test asserts `Rzym`, `Wojownik`, `Zwiadowca`, `stolarnia` jako wyjątek. Komentarz nad ENGINE_NAMES nazywa to otwartą decyzją właściciela, a nie podjętym rozstrzygnięciem. Zielony test nie oznacza spełnienia celu, więc wpis w BLOKADACH.
2. „Prod.” w EN i komentarz: NAPRAW (częściowo wykonane w 2135d81950). Wybrano wariant „zmienić wartość EN na Production”: `locales/en/ui-city.ftl:11` i `locales/en/ui-city2.ftl:559` mają teraz „Production”, wyjątek `text === 'Prod.'` usunięto, komentarz poprawiono. Pozostała jednak identyczna wartość polska w innym kluczu: `locales/en/ui-city.ftl:62` `k01b-r-prod = Prod.:` (EN = PL). Ten klucz jest renderowany w `src/ui/cityPanel/k01b-r.ts:301`, a test go nie obejmuje (zob. zarzut 4). Naprawa: w `locales/en/ui-city.ftl:62` wstawić angielską wartość (np. „Production:”) i sprawdzić, że żaden klucz EN nie ma wartości równej PL poza cognatami i liczbami.
3. Dowód pomiaru K1 poza repo: NAPRAW (wykonane). Zrzut `19-d5-dump-K1-PRZED.json` jest w katalogu runu w commicie 2135d81950. Brak zapisanego skryptu generującego zrzut; przed integracją warto dopisać skrypt lub komendę w runie, żeby zrzut dało się odtworzyć.
4. Pokrycie K2 (tylko CITY_WITH_UNITS, bez budynków i kolejki): NAPRAW. Test i komunikat („in every tab”) opisują jeden stan. Zarzut jest potwierdzony: residuum z zarzutu 2 leży w stanie z budynkiem z konwersją, którego fixture nie obejmuje. Wymagane: fixture ze stanem budynku/kolejki albo jawna notatka w raporcie i w komentarzu testu, że wynik dotyczy jednego stanu.

## Uwagi (nie blokują orzeczenia)

- `harness:i18n` raportuje `wyjątki użyte: 64 (stale: 64)` i PASS; tabela pokazuje sceny panelu miasta (city-exit-footer, city-section-title, city-build-list, city-build-list-rival) z „app odświeża: NIE” i niezerowym „PL po EN”. Plik `tools/dom-harness/i18n-panels.exceptions.json` nie jest w allowliście tego tematu i nie był zmieniany; traktuję to jako stan wyjściowy harnessu, nie wadę tego diffu.
- `node --test tools/` (z katalogiem) kończy się ERR_TEST_FAILURE przy wywołaniu; wariant z plikami przechodzi.

## BLOKADY

- Decyzja właściciela: czy nazwy z silnika (Rzym, Wojownik, Zwiadowca, stolarnia) mają być tłumaczone w EN (zarzut 1; źródła plik:linia w komentarzu testu).
- Residuum polskiego tekstu: `locales/en/ui-city.ftl:62` (`k01b-r-prod = Prod.:`) i brak pokrycia stanu z budynkiem (zarzuty 2 i 4).
- Panele imperium, dyplomacja, nauka: nie zweryfikowano pełnego spisu montażu (plik:linia) w zakresie FC.

## RUNDY

3/10. Kolejna runda: naprawa zarzutów 2 (k01b-r-prod), 4 (stan z budynkiem albo jawna notatka) i dopisanie skryptu zrzutu K1 (zarzut 3 już spełniony tylko zrzutem).

## NASTĘPNY KROK

Runda 4 (Operator, ten sam TEMAT): zmienić `locales/en/ui-city.ftl:62` na angielską wartość, dodać do testu PL/EN stan z budynkiem z konwersją produkcji (albo jawną notatkę o zakresie), dopisać komendę odtwarzającą zrzut K1 w runie. Następnie Evaluator i Final Control z tym samym ID. Zarzut 1 zostaje do decyzji właściciela i nie blokuje runy technicznej.

DEPLOY/PUSH: NIE WYKONANO
