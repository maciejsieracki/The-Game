STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KOD-EN-LOKALNIE-20261224
GOAL: Wynik kroku i18n-kod-en przed pushem jest prawdziwy: awaria środowiska nie wygląda jak błąd w kodzie, a zielony wynik nie ukrywa niesprawdzonych linii.
ZMIANY/COMMIT: commit b26b9c119bc7d5c8596d9a7ac293e1ec189f5b47 na gałęzi claude-wip/d5-kod-en-lokalnie (baza: poprzedni HEAD 066bda9ea). Pliki (git add konkretnych plików, bez -A):
- tools/i18n/check-new-code-en.mjs: candidateTips i candidateExclusions nie pomijają już kandydata po nazwie wlasnej galezi; tip wlasnej galezi wykluczany z liczenia jak każdy kandydat (linia ~676 z zarzutu 1 usunięta). Usunięty nieużywany parametr ownBranch z candidateExclusions, candidateTips i lintOneRange. Komentarze: nagłówek (linie 12–14, 43–44, 51–54), komentarz candidateExclusions, komentarz currentBranchOf.
- tools/i18n/check-new-code-en.test.mjs: nowy test regresji "zero base is the default branch: lines already on the own pushed tip are not counted again" (przed poprawką pada; po poprawce przechodzi).
- tools/bramki-przed-push.map.json: dwa zdania w powodzie wpisu code-language.yml (linia 399) opisujące bazę zerową i flagę --own-branch skorygowane do nowej reguły.
Allowlista zachowana. Brak zmian w .github/workflows (komentarz CI bez zmian, bo w CI tip wlasnej galezi jest zawsze na head i jest pomijany). tools/bramki-przed-push.mjs nie zmieniany. Brak zmian w gra/, WERSJE.md, parity-v2, PR, push, merge. Raporty 18-operator-r3.md i 20-obrona-r3.md pozostają untracked, jak w rundzie 3. Ten raport (22-operator-r4.md) też untracked. Worktree tematu nieusunięty, bez cargo i bez node_modules.
Uwaga o atrybucji: trailer Co-Authored-By ustawiony na "Claude Haiku 5.5 <noreply@anthropic.com>" zgodnie z instrukcją atrybucji sesji, a nie literalnie "Claude <noreply@anthropic.com>" z dispatchu; tak samo jak w rundach 2 i 3.

ODPOWIEDZI NA USTALENIA FINAL CONTROL (runda 3):
1. WYKONANE. Defekt potwierdzony reprodukcją (test przed poprawką: "tools/legacy.mjs:2 kind comment, block", exit 1). Poprawka jak w ZMIANY. Test regresji: rc 0, 0 trafień; kontrola w tym samym teście: nowa polska linia na własnej gałęzi daje dokładnie jedno trafienie (tools/n2.mjs), więc zakres jest nadal linted. Mutacja cofająca poprawkę (wykluczenie tipu własnej gałęzi przywrócone w kopii pliku, potem przywrócone bit w bit przez cmp): 1 fail, wskazany nowy test. Korekta zdania w tools/bramki-przed-push.map.json:399 zrobiona: teraz mowi, ze tip wlasnej galezi jest kandydatem bazy zerowej i jest wykluczany z liczenia, wiec liczone sa tylko nowe commity. Naglowek tools/i18n/check-new-code-en.mjs:51-54 zrobiony.
2. NIE ZMIENIANE, DO DECYZJI CZŁOWIEKA (zgodnie z ustaleniem: poza zarzutami). Pusty push, gdy HEAD == własny ref zdalny: sha == head jest pomijany jako kandydat (potrzebne w CI). Nie zapisano w mapie ani nie zmieniono bramki-przed-push.mjs, bo wybór (znane ograniczenie czy --base = własny ref przy HEAD == ref) należy do działu. Poprawka 1 nie zmienia tego przypadku: wynik zależy wyłącznie od tego, że sha == head jest pomijany.
3. NIE ZMIENIANE (poza zakresem rundy, jak w ustaleniu). Płytki klon z granicą .git/shallow poniżej merge-base nie jest wykrywany. Decyzja: wykrycie (git rev-parse --is-shallow-repository, exit 3) czy zapis jako znane ograniczenie.
4. PRZYJĘTE jako notka. Ref origin/rust-port-wip/civ3-claude-20261220 przesunął się także w tej rundzie (przy starcie rundy git fetch: 449625842..2fbfe20fe). Pomiary w tej rundzie przypięte do 2fbfe20fe3b50fb1ebf8c5d00d1263cd6e96025d.
5. PRZYJĘTE jako nit, bez zmian. 25 ostrzeżeń warn w nowym kodzie (polskie literały, nazwy typu kodNieSprawdzono) nie blokuje.

Uwaga do Final Control (nowa, wynika z poprawki 1): po usunięciu wykluczenia po nazwie flaga --own-branch nie wpływa już na wynik w żadnym miejscu algorytmu. Została przyjęta przez parser (VALUE_OPTIONS, LANG_LINT_OWN_BRANCH), a CI ją podaje (code-language.yml:82) i testy bramki (bramki-przed-push.test.mjs:909-910, 958, 1019-1020) wciąż ją używają. Nie usuwałem jej, bo to zmiana kontraktu CI i mapy poza zakresem zarzutu 1. Do decyzji: usunąć flagę z CI i mapy w osobnym kroku, albo zostawić jako no-op.

TESTY:
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 261/261 pass, 0 fail (przed rundą 4: 260/260). Czas 15,7 s (wall, pod obciążeniem innych tematów).
- Osobno: tools/i18n/check-new-code-en.test.mjs 110/110 (było 109, +1 regresja); tools/bramki-przed-push.test.mjs 63/63.
- Nowy test przed poprawką (sprawdzenie na kodzie 066bda9ea): not ok, trafienie tools/legacy.mjs:2 (kind comment, block, słowo "Obsługa").
- Nowy test po poprawce: ok.
- Mutacja M-R4 (wykluczenie tipu własnej gałęzi przywrócone w kopii: candidateTips przyjmuje ownName, candidateExclusions podaje 'rust-port-wip/civ3-own'): 1 fail (nowy test), plik przywrócony, cmp OK.
- Bramka bazowa: node tools/i18n/check-new-code-en.mjs --mode error --base 0e5c01ce764775fc58ace92d04a7aae163a3a126 na b26b9c119: rc 0, 0 trafień, 25 ostrzeżeń, 643 linie w 5 plikach, własne commity 8.
- actionlint .github/workflows/code-language.yml: rc 0 (plik bez zmian w tej rundzie).
- git diff --check (worktree i --cached): czysto.
- JSON mapy: poprawny (JSON.parse).
- Realny A/B na origin/rust-port-wip/civ3-claude-20261220 (2fbfe20fe), tryb jak w mapie (--base 000…, --fallback-base origin/main, --base-candidate refs/remotes/origin/rust-port-wip/civ3-*, --push, --check-merged-side, --own-branch rust-port-wip/civ3-claude-20261220), dwa scalenia tworzone przez git commit-tree (bez checkoutu i bez zmiany refów; zob. BLOKADY):
  | scalenie (-fc) | stary skrypt (066bda9ea) | nowy skrypt (b26b9c119) |
  |---|---|---|
  | claude-d5-testy-po-clippy-fc (głowica 4bdfd988d) | rc 0, 0 trafień, 0 niesprawdzonych | rc 0, 0 trafień, 0 niesprawdzonych |
  | R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (głowica f408a82ae) | rc 0 (tryb warn), 29 trafień | rc 0 (tryb warn), 29 trafień |
  Wynik identyczny. Liczba 29 trafień z poprzedniej rundy zachowana, bez fałszywych czerwieni i bez ukrytych linii. Pliki wynikowe: /tmp/claude-0/s/978716030049/scratchpad/ab-r4-orig.json i ab-r4-fixed.json (sprawdzenie pomocnicze, nie artefakt).
- Czas: zmiana nie dodaje wywołań git w ścieżce bez zerowej bazy; czas A/B 0,35 s vs 0,34 s (testy 0,74 s vs 0,67 s), w szumie.

BLOKADY:
- Brak blokad tematu.
- Otwarte decyzje (nie blokują tej rundy): ustalenia 2 i 3 wyżej, oraz uwaga o martwej fladze --own-branch.
- Poza tematem, bez zmian: trafienia w R-RUSTPORT-P6-EKONOMIA-BRAZ-ERA-Q1-r3-fc (29) i claude-d5-dlugosc-tekstu-fc (2) z rundy 3 zostają dla autorów gałęzi.
- Porządek w repo współdzielonym: git commit-tree utworzył tymczasowe obiekty scalenia (bez refów, bez checkoutu); są osierocone i znikną przy git gc. Pobranie origin/rust-port-wip/civ3-claude-20261220 z początku rundy zmieniło ref współdzielony przez wszystkie worktree (2fbfe20fe).

RUNDY: 4/5
NASTĘPNY KROK: Evaluator, potem Final Control rundy 4 na b26b9c119 (zarzut 1: poprawka, test regresji, mutacja, korekta mapy i nagłówka; ustalenia 2–5 wyżej jako decyzje i notatki). Integracja tylko przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO
