STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231
GOAL: Poz. 144: naprawić czerwone harnessy run-k01a..k05b z tools/dom-harness-ci-exceptions.json, wpiąć do CI i usunąć wyjątki. Czerwień wynikająca z różnicy zachowania gry: opisać i zgłosić, nie zmieniać oczekiwań na ślepo.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hka (gałąź claude-wip/d5-hka), baza a2f7cda8bc. Allowlista: src-tauri/frontend-v2/tools/** (run-k05a-units.mjs, mutate-k05a-units.mjs, dom-harness-ci-exceptions.json), .github/workflows/frontend-v2.yml, katalog runu. Brak zmian w gra/ i src/.
TESTY: (pomiar PRZED i PO, pin A = edb8fb56 jak w nagłówkach harnessów; pin B = 9b019a7d jak krok CI K-series B)

K1 - czerwone harnessy po pomiarze PRZED (pin A) i stan PO:
- run-k01a: PRZED EXIT 2 (usage: wymaga --sel-pin-dir); PO EXIT 2 bez zmian. Nie naprawiony w tej rundzie.
- run-k01b: PRZED EXIT 1 (F wartosci+DOM FAIL, roznice 35, ADAPT-2 rozliczone 32); PO pin A EXIT 1; PO pin B EXIT 0 (ZIELONE X,E,F,P,N,J). Naprawiony przez wpięcie przy pinie B.
- run-k02-styles: PRZED EXIT 1 (roznic=4, dlugosc CSS pin=103530 v2=105748); PO pin A EXIT 1; PO pin B EXIT 0 (roznic=0, CSS 105748 = 105748). Naprawiony przez wpięcie przy pinie B.
- run-k03-units: PRZED EXIT 1 (roznic=11); PO EXIT 1 (pin B: 7 wpisów z ROZNICA/BLAD). Nie naprawiony. Do analizy: rozjazd tekstów/kart buildGrowthProgressTooltipCard, buildZdrowieDetailCard, buildSurowceDetailCard, buildTopBarRekruciDetailCard (plik:linia do ustalenia w run-k03-units.mjs).
- run-k04b-units: PRZED EXIT 1 (ROZNICA=4 z 98); PO EXIT 1 bez zmian (pin B też 4). Przyczyny: appendRecruitMilitaryResourceStrip epoka 9 (brak nazwy), appendBuildActionButtons (brak wpięcia zakupu), renderSurowce compact=false/true (brak hooka). To różnica portu względem web (nie harness), do decyzji zakresu.
- run-k04c-units: PRZED EXIT 1 (bledne=4 z 84); PO EXIT 1 bez zmian (pin B też 4). Przyczyny tekstowe: kult:zasieg „+2 pierścienie” (web: „pierścieni”), zam:wzor-rownowaga, zam:szczescie-mechanika (web: „cap epoki”/„floor(...)”, port: „limit epoki”/„⌊…⌋”), kult:brak-religii (port zwraca „Brak danych silnika (hak getReligionState)”). Różnice tekstu portu względem web: do decyzji (port vs web).
- run-k04d-units: PRZED EXIT 1 (bledne=1 z 80); PO EXIT 1 bez zmian. Przyczyna: kult:granice „+2 pierścienie wokół miasta” (port) vs „pierścieni” (web, oczekiwanie harnessu).
- run-k05a-units: PRZED EXIT 2 (esbuild: No loader for .svg?raw, src/ui/icons/scienceOwlIcon.ts:6:25, src/ui/icons/brandAssets.ts:18:26; po naprawie loadera i atrapy brandAssets (import.meta.glob) EXIT 1 przy pinie A: 53 z 6136 ROZNICA recruitUnit/productionCtxForCity). Przyczyna: pin A edb8fb56 jest nieaktualny wobec portu (port jest repinowany do 9b019a7d: recruitUnit → isCityUnderSiegeK z k-ui3e-host, UI-3-E). PRZY PINIE B 9b019a7d: porownan=6136 roznic=0, EXIT 0. NAPRAWIONY: dodana wtyczka raw-text (jak w mutate/k07a) i atrapa brandAssets; wpięty w krok K-series B (pin repin-ui3-9b019a7d).
- run-k05b-dto: PRZED EXIT 2 (BLAD HARNESSU TypeError: reading 'font_scale'); PO EXIT 2 bez zmian (błąd harnessu: odczyt pola z undefined). Nie naprawiony.
- run-k05b-units: PRZED EXIT 1 (Error pin cities.ts:552 != HANDEL_PCT_STEP: wzorzec stałej nie pasuje do pinu); PO pin A EXIT 1; pin B: porownan 384, roznic 12. Nie naprawiony (harness pattern + rozjazd wartości).

Pozostałe harnessy z tabeli wyjątków (run-k06a/b, k07a/b, k08*, k09a) nie były w zakresie tej rundy (poza zadaniem K-A, zakres K-B) i nie zostały zmienione.

K2 - wiring i mutacja:
- CI: .github/workflows/frontend-v2.yml, krok „K-series harnesses B”: dodane 3 linie: run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs z --pin-dir "$pin_dir" (pin repin-ui3-9b019a7d). actionlint: EXIT 0.
- Wyjątki: usunięte wpisy run-k01b, run-k02-styles, run-k05a-units z tools/dom-harness-ci-exceptions.json.
- Mutacja run-k05a: naprawiony mutate-k05a-units.mjs. Przed poprawką wszystkie 83 mutanty „przeżywały” (błąd rozwiązania importu ./k-ui3e-host w katalogu tmp — fałszywy wynik). Po zmianie (mutant obok oryginału, sprzątany po każdym przebiegu): mutacji=83 zabitych=83 przezytych=0 (pin B, 29 s).
- Pozostałe harnessy (k03, k04b/c/d, k05b-*, k01a) nie mają mutacji zaliczonej w tej rundzie.

K3 - bramki:
- npm ci w src-tauri/frontend-v2: EXIT 0.
- node tools/check-dom-harness-ci.mjs: EXIT 0 (harness files reached from CI: 40; outside CI with entry: 37).
- node --test tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
- npm run check: EXIT 0.
- node --test tools/*.test.mjs: tests 215, pass 210, fail 0 (EXIT 0).
- actionlint .github/workflows/frontend-v2.yml: EXIT 0.
- git diff --check: EXIT 0.
- Nie uruchamiano npm run build/dev w gra/. Nie uruchamiano Tauri. Cargo nie był używany (brak tmp target do usunięcia).

BLOKADY:
1. Pin: run-k01b, run-k02-styles i run-k05a-units mają w nagłówkach pin edb8fb56, a przechodzą przy 9b019a7d (repin UI-3, który port już realizuje). Wpięcie przy pinie B to decyzja oparta na dowodzie (zielono + przyczyna w diffie web, dla k05a: recruitUnit/isCityUnderSiege), ale zmienia referencję harnessu. Evaluator powinien to zweryfikować; nagłówki harnessów nie były aktualizowane.
2. Pozostałe czerwone (k01a, k03, k04b, k04c, k04d, k05b-dto, k05b-units) wymagają analizy: część to rozjazd tekstów portu względem web (k04c/k04d/k04b — różnica zachowania/tekstu portu, nie harnessu; do zgłoszenia i decyzji zakresu), część to błędy harnessu (k05b-dto TypeError, k05b-units wzorzec stałej, k01a usage).
3. Temat nie jest zamknięty: K2 wiring obejmuje 3 z 10 harnessów; pozostałe 7 pozostaje w wyjątkach z przyczyną.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ten sam ID): zweryfikować pin B dla trzech wpiętych harnessów i mutację k05a; Operator w rundzie 2: k05b-dto (harness: undefined font_scale), k05b-units (wzorzec stałej), k01a (--sel-pin-dir), a potem analiza k03/k04b/c/d jako różnica portu względem web (plik:linia w src/ui/... po ustaleniu) — bez zmiany oczekiwań bez dowodu z web.
DEPLOY/PUSH: NIE WYKONANO

PRZEGLĄD ŚRODOWISKA: pomiary na 4 rdzeniach z innymi tematami; czasy (REAL/USER) PRZED i PO: k01a 0.44/0.61 → 0.46/0.67; k01b 22.2/1.82 → 23.7/2.06 (pin B 23.0/1.89); k02-styles 1.36/1.95 → 1.56/2.20; k03 1.11/1.44 → 1.26/1.63; k04b 0.76/0.80 → 0.79/0.91; k04c 0.87/1.05 → 1.01/1.27; k04d 0.87/1.01 → 1.10/1.29; k05a 0.12/0.09 (EXIT 2) → 0.22/0.20 (EXIT 1 pin A; EXIT 0 pin B); k05b-dto 0.16/0.14 → 0.21/0.19; k05b-units 0.74/0.90 → 0.82/0.92.

Pliki: wt-hka/src-tauri/frontend-v2/tools/dom-harness/run-k05a-units.mjs, wt-hka/src-tauri/frontend-v2/tools/dom-harness/mutate-k05a-units.mjs, wt-hka/src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, wt-hka/.github/workflows/frontend-v2.yml.
