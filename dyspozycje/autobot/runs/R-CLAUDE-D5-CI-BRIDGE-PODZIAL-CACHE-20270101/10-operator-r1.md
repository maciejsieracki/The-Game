STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101
GOAL: Poz. 214: podział joba bridge contract (silnik / Tauri probe) i cache cargo, bez zmniejszania zakresu testów. Pomiar PRZED z przebiegu 53128574614; pomiar PO dopiero po wejściu na wip.

ZMIANY/COMMIT:
- Commit: 7c7162408d3c436ee76b2c9d7b190d7da5db6c36 (gałąź claude-wip/d5-cbpc, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cbpc), baza 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5.
- Allowlista: .github/workflows/bridge-contract.yml, tests/bridge_contract.cjs, tools/bramki-przed-push.map.json (rozbieżności dla nowych flag; poza allowlistą dispatchu, wymagane przez test K2 mapy bramek). gra/ nietknięte.
- tests/bridge_contract.cjs: flagi --contract-only (lista handlerów, test engine, kontrakt frontendu; probe pominięty z komunikatem NOT RUN) i --probe-only (lista handlerów, probe powłoki); bez flag pełny przebieg jak dotąd; razem obu flag = błąd (exit 2). Zmienna BRIDGE_PROBE_TARGET_DIR ustawia stałą ścieżkę cargo target dla probe (bez zmiennej: target w katalogu tymczasowym, jak dotąd). Asercje, mutacje i -j 1 bez zmian.
- bridge-contract.yml: job bridge-contract (id bez zmian, nazwa „bridge contract (handler list, engine test, frontend contract)”, timeout 20 min) uruchamia --contract-only; bez apt i bez cargo fetch src-tauri. Nowy job bridge-probe (timeout 45 min): apt, Rust 1.100.1, cargo fetch src-tauri, cache actions/cache (ścieżka ${{ runner.temp }}/bridge-probe-target, klucz bridge-probe-<os>-rust-1.100.1-hash(src-tauri/Cargo.lock), restore-keys prefiks), krok --probe-only z BRIDGE_PROBE_TARGET_DIR, strażnik „Test leaves the repository unchanged”, logi przy porażce. Akcja cache przypięta SHA caa296126883cff596d87d8935842f9db880ef25 # v5 (ta sama, co w tools-testy.yml). Wyzwalacze i concurrency bez zmian.
- tools/bramki-przed-push.map.json: dla bridge-contract.yml dopisane dwie rozbieżności (wzorce „tests/bridge_contract.cjs --contract-only” i „--probe-only”) z uzasadnieniem; lokalna bramka bridge-contract-cjs (pełny przebieg) nie zmieniona.
- Raport (ten plik) zapisany w worktree, nieścieżony; nie jest w commicie.

POMIAR PRZED (z dispatchu, przebieg 53128574614, raport claude-d5-ciczp-fc): job 993 s, krok testu 905 s.
POMIAR PO: NIE WYKONANO. Agenci nie uruchamiają CI; dispatch wymaga pomiaru po wejściu na wip. Lokalny bieg mostu pominięty: wolne miejsce na dysku 9.1 GB, próg z dispatchu to > 10 GB. Czasy joba po podziale są nieznane; nie podaję żadnych szacunków jako pomiarów.

TESTY (worktree, po commicie):
- node --check tests/bridge_contract.cjs: OK.
- node tests/bridge_contract.cjs --handlers-only: PASS, exit 0 (probe NOT RUN, jak dotąd).
- node tests/bridge_contract.cjs --contract-only --probe-only: exit 2 (zamierzone).
- actionlint .github/workflows/bridge-contract.yml: exit 0.
- tools/ci-logi-guard.mjs, tools/ci-persist-credentials.mjs, tools/ci-wyzwalacze.mjs, tools/cargo-locked-check.mjs: exit 0.
- node --test tools/*.test.mjs: 805 wykonań, 805 pass, 0 fail. Pierwszy bieg: 804/805; test K2 (tools/bramki-przed-push.test.mjs:766) wymagał rozbieżności dla nowych poleceń; dodane w mapie, bieg czysty.
- git diff --check: czysto.
- node tools/i18n/check-new-code-en.mjs --mode error --base 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5 --own-branch claude-wip/d5-cbpc: 0 trafień, 85 dodanych linii w zakresie, 1 plik.
- Cargo w tej rundzie nie był uruchamiany: brak bramek cargo, więc brak CARGO_TARGET_DIR do usunięcia. Frontend npm ci nie był potrzebny.

K1 (mapowanie 1:1, suma jobów = dawny job): lista handlerów (statyczna, w obu jobach przed wyjściem); test engine cargo (bridge-contract, --contract-only); kontrakt frontendu (bridge-contract); probe powłoki z czterema przebiegami cargo i mutacjami (bridge-probe, --probe-only, bez zmian w treści); strażnik czystości repo (oba joby); logi przy porażce (oba joby). Asercje i mutacje nie zmienione.
K2: cache tylko dla probe, klucz z src-tauri/Cargo.lock i wersji Rust, stała ścieżka przez BRIDGE_PROBE_TARGET_DIR; -j 1 bez zmian; akcja przypięta SHA.
K3: strażnicy i testy tools zielone; actionlint 0; diff check czysty; bramka języka 0 trafień. Czerwień jakiejkolwiek części nadal czerwieni CI (każdy krok z run-logged.sh, brak continue-on-error).

BLOKADY:
- Pomiar PO niemożliwy bez przebiegu CI na wip (poza zakresem agentów).
- Lokalny bieg mostu (cargo, probe) pominięty z powodu miejsca na dysku (9.1 GB < 10 GB). Zielony wynik probe po podziale nie jest potwierdzony lokalnie; potwierdzi go dopiero CI.

UWAGI (ryzyka do oceny przez Evaluatora i na wip):
1. Nazwy jobów: job bridge-contract ma nową nazwę wyświetlaną, a bridge-probe jest nowy. Jeśli w ustawieniach repo są wymagane checki po starej nazwie, trzeba je zaktualizować (poza zakresem kodu).
2. Cache: rozmiar cargo target dla tauri nieznany (szacunek z dispatchu: kilka GB); limit cache repo to 10 GB, więc może wypierać inne cache. Nie zmierzone.
3. Akumulacja: losowy katalog root (mkdtemp) zmienia ścieżki pakietów lokalnych przy każdym biegu, więc rust-port/* i src-tauri przebudowują się co bieg, a ich stare artefakty zostają w cache. Zaleznosci z rejestru są współdzielone. Rozmiar przyrostu nieznany.
4. Zapis cache: actions/cache domyślnie zapisuje tylko po sukcesie joba, więc przy czerwonym probe cache nie jest zapisany (zamierzone).
5. Klucz z restore-keys może przywrócić cache sprzed zmiany Cargo.lock (częściowy hit), co jest bezpieczne dla cargo.
6. Czas: kontrakt (engine test, zimny build 2-3 min według komentarza w workflow) i probe (tauri, 9-12 min zimno) są teraz równoległe; czas całkowity przebiegu zależy od najwolniejszego joba. Szacunek bez pomiaru.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (model wg dispatchu) sprawdza diff commita 7c7162408d i zgodność z K1-K3; po zielonym Evaluatorze Final Control. Po wejściu na wip (przebieg CI): pomiar PO joba bridge-contract i bridge-probe oraz krok testu, porównanie z przebiegiem 53128574614 (job 993 s, krok testu 905 s) tymi samymi miarami (real i user, z uwagą na obciążenie równoległych tematów). Wynik cache (hit/miss, rozmiar) z logu CI.
DEPLOY/PUSH: NIE WYKONANO
