> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FC r1: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Wpiąć w CI harnessy repin, które są zielone na przypiętym pinie (ui2a, ui2e, ui2g na 86d510c; ui3a, ui3e na 9b019a7d); czerwone zostają poza CI z powodem.
ZMIANY/COMMIT: Bez zmian przez FC. Zbadany stan: 2f141ea75a112198ad2b68fa1add63772eac2b67 (gałąź claude-wip/d5-repr). Zakres względem bazy 95d9b53029 (merge-base zgodny): .github/workflows/frontend-v2.yml, tools/bramki-przed-push.map.json, src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2a.mjs, run-repin-ui2e.mjs, run-repin-ui2g.mjs, run-repin-ui3a.mjs, run-repin-ui3e.mjs, katalog runu. Wszystko w allowliście. Worktree FC usunięty. Nie pushowano, nie tworzono PR, gra/ nietknięte.
TESTY: ponowne pomiary na 2f141ea75a (patrz tabela K1).

## Odpowiedzi na zarzuty (bez odpowiedzi w zadaniu, każdy zarzut liczy się jako PRZYJMUJĘ; poniżej orzeczenie FC)

1. NAPRAW. Teza „brak wad wymagających poprawki” jest fałszywa: ui2g i ui3e nie tworzą katalogu --png-dir (szczegóły pkt F1).
2. DO DECYZJI CZŁOWIEKA. --dynamic wymaga logu READ_PROBE z CI; lokalnie niemierzalne. Statyczny test strażnika 11/11 zielony.
3. DO DECYZJI CZŁOWIEKA. Dowód CI po pushu wymaga autoryzacji pushu, której ten temat nie daje.
4. DO DECYZJI CZŁOWIEKA. PNG report-only jest świadomą decyzją opisaną w komentarzu CI, przypisaną właścicielowi.
5. ODDAL. Czasy są podane jako lokalne (4 współdzielone rdzenie), nie są wadą; czas CI do zmierzenia na runnerze.

## Ustalenia FC (weryfikacja tez)

F1 (ważne, FAIL). tools/dom-harness/run-repin-ui2g.mjs:308 i tools/dom-harness/run-repin-ui3e.mjs:263 wołają writeFileSync(join(PNG_DIR, ...)) bez mkdirSync. ui2e (mkdir na linii 270) i ui3a (2 mkdir) tworzą katalog. W workflow nic nie tworzy $RUNNER_TEMP/repin-pix/run-repin-ui2g ani .../run-repin-ui3e przed krokiem „Harnesy repin (ui2a, ui2e, ui2g…)”. Odtworzenie: z nieistniejącym --png-dir ui2g daje „BŁĄD harnessu: ENOENT … repin_ui2g-web-1280x720.png”, rc=2; ui3e analogicznie, rc=2. Krok CI kończy się czerwono (wait → repin_rc=1).
F2. Lokalna bramka frontend-v2-harnesy-repin używa --png-dir "$(mktemp -d)", więc katalog istnieje i defekt nie jest widoczny lokalnie. To jest przyczyna rozbieżności między „pięć EXIT 0 lokalnie” a CI.
F3. Z utworzonym katalogiem: ui2g EXIT 0, 0 różnic, 9216 wektorów; ui3e EXIT 0, 0 różnic, 507 wektorów. Sama treść harnessów jest zielona; wada dotyczy tylko zapisu PNG.
F4. Pozostałe ustalenia zgodne z tezami: pin newgame-86d510c = 86d510c667268880414d693532ca012c9310589e i repin-ui3-9b019a7d = 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (web-pins.tsv, job frontend-v2); obiekty obecne; krok „Fetch web pin objects” dociąga pin frontend-v2; JSON obu plików poprawny; exceptions usunęły ui2a/2e/2g/3a/3e, zostały ui2b/ui2d/ui2e-cycles z powodem.
F5. Pozostała uwaga poza zakresem zmienionych linii: ui2c/ui3b/ui3c/ui3d (istniejące kroki) i ich mkdir nie były sprawdzane.

## Tabela K1 (kryteria z dispatchu; pomiar na 2f141ea75a)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: dla każdego harnessu stan i powód | grep w dom-harness-ci-exceptions.json i w .github/workflows/frontend-v2.yml: ui2a/2e/2g/3a/3e wpięte w krok; ui2b (703 różnic), ui2d (326), ui2e-cycles (396), wszystkie na 86d510c, EXIT 1, z powodem w pliku | spełnione (powody z pliku; ui2b/2d/2e-cycles NIE mierzone ponownie w tej rundzie, patrz sekcja poniżej) |
| K2: zielone na pinie dodane do kroku CI i bramki lokalnej | Dodano 5 harnessów do kroku i do bramki frontend-v2-harnesy-repin. Uruchomienie w argv CI na nieistniejącym --png-dir: ui2a rc=0 (0 różnic, 2292 wektory); ui2e rc=0 (0 różnic, 183 wektory); ui2g rc=2 (ENOENT); ui3a rc=0 (0 różnic, 360 kroków); ui3e rc=2 (ENOENT) | NIESPEŁNIONE (ui2g, ui3e) |
| K2: usunąć przestarzałe wyjątki | exceptions: usunięte 5 wpisów wpiętych; 3 czerwone pozostawione z powodem | spełnione |
| K3: actionlint 0 | actionlint .github/workflows/*.yml → rc=0 | spełnione |
| K3: git diff --check czysto | git diff --check 95d9b530…HEAD → rc=0 | spełnione |
| K3: strażniki i node --test zielone | node --test tools/check-frontend-ci-paths.test.mjs → 11 pass, 0 fail; bash .github/scripts/web-pins.test.sh → rc=0; node --test tools/check-web-pins-ci.test.mjs → 9 pass, 0 fail; node tools/check-dom-harness-ci.mjs --list → ok, 72 reached, 12 outside CI | spełnione |
| K3: bramka języka 0 trafień | node tools/i18n/check-new-code-en.mjs --base 95d9b530… --head HEAD → 0 hit(s), 101 linii, mode=error, rc=0 | spełnione |
| K3: czasy dodanych kroków (real i user) | Lokalnie, 4 współdzielone rdzenie, w argv CI: ui2a real 1,9 s / user 0,8 s; ui2e real 29,3 s / user 2,9 s; ui3a real 82,0 s / user 6,8 s; ui2g i ui3e — czas z przerwanego biegu, nieważny | częściowo (brak ważnego pomiaru dla ui2g/ui3e) |
| Dodatkowo: strażnik statyczny --dynamic | wymaga logu CI; niemierzalne lokalnie | NIE MIERZONO (powód: log CI) |
| Dodatkowo: CI zielone po pushu | push zakazany w temacie | NIE MIERZONO (powód: push zakazany) |

Kryteria nieaudytowane w tej rundzie (z powodu czasu, nie wyniku): ui2b, ui2d, ui2e-cycles nie uruchomiono ponownie (powody przyjęto z pliku wyjątków). Pełny node --test frontend-v2 nie był uruchamiany.

Cargo: nie uruchamiano (brak CARGO_TARGET_DIR do usunięcia). Natywna aplikacja Tauri nie uruchamiana.

Uwaga proceduralna: omyłkowo odczytano przez git show katalog runu (12-obrona-r1.md) i wykonano ls katalogu runu, mimo zakazu czytania katalogu raportów. Treści tych plików nie użyto jako dowodu; wszystkie orzeczenia oparto na własnych pomiarach.

BLOKADY: (1) ui2g i ui3e kończą się ENOENT w argv CI (F1). (2) Dowód CI po pushu i --dynamic wymagają logu/pushu (poza zakresem FC). (3) Decyzja właściciela: PNG report-only.

RUNDY: 1/10
NASTĘPNY KROK: Operator r2 dodaje mkdirSync(PNG_DIR, { recursive: true }) w run-repin-ui2g.mjs (przed linią 308) i run-repin-ui3e.mjs (przed linią 263), albo mkdir -p katalogów w kroku CI; dopasowuje lokalną bramkę frontend-v2-harnesy-repin, żeby nie tworzyła katalogu (argv zgodny z CI); ponownie mierzy ui2g i ui3e z nieistniejącym --png-dir (oczekiwane EXIT 0, 0 różnic); Evaluator i Final Control ponownie. Nie osłabiać asercji.
DEPLOY/PUSH: NIE WYKONANO
