# FINAL CONTROL, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: Gracz otwiera panel własnego miasta jak w web i widzi prawdziwe dane silnika, a gdzie ich nie ma, jawne „brak danych”. Runda 3: zielona, prawdziwa bramka harness:i18n.
ZMIANY/COMMIT: oceniony stan 7742c228573e9bd91a2b9fc0424f89e320f03cc0; merge-base = baza rundy d334e0ba47331c56cbb7df55cf460a3b61ae2b47. Final Control niczego nie zmienił w kodzie.

Zakres rundy zgodny z allowlistą: 4 pliki tools/dom-harness (i18n-panels.mjs, i18n-panels-entry.ts, i18n-panels.exceptions.json, mutate-i18n-panels.mjs), src/main.cityPanel.test.mjs i katalog runu. Kod gry, Rust, gra/, rust-port/ i .github/ bez zmian w tej rundzie. Runda 2 (a528209c72..97f4de1fbd) też mieści się w swojej allowliście.

## Zarzuty

1. ODDAL (naprawione). harness:i18n ma kod 0. Reguła K2 dalej działa, sprawdzone trzema własnymi mutacjami: pusta lista importedNotShown daje kod 1 i dokładnie 7 naruszeń z zarzutu; zbędny importer na liście daje kod 1; import innego widoku (createCityListHud) w main.ts daje kod 1. Wyjątków „stale” jest 79 przed i 79 po, zmieniły się tylko powody. Pozostawienie ich dla 7 widoków jest zgodne z prawdą: prawdziwy main.ts nie wywołuje żadnego z nich.
2. ODDAL (naprawione). Kroki CI powtórzone niezależnie, tabela niżej. Braki mają podany powód.
3. ODDAL (naprawione). Scalenie z 39a21ace77 bez konfliktu, wszystkie bramki frontu zielone, mutacje 32 z 32.

## Kryteria końca

„Test panelu” = src/main.cityPanel.test.mjs, uruchomiony na prawdziwym main.ts w pełnym biegu node --test (670 testów: 669 ok, 0 błędów, 1 pominięty). „cargo” = cargo test --features gpu3d --lib (265 ok, 0 błędów, 7 ignored).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. tabela-panel.md, części (a) i (b) | odczyt pliku: drogi otwarcia i zamknięcia z miejscami web i portu oraz wynikiem; sekcje ze źródłem albo nazwą braku i pozycją | spełnione |
| 2. Montaż w main.ts, dwie drogi otwarcia | test panelu: „a click on an empty own city…”, „"City" in the choice…” ok; cargo: only_an_empty_own_city_opens_the_panel ok | spełnione |
| 3. Żadna wartość nie jest zmyślona | test panelu: „in every tab each number names its field…”, „a garrison that is not fully known…” ok; errors puste | spełnione |
| 4. Przyciski bez rozkazu nieaktywne, z wyjaśnieniem | test panelu: „a button without an order…” ok, 0 wywołań; lista kandydatów jest w tabeli | spełnione |
| 5. Zamykanie, zmiana sesji, spóźnione odpowiedzi, utrata miasta | test panelu: „the player closes…”, „other windows and other games…”, „a panel opened between the storm button…”, „an answer that comes late…”, „a foreign city…” ok | spełnione |
| 6. Odświeżanie w miejscu, bez podwójnych odczytów | test panelu: „a new state repaints the panel in place: same tab, same scroll, one read” ok | spełnione |
| 7. Okno 3D zna stan panelu, kamera wraca | cargo: city_panel_focus_is_saved_once_and_restored, own_city_opens_its_panel_and_the_panel_gets_the_clicks ok; test panelu sprawdza focus i restore; sygnał dla D2-35 i D2-40 opisany w tabeli | spełnione |
| 8. Test od okna 3D do DOM; czerwony po cofnięciu; zrzuty | wspólny fixture testowany w cargo i w teście panelu; własna mutacja (host pomija zdarzenie „open”) → test czerwony, „timeout: panel”; obejrzane zrzuty budowy 1280 i 1920 obok web: układ zgodny, braki widoczne jako „brak danych” | spełnione |
| 9. Wcześniejsze testy zielone, nieosłabione | pełny node --test i cargo jak wyżej; diff rundy 3 nie usuwa żadnego testu ani asercji; zmienione asercje cityPick opisują nowe zachowanie (panel się otwiera) | spełnione |
| 10. Numer linii input.js w tabela-klawisze.md | tabela: input.js:69; w kodzie linia 69 to `function isBattleKey` (także siege_lead.rs:119 i runtime.rs:793 zgodne) | spełnione |
| 11. Przypadki map-press.json obu tematów | porównanie nazw z bazą a528209c72: 23 przed, 23 po, żadnego brakującego; testy Rust i frontu czytające plik zielone | spełnione |
| 12. Panel a marsz | test panelu: „a march under the panel: one read…” ok (4 scenariusze); cargo: a_march_under_the_city_panel_is_told_at_its_end ok | spełnione |
| 13. codeDown i codeUp pod panelem | test panelu: „keys of the 3D window under the panel…” ok; cargo: keys_with_a_code_work_under_the_city_panel_like_those_without w zielonym biegu | spełnione |
| 14. Bramki na nowej bazie, próba z D2-38 | bramki niżej; git merge-tree z origin/…/claude-d2-bitwa-mysz-fc: kod 0, bez konfliktu | spełnione |
| 15. Wyjaśnienia dla gracza PL i EN | odczyt ui-city-panel.ftl PL i EN: brak słów „silnik”, „DTO”, „rozkaz” i nazw pozycji; zrzuty budowy pokazują nowe teksty; źródło nazw budynków opisane w tabeli | spełnione |
| 16. 7 wpisów rozstrzygniętych działaniem main.ts | test panelu: „the views that harness:i18n calls…” ok: 0 wywołań, widok kontrolny powyżej 0; „a new language changes every text…” ok w 9 zakładkach PL → EN → PL; trzy własne mutacje K2 czerwone | spełnione |
| 17. harness:i18n, typecheck:harness, harness:i18n:mutate | kod 0, 0, 0; 32 z 32 mutacji czerwone, przed rundą było 29 | spełnione |
| 18. Pozostałe bramki i przegląd workflow | tsc, npm run check, harness:newgame (nieoczekiwane 0), harness:mapa-duza, harness:newgame-rust-path: kod 0; reszta w tabeli CI | spełnione |
| 19. Próbne scalenia | git merge-tree z 39a21ace77 i 310080a20d: kod 0. Scalone w osobnych worktree: lista dyplomacji: i18n, typecheck:harness, tsc, check, mutacje kod 0, node --test 686 ok, 0 błędów; ekran błędu nowej gry: i18n, typecheck:harness, tsc, check kod 0, node --test 690 ok, 0 błędów | spełnione |

Niezmierzone ponownie: samych zrzutów z Chromium (8, 15) nie robiłem od nowa, oceniłem pliki z runu; kod panelu nie zmienił się od rundy 2. Natywne okna Tauri: NIE_ZMIERZONO (zakaz z dispatchu).

TESTY (pozostałe kroki CI i bramki):

| Krok | Wynik |
|---|---|
| cargo fmt --check; clippy -D warnings z gpu3d i bez (all-targets) | kod 0 |
| rust-port/engine: cargo test --test bridge_contract | 66 ok, 0 błędów |
| node tests/bridge_contract.cjs | PASS |
| strażniki msrv-spojnosc, rust-lint-coverage, cargo-lock-wersje (test i repo) | kod 0 |
| code-language: testy własne | 104 ok |
| code-language: lint dodanych linii (tryb warn) | 18 trafień, krok nie blokuje CI |
| git diff --check | ok |
| scalenie z aktualnym origin wip 32d00a7d6f | bez konfliktu; i18n, typecheck:harness, tsc, check, mutacje kod 0; node --test 670 ok, 0 błędów |
| Windows, Rust 1.88, lint crate'ów spoza tematu | NIESPRAWDZONE: brak środowiska albo temat ich nie zmienia |

cargo uruchomiłem równolegle, bez REQUIRE_GPU=1 i --test-threads=1, jak każe dispatch (--lib), a nie dokładnie jak tauri-gpu3d.yml.

## Uwagi (bez poprawki przed integracją)

- Raport Obrony podaje dla lintu code-language „0 trafień”. Mój bieg na d334e0ba47..7742c22857 daje 18: polskie komentarze i komunikaty w plikach harnessu, które już wcześniej były po polsku, oraz klasa polskich liter w teście. To ostrzeżenia, nie czerwień.
- Licznik wywołań obejmuje drogę przez panel miasta. Inny ekran, który pokaże kartę budynku przez już wpisany importer ui/entityCards/renderer.ts, nie zaczerwieni K2. Temat, który taki ekran doda, musi to sprawdzić sam.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: push na gałąź -fc i integracja orkiestratora; lista dyplomacji potrzebuje commita ff8b8a2255.
DEPLOY/PUSH: NIE WYKONANO
