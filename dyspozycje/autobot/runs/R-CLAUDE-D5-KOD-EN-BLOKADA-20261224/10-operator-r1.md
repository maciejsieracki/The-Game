# 10 Operator r1 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT:
- kod: `9135cf24b3c9dc8ef3a4a0d968930a59ebc7c768` (gałąź `claude-wip/d5-kod-en-blokada`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada`; baza `847785fa1e6cbad20c8649ee865178090e9454c8`).
  Allowlista: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/i18n/kod-en-dopuszczenia.tsv` (nowy plik), `.github/workflows/code-language.yml`, `tools/bramki-przed-push.map.json`.
- raport: commit po kodzie (tylko `runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/10-operator-r1.md`).
- Nie zmieniono: `gra/`, `DZIALY.md`, kodu działów, `WERSJE.md`. Brak `git add -A`.

TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 66/66 (przed: 60/60; usunięto 5 testów kotwicy `--default-branch`, dodano 11 testów B1/B2/B3/B5/B6, kinds i dopuszczeń).
- `node --test tools/bramki-przed-push.test.mjs`: 44/44.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color`: OK. `git diff --check` (baza..HEAD): czysto.
- Mutacje na kopiach skryptu (wszystkie wykryte): M1 wyłączona przynależność z git blame → 2 testy czerwone (B1 dev, B1 orkiestrator); M3 bez wykrywania polskich słów bez diakrytyków → 1 czerwony (B5); M4 wpis bez powodu przepuszczony → 1 czerwony (dopuszczenia).
- Własna kontrola w trybie blokującym: `node tools/i18n/check-new-code-en.mjs --base 847785fa1e6cbad20c8649ee865178090e9454c8 --head 9135cf24b --mode error` → 0 trafień, 524 linie dodane w zakresie, 4 dopuszczone znacznikiem `i18n-allow` (z powodem), exit 0. (Pierwsze uruchomienie wykryło 5 trafień: wyrażenie B5 w skrypcie i cztery linie testów z polskimi słowami; oznaczono je znacznikiem z powodem, bo to celowe dane testowe, i poprawiono commit.)
- Cargo: nie uruchamiano kompilacji; katalog `CARGO_TARGET_DIR` nie powstał, nic do usunięcia.

## Pomiar PRZED (stary skrypt, `ab2a27a57`) i PO (nowy, `9135cf24b`)

Przypięte SHA (origin się zmienia, bo inne tematy D5 pobierają do wspólnego repo): wip `1edc369dbfe10eaa5f1e14b16004c91282405574`, main `0168941e3d084207402bd8fc4c21457764b3f703`. Narzędzia i skrypty pomiarowe poza repo: `/tmp/claude-0/s/978716030049/scratchpad/kod-en-measure/` (`pins.txt`, `old-check-en.mjs`, `final-check-en.mjs`, `run-*.sh`, `summarize.mjs`, `cmp.mjs`, `scope-commits.txt`).

### 1. Wymagane zakresy (NAJPIERW)

| Zakres | Zakresów | PRZED: trafienia | PO: trafienia | Uwagi |
|---|---|---|---|---|
| 20 ostatnich scaleń wip (base = M^1, head = M, jak push w CI) | 20 | 437 901 (21 763–22 064 na zakres) | 0 | PRZED: kotwica `merge-base(origin/main, head)` = `a6133784` (2026-11-08); wip jest 4122 commity przed main, więc każde scalenie lintowało cały port (839 607–847 421 dodanych linii w zakresie). PO: 0 commitów własnych, 20 scaleń nieliczonych. |
| 10 gałęzi -fc, baza = wip (PR do wip) | 10 | 0 | 0 | W tych zakresach netto 0 dodanych linii w zakresie lintu. |
| 10 gałęzi -fc, baza = main | 10 | 105 793 w 5 gałęziach (20 713–21 847) | 0 | Zakresy tych 5 gałęzi zawierają scalenia (`merge` w zakresie). PO: 28 commitów własnych w sumie, 0 linii w zakresie netto. |

Gałęzie -fc (10, różne działy): rust-port-wip/claude-d5-linie-web-fc, FLEEPURSUER-wip/r4-fc, WORLDDENSITY-wip/r1-fc, BATTLEREG-wip/r2-fc, rust-port-wip/w7-quote-rounding-r1-fc, rust-port-wip/417a-r4-verified-fc, codex/civ-dead-unit-q2-fc, RIVERTREE2-wip/s2-fc, rust-port-wip/416-k5exec-h3-manual-siege-order-q1-fc, rust-port-wip/414-fq-speed-midchange-vec-2-q1-fc.

Czas 20 scaleń: PRZED 9 min 39 s (real), user 9 min 19 s; PO 1,3 s.

Uwaga: zero trafień w tych zakresach dowodzi braku fałszywych blokad (B4), nie skuteczności wykrywania. Te zakresy prawie nie mają własnych linii w zakresie lintu. Skuteczność mierzy próbka 2.

### 2. Próbka uzupełniająca: 1266 pojedynczych pushów

Każdy nieścalony commit wip dotykający ścieżek w zakresie (base = rodzic, head = commit). Commit główny (root) daje błąd „awaria kontroli, to nie wina kodu”, exit 2 — zgodnie z B6.

| | PRZED (stary) | PO przed B5 | PO końcowy |
|---|---|---|---|
| Trafienia razem | 10 965 | 10 965 (identyczne pozycje plik:linia, różnica 0) | 22 433 |
| komentarz | 7 652 | 7 652 | 13 376 |
| literał | 3 313 (razem: literał, komunikat, nazwa testu, kod) | 2 313 | 4 965 |
| komunikat dla ludzi | – | 552 | 1 188 |
| nazwa testu | – | 279 | 620 |
| kod | – | 169 | 2 284 |
| przeniesione (moved) | – | 4 180 | 4 180 |
| wyłączenia `web:` | – | 3 | 24 |

B5 (słowa polskie bez diakrytyków) dodaje 11 468 trafień (po odjęciu przeniesionych linii); dopasowań w całej historii było 18 820 przed tym odjęciem.

### 3. Decyzje dla rodzajów (B2) i próbka ręczna

| Rodzaj | Blokuje | Dopuszczenie | Próbka ręczna |
|---|---|---|---|
| komentarz | tak | nie (znacznik jest ignorowany) | nie próbkowano; polskie litery w komentarzu są naruszeniem z definicji |
| nazwa testu | tak | nie (znacznik jest ignorowany) | 8/8 polskie nazwy testów |
| komunikat dla ludzi | tak | znacznik albo wpis z powodem | 8/8 polskie teksty dla ludzi (asercje, panic, tekst UI) |
| literał | tak | znacznik albo wpis z powodem | 30 losowych: ok. 12 danych (klucze i18n, klucze schematu danych, tabele odmian, nazwy jednostek, tablica transliteracji), ok. 13 komunikatów lub tekstu UI w kodzie, reszta identyfikatorów w testach |
| kod (identyfikatory, wyrażenia regularne) | tak | znacznik albo wpis z powodem (poza B2: świadoma decyzja) | 8 prób: oczekiwany polski tekst w wyrażeniach i asercjach testów |
| `web:` (cytat z weba) | nie | istniejące wyłączenie | – |
| słowo polskie bez diakrytyków (B5) | tak | jak kategoria miejsca | 160/160 polskie (40 + 120 losowych), 0 pomyłek |

B5: górna granica 95 % częstości pomyłek przy 0 z 160 wynosi ok. 1,9 %, czyli poniżej progu 1 na 20 — słowa włączone do blokady. Lista 25 słów jest zamierzenie krótka; wykrywanie jest zachowawcze, nie pełne.

### 4. Kryteria końca B1–B9

- B1 — spełnione. Blokada w trybie `error`; liczone są tylko linie własnych commitów (pierwsza ścieżka, bez scaleń, bez commitów osiągalnych z gałęzi kandydata). Każde trafienie przypisywane przez `git blame` do commitu, który wprowadził linię na head; linie z innej gałęzi (scalenie wip do gałęzi działu, scalenie gałęzi do wip) nie są trafieniami (`mergedInSkipped`). Zmiana netto (zakres diff jak w PR), nie suma commitów: test „churn” sprawdza linię dopisaną i przepisaną po angielsku w tym samym zakresie. Testy na tymczasowych repozytoriach: dev scala wip (trafienie tylko własnej linii), orkiestrator scala gałąź do wip (scalona linia nie liczona, bezpośredni commit tak).
- B2 — spełnione. Komentarze i nazwy testów blokują bez dopuszczenia. Literały, komunikaty i kod: znacznik `i18n-allow: <powód>` w tej samej linii albo wpis w `tools/i18n/kod-en-dopuszczenia.tsv` (ścieżka, TAB, dokładny tekst linii, TAB, powód). Wpis bez powodu albo z inną liczbą pól: exit 2 („czerwieni”), test. Plik listy jest pusty (tylko format) — dla danych historycznych nie dodano wpisów, bo nie są nowymi liniami w żadnym zakresie i nie poprawiano cudzego kodu.
- B3 — spełnione. Komunikat po polsku: plik, linia, znalezione słowo, jak poprawić, jak dopuścić (znacznik albo wpis listy); test.
- B4 — spełnione dla zakresów NAJPIERW: 0 fałszywych blokad, 0 prawdziwych trafień (tabela w punkcie 1). Próbka 2 pokazuje dużą liczbę trafień w historii, patrz punkt 5.
- B5 — włączone (patrz punkt 3).
- B6 — spełnione. Brak bazy (po force-push, płytki klon, brak obiektu): exit 2 z komunikatem „awaria kontroli, to nie wina kodu”; test.
- B7 — spełnione. Krok CI: `--mode error`, bez `--default-branch` (flaga usunięta, bo kotwica była błędem). Mapa: polecenie lokalne `--mode error --base {BAZA}`, rozbieżność CI/lokalnie zaktualizowana i opisana (lokalnie bez `--base-candidate` commity wip na pierwszej ścieżce gałęzi roboczej są liczone, w CI nie). `bramki-przed-push.test.mjs`: 44/44.
- B8 — propozycja dla działów (3 zdania):
  Od tej zmiany blokada KOD-EN czerwieni push lub PR, który dodaje polskie znaki (albo polskie słowo bez diakrytyków) w kodzie, komentarzu lub nazwie testu, ale liczy wyłącznie linie Twoich własnych commitów, bez linii wniesionych scaleniem z innej gałęzi.
  Komentarze i nazwy testów poprawiasz na angielski; literały i komunikaty dla ludzi (w tym dane gry) możesz dopuścić z powodem znacznikiem `i18n-allow: <powód>` na tej linii albo wpisem w `tools/i18n/kod-en-dopuszczenia.tsv`.
  Komunikat błędu podaje plik, linię, znalezione słowo i obie drogi naprawy; komunikat „awaria kontroli, to nie wina kodu” oznacza błąd samej kontroli, a nie Twój kod.
- B9 — NIE WYKONANO: nie pushowano, nie uruchamiano CI.

### 5. Decyzje i ryzyka dla orkiestratora (NASTĘPNY KROK)

1. Wdrożenie: w historii wip prawie każdy push z polskim kodem byłby czerwony, dopóki działy nie przetłumaczą komentarzy albo nie dopuszczą danych. Proponuję wdrożenie etapowe (najpierw ostrzeżenie w jednym dziale, potem blokada). To decyzja orkiestratora, nie zmieniłem jej.
2. Klucze i18n i klucze schematu danych po polsku (np. `t('k06b-jednostki-brak-tempa')`, pole `Jednostka` z danych gry, `Super-jednostka`): trafiają jako literał lub kod. Dopuszczenie wpis po wpisie jest kosztowne; zmiana nazw to praca działów. Decyzja produktowa przed włączeniem na wip.
3. Znane luki (zapisane w nagłówku skryptu): linie napisane ręcznie przy rozwiązywaniu konfliktu scalenia nie są sprawdzane (należą do węzła scalenia); commity z gałęzi bocznej scalonej do własnej gałęzi nie są liczone autorowi (ich push był lintowany na swojej gałęzi, jeśli został wypchnięty).
4. Wpisy w pliku dopuszczeń nie są sprawdzane pod kątem nieaktualności (wpis, którego linia zniknęła, nie czerwieni).
5. Pomiar PRZED scaleń użył `origin/main` z chwili pomiaru; pozostałe SHA są przypięte wyżej.
6. Przed wdrożeniem warto raz uruchomić kontrolę w trybie `warn` na gałęzi działu, żeby policzyć realne trafienia, zanim zacznie blokować.

NASTĘPNY KROK: Evaluator (`11-evaluator-r1.md`), potem Obrona i Final Control; integracja po nich. Decyzje z punktu 5 przed włączeniem na wip.
DEPLOY/PUSH: NIE WYKONANO
