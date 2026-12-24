STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: wolny domyślny serwer Ubuntu nie zużywa limitu czasu joba (dopisek działu w 00-dispatch.md; N1–N6 zastępują K1–K7)
ZMIANY/COMMIT: ocenisany commit 4fe7fb74a0adfeae4a805483fcda4c9ed4c501a9 (branch claude-wip/d5-ci-cache), baza afc919059a30c2ab43c7b0aade2661e4e3af0ca3 (merge-base zgodny). Diff poza dyspozycje/: 8 plików, wszystkie w allowliście (.github/workflows/*.yml, .github/scripts/apt-install*): nowe .github/scripts/apt-install.sh (38 linii, 100755) i apt-install.test.sh (60); actionlint.yml (+7, test step); bridge-contract.yml, msrv.yml, rust-lint.yml, rust-renderer.yml (3 joby), tauri-gpu3d.yml (apt przez skrypt + dopisana wyłącznie ścieżka skryptu w pull_request i push). Brak zmian w gra/, tools/, timeout-minutes, permissions, progach. Pozostałości rund 1–4 (ci-cache-guard, ci-cache-prune, kroki actions/cache) usunięte w 4fe7 względem d384154; względem bazy ich nie ma.
TESTY:
- actionlint -no-color .github/workflows/*.yml: exit 0.
- git diff --check afc91905..HEAD: exit 0.
- bash .github/scripts/apt-install.test.sh: "apt-install: all tests pass" (exit 0); shellcheck obu skryptów: exit 0.
- Mutacja: usunięte przełączanie (sed na apt-mirrors.txt) -> test czerwieni ("FAIL slow: azure dropped", exit 1). Test wykrywa zepsucie przełączania (N4 na poziomie lokalnym).
- node --test: cargo-locked-check 18/18, rust-lint-coverage 13/13, msrv-spojnosc 11/11, cargo-lock-wersje 9/9, i18n/check-new-code-en 60/60.
- node tools/i18n/check-new-code-en.mjs --base afc91905 --head 4fe7fb74 --mode error: 0 trafień, 122 dodane linie w 8 plikach, exit 0. Brak polskich diakrytyków w nowych liniach .github.
- Ślad CI (N6), read-only przez gh api (bez rerunów). Uwaga: przebieg 51492850613 NIE był na 4fe7, lecz na gałęzi diagnostycznej rust-port-wip/claude-d5-apt-diag @ 5b4a7f2e03b31d6291b534deef44c9eac056e684. Plik .github/scripts/apt-install.sh jest w tym commicie bajt-w-bajt identyczny z 4fe7 (git diff pusty).
  * job 159132650240 "apt (120)": success; log "DIAG fast=120 s=26"; brak ::warning:: o mirrorze; pakiety z azure.archive.ubuntu.com (Get:2..24) i Unpacking/Setting up libwebkit2gtk-4.1-dev, mesa-vulkan-drivers.
  * job 159132650735 "apt (2)": success; ::warning::apt: the default mirror failed or needed more than 2 s, switching; po przełączeniu Get:1 file:/etc/apt/apt-mirrors.txt Mirrorlist [93 B] (było 144 B, usunięta linia azure), pakiety z https://archive.ubuntu.com; "DIAG fast=2 s=36"; success.
  * Potwierdzone w logu: runner używa mirror+file:/etc/apt/apt-mirrors.txt, więc sed przełącza źródło.
- Nie uruchamiano cargo (brak zmian w kodzie Rust); CARGO_TARGET_DIR nie został utworzony. Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY: brak blokad wykonania bramek. Nie zweryfikowano w CI samego kroku testowego actionlint.yml dla 4fe7 (commit nie jest wypchnięty; K7 — po pushu przez dział).
RUNDY: 5/5 (ta ocena to runda 5; limit wyczerpany, wynik PASS-WITH-NOTES, nie LIMIT-5-EXCEEDED)
ANALIZA KRYTERIÓW:
- N1 (apt-install.sh:27-28): update i install --download-only idą przez "sudo timeout --kill-after=10 ${APT_FAST_SECONDS:-120}". Po błędzie lub przekroczeniu (warunek :27-28) przełączenie (:29-33) i druga próba bez własnego limitu (:34-35). Spełnione; zob. uwaga U2.
- N2: błąd drugiej próby kończy skrypt kodem != 0 (set -e) -> job czerwony (:34-35). Instalacja dpkg (:38) bez timeout. Testy nie są ponawiane. Spełnione.
- N3: listy pakietów w 5 workflow identyczne z bazą (sprawdzone diffem: bridge-contract:83, msrv:116, rust-lint:163, rust-renderer:89/123/174, tauri-gpu3d:82). Każdy wywołany job ma actions/checkout przed krokiem apt (GITHUB_WORKSPACE). Ścieżka skryptu w pull_request i push we wszystkich 5 workflow. Spełnione.
- N4: test w actionlint.yml:80-84; wyzwalacz actionlint.yml to .github/** (uruchamia się przy zmianie skryptu i testu). Spełnione lokalnie; w CI po pushu.
- N5: brak actions/cache, Swatinem/rust-cache, restore-keys, ci-cache-*, tools/ci-cache-guard*, .github/scripts/ci-cache-prune.sh (grep po .github, tools, docs). Spełnione.
- N6: diagnostyka na maszynie CI (job 159132650240 zielony, 159132650735 zielony z przełączeniem); patrz TESTY. Spełnione dla tej samej zawartości skryptu.
- Dopisek działu: zmiana kierunku uzasadniona w 00-dispatch.md; nowe kryteria wykonane; limit rund nie zerowany.
- Zakres: allowlista zachowana (zob. ZMIANY/COMMIT). Komentarze w nowym kodzie po angielsku (sprawdzone).
- Reguła przeciw samooszukiwaniu: liczby z logów mają numer joba; w raporcie operatora brakuje tylko identyfikacji gałęzi diagnostycznej (U4).

UWAGI (bez wymogu poprawki w tej rundzie; do decyzji Final Control):
U1. Pokrycie celu poza N3: rust-renderer.yml:181 (job web-compare) "node .../playwright-core/cli.js install --with-deps chromium" także wykonuje apt-install przez domyślny serwer, bez przełączania. Poza literą N3 (N3 dotyczy apt-get install), ale w tej samej jobie i z tym samym ryzykiem limitu. Ponadto frontend-v2.yml:119 (poza listą zmian). Należy ująć w raporcie operatora jako ryzyko resztkowe / następny temat; nie da się tego zrobić przez skrypt bez zmiany listy pakietów.
U2. Limit kroku: N1 mówi "najwyżej APT_FAST_SECONDS na krok", a timeout --kill-after=10 daje do 130 s na krok (apt-install.sh:27-28). Do wyjaśnienia w nagłówku skryptu albo usunięcie --kill-after.
U3. Trailery commitu 4fe7fb74: oprócz "Co-Authored-By: Claude <noreply@anthropic.com>" jest linia "Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS". Dispatch (BRAMKI) mówi "wyłącznie" Co-Authored-By; instrukcja atrybucji sesji wymaga też linii Claude-Session. Konflikt instrukcji, nie wada kodu; decyzja Final Control. Poprawka wymagałaby zmiany SHA.
U4. Raport 26-operator-r5.md (TESTY): przebieg 51492850613 podany bez gałęzi i SHA. Dodać: gałąź rust-port-wip/claude-d5-apt-diag @ 5b4a7f2e, skrypt identyczny z 4fe7.
U5. Końcowa instalacja dodaje DEBIAN_FRONTEND=noninteractive (apt-install.sh:38), poza listą dispatchu. Nie zmienia listy pakietów ani wersji; neutralne.
U6. Test actionlint.yml i zachowanie sudo/timeout na prawdziwym runnerze nie były uruchomione dla 4fe7 (brak push). Potwierdzenie wymagane po pushu przez dział (K7).

WERDYKT EVALUATORA: nie znaleziono wady w zakresie tematu wymagającej poprawki kodu. Status PASS-WITH-NOTES, defenseNeeded=false. Ustalenia do naprawy: brak. Uwagi U1–U6 do uwzględnienia w raporcie operatora/FC.
NASTĘPNY KROK: Final Control rundy 5 (bez Obrony; po FC integracja orkiestratora dopiero po osobnej decyzji właściciela).
DEPLOY/PUSH: NIE WYKONANO
