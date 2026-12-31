STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic = brak plików; bramkowanie DOM/VEC bez zmian.
ZMIANY/COMMIT: Final Control nie zmieniał kodu ani nie commitował. Stan badany: bfac3791a7abf5b40335da981cb495f5695843bf (gałąź claude-wip/d5-repin-png). Merge-base z bazą 5d655ff9d70b0e18dbd95993aef495f1b52893e0 jest przodkiem HEAD. Zakres diffu = allowlista: .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/dom-harness/{png-evidence.mjs, png-evidence.test.mjs, run-repin-ui2c.mjs, run-repin-ui3b.mjs, run-repin-ui3c.mjs, run-repin-ui3d.mjs}; katalog runu (dyspozycje/autobot/runs/R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231). Brak zmian w gra/. Brak zmian w Rust/Tauri. Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-IN-PNG-ARTEFAKT-20261231-r2 (usuwany na końcu).

TESTY:
- node --test tools/dom-harness/png-evidence.test.mjs: 7/7 PASS.
- node --test tools/*.test.mjs (w worktree po npm ci --ignore-scripts w src-tauri/frontend-v2): 207 tests, 207 pass, 0 fail (wynik końcowy; przed npm ci: 43 pass, 21 fail z powodu brakujących zależności, patrz uwaga niżej).
- node --test tools/dom-harness/*.test.mjs: 96/96 PASS.
- node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs: 26/26 PASS.
- node --test tools/i18n/check-new-code-en.test.mjs: 122/122 PASS.
- actionlint .github/workflows/frontend-v2.yml: rc=0.
- node tools/i18n/check-new-code-en.mjs --mode error --base 5d655ff9d70b0e18dbd95993aef495f1b52893e0 --fallback-base origin/main --own-branch claude-wip/d5-repin-png: 0 hit(s), 0 warning(s), 171 dodanych linii w 7 plikach, rc=0.
- npm run check (src-tauri/frontend-v2): rc=0.
- node --check na png-evidence.mjs, run-repin-ui2c/ui3b/ui3c/ui3d.mjs: OK.
- git diff --check 5d655ff9d7 HEAD: czysto.
- Uwaga środowiskowa: przed npm ci testy tools/ i dom-harness padały na ERR_MODULE_NOT_FOUND (@fluent/bundle), brak zależności w świeżym worktree, bez związku z diffem. Po npm ci w worktree FC są zielone.
- Nie uruchamiano harnessów Chromium (ui2c/ui3b/ui3c/ui3d) ani sztucznej różnicy end-to-end; patrz tabela K1.

TABELA KRYTERIÓW (K1–K4 z dispatchu; kryteria z dopisków rund: brak poza tymi, zgodnie z dispatchem):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: stan przed (co jest zapisywane, --png-dir) | git diff 5d655ff9d7 HEAD: przed zmianą harnessy zapisywały web-*.png bezwarunkowo, port-*.png tylko gdy !eq; upload-artifact@v4 z if: always(), path ${{ runner.temp }}/repin-pix/ | spełnione |
| K2a: upload na każdym przebiegu, także przy zielonym kroku | frontend-v2.yml:313 `if: always()`, if-no-files-found: ignore | spełnione |
| K2b: upload-artifact wersja na Node 24 | https://raw.githubusercontent.com/actions/upload-artifact/v6/action.yml: `using: 'node24'`; workflow używa @v6 | spełnione |
| K2c: rozmiar ograniczony | png-evidence.mjs: MAX_PNG_EVIDENCE_PAIRS=40, MAX_PNG_EVIDENCE_BYTES=16 MiB na wywołanie; 4 harnessy w osobnych podkatalogach, więc teoretyczny maksimum 4×16 MiB na przebieg; test "pair bound" i "byte bound" PASS | spełnione |
| K2d: retencja krótka | frontend-v2.yml:318 retention-days: 7 | spełnione |
| K3a: sztuczna różnica daje dwa pliki | png-evidence.test.mjs "artificial difference" PASS (web-*.png i port-*.png); test na poziomie modułu, nie przez harness | spełnione (na poziomie modułu) |
| K3b: brak różnic = brak plików i katalogu | png-evidence.test.mjs "identical" PASS (existsSync(dir) === false); "both undefined" PASS | spełnione |
| K3c: bramkowanie DOM/VEC bez zmian | git diff 5d655ff9d7 HEAD -- run-repin-*.mjs: zmienione linie dotyczą wyłącznie bloku PNG i importu writePngEvidence (ui2c 11, ui3b 11, ui3c 11, ui3d 11 linii) | spełnione |
| K4a: actionlint | actionlint .github/workflows/frontend-v2.yml rc=0 | spełnione |
| K4b: node --test dom-harness i tools | tools 207/207 po npm ci; dom-harness 96/96 | spełnione |
| K4c: check-dom-harness-ci | node --test tools/check-dom-harness-ci.test.mjs: 15/15 | spełnione |
| K4d: KOD-EN | check-new-code-en.mjs --mode error na diffie: 0 hit | spełnione |
| K4e: git diff --check | czysto | spełnione |

Kryteria niemierzalne tutaj (wymienione osobno):
- K2 "czas kroku bez istotnej zmiany (zmierz lokalnie)": nie zmierzono ponownie. Powód: pomiar czterech harnessów Chromium trwa ok. 5 min na współdzielonej maszynie, a runner CI jest nieznany; Operator zmierzył n=2 (+5,0 s, +1,6%, szum ±2 s). Zmiana w ścieżce bez różnic dodaje tylko wywołanie funkcji bez I/O; w ścieżce z różnicami dwa małe zapisy. Pomiar na runnerze CI zostaje do potwierdzenia z logu pierwszego przebiegu.
- K3 "sztuczna różnica" przez harness z --png-dir (end-to-end): nie wykonano przeze mnie. Powód: wymaga Chromium i budowy bundla; ui3b wykonał Operator.

ZARZUTY (brak odpowiedzi autora; każdy liczony jako PRZYJMUJĘ, zweryfikowany punkt po punkcie):
1. run-repin-ui2c/ui3c/ui3d: wiring nie uruchomiony end-to-end poza ui3b. Weryfikacja statyczna: PNG_DIR = argOf('--png-dir') w każdym (ui2c:80, ui3b:78, ui3c:76, ui3d:66); każdy wywołuje writePngEvidence z tym samym kształtem danych co ui3b; workflow przekazuje --png-dir "$RUNNER_TEMP/repin-pix/$h". Zarzut prawdziwy jako ryzyko, nie jako wada kodu. ORZECZENIE: ODDAL jako blokujący. Zalecenie (nie warunek): lokalny przebieg jednego harnessu z --png-dir i sztuczną różnicą przed pierwszym CI; pierwszy przebieg CI jest realnym testem wiringu ui3c/ui3d.
2. png-evidence.mjs: pusta para (oba undefined) tworzy katalog i wpis. Stan HEAD: guard `if (web === undefined && port === undefined) continue;` jest w png-evidence.mjs:34, a test "both PNG undefined" przechodzi. ORZECZENIE: NAPRAW (już zrealizowane w bfac3791).
3. ui3b ~756 i ui3d ~492 (w HEAD ui3b:760, ui3d:499) iterują po webShots, więc zrzut obecny tylko po stronie port nie trafia do evidence. Weryfikacja: teza prawdziwa; pętla istniała w bazie 5d655ff9d7 (zmieniono tylko ciało pętli). ORZECZENIE: ODDAL. GOAL dotyczy różnic raportowanych przez PIX, a PIX też iteruje po webShots, więc klucz obecny tylko po stronie port nie jest raportowaną różnicą ani w bazie, ani po zmianie. Kandydat na osobny temat, poza tym zakresem.
4. Czas kroku n=2 na współdzielonej maszynie. Teza zgodna z tym, co zmierzono (patrz K2 niemierzalne). ORZECZENIE: ODDAL jako blokujący; notatka do potwierdzenia z logu CI (timeout 12 min i job 25 min w workflow już mają tę adnotację).

ustalenia NOWE (Final Control):
- .github/workflows/frontend-v2.yml:274-275 (tekst sprzed zmiany, poza hunkiem diffu): "The PNG pairs of all four harnesses are uploaded as artifact repin-pix-<run>" jest nieaktualne. Po zmianie artefakt zawiera tylko różniące się pary (komentarz 307-311 mówi to poprawnie). Nit, do poprawki przy integracji (jednozdaniowa korekta komentarza), bez wpływu na wykonanie.
- Komentarz "upload-artifact v6 runs on Node 24 (v4 and v5 run on Node 20)" w linii 311: v6 potwierdzone; wersji v5 nie sprawdzono (nie wpływa na wynik).

DECYZJE DLA CZŁOWIEKA: brak blokujących. Kandydat na osobny temat: pętla webShots w ui3b/ui3d pomija klucze obecne tylko po stronie port (zarzut 3).

WERDYKT: PASS-WITH-NOTES. defenseNeeded=false: żadna uwaga nie blokuje integracji. Przed integracją zalecana korekta komentarza (nit, linie 274-275).

RUNDY: 2/10 (rozstrzygnięcie FC r2).
NASTĘPNY KROK: Integracja przez orkiestratora po korekcie komentarza (nit) albo bez niej, z notatką o niezmierzonym czasie kroku; potwierdzenie wiringu ui2c/ui3c/ui3d w pierwszym przebiegu CI (lub lokalnie przed CI).
DEPLOY/PUSH: NIE WYKONANO
