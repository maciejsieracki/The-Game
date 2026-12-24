# 10-operator-r1 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 1/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: patrz sekcja „Zmiany i commit” (commit w worktree tematu, gałąź `claude-wip/d5-repin-ui3b`, SHA w sekcji „Commit”).
TESTY: patrz sekcja „Testy i bramki”.
BLOKADY: brak blokad technicznych. Otwarte: dwa mutanty N1 i N4 przeżywają (sekcja „Uwagi”, pkt 1); pytanie do właściciela o blokadę `auto_build_enabled` w UI (pkt 2).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator R-CLAUDE-D5-REPIN-UI3B-37-20261224 r1 (`11-evaluator-r1.md`). Do rozstrzygnięcia: czy domknąć lukę N1/N4 osobnym tematem (propozycja w „Uwagi”, pkt 1).
DEPLOY/PUSH: NIE WYKONANO

## Dispatch i pomiar PRZED

Web: `git archive 9b019a7d8 gra/src gra/data` do `scratchpad/web-ui3b-9b019a7d8`. Port: `src-tauri/frontend-v2/src` na bazie `372845a3b` (worktree `wt-repin-ui3b`, `src/` bez zmian względem bazy). Chromium 159 (headless).

Pomiar PRZED (`run-repin-ui3b.mjs`, bez zmian): EXIT 1, `różnic=37`, `PIX_różnych=6`, `scen=173 kroków=1049 zrzutów=22`, `webVectorsSha256=08e0c960de6171b1f0c53bf2b148a557b82212fcfa1670958d535ff58fe95623`, czas real 2m29.5s, user 19.3s, sys 4.2s. Zgodnie z dispatchem: 37 = 31 (ng, DOM) + 6 (PIX).

## Tabela 37 różnic (K1)

Dla każdej pozycji: scenariusz kreatora, co się różni (web vs port), przyczyna, dowód. Kategorie zgodne z bazą `expected-newgame-diffs.json` (topic R-CLAUDE-HARNESS-NEWGAME-B-20261220). Przyczyna wpisana wg pierwszego różnego fragmentu kroku; cały krok jest objęty hashem.

| # | Pozycja (scenariusz, część) | Co się różni | Liczba | Przyczyna | Dowód |
|---|---|---|---|---|---|
| 1 | `ng-k4-ustawienia` #1, #2 (DOM) | Wiersz „Wojna epoki” (wartość „Włączona”): strzałki `.arr` mają `disabled`, pod wierszem `p.v2-query-warning` „Niedostępne w tej wersji…”; web tego nie ma | 2 | (1) NOT_IMPLEMENTED_DISABLED | `@2727249`; wycinek zrzutu `ustawienia_1280x720` (web/port) obejrzany: port pokazuje ostrzeżenie i przesunięty układ |
| 2 | `ng-k4-zaawansowane` #1, #2 (DOM) | Ten sam wiersz w panelu zaawansowanym | 2 | (1) NOT_IMPLEMENTED_DISABLED | `@2727249`, ten sam fragment co pkt 1 |
| 3 | `ng-k4-autobuild-wl` #0, #1, #2 (DOM) | #0: web zapisał prefs `civ-new-game-prefs-v1` z `settings`, port ma `ls=null` (kliknięcie w zablokowaną strzałkę nie zmienia wartości, więc nic nie zapisano); #1, #2: jak pkt 1 | 3 | (1) NOT_IMPLEMENTED_DISABLED (pochodna) | `@54` (log `ls`), `@2727249` |
| 4 | `ng-k4-ziemia` #1, #2 (DOM) | Wiersz „Wojna epoki” jak pkt 1 | 2 | (1) NOT_IMPLEMENTED_DISABLED | `@2726555` |
| 5 | `ng-k4-ziemia` #0 (DOM) | Prefs: `landFractionPercent` web 20, port 50 (typ świata ziemia). Port ustawia udział lądu po asynchronicznym snapshocie zapytań Rust, harness dostarcza zapytania synchronicznie | 1 | (1) ASYNC_QUERY_DEFAULT | `@1275`, `len 1439/1439`; ta sama kategoria w bazie newgame (`k4-typ-ziemia`) |
| 6 | `ng-k4-start-domyslne`, `ng-k4-autobuild-wl-start`, `ng-k4-autobuild-2x-start`, `ng-k4-autobuild-lewo-start`, `ng-prefs-wl`, `ng-prefs-zle`, `ng-k4-wl-wstecz-dalej` — po 3 kroki każdy (DOM, #0–#2) | #0: web loguje `summaryRows=` przy podglądzie startu, port zaczyna od `open=true` (podsumowanie pokazuje dopiero po nawigacji). #1, #2: web pokazuje ekran „Generowanie świata…” (`gen-visual`), port krok „Podsumowanie nowej gry” z przyciskiem „Utwórz grę w silniku” | 21 | (1) RUST_START_STEP | `@9` i `@2720629` (oba zrzuty DOM w dumpie); ta sama kategoria w bazie newgame (`getCivs-start`, `k4-start-domyslne`, …) |
| 7 | PIX `ng-k4-ustawienia@1280x720`, `ng-k4-autobuild-wl@1280x720` (ten sam PNG, sha `06f13494…`), `ng-k4-ustawienia~row@1280x720`, `ng-k4-ustawienia~row@360x640`, `ng-k4-autobuild-wl~row@1280x720`, `ng-k4-autobuild-wl~row@360x640` | Piksele różne tylko w obszarze wiersza „Wojna epoki” i poniżej (bbox: 1280 `172–788 × 586–669`; `~row` 1280 `172–1108 × 119–663`; `~row` 360 `16–344 × 179–575`). Pochodna pkt 1 (ostrzeżenie zmienia wysokość wiersza) | 6 | (1) PIX_DERIVED | bbox policzony PIL; wizualnie potwierdzone na wycinku `ustawienia_1280x720` |

Suma: 2 + 2 + 3 + 2 + 1 + 21 + 6 = 37. Kategorie: NOT_IMPLEMENTED_DISABLED 9, RUST_START_STEP 21, ASYNC_QUERY_DEFAULT 1, PIX_DERIVED 6. Przyczyna (2) „zmiana w porcie bez decyzji”: 0. Przyczyna (3) „sposób rysowania Chromium”: 0 (nie wystąpiła; hipoteza „Chromium 159 vs 141” nie ma podstaw w danych, bo wszystkie różnice mają przyczynę (1), a sceny siatki oblężenia i rekrutacji są identyczne po obu stronach). Przyczyna (4) „błąd harnessu”: 0. Nieustalone: 0.

Poza 37 (już wcześniej wyłączone mechanizmem `pix-text-divergence.mjs`, pozycja D5 nazwy-z-kodu, nie liczone): 3 zrzuty `siege-*@360x640` (`smpl-prebattle-bitwa-z-murem`). Odmiana liczebnika: zamian=68, błędnych form=0.

## Zmiany i commit

Zmiany tylko w `src-tauri/frontend-v2/tools/**` (allowlista), port `src/` i `gra/` bez zmian:

1. `tools/dom-harness/run-repin-ui3b.mjs`: porównanie z bazą znanych różnic. Każda różnica DOM (krok) i PIX (zrzut liczony) dostaje identyfikator `SHA-256` pełnej treści (web + port) i musi trafić w dokładnie jeden wpis bazy (scenariusz + rodzaj + część + id). Różnica spoza bazy = `NIEOCZEKIWANA`; wpis bez różnicy w uruchomionych scenariuszach = `NIEAKTUALNY-WPIS`; oba podbijają `różnic`. Nowe opcje: `--expected <plik>` (domyślnie baza; `none` = pusta), `--dump-diffs <plik>` (zrzut wszystkich różnic do ponownej klasyfikacji). Dodany jest wiersz `BAZA-ODSTEPSTW: zaobserwowano/dopasowano/nieoczekiwanych/nieaktualnych`. Zmiana nie dotyka porównania treści ani progów: te same kroki i te same zrzuty.
2. `tools/dom-harness/expected-repin-ui3b-diffs.json` (nowy): 37 wpisów z kategoriami i odniesieniami (topic R-CLAUDE-HARNESS-NEWGAME-B-20261220, port `newGameFlow.ts`: `unsupportedStartSetting` ~l.1811, „Utwórz grę w silniku”, `asyncQueryDefault` ~l.519).

Nie zmieniano `src/ui/*` (przyczyna (2) = 0), scenariuszy, progów ani mutacji.

## Pomiar PO (K4)

- r1 (po zmianie, pierwszy przebieg): EXIT 0, `zaobserwowano=37 dopasowano=37 nieoczekiwanych=0 nieaktualnych=0`, `różnic=0`, `webVectorsSha256=08e0c960…` (identyczny jak PRZED).
- r2: EXIT 0, to samo.
- r3: EXIT 0, to samo.
- r4 (z pomiarem czasu): EXIT 0, to samo. Czas real 2m32.6s, user 22.4s, sys 5.0s (PRZED: 2m29.5s, 19.3s, 4.2s). Różnica user +3.1 s (~16%): hashowanie pełnej treści 31 różnych kroków (~170 MB SHA-256) i szum od równoległych tematów na 4 rdzeniach. Warunki: te same, ale inne tematy działały równolegle.

## Mutacje (K5)

`mutate-repin-ui3b.mjs` (27 mutacji, pełny zakres): 25 wykrytych, 2 przeżyte (N1, N4, opis w „Uwagi”, pkt 1).

Wymagane w K5 (tekst, kolor, wymiar), dowody:
- tekst: N3 „glif ustawienia” (`WYKRYTA`, EXIT 1, różnic=24); Z4 „etykieta zapasów” (`WYKRYTA`, różnic=69).
- wymiar/układ: N2 „wiersz poza siatką” (`WYKRYTA`, EXIT 1, różnic=34).
- kolor (ad hoc, bo suita nie ma mutacji koloru): w `src/ui/newGameFlow.ts` kolor strzałek `.civ-newgame .arr` `color:var(--gold)` → `color:var(--bd-mid)`, `--kinds ng`: EXIT 1, `NIEOCZEKIWANA` 30 kroków DOM + 8 PIX, `różnic=58`. Plik przywrócony z kopii, `git diff --quiet -- src` = czysto.

## Testy i bramki (K6)

Wszystkie wykonane w worktree `wt-repin-ui3b`, `src-tauri/frontend-v2` (z `npm ci` przy starcie: 53 pakiety, EXIT 0).

| Bramka | Wynik |
|---|---|
| `harness:repin-ui2c` (web 9b019a7d8) | EXIT 0, `różnic=0`, `webVectorsSha256=e8441162…` |
| `harness:repin-ui3c` (web: `fc-r3-web86u3`, kompozyt z poprzedniej rundy) | EXIT 0, `różnic=0`, `PIX_różnych=0`, asercje 14/14 |
| `harness:repin-ui3d` (web 9b019a7d8) | EXIT 0, `różnic=0`, asercje 40/40 |
| `harness:newgame` | EXIT 0, `oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0` |
| `harness:i18n` | EXIT 0, `WYNIK: PASS` |
| `node --test tools/dom-harness/*.test.mjs` | EXIT 0, 31/31 pass |
| `npm run check` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run test:i18n` | EXIT 0 |
| `git diff --check` | EXIT 0 |
| `tools/i18n/check-new-code-en.mjs --base 372845a3b` | EXIT 0 (przed commitem: 0 trafień, bo nic nie było zacommitowane; sprawdzenie po commicie niżej) |

Uwagi do bramek: ui2c, ui3c i ui3d oraz newgame wykonano na obecnym stanie. Kod testowany przez nie (`src/`, `gra/`) jest identyczny z bazą `372845a3b`, więc wyniki bazowe są takie same z konstrukcji; baz nie uruchamiano osobno. Numery ui2c: nagłówek `run-repin-ui2c.mjs` podaje 15 dla pinu 9b019a7d8 i ok. 560 dla 86d510c66. Dziś na 9b019a7d8 wychodzi 0. Różnica liczby zależy od pinu weba (`--web-dir`), a nagłówek jest nieaktualny w części „15”. Nie zmieniano tego pliku. Wcześniejsze raporty D5 podawały EXIT 2 dla ui2c; dziś EXIT 0 na tym samym środowisku.

## Uwagi

1. Luka czułości (N1, N4 przeżywają, poza K5). Scenariusze `ng-*` kończą się na kroku „Podsumowanie” po stronie portu, bo driver klika tylko `.nav .nb.next`. Przycisk „Utwórz grę w silniku” nie jest klikany, więc port nigdy nie wywołuje `onStart`, a jego parametry (w tym `autoBuildEnabled`) nie trafiają do żadnego porównywanego kroku. Dowód: hashe kroków przy N1 i N4 są identyczne z hashami bez mutacji (0 nieoczekiwanych), więc każde porównanie treści, także surowe sprzed zmiany, je pomija. Luka nie wynika z tej zmiany, ale ogranicza „nowa różnica od razu czerwieni wynik” dla parametrów startu. Domknięcie wymaga zmiany scenariusza (klik startu po stronie portu), co zmienia zestaw 37 różnic i wymaga ponownej klasyfikacji (kategoria RUST_START_STEP). Dlatego nie zrobiono tego w tym temacie. Propozycja osobnego tematu: „harness repin-ui3b: porównać onStart po stronie portu”. (Próba zgłoszenia przez spawn_task nie powiodła się, bo aplikacja Claude nie odpowiedziała; propozycja pozostaje w tym raporcie.)
2. Pytanie do właściciela (nie zmieniano). `unsupportedStartSetting` (port `newGameFlow.ts` ~l.1811) blokuje w UI `auto_build_enabled`, a port nadal wysyła `autoBuildEnabled` w parametrach startu (PORT_ONLY_FIELD w bazie newgame). Docstring harnessu ui3b mówi, że to ustawienie mapuje się na `NewGameParams.autoBuildEnabled`. Sprzeczność: czy blokada UI jest zamierzona? Baza newgame traktuje ją jako zamierzoną (NOT_IMPLEMENTED_DISABLED), więc w tym temacie przyjęto ją jako przyczynę (1).
3. Hipoteza Chromium (przyczyna 3) nie została potwierdzona w tym przebiegu i nie była potrzebna: wszystkie 37 różnic mają przyczynę (1), a wynik web (`webVectorsSha256`) jest identyczny przed i po zmianie.
4. Commit używa `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową, a nie literalnym `Claude <noreply@anthropic.com>` z dispatchu. Linia `Claude-Session` jest zachowana.

## Commit

Zostanie dodany po zapisie tego raportu (`git add` konkretnych plików: `run-repin-ui3b.mjs`, `expected-repin-ui3b-diffs.json`, `10-operator-r1.md`). SHA podany w polu `commit` wyniku.
