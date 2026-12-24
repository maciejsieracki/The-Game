> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 19 Evaluator r3 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT: oceniany commit `b988fb4de` (gałąź `claude-wip/d5-kod-en-blokada`, kod w `ed5767a52`, baza tematu `847785fa1`). Diff względem bazy (13 plików) mieści się w allowlistę: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/i18n/kod-en-dopuszczenia.tsv` (nowy), `.github/workflows/code-language.yml`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs` (nowe testy mapy), `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/*`. Brak zmian w `gra/`, `DZIALY.md`, `WERSJE.md` i kodzie działów. Flaga `--default-branch` nie występuje już nigdzie w repo. Przeczytałem cały checker (1209 linii), cały plik testów i diff workflow oraz mapy.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 87/87 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 46/46 pass.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0, rc 0.
- `actionlint -no-color .github/workflows/code-language.yml`: rc 0.
- `git diff --check 847785fa1..b988fb4de`: rc 0.
- Samokontrola (gałąź własna względem bazy, tryb error, flagi CI): 0 trafień, 48 ostrzeżeń (literały w fixture'ach testów), rc 0.
- Odtworzenie sumy z 1266 pojedynczych pushów (pliki `out/*.json` Operatora, przeliczone skryptem, bez ponownego uruchomienia): 16095 blokad (10906 z diakrytykami, 5189 bez), 5874 ostrzeżeń, 54 cytaty, 4180 przeniesionych, 6 `web:`; rodzaje: komentarz 12816, literał 2314, komunikat 552, nazwa testu 286, kod 127. Zgodne z raportem r3.
- Próbka rozkładu słów z puli bez diakrytyków (24 formy z `UNACCENTED_POLISH`, zebrane z `plain-all.json`): wszystkie formy to polskie rdzenie; brak angielskiego słowa, które przeszłoby przez wykluczenia.
- Niezależny pomiar NAJPIERW (tryb error, flagi CI, baza `origin/rust-port-wip/civ3-claude-20261220`):
  - `origin/rust-port-wip/claude-d5-ci-cache-fc`: 184 linie w zakresie, 15 własnych commitów, 0 trafień, 0 ostrzeżeń (prawdziwe zero, na niepustym zakresie).
  - `origin/rust-port-wip/claude-d5-lista-armii-fc`: 371 linii w zakresie, 9 własnych commitów, 27 trafień i 14 ostrzeżeń, 0 trafień w komentarzach. Trafienia to literały danych gry (np. `src-tauri/frontend-v2/tools/dom-harness/unit-names-entry.ts:25` „Łucznik”, `unit-names.test.mjs:96` „Jeździec chiński”), komunikaty w testach (np. `src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs:65` „zasięgiem”) i kod (np. `hexInfoPanel.test.mjs:69` „mapą”). Wszystkie są prawdziwe wg reguł B2 i wymagają dopuszczenia z powodem. Nie są fałszywymi blokadami. W tabeli Operatora tej gałęzi nie ma.
- Odtworzenia w tymczasowych repozytoriach (ustalenia 2 i 3 niżej).

BLOKADY: B4 nie jest dowiedziony, bo tabela NAJPIERW opiera się na zakresach bez żadnej linii do sprawdzenia (ustalenie 1). B1 ma dwa kontrprzykłady przy push po rebase (ustalenia 2 i 3). Brak blokad technicznych.

RUNDY: 3/5. Ostatni werdykt: Operator r3 PASS-WITH-NOTES. Ta ocena: FAIL.

NASTĘPNY KROK: Obrona r3 (ten sam ID, gałąź `claude-wip/d5-kod-en-blokada`) naprawia ustalenia 1–3 z plik:linia i testem, opcjonalnie nity 4–7 z uzasadnieniem. Potem Evaluator r4 na nowym commicie.

DEPLOY/PUSH: NIE WYKONANO

## Ocena kryteriów końca (B1–B9)

- B1 (częściowo): ownership przez blame i testy dwóch przypadków (`dev merges wip`, `orchestrator merges feature`) są poprawne i przechodzą. Kontrprzykład: rebase na nowszy main (ustalenia 2 i 3).
- B2: spełnione. Komentarze i nazwy testów nie mają dopuszczenia (test `B2 comments and test names are never dispensed`). Literały i komunikaty mają `i18n-allow: <powód>` albo wpis TSV z powodem, a marker bez powodu nie działa. Wyjątek w ustaleniu 6.
- B3: spełnione dla komunikatu trafienia (plik, linia, słowo, poprawa, dopuszczenie, po polsku). Komunikaty konfiguracji i użycia są po angielsku (ustalenie 7).
- B4: NIE SPEŁNIONE jako dowód (ustalenie 1).
- B5: spełnione. Pomiar progu (120 próbek, 0 pomyłek, górna granica 2,5 % < 5 %) przyjmuję. Moja weryfikacja listy form i probe'y `judgeAddedLine` (`brake`, `bitwise`, `Armistice`, `armillary`, `Armin`) nie wykazały błędu.
- B6: spełnione. Komunikat `awaria kontroli, to nie wina kodu: ...` (`check-new-code-en.mjs:1151`, test `B6 infrastructure`).
- B7: spełnione dla testu mapy (flagi i test zachowania dla `dev2` i `dev3` w tymczasowym repo). Rozbieżność lokalna (liczone wszystkie własne commity gałęzi) jest opisana w mapie i przyjęta w dopisku r2 pkt 1. Patrz uwaga N1.
- B8: spełnione. Propozycja ma 3 punkty; punkt 2 jest długi. Do skrócenia przy rozsyłaniu.
- B9: NIE WYKONANO, zgodnie z dispatchem.

## Ustalenia

1. (ważne, B4, dowód) Tabela NAJPIERW w `18-operator-r3.md` (sekcja „Testy i bramki”) nie mierzy fałszywych blokad. Wszystkie 30 zakresów (20 scaleń wip i 10 gałęzi `-fc`) ma `inScopeAddedLines=0`, a dla scaleń także `ownCommits=0` (`kod-en-r3/out-merges/*.json`, `out-fc-wip/*.json`, `out-fc-main/*.json`). Dla scaleń `M^1→M` druga gałąź nie jest pierwszą linią, więc checker słusznie jej nie liczy, ale wtedy nic nie jest sprawdzane. Dla 9 z 10 przypiętych gałęzi `-fc` zakres netto nie zawiera linii w plikach w zakresie. Wynik „0 trafień, 0 ostrzeżeń, 1762 własne commity” jest prawdziwy, ale bez wartości dowodowej.
   Oczekiwana poprawka: (a) dla każdego scalenia sprawdzić drugą gałąź jako własny push (`--base merge-base(M^1, M2) --head M2 --own-branch <nazwa>`), (b) do tabeli dodać gałęzie `-fc` z niepustym zakresem netto (co najmniej `claude-d5-ci-cache-fc`: 184 linie, 0 trafień; `claude-d5-lista-armii-fc`: 371 linii, 27 trafień, klasyfikacja jak w sekcji TESTY), (c) w tabeli podać liczbę linii w zakresie obok liczby commitów.

2. (ważne, B1, ownership po rebase) `tools/i18n/check-new-code-en.mjs:623-635` (`ownCommits`, wywołanie w `lintRange` linia 906) liczy jako własne commity także commity z maina, które po rebase leżą na pierwszej linii head i nie są osiągalne z bazy. Odtworzenie w tymczasowym repo: main dodaje `tools/m.mjs` z polskim komentarzem (`M1`), dev robi rebase na `M1`, push z `--base <stary tip> --head <rebase> --own-branch dev --fallback-base main --mode error` daje trafienie `tools/m.mjs:2 gracz`, `ownCommits 2` (commit `M1` liczony jako własny), exit 1. Linia wniesiona przez main nie jest linią autora rebase, więc narusza B1.
   Oczekiwana poprawka: do listy wykluczeń w `ownCommits` dołączyć czubek domyślnej gałęzi (`fallbackBase`), bo jej commity były lintowane na main (np. `excluded = candidateExclusions(...) + [fallbackSha]`, z notatką w `notes`). Dodać test `B1 rebase onto newer main: a Polish line that main added is not counted`, w dwóch wariantach (fallback = main, kandydat = wip).

3. (ważne, B1, push po rebase; logika odziedziczona z bazy, blokada ją uwidacznia) Zakres netto to `mergeBase(base, head)..head` (`lintRange` linie 881-889 i 941-952). Przy pushu po rebase, gdy stary czubek nadal istnieje w klonie, zakres obejmuje całą gałąź względem punktu rozejścia, więc linia z polskim komentarzem już obecna w starym czubku zostaje ponownie zgłoszona. Odtworzenie: commit `C1` z `// Obsługa gracza`, rebase na nowszy main, push z `--base C1 --head C1r` daje trafienie `tools/a.mjs:2 gracz`, exit 1. Zwykły push (`--base C1r --head C2`) daje 0. Przy PR baza to czubek maina, więc tam jest to zgodne z definicją PR.
   Oczekiwana poprawka: dla trybu push (baza inna niż base PR) użyć netto `base..head`, a `mergeBase` zostawić dla PR. Alternatywnie udokumentować jako znany przypadek z jawnym skutkiem dla działu i dodać test. Przypadek w CI jest rzadki (wymaga osiągalnego starego czubka), ale lokalna bramka zero-base liczy wszystkie własne commity, więc ryzyko jest tam częstsze.

4. (nit, B5, klasyfikacja) `tools/i18n/check-new-code-en.mjs:245` (`COMMENT_LINE`): wzorzec `\*` i `--` traktuje linie kodu zaczynające się od `*` lub `--` jako komentarz. Linia `  *brak = 3;` daje `block/comment/brak` i nie da się jej dopuścić; wg B5 to kod (ostrzeżenie). Oczekiwana poprawka: `\*(?=\s|$)` oraz `--(?=\s|$)`; test.

5. (nit, B2, cudzysłów w regexie) `tools/i18n/check-new-code-en.mjs:782-811` (`splitTrailingComment`): w JS/TS linia `const re = /'/; // brak danych` nie wykrywa komentarza, więc `brak` jest tylko ostrzeżeniem (`warn/code`). Oczekiwane: obsłużyć literały regex albo udokumentować jako znany limit w nagłówku checkera.

6. (nit, B2, nazwa testu z literałem danych) `tools/i18n/check-new-code-en.mjs:763` (`hitKind`): linia `it('ok', () => f('Włócznik'));` daje `block/test-name`, a marker nie działa (linia 1017 nie dyspensuje `test-name`), więc literał danych gry w treści testu nie da się dopuścić. Oczekiwane: gdy polski tekst nie jest w tytule testu (grupa 2 w `TEST_TITLE`), klasyfikować jako `literal`; dodać test.

7. (nit, B3) Komunikaty konfiguracji i użycia są po angielsku: `tools/i18n/check-new-code-en.mjs:500, 532, 729, 733, 736, 1098, 1102` oraz `describeFailure` (`:1149`). Oczekiwane: tłumaczenie na polski (kody wyjścia bez zmian); dla wpisu TSV bez powodu dodać podpowiedź, jak poprawić.

8. (proces) Raport Evaluatora r2 (`15-evaluator-r2.md`) nie jest w gałęzi (Operator r3 pisze, że pozostaje nieśledzony), więc w śladzie r1→r3 jest luka. Oczekiwane: dodać plik do `runs/<ID>/` razem z odpowiedzią Obrony r3.

## Uwagi (bez wpływu na werdykt)

- N1: lokalna bramka zero-base liczy wszystkie własne commity gałęzi, także już wypchnięte, więc rozbieżność z CI dla już wypchniętych linii jest realna. Jest opisana i przyjęta w dopisku r2 pkt 1. Decyzja wdrożeniowa dla orkiestratora.
- N2: znana luka z nagłówka checkera: linie pisane ręcznie przy rozwiązywaniu konfliktu należą do commita scalenia i nie są sprawdzane. Przyjęta jako luka (B1 tego wprost nie wymaga), orkiestrator powinien o niej wiedzieć.
- N3: lista `tools/i18n/kod-en-dopuszczenia.tsv` jest czytana z czubka head, więc PR może dopisać wpis dla własnej linii i sam się zdysponować. Wpis wymaga powodu, ale nie ma drugiej pary oczu. Decyzja procesowa.
- N4: pomiar 1266 pushów pokazuje, że wersja historyczna blokady dałaby 16095 trafień, głównie w komentarzach. Włączenie na wip wymaga decyzji wdrożeniowej (już w raporcie Operatora).
