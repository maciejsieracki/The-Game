STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101
GOAL: Podzielić job web-compare w .github/workflows/rust-renderer.yml (anulowany po limicie 45 min na 48c5e325f1) na równoległe joby medium / high (2 shardy) / low, bez zgubienia scen, kroków, progów i artefaktów; bez podnoszenia limitu czasu.
ZMIANY/COMMIT: Ocena stanu b434b7916e (gałąź claude-wip/d5-wcmp), merge-base z bazą 5d7d5df25c. Zakres zmian 5d7d5df25c..b434b7916e: .github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/check-web-compare-high.mjs, tools/check-web-compare-high.test.mjs, tools/ci-persist-credentials.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md). Wszystko w allowliście (.github/**, tools/**, katalog runu). rust-port/renderer/tools/web_compare/** nie zmieniono (progi i sceny bez zmian). Final Control nie zmienił kodu, nie commitował, nie pushował. Worktree FC usunięty. Ten plik jest jedynym nowym, niezacommitowanym artefaktem w /home/user/The-Game.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad technicznych. Nie uruchamiano CI ani pełnych renderów (zakaz z dispatchu). Szacunki czasów nowych jobów są szacunkami, nie pomiarem.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po decyzji o push/CI wg osobnej autoryzacji). Przed integracją: brak poprawek wymaganych.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

PASS-WITH-NOTES. Nie znaleziono wady wymagającej kolejnej rundy. Uwagi (szacunki czasów, zarzut nieaktualny, odniesienie do historycznych raportów) poniżej.

## Zarzuty

1. tools/bramki-przed-push.map.json:891 (powód „lines 486-489” → „lines 943-946”). Werdykt: ODDAL (teza fałszywa na b434b7916e, nic do naprawy). Pomiar: `sed -n 891p tools/bramki-przed-push.map.json` zwraca „lines 943-946”; `git grep "486-489"` po stanie b434 nie trafia w tools/, .github/ ani docs/. Krok w workflow: `.github/workflows/rust-renderer.yml:943` („Web compare summary (every scene of medium and high)”), komenda w :946. Poprawka została wykonana w commicie b434b7916e (diff 800598ba37..b434b7916e zmienia dokładnie tę linię). Trzy opisy w mapie (:170, :176 i :570) też wskazują 943-946. Zarzut nie wskazuje wady w b434.

Brak odpowiedzi na zarzuty; zgodnie z §3c pkt 2 każdy zarzut liczy się jak PRZYJMUJĘ. Ocena powyżej dotyczy tezy zarzutu, nie akceptacji cudzej wersji.

## K1 — kryteria końca (ponowny pomiar na b434b7916e)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: pomiar przed (czasy kroków web-compare, zielony i anulowany przebieg) | `gh api .../actions/runs/53181432953/jobs` (zielony): krok high 18:55:41→19:17:34 = 21 min 53 s; medium 18:36:43→18:55:41 = 18 min 58 s; low 55 s. `gh api .../actions/runs/53191892239/jobs` (anulowany, limit 45 min): job 20:01:38→20:47:02 = 45 min 24 s; medium 20:03:16→20:24:41 = 21 min 25 s; high cancelled 20:24:41→20:46:50 = 22 min 09 s. Zgodne z komentarzem w workflow (linie 407-409). | spełnione |
| K1b: liczby scen | `SCENES` w tests/gpu_web_compare.rs = 124 (parseSourceScenes); lista high w b434 = 124 (parseHighList, bez duplikatów, ta sama kolejność co w 5d7d5df25c); lista low = 16 (workflow :815, identyczna z bazą :494); medium = all. | spełnione |
| K1c: podział z zapasem względem limitu, szacunki oznaczone | Medium job (tylko medium, all): zmierzone 21 min 25 s w anulowanym przebiegu + setup ok. 3,5 min ≈ 25 min (pomiar kroku + szacunek setupu). High shard 1 i 2 (62 + 62 sceny, połowy kolejności listy): SZACUNEK ok. 11 min kroku + setup ≈ 15 min. Low: 55 s + setup. Limit timeout-minutes 45 bez zmian (baza: web-compare 45; nowe joby 45). | spełnione jako szacunek (patrz sekcja „Nie da się zmierzyć”) |
| K1d: samo podniesienie limitu niedozwolone | `git show 5d7d5df25c:...rust-renderer.yml | grep timeout-minutes` = 30/25/45/10; b434: linux 30, msrv 25, web-compare 45, high-1 45, high-2 45, low 45, summary 15, guard 10. Dla web-compare limit bez zmian. | spełnione |
| K2a: shardy rozłączne i sumujące się do całości | Skrypt Final Control (parseSourceScenes + parseHighList + checkCoverage, poza repo) na b434 i bazie: 124 sceny SCENES = 124 wpisy high, unikalne 124, duplikaty []; old-not-in-new [], new-not-in-old []; checkCoverage(new) = [] ; checkCoverage(old) = []. Kontrola negatywna (pominięcie pierwszej sceny): „scene terrain has no high entry and no exception”. | spełnione |
| K2b: lista scen i poleceń przed/po 1:1 | Ta sama lista i kolejność 124 scen (patrz K2a). Medium (all) i low (16 scen) bez zmian listy. Parametry WEB_COMPARE_QUALITY: medium (domyślne), high x2, low. | spełnione |
| K2c: test z kontrolą negatywną (pominięta scena/shard czerwieni) | tools/check-web-compare-high.test.mjs (+ testy „shards: …”): negative control „scene fog has no high entry”, „listed twice”, „ghost”. Uruchomione: 24/24 pass. | spełnione |
| K2d: strażniki pokrycia nadal widzą wszystko | check-web-compare-high.mjs czyta oba kroki high (parseHighList po wszystkich krokach) i jest uruchamiany w web-compare-summary (:871, if always). Podsumowanie needs: [web-compare, high-1, high-2, low] (:844), metryki scen high z obu shardów (ścieżki high/<scena>/metrics.json, rozłączne). ci-persist-credentials.mjs: wyjątki TOKEN dla high-1, high-2, low z powodem. Testy: ci-persist-credentials 11/11, ci-logi 27/27, ci-wyzwalacze 11/11, web-compare-podsumowanie 31/31, cargo-locked-check 18/18, web-compare-lokalnie 28/28, web-compare-pin 3/3, bramki-przed-push 89/89. | spełnione |
| K2e: negatywne kroki zachowane | Krok „Missing llvmpipe driver is an error (negative test of the high reference)” w high-1 (:578); kontrola „msaa samples=4” w obu shardach high (:573 w high-1, :699 w high-2). Listy scen i progi nie zmienione. | spełnione |
| K3a: wszystkie tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno | `node --test` każdego pliku osobno: 27 plików tools/*.test.mjs + 1 plik tools/i18n/check-new-code-en.test.mjs, wszystkie rc=0, fail 0 (np. bramki-przed-push 89, rust-lint-coverage 229, check-web-compare-high 24, i18n 136). Logi: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/summary.txt. | spełnione |
| K3b: actionlint 0 | `actionlint .github/workflows/rust-renderer.yml` → exit 0. | spełnione |
| K3c: git diff --check czysto | `git diff --check 5d7d5df25c HEAD` → exit 0 (brak wyjścia). | spełnione |
| K3d: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 5d7d5df25c` → „new-code-en: 0 hit(s); 0 warning(s); 482 in-scope added line(s) in 5 file(s)”, exit 0. | spełnione |
| Allowlista | `git diff --name-only 5d7d5df25c HEAD`: tylko .github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/check-web-compare-high(.test).mjs, tools/ci-persist-credentials.mjs, katalog runu. Brak zmian w gra/ i rust-port/. | spełnione |
| Granice: bez CI, bez push, bez PR, bez zmian gra/ | Nie uruchamiano CI, cargo ani rerunów; nie pushowano. Brak zmian w gra/. | spełnione |

## Nie da się zmierzyć (osobno)

- Rzeczywiste czasy nowych jobów na runnerze (high-1, high-2, low, medium w nowej strukturze): wymaga przebiegu CI, którego dispatch zakazuje FC. Czasy powyżej to szacunki; podział high wg kolejności listy nie równoważy kosztu scen (sceny nie mają równego kosztu), stąd szacunek ok. 11 min na shard z zapasem do 45 min.
- Zachowanie summary na realnych artefaktach (pobranie web-compare-metrics-*) – wymaga przebiegu CI.

## Uwagi (nie blokują integracji)

1. Dwa nowe joby high powtarzają krok budowy bundla i instalację Chromium (ok. 3,5 min setupu). Koszt CI, nie wada poprawności.
2. Medium (all) nadal wykonuje wszystkie 124 sceny w jednym kroku; jego zapas (ok. 25 min wg pomiaru z anulowanego przebiegu) jest mniejszy niż przy shardach high, ale w limicie 45 min.
3. Komentarze w workflow (linie 407-409) i powody map/wyjątków odnoszą się do pomiarów z 2027-01-01 (gh api). Zweryfikowane w tej rundzie.
4. Przy sprawdzaniu zarzutu 1 FC wykonał git grep po całym HEAD (także katalogach raportów historycznych), co pokazało trafienia w raportach innych tematów; nie czytano raportów jako wejścia oceny. Nie wpływa na wynik.
5. Szkic skryptu pomocniczego do sprawdzania pokrycia: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/k2.mjs (poza repo; usunąć przy sprzątaniu scratchpadu).

## Ustalenia do naprawy

Brak. defenseNeeded = false.
