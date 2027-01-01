STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231
GOAL: Final Control rundy 3 na stanie 5dee8c0544 (gałąź claude-wip/d5-hkbm): weryfikacja tez zarzutów 1-4 Evaluatora R3 oraz ponowny pomiar kryteriów K1-K4 z dispatchu i dopisków rund.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Zapisany tylko ten raport (untracked w worktree wt-hkbm, jak raporty 11/13/15/19). Zakres względem bazy 7a578196ce: 57 plików, wszystkie w allowliście (.github/**, tools/**, src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs, katalog runu, pliki wchodzące z merge). Poza allowlistą: brak. Względem hkb-fc 220c2ad3ce: dwa pliki rozwiązane konfliktowo (.github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json). Pliki rust/gra różniące 5dee8c0544 od 220c2ad3ce to zawartość lcw z bazy 7a578196ce, nie zmiany tematu (0 plików rust/gra w diffie 7a578196ce..5dee8c0544).
TESTY: (pomiary na świeżym worktree fc-B-SCALENIE-DATA-20261231-r3 @ 5dee8c0544, npm ci rc 0)
- actionlint .github/workflows/frontend-v2.yml: rc 0
- node --test wszystkich tools/**/*.test.mjs (26 plików): tests 891, pass 891, fail 0, rc 0
- node --test src+tools *.test.mjs w src-tauri/frontend-v2: tests 1034, pass 1027, fail 0, skipped 7, rc 0
- npm run check (frontend-v2): rc 0
- node tools/check-dom-harness-ci.mjs: ok, 59 plików z CI, 22 run-*.mjs poza CI z wpisem, rc 0
- Test daty perf-report-pl-en.test.mjs: 4/4 pass bez podmiany daty; z fałszywą datą (preload nadpisujący Date): 2027-01-01 pass 4, 2027-11-15 pass 4, 2027-11-05 pass 4
- Czerwienienie: stary test z 220c2ad3ce przy 2027-01-01 fail 1; mutacja bez daty w asercji i z regexem NEVERMATCH fail 1; mutacja z tekstem bez daty fail 1
- K-series A (pin edb8fb56115e, git archive): run-k03, run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2: wszystkie rc 0
- K-series B (pin repin-ui3-9b019a7d = 9b019a7d8909, git archive): 26 harnessów, wszystkie rc 0 (w tym run-k01b, run-k02-styles, run-k05a-units, usunięte z wyjątków)
- npm run verify:repin-ui3d:self-test -- --web-dir <pin B>: 10 przypadków, 10 wykrytych, 0 przeżyło, rc 0
- Cargo: nie uruchamiano. Temat nie zmienia plików Rust (0 plików rust/gra w diffie względem bazy tematu).
- Natywna aplikacja Tauri, Playwright/Chromium: nie uruchamiano (poza zakresem K1-K4 z dispatchu).
BLOKADY: brak blokad FC. Niemierzalne lokalnie (wymienione osobno, zob. tabelę): czas jobów CI na GitHub, uploady logów na GitHub, bramki Playwright/Chromium w jobach repin.
RUNDY: 3/10 (runda 1: FAIL, zarzuty 1-3; runda 2: odpowiedź na 1-2; runda 3: naprawa zarzutu 1 i 2 w kodzie/dokumentacji). Ta runda: FC R3, wynik PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora, ale najpierw ponowić merge-tree względem tipu wip obowiązującego w chwili integracji (przy przeglądzie tip = 72eb26c7e819dec02fba6492c1061ae2dfaf78a1, który różni się od 72f2815d74 sprawdzonego przez Obronę). Bez pusha, bez PR, bez merge do wip.
DEPLOY/PUSH: NIE WYKONANO

TABELA KRYTERIÓW (K1 = dispatch + dopiski rund, zmierzone ponownie na 5dee8c0544)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: merge --no-ff origin/rust-port-wip/claude-d5-hkb-fc w worktree | `git cat-file -p 0c0a988037`: parents 121b0ee446 (hkbm) i 220c2ad3ce (hkb-fc); `git merge-base --is-ancestor 220c2ad3ce 5dee8c0544`: tak | spełnione |
| K1: obie strony zachowane | Zmiany hkb-fc od merge-base 741eb94f04 (48 plików): 46 identycznych w 5dee8c0544, 2 rozwiązane konfliktowo (frontend-v2.yml, dom-harness-ci-exceptions.json), 0 porzuconych. `git diff 121b0ee446 5dee8c0544 -- .github`: 0 linii usuniętych. Diff nazw kroków workflow hkb-fc vs HEAD: tylko 2 dodane (Selftest ui3d, Test logs), 0 usuniętych | spełnione |
| K1: kroki K-series, uploady logów, bramki | Kroki batch A i B obecne (run-logged.sh), step uploadu logów obecny, bramka selftest ui3d obecna; czas jobów niemierzalny lokalnie | spełnione (kroki); czas jobów: niemierzalne |
| K2: test daty dla dnia i miesiąca jedno- i dwucyfrowego (sztuczna data) | FAKE_DATE 2027-01-01 pass 4; 2027-11-15 pass 4; 2027-11-05 pass 4 | spełnione |
| K2: czerwienienie przy braku daty / złym formacie | Mutacje: fail 1 (brak daty i regex NEVERMATCH), fail 1 (tekst bez daty), stary test przy 1.01 fail 1 | spełnione |
| K2: zgodność z web (format daty) | Web 07d2fbd72 gra/src/ui/perfReport.ts:75 `new Date().toLocaleString('pl-PL')`; port src-tauri/frontend-v2/src/ui/perfReport.ts:85 `toLocaleString(currentLocale())`: ten sam format, produkt nietknięty (jedyna zmiana to test) | spełnione |
| K2: inne testy zależne od dnia (frontend-v2, tools) | grep toLocaleDateString/getDate/getDay w testach: tylko perf-report-pl-en; saveSlots.test.mjs i tools/ci-raport.test.mjs używają stałych dat | spełnione |
| K3: guard logów | tools/ci-logi.test.mjs i tools/ci-logi-guard.mjs w zbiorczym node --test tools (891/891 pass) | spełnione |
| K3: actionlint | rc 0 | spełnione |
| K3: wszystkie tools/**/*.test.mjs | 891/891 pass, rc 0 | spełnione |
| K3: testy src-tauri/frontend-v2 (src i tools, po npm ci) | 1034 tests, 1027 pass, 0 fail, 7 skipped, rc 0 | spełnione |
| K3: harnessy K-series z CI EXIT 0 | Partia A (pin edb8fb56): 5/5 rc 0. Partia B (pin 9b019a7d): 26/26 rc 0 | spełnione |
| K3: bramki-przed-push nie traci sprawdzeń | tools/bramki-przed-push.map.json: wpisy dla harnessów partii B z powodem (np. run-k08b-rail 2, run-k01b 3, run-tile-yield 1); checker rc 0; test bramki-przed-push w 891/891 | spełnione (próbkowo 11 harnessów + checker) |
| K3: selftest weryfikatora repin ui3d (krok CI) | `npm run verify:repin-ui3d:self-test -- --web-dir <pin B>`: przypadków 10, wykrytych 10, przeżyło 0, rc 0 | spełnione |
| K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 | `git merge-tree --write-tree HEAD 72eb26c7e819dec02fba6492c1061ae2dfaf78a1`: rc 0, 0 konfliktów (tree 76f8290ac0) | spełnione dla tipu 72eb26c7e8 |
| Niemierzalne lokalnie | Czas jobów CI i wolne joby (GitHub); uploady logów na GitHub; bramki Playwright/Chromium jobów repin; Cargo (brak zmian Rust w temacie) | niemierzalne, z powodem: wymagają uruchomienia na GitHub lub nie dotyczą zmian |

ODPOWIEDZI NA ZARZUTY (weryfikacja FC)
1. ODDAL. Zarzut stwierdza brak ustaleń do naprawy. FC potwierdza: nie znaleziono wady w zakresie tematu (tabela powyżej).
2. ODDAL (z notą do integracji). Teza prawdziwa: gałąź oparta na 7a578196ce, a nie na aktualnym tipie wip. Na tipie przeglądu 72eb26c7e8 (46 commitów i 78 plików ponad 72f2815d74) merge-tree jest czysty (rc 0). Przy integracji konieczne jest ponowienie merge-tree względem tipu obowiązującego w chwili integracji.
3. ODDAL. Usunięcie trzech wpisów jest uzasadnione: run-k01b.mjs, run-k02-styles.mjs i run-k05a-units.mjs są krokami CI partii B (frontend-v2.yml), a przy pinie 9b019a7d wszystkie trzy dają rc 0 (FC zmierzył). check-dom-harness-ci rc 0. Diff pliku wyjątków względem 220c2ad3ce: dokładnie 3 usunięcia, 0 dodań.
4. ODDAL. Harnessy K-series nie były powtórzone w R3 przez Obronę, ale FC zmierzył je ponownie na 5dee8c0544: 31/31 rc 0 (5 partia A, 26 partia B). Zmiana R3 to komentarz YAML (3 linie), co potwierdza również brak zmian kodu między 0c0a988037 a 5dee8c0544 poza dokumentacją.

NOTY (nie wymagają poprawki przed integracją)
- Tip wip przesunął się w trakcie przeglądu z 72f2815d74 na 72eb26c7e8 (46 commitów, 78 plików; nakłada się na allowlistę, m.in. .github/workflows/frontend-v2.yml i katalogi runów). Przy integracji: ponowić merge-tree i, jeśli plik workflow po stronie wip się zmienił, ponowić test K-series i actionlint.
- W worktree wt-hkbm leżą nieśledzone raporty 11-evaluator-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md, 19-evaluator-r3.md (i ten raport 21-final-control-r3.md). Nie wchodzą do commita; do uprzątnięcia przez orkiestratora.
- Komentarz nagłówka partii B w frontend-v2.yml (linie 237-241) mówi „Five pin harnesses”, a lista pinów wymienia 5 harnessów; zgodne z kodem kroku.
- Atrybucja w commitach Obrony (Claude Haiku 5.5 + Claude-Session) zgodna z bieżącymi instrukcjami sesji; nie wpływa na wynik.
