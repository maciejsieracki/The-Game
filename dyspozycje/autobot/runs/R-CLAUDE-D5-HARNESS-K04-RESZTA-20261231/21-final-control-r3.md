STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Final Control, runda 3: ponowna ocena stanu 40860d953e8f292c8ec257b07dc485afc477ba69 (gałąź claude-wip/d5-k04r) względem kryteriów K1–K3 i dopisków r2/r3 oraz rozstrzygnięcie zarzutów 1–4 Evaluatora.
ZMIANY/COMMIT: Brak zmian w repo (FC nie commituje i nie poprawia kodu). Zakres oceny = allowlista dispatchu (src-tauri/frontend-v2/tools/**, tools/**, .github/workflows/frontend-v2.yml, katalog runu). Zmiany w stosunku do bazy 4351c79dff (merge-base potwierdzony): .github/workflows/frontend-v2.yml (+1 krok run-logged dom-k04b-units), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (usunięty wpis run-k04b-units), src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (+6, runda 1, febaafd9cb), src-tauri/frontend-v2/tools/dom-harness/mutate-k04b-units.mjs (naprawa mutanta strip-label-raw-key, linia 52), src-tauri/frontend-v2/tools/dom-harness/run-k04b-units.mjs (ZALOZONE + odstępstwa, runda 1 i 3), tools/bramki-przed-push.map.json (krok w bramce frontend-v2-harnesy-k i wpis rozbieznosci), katalog runu (00-dispatch, 10/14/18 operator, 19 evaluator, 20 obrona). Zmian poza allowlistą: brak. Nie zmieniono: gra/, locales/, src/ui/cityPanel/, i18n-web-divergence.json (rejestr), i18n-ticket-number.test.mjs (strażnik K4), k-odstepstwa.mjs w obrębie r3 (diff 3e7e21272e..40860d953e nie zawiera tego pliku).
Kontrola stanu: git status czysty; git diff --check 4351c79dff..HEAD czysto; JSON poprawny (bramki map, dom-harness-ci-exceptions.json).

TESTY (pomiary na 40860d953e, worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-NESS-K04-RESZTA-20261231-r3, pin = git archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data do katalogu tymczasowego):

Tabela kryteriów (K1, K2, K3 z dispatchu oraz dopiski r2 i r3):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista run-k04* i ich obecność w CI | Pięć plików run-k04*.mjs: run-k04-units, run-k04-units-b2, run-k04b-units, run-k04c-units, run-k04d-units. CI (frontend-v2.yml): linie 236, 237, 238 (z --pin-dir, run-logged.sh), 284, 285 (bez pinu, run-logged.sh). Wszystkie pięć w CI. | spełnione |
| K1: kod wyjścia przy pinie, czerwień plik:linia | run-k04-units --pin-dir: rc=0 (PRZYPADKI=22 OK=21 ROZNICA=0 ROZNICA_ZALOZONA=1). run-k04-units-b2 --pin-dir: rc=0 (PRZYPADKI=17 OK=17 ROZNICA=0). run-k04b-units --pin-dir: rc=0 (PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1). run-k04c-units: rc=0. run-k04d-units: rc=0. Brak czerwieni do opisania. | spełnione |
| K2: błędy harnessu naprawione, port 1:1 poza rejestrem | Jedyna czerwień (runda 1 i 2) to różnica „Epoka 9” (pin „Epoka Epoka 9”, port „Epoka 9”). Rozstrzygnięta dopiskiem r3 jako różnica założona w run-k04b-units (ZALOZONE, run-k04b-units.mjs:186-188), bez wpisu w rejestrze i bez k-odstepstwa. Sprawdzone: checkZalozona wymaga dokładnie jednego wystąpienia tekstu pinu i równości pin.replace(pin,port) === v2; martwe założenie czerwieni. Port nie zmieniony. | spełnione |
| K2: wpięte kroki run-logged.sh i bramka w bramki-przed-push.map.json | frontend-v2.yml:238 (run-logged.sh dom-k04b-units --pin-dir). tools/bramki-przed-push.map.json:254 (polecenie bramki frontend-v2-harnesy-k dopisane &&) oraz :712 (wpis rozbieznosci). check-dom-harness-ci.mjs: rc=0, „harness files reached from CI: 62”. | spełnione |
| K2: wpisy wyjątków usunięte | src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: grep run-k04b → brak wpisu. Brak innych wpisów run-k04b w wyjątkach (grep po json/yml/mjs/sh). | spełnione |
| K2: zatwierdzone odstępstwa tylko przez k-odstepstwa.mjs | Wpisy run-k04b-units w k-odstepstwa.mjs:45-46 (runda 1) użyte: run-k04b-units rc=0, brak BLAD ods.noDead. Klucze istnieją w tools/i18n-web-divergence.json (linie 1083, 1147). | spełnione |
| dopisek r3: bez wpisu w rejestrze ani w k-odstepstwa, bez zmian strażnika K4 | git diff 3e7e21272e..40860d953e: brak zmian w i18n-web-divergence.json, k-odstepstwa.mjs, i18n-ticket-number.test.mjs. Brak zmian w rejestrze względem bazy. | spełnione |
| dopisek r2/r3: run-k04b-units zielony | rc=0, ROZNICA=0 (log: /tmp/claude-0/s/978716030049/scratchpad/fc-r3-k04b.log). | spełnione |
| dopisek r3: mutacja czerwieni | mutate-k04b-units.mjs --pin-dir: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0 (log: .../scratchpad/fc-r3-mut.log). WYKRYTA strip-label-raw-key (EXIT 1), WYKRYTA recruit-label-raw-key (EXIT 1). | spełnione |
| K3: tools/**/*.test.mjs zielone | node --test na 36 plikach *.test.mjs w src-tauri/frontend-v2/tools: tests 355, pass 350, fail 0, skipped 5 (log: .../scratchpad/fc-r3-tools-tests.log). | spełnione |
| K3: frontend-v2 testy | npm run check: rc=0 (verify-repin-r4-exclusions 0 niezgodnych, verify-port-completeness bez_wpisu=0). npm run test:i18n: rc=0, fail 0. | spełnione |
| K3: check-dom-harness-ci zielony | node tools/check-dom-harness-ci.mjs: rc=0 („ok; harness files reached from CI: 62; run-*.mjs outside CI with an entry: 19”). node --test check-dom-harness-ci.test.mjs + k-odstepstwa.test.mjs: pass 22, fail 0. | spełnione |
| K3: actionlint zielony | actionlint .github/workflows/frontend-v2.yml: rc=0. | spełnione |
| K3: mutacja czerwieni | Jak wyżej (36/36). | spełnione |
| Zasada CARGO / brak natywnej aplikacji Tauri | Brak zmian w Rust; cargo nie uruchamiano (nie było potrzeby). Brak katalogu .target do usunięcia. | spełnione (nie dotyczy) |

Kryteria niemierzalne: brak.

Uwagi do pomiarów: npm ci wykonany w worktree FC (src-tauri/frontend-v2/node_modules), po ocenie usunięty. Worktree FC do usunięcia na końcu. Nie uruchamiano rerunów CI ani push. Zgodnie z zakresem przeczytano dispatch (00-dispatch.md) i diff commitów r3 oraz pliki raportów r3 wchodzące w ten diff (18-operator-r3.md, 20-obrona-r3.md); innych raportów katalogu nie czytano.

BLOKADY: Brak blokad technicznych. Decyzje właściciela D5 (nie blokują integracji, patrz NOTY).

ROZSTRZYGNIĘCIE ZARZUTÓW (numer = numer zarzutu Evaluatora; brak odpowiedzi liczy się jak PRZYJMUJĘ, §3c pkt 2):

1. NAPRAW (wykonano w 40860d953e). Teza prawdziwa: przed naprawą mutant strip-label-raw-key (linia 52) i recruit-label-raw-key (linia 61) celowały w ten sam tekst `const label = stockResourceText(key, input.stockLabels);`, a pasek surowców miasta (k04b-stock.ts:38, `const label = stockResourceText(e.k, stockLabels);`) nie miał mutanta. Po naprawie linia 52 ma `['stock', 'strip-label-raw-key', 'const label = stockResourceText(e.k, stockLabels);', 'const label = e.k;']`; tekst jest unikalny w mutate-k04b-units.mjs i trafia w k04b-stock.ts:38. Mutacja: WYKRYTA, EXIT 1; liczba mutantów 36 bez zmian; MUTACJI=36 WYKRYTYCH=36.

2. NAPRAW (wykonano w 40860d953e). Teza zarzutu prawdziwa: zapis w 18-operator-r3.md (NOTE 2 i Allowlista) był błędny. Allowlista dispatchu zawiera `tools/**`, a tools/bramki-przed-push.map.json mieści się w tym zakresie. Zapis poprawiony w 18-operator-r3.md (linia 12 i NOTE 2).

3. ODDAL. Teza faktycznie prawdziwa (wpisy run-k04b-units w k-odstepstwa.mjs:45-46 pochodzą z rundy 1, febaafd9cb, i nadal istnieją), ale nie jest to wada wytworu r3. Dispatch K2 dopuszcza zatwierdzone odstępstwa przez k-odstepstwa.mjs; wpisy mają klucze w tools/i18n-web-divergence.json (linie 1083, 1147) i są używane (brak BLAD ods.noDead). Dopisek r3 nie zmienia tych wpisów i nie jest naruszony. Nota dla właściciela: trwałość tych odstępstw (brak hooków silnika, PODGLĄD i zakup przez kontroler) pozostaje do jego potwierdzenia. Usunięcie wpisów bez zmiany portu zaczerwieniłoby run-k04b-units.

4. ODDAL. Teza prawdziwa: pin „Epoka Epoka 9” (cityPanel.ts:6237-6240, `eraTag.textContent = \`Epoka ${eraName}\`` z fallbackiem `Epoka ${epoch}`), port „Epoka 9” (k04b-stock.ts:98-100). Odstępstwo jest jawne i wykonuje rozstrzygnięcie właściciela D5 z dopisku r3 (mechanizm ZALOZONE/ROZNICA_ZALOZONA, nie rejestr). Zarzut nie wskazuje wady wytworu. Trwała akceptacja tej różnicy należy do właściciela D5 i jest już wyrażona w dopisku r3; FC nie rozstrzyga jej ponownie.

NOTY DLA WŁAŚCICIELA (nie blokują integracji):
- N1: k-odstepstwa.mjs:45-46 (run-k04b-units) oraz ZALOZONE w run-k04b-units.mjs:186-188 to dwa różne mechanizmy; oba zostają zgodnie z dispatchem r1 i r3.
- N2: raport r3 „nie zmieniono k-odstepstwa” jest prawdziwy względem r3 (potwierdzone diffem 3e7e21272e..40860d953e).

RUNDY: 3/10 (runda 3 FC; brak kolejnej rundy wymaganej przed integracją).
NASTĘPNY KROK: Orkiestrator: integracja wg obiegu (integracja GPT-5.6 Luna Medium po FC), bez push i deployu bez osobnej autoryzacji; decyzje właściciela z NOT N1–N2 opcjonalnie przy integracji.
DEPLOY/PUSH: NIE WYKONANO

FINAL CONTROL VERDYKT: PASS-WITH-NOTES (defenseNeeded=false; findings puste).
