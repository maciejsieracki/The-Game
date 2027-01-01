STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231
GOAL: Poz. 144: naprawić czerwone harnessy run-k01a..k05b z tools/dom-harness-ci-exceptions.json, wpiąć do CI i usunąć wyjątki. Czerwień wynikająca z różnicy zachowania gry: opisać i zgłosić, nie zmieniać oczekiwań na ślepo.
ZMIANY/COMMIT: ocenione 6fae60f752 (claude-wip/d5-hka, baza c519f10448). Diff 6 plików, wszystkie w allowliście: .github/workflows/frontend-v2.yml (+3 linie, krok K-series B), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (-3 wpisy), tools/dom-harness/run-k05a-units.mjs (+wtyczka raw-text, atrapa brandAssets), tools/dom-harness/mutate-k05a-units.mjs (mutant obok oryginału, rmSync w finally), katalog runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w gra/ i src/. Nic nie commitowano w tej ocenie.
TESTY (własny worktree eval-SS-CZERWONE-K-A-20261231-r1 @ 6fae60f752, npm ci EXIT 0; piny wyciągnięte przez git archive: 9b019a7d = pin B, edb8fb56 = pin A):
- run-k01b --pin-dir pin B: EXIT 0, WYNIK ZIELONE (X,E,F,P,N,J), real 24.1 s / user 2.2 s.
- run-k02-styles --pin-dir pin B: EXIT 0, asercji=14 różnic=0, CSS 105748=105748.
- run-k05a-units --pin-dir pin B: EXIT 0, porównań=6136 różnic=0.
- Te same trzy przy pinie A (edb8fb56): EXIT 1 (k01b: CZERWONE F; k02-styles: RÓŻNICA CSS po 2. wywołaniu; k05a: roznic=53). Potwierdza, że pin B jest tym, na którym port jest zgodny; nagłówki harnessów nadal mówią o edb8fb56.
- mutate-k05a-units --pin-dir pin B: mutacji=83 zabitych=83 przeżytych=0, real 30 s. Brak śladów __mut_* po przebiegu.
- npm run check: EXIT 0 (verify-port-completeness src=304, wyjątków=1; verify-repin-ui3-copies niezgodnych=0).
- node tools/check-dom-harness-ci.mjs: EXIT 0 (40 plików z CI).
- node --test tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
- node --test tools/*.test.mjs: tests 215, pass 210, fail 0, EXIT 0 (zgodne z raportem operatora).
- actionlint .github/workflows/frontend-v2.yml: EXIT 0.
- git diff --check c519f10448 6fae60f752: EXIT 0. JSON wyjątków parsuje się.
- Czas kroku K-series B (pozostałe harnessy + nowe trzy): ~32 s przy timeout-minutes 3, bez zagrożenia limitem.
BLOKADY:
1. K1 niespełnione: dispatch wymaga listy czerwonych harnessów z przyczyną (plik:linia). Operator podał plik:linia tylko dla części (k04c/k04d/k05a w tekście); dla run-k01a, run-k03-units, run-k04b-units, run-k05b-dto, run-k05b-units plik:linia nie podano („do ustalenia”) albo podano sam komunikat.
2. K2 niespełnione dla dwóch z trzech naprawionych: run-k01b i run-k02-styles nie mają mutacji czerwieni (operator wykonał mutację tylko dla k05a). Dispatch wymaga „mutacja czerwieni” dla naprawionych.
3. Temat nie jest zamknięty (7 z 10 czerwonych nadal w wyjątkach); to zgodne z raportem operatora, ale nie jest ukryte.
RUNDY: 1/10 (ocena rundy 1; werdykt FAIL z powodu blokad 1 i 2, bez zmiany oczekiwań)
NASTĘPNY KROK: Operator, runda 2 (ten sam ID, ta sama gałąź): (a) dla każdego z pozostałych czerwonych harnessów (run-k01a, run-k03-units, run-k04b-units, run-k04c-units, run-k04d-units, run-k05b-dto, run-k05b-units) wpisać plik:linia przyczyny do raportu; (b) dodać mutację czerwieni dla run-k01b i run-k02-styles (ta sama procedura co mutate-k05a, kopia pliku, nie git checkout) i zapisać wynik; (c) odświeżyć nagłówki/usage w run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs (dziś: „pin edb8fb56”, a CI używa 9b019a7d) i komentarz w frontend-v2.yml linia 221-223 („the two pin harnesses”, dziś jest pięć pinowych harnessów w kroku B); (d) potem Evaluator r2.
ZNALEZISKA DO NAPRAWY (plik:linia, poprawka):
1. src-tauri/frontend-v2/tools/dom-harness/run-k01b.mjs:2-4 — nagłówek i sposób użycia mówią „pin edb8fb56”, a krok CI używa pinu repin-ui3-9b019a7d. Poprawka: zaktualizować na 9b019a7d (git archive 9b019a7d...), z odnotowaniem zmiany referencji i dowodem (pin A: EXIT 1; pin B: EXIT 0).
2. src-tauri/frontend-v2/tools/dom-harness/run-k02-styles.mjs (nagłówek i usage) — jak wyżej, pin edb8fb56 → 9b019a7d.
3. src-tauri/frontend-v2/tools/dom-harness/run-k05a-units.mjs:2-14 i komunikat użycia w linii ~33 — nagłówek i komunikat „pin edb8fb56” → 9b019a7d.
4. .github/workflows/frontend-v2.yml:221-223 — komentarz „the two pin harnesses run at pin repin-ui3-9b019a7d” jest nieaktualny (pinowych harnessów w kroku jest pięć: k08c x2, k01b, k02-styles, k05a). Poprawka: zaktualizować liczbę/opis.
5. Brak mutacji czerwieni dla run-k01b i run-k02-styles (K2). Poprawka: dodać mutanty (lub udokumentować, dlaczego są równoważne), uruchomić przy pinie 9b019a7d i zapisać wynik w raporcie.
6. Brak plik:linia przy przyczynach czerwieni (K1). Poprawka: uzupełnić tabelę K1 w raporcie operatora o plik:linia dla wszystkich 7 pozostających czerwonych harnessów (k01a, k03, k04b, k04c, k04d, k05b-dto, k05b-units).
7. Uwaga (nie blokuje): run-k05a-units.mjs:267-276 — atrapa brandAssets (stub z sztucznymi SVG) ukrywa realny kod ikon z portu w grafie zależności k05a (import pośredni, nie bezpośredni z k05a-fundament.ts). Wynik 0 różnic jest wiarygodny, bo porównywane jednostki nie renderują ikon (zweryfikowane: pin i port dają ten sam wynik), ale w raporcie należy to zapisać jako ograniczenie pokrycia.
DEPLOY/PUSH: NIE WYKONANO

Pliki pomocnicze (ocena): /tmp/claude-0/s/978716030049/scratchpad/eval-r1-out-run-k01b.log, eval-r1-out-run-k02-styles.log, eval-r1-out-run-k05a-units.log, eval-r1-mut.log, eval-r1-tt.log, eval-r1-check.log.
