# 36-obrona-r7 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — odpowiedź Obrony r7 na zarzuty Evaluatora 35-evaluator-r7.md (PASS-WITH-NOTES, commit fa70c16a2f). Jedna naprawa kodu (zarzut 3, k07a); zarzuty 1, 2 i 4 bez zmian w kodzie, z dowodem albo z decyzją właściciela.
ZMIANY/COMMIT: Gałąź `claude-wip/d5-hkb`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-hkb`, baza fa70c16a2f. Pliki commitu (konkretne, bez `git add -A`):
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k07a-units.mjs` — koniec pliku (linie 158–160): exit 0 tylko gdy `results.length > 0`, brak NIE_ZMIERZONO i brak PRZEZYLA bez `powod` (dotąd: exit 0 przy samym braku NIE_ZMIERZONO, więc przeżycie bez powodu przechodziło).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/36-obrona-r7.md` — ten raport.
Nieśledzone 31/33/35-*-r6/r7 nie są dodawane do commitu (jak w r6).
Brak zmian w `gra/`, `src/`, `locales/`, `package.json`, `tools/i18n-web-divergence.json`, `mutate-k08c-literals.mjs`, `mutate-k08c-przezycia.json`, `mutate-k07a-przezycia.json`, `WERSJE.md`.

ODPOWIEDZI NA ZARZUTY EVALUATORA (szczegóły w polu `odpowiedzi`):
1. PRZYJMUJĘ — zarzut nie wskazuje defektu (35-evaluator-r7.md, „Brak wad wymagających poprawki”); nic do naprawy, bez zmian kodu.
2. DO DECYZJI CZŁOWIEKA — zarzut trafny: 19 z 39 mutantów owned przeżywa z nazwanym powodem (`mutate-k08c-przezycia.json`, 19 wpisów `k08b-owned.ts:*` i `k08b-purchase.ts:*`). Domknięcie wymaga nowych scenariuszy harnessu (built>0, data=null, rywal, kolejka rekrutacji, ładowanie SVG ikon), czyli zmiany zakresu; r3 dopuszcza „nazwać z powodem”, a domknięcie jest wskazane jako D5-189 HARNESS-K08C-MUTANTY. Czy domknąć w tym temacie, czy w D5-189: decyzja orkiestratora/właściciela.
3. PRZYJMUJĘ — zarzut trafny w części k07a: przed tą rundą `mutate-k07a-units.mjs` kończył się kodem 0 także przy przeżyciu bez powodu (stara linia 158: `process.exit(count('NIE_ZMIERZONO') === 0 ? 0 : 1)`). Naprawiono (linie 158–160, cytat w ZMIANY). Dowód uruchomienia po zmianie: `node tools/dom-harness/mutate-k07a-units.mjs --pin-dir <pin-hkb-r7>` → EXIT 0, 67 mutantów, 65 zabitych, 2 przeżyte, oba z powodem (`przezyteUzasadnione: 2`), `nieZmierzone: 0`, 31 s. Dla `mutate-k08c-literals.mjs` zarzut nie potwierdza się: linia 83 już wymaga `r.status === 'ZABITA' || (PRZEZYLA && r.powod)` dla exit 0; exit 0 przy nazwanych przeżyciach jest zgodny z r3 („domknąć albo nazwać”). Skrypty nie są wpięte w CI (brak wpisu w `frontend-v2.yml`; grep `mutate-` zwraca tylko komentarz), więc bramka nie zmienia się. Świadoma akceptacja zachowania k08c należy do FC.
4. DO DECYZJI CZŁOWIEKA — klasyfikacja zależy od intencji właściciela, której wytwór sam nie rozstrzyga w pełni. Po stronie dowodu: `dyspozycje/rust-port/REJESTR-RUST.md:4233` (poz. 44, „Teksty z nazwami z kodu”, wariant B) wymienia jako przykłady zastępowanych nazw „rownowaga(W)”, „+=”, „−=”, „×=”, „cap”; `tools/i18n-web-divergence.json:1528` (`k08d-wealth-rownowaga-w`, webValue „Równowaga W”, value „Procent równowagi”) powołuje się na poz. 44 i dopisek r6 wariantu (a). Etykieta „Równowaga W” jest w webie (pin 9b019a7d8 `gra/src/ui/cityPanel.ts:5013`), a w porcie jest zmieniona; wpis jest zgodny z dopiskiem r6. Nie zmieniano ani rejestru, ani wpisu. Potwierdzenie właściciela, że „Równowaga W” to wariant poz. 44, jest wymagane przed READY_FOR_DEPLOY.

TESTY (po zmianie, worktree fa70c16a2f + zmiana zarzutu 3):
- `node --check tools/dom-harness/mutate-k07a-units.mjs`: OK.
- `node --test tools/*.test.mjs` (w src-tauri/frontend-v2): EXIT 0; tests 227, pass 222, fail 0, skipped 5 (jak w r7).
- `mutate-k07a-units.mjs --pin-dir /tmp/claude-0/s/978716030049/scratchpad/pin-hkb-r7`: EXIT 0 (szczegóły w odpowiedzi 3).
- `git diff --check`: EXIT 0.
- Nie uruchamiano ponownie: pełnego kroku B CI (23 komendy, bez zmian kodu harnessów), `npm run check`, actionlint (plik workflow nietknięty). Wynik r7 z 34-operator-r7.md / 35-evaluator-r7.md pozostaje aktualny dla tych kroków.
- Cargo: nieużywany, brak `.target` do usunięcia. Tauri nie uruchamiano. `npm run build/dev` w `gra/`: nie uruchamiano.

BLOKADY:
1. Zarzut 2: 19 przeżyć owned pozostaje do decyzji (DO DECYZJI CZŁOWIEKA, D5-189).
2. Zarzut 4: potwierdzenie właściciela klasyfikacji „Równowaga W” (poz. 44).
3. Zarzut 3 (k08c): FC świadomie akceptuje exit 0 przy nazwanych przeżyciach (zgodnie z r3).
4. Uwaga do raportu Operatora r7 (34-operator-r7.md, pkt „c” opisu mutatora): zdanie „exit 0 tylko gdy każdy mutant zabity albo przeżył z nazwanym powodem” było prawdziwe tylko dla k08c; dla k07a naprawiono w tej rundzie.

RUNDY: 7/10 (ta obrona = runda 7; pozostają 3)
NASTĘPNY KROK: Final Control r7 (ten sam ID, ta sama gałąź), z uwzględnieniem zarzutów 2 i 4 jako decyzji człowieka oraz zmiany k07a; integracja przez orkiestrator. READY_FOR_DEPLOY nie wystawiony przez Obronę.
DEPLOY/PUSH: NIE WYKONANO
