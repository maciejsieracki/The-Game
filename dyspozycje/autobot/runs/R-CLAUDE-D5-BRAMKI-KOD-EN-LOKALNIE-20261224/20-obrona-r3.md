STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: commit 066bda9ea na gałęzi claude-wip/d5-kod-en-lokalnie (baza: poprzedni HEAD 844fdeb8e). Pliki (git add konkretnych plików, bez -A): tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/bramki-przed-push.map.json, .github/workflows/code-language.yml (zmieniony tylko komentarz nad krokiem "Lint added lines"; polecenie kroku bez zmian). Brak zmian w gra/, WERSJE.md, parity-v2, PR, push. Raport 20-obrona-r3.md zostaje untracked, tak jak 18-operator-r3.md. Trailer: Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> zamiast linii z dispatchu „Claude <noreply@anthropic.com>”, zgodnie z instrukcją atrybucji sesji (tak samo jak r2 i r3 Operatora).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ. Defekt potwierdzony reprodukcją na bieżącym tipie wip. Detached HEAD na origin/rust-port-wip/civ3-claude-20261220 (tip 7820ae10c, patrz zarzut 2) plus scalenie origin/codex/rust-v6-native-access-wip (głowica 86450c87a). Komenda z mapy: --base 0000… --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push --check-merged-side --own-branch rust-port-wip/civ3-claude-20261220.
   PRZED (844fdeb8e): rc 1, "new-code-en: 17985 hit(s)"; notka "base is all zeros; linting against fallback base origin/main". Przyczyna: chooseZeroBase pomijał kandydata o nazwie własnej gałęzi (dawne linie 604–611 w 844fdeb8e, warunek branchName(ref) === ownName).
   PO (066bda9ea): rc 0, "new-code-en: 0 hit(s)"; notki: "base is all zeros; linting against candidate base refs/remotes/origin/rust-port-wip/civ3-claude-20261220"; "base options, commits from merge-base to head: origin/main=9088, refs/remotes/origin/rust-port-wip/civ3-claude-20261220=2"; "merge head 86450c87a515: the other side 63bf5d008b40 is checked against the wip side 7820ae10cf82: 1 own commit(s) not on wip ...".
   Poprawka: tools/i18n/check-new-code-en.mjs:607 chooseZeroBase bez parametru ownBranch i bez pomijania po nazwie. Pomijanie sha == head zostaje (ta sama pętla, ~linia 610). Nagłówek opisuje nową regułę (linie 46–55). Zmiana tej reguły to także R6-2 (test "R6-2 zero base: a candidate named like the own branch ...", linia 996) i test B7 ("B7 local run ...", linia 1051), które zakładały poprzednią regułę; oba zaktualizowane. Zmieniona notka rozbieżności w tools/bramki-przed-push.map.json i komentarz code-language.yml:52–53. Test regresji: "zero base on the wip branch itself: its remote-tracking tip is the base, so lines already pushed are not counted" (check-new-code-en.test.mjs:1019): jedno trafienie z gałęzi scalanej (tools/b.mjs), stara polska linia na wip (tools/old.mjs) nie liczona. Mutacja M1 (przywrócenie pomijania po nazwie w chooseZeroBase): na czerwono 3 testy, w tym nowy; kopia pliku przywrócona, cmp OK.
   Zakres: wykluczone tipy kandydatów (candidateTips linia 650, candidateExclusions linia 674–676) NIE zmienione. --own-branch nadal wyklucza ref własnej gałęzi z wykluczonych tipów. Zmiana tam nie zmieniała wyniku reprodukcji, bo po wyborze bazy zerowej baza jest tipem własnej gałęzi, a `--not` już ją obejmuje. Zmieniłaby też sens flagi. Uwaga dla Final Control: zmiana odwraca regułę z R6-2 („gałąź własna nigdy nie jest kandydatem”). Uzasadnienie: lokalna bramka uruchamia i18n-kod-en z --base 000… (mapa), więc zawsze działa baza zerowa; bez tej zmiany lokalna bramka na własnej gałęzi wip czerwieni całą historię. Nie jest to decyzja właściciela; zarzut i dowód są w tym raporcie.

2. PRZYJMUJĘ. Notatka, bez zmiany kodu. Tip origin/rust-port-wip/civ3-claude-20261220 przesunął się w trakcie tej rundy (w zarzucie 91ddc821f; w raporcie Operatora 412ae720 i 803bafc80; w tej rundzie 7820ae10cf82). Wszystkie pomiary w tej rundzie (reprodukcja i L5 poniżej) są przypięte do 7820ae10cf82. Ref jest wspólny dla wszystkich worktree repo i zmienia się przy pobraniach innych tematów.

3. PRZYJMUJĘ. Notatka. Usunąłem wyłącznie własny tymczasowy worktree reprodukcji (git worktree remove --force, potem git worktree prune). Worktree tematu wt-kod-en-lokalnie nietknięty (HEAD 066bda9ea, gałąź claude-wip/d5-kod-en-lokalnie). Lokalna gałąź rust-port-wip/civ3-claude-20261220 nietknięta: 017eafde0. Nic nie pushowano, nic nie mergowano do wip, nie utworzono PR.

TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 260/260 pass, 0 fail (r3 Operatora: 259; +1 test regresji). Czas 12,5 s (wall).
- tools/i18n/check-new-code-en.test.mjs: 109/109. tools/bramki-przed-push.test.mjs: 63/63.
- Mutacja M1 (przywrócenie pomijania po nazwie w chooseZeroBase): 3 fail (R6-2 wyborowy test, "zero base on the wip branch itself", B7 local run). Plik przywrócony, cmp OK.
- actionlint .github/workflows/code-language.yml: rc 0.
- git diff --check: czysto.
- Bramka bazowa: node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126 na 066bda9ea: rc 0, 0 trafień, 25 ostrzeżeń, 643 linie w 5 plikach.
- Reprodukcja zarzutu 1 (opis w ODPOWIEDZIACH, 1): przed rc 1 / 17985 trafień; po rc 0 / 0 trafień. Log przed: /tmp/claude-0/s/978716030049/scratchpad/repro-r3-before.txt; po: /tmp/claude-0/s/978716030049/scratchpad/repro-r3-after.txt.
- L5 powtórzone na wip 7820ae10cf82 z pięcioma gałęziami -fc, każda scalona osobno w tymczasowym worktree (detached, potem przywrócony). Porównanie stary skrypt (844fdeb8e) i nowy (066bda9ea) w trzech formach: A) baza 0e5c01ce7 bez flagi, B) baza 0e5c01ce7 z --check-merged-side, C) mapa: --base 000…, --push, --check-merged-side, --own-branch rust-port-wip/civ3-claude-20261220.

| gałąź -fc | głowica | A stary/nowy | B stary/nowy | C stary | C nowy |
|---|---|---|---|---|---|
| claude-d5-testy-po-clippy-fc | 5318cafaf | rc0 / rc0 | rc0 0 trafień, 662 linie / to samo | rc1, 17985 trafień | rc0, 0 |
| R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc | 48defabdf | rc0 / rc0 | rc1, 29 / to samo | rc1, 18014 | rc1, 29 (jak B) |
| claude-d5-klucze-nieuzywane-fc | 32073610d | rc0 / rc0 | rc0, 0 / to samo | rc1, 17985 | rc0, 0 |
| claude-d5-dlugosc-tekstu-fc | 99a114565 | rc0 / rc0 | rc1, 2 / to samo | rc1, 17987 | rc1, 2 (jak B) |
| AIPEACE-V2-MIGRACJA-fc | 39669a798 | rc0 / rc0 | rc0, 0 / to samo | rc1, 17985 | rc0, 0 |

  Wnioski z L5: formy A i B dają ten sam rc, liczbę trafień i liczbę linii na starym i nowym skrypcie (zmiana nie dotyka jawnej bazy). Forma C (lokalny gate z mapy) przechodzi z 17985–18014 fałszywych czerwieni na 0 dla czystych scaleń i daje to samo co B tam, gdzie są prawdziwe trafienia.
- Ręczna weryfikacja trafień (31, te same co w r3 Operatora, wszystkie prawdziwe wg reguły, nie fałszywa czerwień):
  - R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (29): w nowych liniach polskie komentarze w kodzie Rust, np. rust-port/engine/src/domain/turn_economy_resources.rs:51 „Brąz: wiersze 2 (50) i 3 (75).”, rust-port/engine/src/data/economy_society.rs:182 „/// Wiersze brazu per epoka wlasciciela”. Sprawdzone przez git show 48defabdf:<plik>.
  - claude-d5-dlugosc-tekstu-fc (2): src-tauri/frontend-v2/tools/dom-harness/measure-text-length.mjs:23 i :295, komentarze z polską etykietą UI „Miasta” w cudzysłowie podwójnym (git show 99a114565:<plik>).
- L4 (zwykły przypadek): zmiana dotyka tylko zerowej bazy z kandydatem o nazwie własnej gałęzi. Jawna baza (CI przy pushu/PR) nie przechodzi przez chooseZeroBase: wyniki stary/nowy identyczne (tabela, formy A i B). Test "R6-2 zero base" bez --own-branch przechodzi bez zmiany.
- Czas: nie mierzony osobno (zmiana nie dodaje wywołań git w ścieżce bez zerowej bazy). Lokalny pełny przebieg reprodukcji na starym kodzie 1 min 51 s; na nowym 0,5 s (zbieżne z tym, że baza to 2 commity zamiast 9088+).

BLOKADY:
- Brak blokad tematu.
- Poza tematem, bez zmian (do autorów gałęzi): trafienia w R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (29) i claude-d5-dlugosc-tekstu-fc (2).
- Znane ograniczenie (zostaje, udokumentowane w rozbieznościach mapy): lokalna bramka dla gałęzi spoza wzorca rust-port-wip/civ3-* nadal liczy wszystkie własne commity, także już wypchnięte. CI tego nie robi.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator, potem Final Control rundy 3 na 066bda9ea (zarzut 1: poprawka, test regresji, mutacja M1, reprodukcja i L5; zarzuty 2 i 3: notatki). Uwaga dla Final Control: zmiana reguły z R6-2 (własna gałąź jako kandydat przy zerowej bazie, gdy tip != head). Integracja tylko przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO
