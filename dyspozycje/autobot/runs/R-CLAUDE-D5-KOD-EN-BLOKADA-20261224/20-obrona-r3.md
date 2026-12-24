# 20 Obrona r3 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).

ZMIANY/COMMIT:
- kod: `a38d50935` (gałąź `claude-wip/d5-kod-en-blokada`, baza `b988fb4de`). Pliki: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/bramki-przed-push.map.json` (krok `i18n-kod-en`: dodano `--push`), `tools/bramki-przed-push.test.mjs`, `.github/workflows/code-language.yml` (krok lint: `--push` na zdarzeniu push).
- raport: commit po kodzie. Pliki w `runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/`: `20-obrona-r3.md` (ten raport), `15-evaluator-r2.md` (zarzut 8, bez zmian treści), `21-pomiar-r4.tsv` (tabela pomiaru, 66 zakresów).
- Nie zmieniono: `gra/`, `DZIALY.md`, `WERSJE.md`, kodu działów, `tools/i18n/kod-en-dopuszczenia.tsv`, `docs/`.
- Atrybucja: commity podpisane `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (atrybucja sesji). Dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`; patrz Uwagi.

## Odpowiedzi na zarzuty Evaluatora r2 (1–8)

**1. PRZYJMUJĘ — tabela NAJPIERW nie mierzyła fałszywych blokad. Poprawka: pomiar na nowo.**
- Dowód wady: w `kod-en-r3/out-merges` wszystkie 20 uruchomień ma `ownCommits=0` i `inScopeAddedLines=0`. Przyczyna: `rev-list --first-parent --no-merges M --not M^1` pomija merge commit M, a gałąź M^2 nie leży na ścieżce pierwszego rodzica. Tabela r3 dla scaleń była więc pusta z konstrukcji.
- Pomiar poprawny, wynik w `21-pomiar-r4.tsv`:
  - 20 scaleń: druga gałąź jako własny push (`--base M^1 --head M^2 --fallback-base origin/main`, bez kandydatów).
  - 46 gałęzi `rust-port-wip/claude-d5-*-fc`: semantyka CI dla nowej gałęzi (`--base 000…0 --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --own-branch <gałąź> --push`).
  - Razem 66 zakresów: 15 niepustych, 51 pustych. Commity własne 183. Linie dodane w zakresie 16 187. Trafienia 299: komentarz 174, nazwa testu 17, komunikat 19, literał w pliku testu 64, literał poza testem 20, kod 5. Ostrzeżenia 136.
- Zakresy z podanymi zarzutem liczbami:
  - `claude-d5-ci-cache-fc`: 15 commitów, 184 linie w zakresie, 0 trafień.
  - `claude-d5-lista-armii-fc`: 9 commitów, 371 linii, 27 trafień. Wszystkie 27 prawdziwe: 18 literałów w plikach testów (nazwy jednostek i napisy UI, np. `tools/dom-harness/unit-type-names.test.mjs:59` `'Łucznik = Archer…'`); 6 literałów danych w `tools/dom-harness/unit-names-entry.ts:25,27,28,29,31,64` (`'Łucznik'`, `'Jeździec chiński'`); 1 komunikat w teście (`hexInfoPanel.test.mjs:65` `'Odkryty (poza zasięgiem wzroku)'`); 2 wyrażenia regularne z polskim tekstem UI (`hexInfoPanel.test.mjs:69`, `verify-repin-ui3-copies.test.mjs:103`).
  - Scalenia z trafieniami: 09 (6), 10 (1), 11 (38), 17 (222), 19 (5). Pozostałe 7 scaleń z niepustym zakresem (02, 05, 06, 08, 13, 15, 20) ma 0 trafień.
- Fałszywe blokady w 66 zakresach: 0 z 299. Każde trafienie przeczytane:
  - 281 trafień ma polskie znaki diakrytyczne. Zbiór: 119 różnych słów, wszystkie polskie (np. `państwo`, `kolejność`, `odpowiedź`, `właściciel`, `łucznik`, `chińczycy`, `barbarzyńcy`).
  - 18 trafień to polskie słowa bez znaków w komentarzach: `brak`, `gracz`, `miast`, `wiersz`, `kolejnosc`, `wyjatki`, `Miasta`, `Wiersz`. Cztery trafienia `zmien` to podciąg polskiego `brzmienie` w cudzysłowie w komentarzach `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs:201,257,271,316`. Zgodnie z regułą są prawdziwe (polskie słowo w komentarzu), mimo że to cytat z tekstu UI.
- Pomiar na 1266 pojedynczych pushach (`base = C^`, `head = C`, tryb warn, nowy checker): 16 093 blokad (r3: 16 095), 5 876 ostrzeżeń (r3: 5 874), 843 pushe z trafieniem. Rodzaje blokad: komentarz 12 814, literał 2 314, nazwa testu 286, komunikat 552, kod 127. Różnica −2 blokady to dwie linie zmienione zarzutem 4 (`tools/clean-test-binaries.sh:39`, `formatPlOdmiana.test.mjs:55`). Jeden commit (`dde5e90348c6`, korzeń historii) daje exit 2 z komunikatem „awaria kontroli, to nie wina kodu”.

**2. PRZYJMUJĘ — baza domyślnej gałęzi nie była wykluczana z własnych commitów. Poprawka.**
- `tools/i18n/check-new-code-en.mjs`, `lintRange`: `fallbackSha` (czubek `--fallback-base`) jest wykluczany razem z kandydatami (`excludedAll`), o ile nie jest równy head (push do domyślnej gałęzi nadal lintuje swoje commity).
- Odtworzenie zarzutu, repo tymczasowe (main dodaje `tools/m.mjs` z `// Obsługa gracza`, dev robi rebase na nowy main), `--base <stary tip> --fallback-base main --mode error`:
  - checker sprzed rundy (`b988fb4de`): exit 1, trafienie `tools/m.mjs:2 gracz`, `ownCommits 2`;
  - checker po poprawce: exit 0, 0 trafień, `ownCommits 1`, `mergedInSkipped 1`; `--push` daje to samo.
- Testy: `B1 rebase onto a newer default branch…` (bez fallbacku exit 1, z fallbackiem exit 0 w zakresie PR i w zakresie push), `B1 push to the default branch…` (head = fallback nie jest wykluczany), `fallback base that is not a commit…` (nieistniejący fallback to teraz exit 2, wcześniej był cichy).

**3. PRZYJMUJĘ — zakres netto dla pusha po rebase. Poprawka: tryb `--push`.**
- `lintRange({ push })`: `diffFrom = push && !zeroBase ? baseSha : mergeBase`. Push z poprzednim czubkiem liczy netto `base..head`. Pull request zostaje przy `mergeBase..head`. Nowa gałąź (zerowa baza) zachowuje `mergeBase`, bo jej baza to tylko najbliższy kandydat, a nie poprzedni czubek.
- Dlaczego wyjątek dla zerowej bazy: pierwsza wersja (`push` także dla zerowej bazy) dała fałszywe zanegowanie w teście `B7 behaviour` (dev3 dodaje Polish linię w nowym pliku, którego tekst jest identyczny z plikiem na main). Przy `base..head` git widzi to jako przeniesienie (`-M`), więc 0 trafień zamiast 1. Poprawka zachowuje `mergeBase` dla zerowej bazy.
- Workflow: krok lint ustawia `PUSH_FLAG=(--push)` tylko dla `EVENT_NAME = push` i przekazuje go przez `"${PUSH_FLAG[@]}"`. Mapa `i18n-kod-en` ma `--push`, więc lokalna brama daje ten sam wynik co CI.
- Odtworzenie zarzutu (`--base C1 --head C1r`, C1 z `// Obsługa gracza`, rebase na nowy main): checker sprzed rundy exit 1, `tools/a.mjs:2`, `ownCommits 2`; po poprawce z `--push` exit 0, 0 trafień; zakres PR bez `--push` nadal exit 1 (świadomie, PR widzi całą różnicę do mergeBase).
- Testy: `push after a rebase: a line the previous tip already had…`, `B7 push: the CI step passes --push on a push event…`.

**4. PRZYJMUJĘ — `*` i `--` jako komentarz także przed kodem. Poprawka.**
- `COMMENT_LINE = /^\s*(\/\/|#(?!\[)|\/\*|\*(?=[\s/]|$)|--(?=\s|$)|<!--)/`.
- Przed: `judgeAddedLine(…, '  *brak = 3;')` → comment/block/`brak`. Po: code/warn/`brak`. `'  * brak danych'` i `' */ brak danych'` nadal comment/block.
- Pomiar: dokładnie dwie linie zmieniły klasę z blokady na ostrzeżenie: `tools/clean-test-binaries.sh:39` (`  --delete … usun kandydatow`, tekst pomocy) i `formatPlOdmiana.test.mjs:55` (`*[other] … miast`).
- Test: `comment lines: a star or a double dash followed by a word is code…`.

**5. PRZYJMUJĘ — literał regex hide'ował komentarz. Poprawka (nie tylko dokumentacja).**
- `regexLiteralEnd`: w JS/TS (`.js .jsx .mjs .ts .tsx`) `/` po operatorze lub otwarciu nawiasu/przecinku zaczyna literał; klasy `[…]` i `\` obsłużone; dzielenie (`a / b`) nie.
- Przed: `const re = /'/; // brak danych` → code/warn/`brak`. Po: comment/block/`brak`, `splitTrailingComment` → code `const re = /'/; `, comment `// brak danych`.
- Znany limit (opisany w komentarzu nad funkcją): `return /x/` czytane jako dzielenie.
- Test: `trailing comment: a quote inside a regular expression literal…`.

**6. PRZYJMUJĘ — polski literał w treści testu blokował jako nazwa testu. Poprawka.**
- `hitKind`: linia testu to `test-name` tylko, gdy nie ma polskiego literału albo polski tekst jest tytułem (`TEST_TITLE`, grupa 2). Gdy polski tekst jest w treści, to `literal` i można go dopuścić.
- Przed: `it('ok', () => f('Włócznik'))` → test-name/block (nie do dopuszczenia). Po: literal/block, dopuszczalny `i18n-allow`.
- End-to-end: `tools/i18n/x.test.mjs` z tą linią → exit 1; ta sama linia z `// i18n-allow: nazwa z danych gry` → exit 0.
- Tytuł `it('Włócznik', …)` nadal test-name/block. Usunięto nieużywany `TITLE_CALL`.
- Test: `test lines: a Polish literal in the body…`.

**7. PRZYJMUJĘ — komunikaty konfiguracji i użycia po angielsku. Poprawka.**
- Przetłumaczono na polski wszystkie komunikaty błędów (kody wyjścia bez zmian: 0, 1, 2):
  - `resolveCommit`: etykiety to teraz nazwy flag (`--base`, `--head`, `--fallback-base`), komunikat „nie jest commitem w tym klonie…”;
  - `listCandidateRefs`, `chooseZeroBase`, `ownCommits`, `blameLines`, `renamePartnerPathspecs`, `makeWorkDir`, `git()`, `toLintError`;
  - `parseExceptionList`: `wiersz N: <plik>: wpis bez powodu; … Jak poprawić: dopisz powód po drugim TAB, np. powód: literał nazwy jednostki z danych gry` (zarzut B3 o TSV bez powodu, z podpowiedzią);
  - `lintRange`: `--base jest wymagany…`, `nie jest katalogiem roboczym git…`, zerowa baza bez fallbacku (z podpowiedzią `--fallback-base`), „brak wspólnej bazy…”, „git diff nie powiódł się”;
  - `parseArgs`: `nieznany argument`, `wymaga wartości`, `--mode musi być…`;
  - `describeFailure`: prefiks „awaria kontroli, to nie wina kodu” był już polski; bez zmian.
- Zostają po angielsku linie `note:` i linia podsumowania `new-code-en:` (informacyjne, nie komunikaty błędu; testy je czytają). Patrz Uwagi.
- Testy zaktualizowane do nowych komunikatów (`B3`, `dispensation list`, `B6`, `usage errors`, `K4 shallow clone`, `R6-3`, `R6-1 pathspec`).

**8. PRZYJMUJĘ — raport Evaluatora r2 poza gałęzią. Poprawka.**
- `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/15-evaluator-r2.md` dodany do git tym commitem, treść bez zmian.

## Testy i bramki (commit `a38d50935`, raport w commicie po nim)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 94/94 pass (Operator r3: 87). Nowe testy (7): `B1 rebase onto a newer default branch…`, `B1 push to the default branch…`, `fallback base that is not a commit…`, `push after a rebase…`, `comment lines: a star or a double dash…`, `trailing comment: a quote inside a regular expression literal…`, `test lines: a Polish literal in the body…`.
- `node --test tools/bramki-przed-push.test.mjs`: 47/47 (Operator r3: 46; nowy `B7 push: the CI step passes --push…`; `B7 behaviour` z `--push` w lustrze CI).
- `node --test tools/cargo-locked-check.test.mjs`: 18/18. `node tools/cargo-locked-check.mjs`: `naruszeń=0`.
- `actionlint -no-color .github/workflows/code-language.yml`: rc 0.
- `git diff --check`: rc 0.
- Samokontrola blokująca (`node tools/i18n/check-new-code-en.mjs --mode error --base b988fb4de9e79680b52f383ce7554a70bd50580f --head HEAD`): rc 0, 0 trafień, 20 ostrzeżeń (polskie słowa w kodzie, literałach, komunikatach i w nazwach w backtickach), 316 linii w zakresie, 1 commit własny.
- Test przeciw poprzedniemu checkerowi (`git show b988fb4de:tools/i18n/check-new-code-en.mjs` + nowy plik testów): 18 z 94 nie przechodzi. Część to nieznana flaga `--push`, więc to sygnał zgrubny; wyniki bez flagi (repro 2 i 3 i ocena `judgeAddedLine`) podano powyżej jako dowód.
- Cargo: nie kompilowano (zmiany nie dotykają Rust). `CARGO_TARGET_DIR` nie powstał; nic do usunięcia. `npm ci` niepotrzebne.

## BLOKADY

- Brak blokad technicznych.
- Linie `note:` i podsumowanie pozostają po angielsku (poza zarzutem 7). Proponowany osobny drobny temat, nie blokuje tego.
- Znane ograniczenia (w nagłówku skryptu): `return /x/` czytane jako dzielenie; ręczne linie w rozwiązywaniu konfliktu scalenia (znana luka z r1).
- B9 NIE WYKONANO: bez pusha i bez przebiegu CI po pushu.
- Decyzja wdrożeniowa (włączenie na wip, próg blokady) poza tym etapem. Liczby do decyzji: 16 093 blokady w historii 1266 pushów, z czego 12 814 to komentarze. Orkiestrator rozstrzyga.

## Uwagi

- Atrybucja: dispatch prosi o `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją sesji (system). Orkiestrator może to zmienić przed integracją.
- Metoda pomiaru zakresów: `node tools/i18n/check-new-code-en.mjs --repo /home/user/The-Game …`, przy wywołaniach z `TMPDIR` w katalogu skryptów. Pełna tabela: `21-pomiar-r4.tsv`.

RUNDY: 3/5 (Obrona r3). Poprzedni werdykt: Evaluator r2 FAIL; zarzuty 1–8 obsłużone w tej rundzie.
NASTĘPNY KROK: Evaluator r3 na commicie `a38d50935` i tym raporcie, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.
