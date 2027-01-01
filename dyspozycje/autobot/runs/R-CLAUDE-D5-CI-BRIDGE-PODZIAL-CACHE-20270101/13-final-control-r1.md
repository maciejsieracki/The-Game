STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101
GOAL: Poz. 214: podział joba bridge contract (silnik / Tauri probe) i cache cargo, bez zmniejszania zakresu testów.
ZMIANY/COMMIT: Stan zweryfikowany na tipie gałęzi claude-wip/d5-cbpc = 309b45597b6a16631ad6675d4b86eb201d856400 (merge-base z bazą 3005c2cc2c). Zakres względem bazy (git diff 3005c2cc2c..HEAD), 6 plików, wszystkie w allowliście: .github/workflows/bridge-contract.yml; tests/bridge_contract.cjs; tools/bramki-przed-push.map.json; katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Kod nie był zmieniany przez FC. Commit 7c7162408d wprowadza kod i mapę, 309b45597b dokłada raporty runu. Worktree weryfikacyjny usunięto; wt-cbpc nietknięte.
UWAGA ORKIESTRATORA: stan końcowy podany w zleceniu, 309b45597b9a4d8e6d3d0b4f4a2c0d5e1f6a7b8c, NIE istnieje jako obiekt w repo (git cat-file: could not get object info). Prawidłowy tip to 309b45597b6a16631ad6675d4b86eb201d856400. Pomiary wykonano na prawidłowym tipie. Zlecenie trzeba poprawić przed następną rundą.

TESTY (pomiary na 309b45597b6a16631ad6675d4b86eb201d856400):
- actionlint .github/workflows/bridge-contract.yml: exit 0.
- node --test tools/*.test.mjs: 805 pass, 0 fail.
- node --test tools/bramki-przed-push.test.mjs tools/ci-raport.test.mjs tools/ci-wyzwalacze.test.mjs tools/ci-logi.test.mjs: 149 pass, 0 fail.
- node tools/ci-wyzwalacze.mjs: OK.
- node tools/ci-logi-guard.mjs: ok (14 workflows, 35 jobs).
- node tools/cargo-locked-check.mjs: naruszeń=0.
- node tools/ci-persist-credentials.mjs: 0 violation(s).
- node tools/workflows-sha-pin.mjs: OK, 100 uses, all pinned to full SHA.
- node tools/workflows-node24.mjs: OK, no forbidden runtime.
- git diff --check 3005c2cc2c..HEAD: czysto, exit 0.
- node tools/i18n/check-new-code-en.mjs --base 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5 --head HEAD: 0 hit(s), 85 linii w zakresie, mode=error, exit 0.
- node --check tests/bridge_contract.cjs: OK.
- Bieg lokalny mostu (cargo): NIE WYKONANO. Warunek z dispatchu (wolne > 10 GB) na / wynosi 12 GB, czyli formalnie spełniony z minimalnym marginesem przy dysku współdzielonym z innymi tematami. Pełny bieg zimnego buildu probe nie jest potrzebny do oceny kontraktu statycznego; docelowym dowodem jest przebieg CI na wip.

BLOKADY: Brak blokad technicznych po stronie kodu. Pomiar skuteczności cache i czasu joba wymaga CI na wip (patrz pkt 4). Nazwy wymaganych checków w ustawieniach repo nie są weryfikowalne z repo (patrz pkt 3).

RUNDY: 1/10

=== KRYTERIA KOŃCA (K1-K3) ===

K1 — wszystkie sprawdzenia z tests/bridge_contract.cjs i kroki workflow nadal wykonywane, mapowanie 1:1, czerwone mutacje zostają:
| Sprawdzenie | Przed (3005c2cc2c) | Po (309b45597b6a) | Pomiar |
| lista handlerow (assertHandlerContract, linia 134 + mutacja 139-144) | job 1 | bridge-contract (--contract-only) i bridge-probe (--probe-only) | kod bezwarunkowy przed `if (!probeOnly)`; wykonywany w obu trybach |
| test engine (cargo test bridge_contract) | job 1 | bridge-contract | blok `if (!probeOnly)`, linie 394-407; --contract-only wykonuje |
| kontrakt frontendu (frontend_contract.cjs) | job 1 | bridge-contract | ten sam blok; --contract-only wykonuje |
| probe powloki Tauri | job 1 | bridge-probe (--probe-only) | createTauriProbe + runTauriProbe po `if (contractOnly)` exit(0); probe-only przechodzi |
| guard "test leaves the repository unchanged" | job 1 | oba joby | workflow: bridge-contract bez zmian, bridge-probe dodany |
| logi przy failure | job 1 | oba joby | workflow: upload-artifact w obu |
| apt (biblioteki Tauri) | job 1 | bridge-probe | przeniesione; bridge-contract nie potrzebuje webkit (src-tauri nie jest kompilowany przez engine) |
| cargo fetch | engine + desktop | engine w contract, desktop w probe | rozdzielone, oba --locked |
Wynik: SPEŁNIONE (statycznie, 1:1). Czerwień dowolnej części daje czerwień joba: każdy blok kończy się exit != 0 (process.exit/throw w run()), a job ma osobny step status. Potwierdzenie przebiegiem CI: do zmierzenia po wejściu na wip (nie uruchamiano CI).

K2 — cache cargo tylko jeśli zadziała; stała ścieżka target; klucz z Cargo.lock; akcje po SHA; brak zmiany -j:
| Element | Pomiar | Wynik |
| Stała ścieżka target | tests/bridge_contract.cjs:290 `process.env.BRIDGE_PROBE_TARGET_DIR`; :309-312 `target: persistentTarget || path.join(root,'cargo-target')`; :324 `--target-dir probe.target`; workflow :177 env = ${{runner.temp}}/bridge-probe-target, cache path :167 ta sama | SPEŁNIONE: ścieżka przekazana end-to-end |
| Bez zmiennej zachowanie lokalne bez zmian | kod: fallback do root/cargo-target, root usuwany przez cleanupPaths | SPEŁNIONE |
| Klucz z Cargo.lock | workflow :169 `hashFiles('src-tauri/Cargo.lock')` + rust-1.100.1 | SPEŁNIONE |
| Akcje przypięte po SHA | workflows-sha-pin OK; actions/cache@caa296126883cff596d87d8935842f9db880ef25 # v5 identyczny z tools-testy.yml:229 | SPEŁNIONE |
| Zapis cache tylko po zielonym probe | actions/cache domyślnie zapisuje w post-step tylko przy sukcesie joba (brak save-always) | SPEŁNIONE (wg dokumentacji akcji; nie zweryfikowano w CI) |
| Zmiana -j | diff: brak zmiany -j | SPEŁNIONE (brak zmiany) |
| Skuteczność cache (hit, skrócenie czasu, rozmiar) | wymaga przebiegu CI na wip; nie da się zmierzyć lokalnie | NIE DA SIĘ ZMIERZYĆ (z powodem jw.) |

K3 — strażniki i node --test zielone; actionlint 0; git diff --check czysto; bramka języka 0:
| Kryterium | Pomiar | Wynik |
| ci-wyzwalacze, ci-logi, cargo-locked, persist-credentials, sha-pin, node24 | patrz TESTY | SPEŁNIONE |
| node --test tools/*.test.mjs | 805/805 | SPEŁNIONE |
| actionlint 0 | exit 0 | SPEŁNIONE |
| git diff --check | exit 0, bez wyjścia | SPEŁNIONE |
| bramka języka 0 trafień | 0 hit(s) | SPEŁNIONE |
| Lokalny bieg mostu, prywatny CARGO_TARGET_DIR usuwany | NIE WYKONANO (patrz TESTY) | Kryterium warunkowe, nie zmierzone lokalnie |

=== ZARZUTY ===

1. ZARZUT: raport operatora nie jest w commicie 7c7162408d; 10-operator-r1.md tylko nieśledzony w wt-cbpc.
   WERDYKT: NAPRAW (częściowo zrobione, uzupełnić).
   Stan: w 7c7162408d raportu rzeczywiście brak (teza prawdziwa dla tego SHA). W stanie końcowym 309b45597b6a dodano 10-operator-r1.md i 12-obrona-r1.md w katalogu runu i to jest zrobione. Zakres commitu 309b45597b ogranicza się do katalogu runu (2 pliki, 78 linii dodanych). Brak natomiast pliku raportu Evaluatora (nazwy w katalogu runu: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md; brak 11-*). Zgodnie z CLAUDE.md każdy etap zapisuje raport w runs/<ID>/. Zakres FC nie czyta treści katalogu raportów; sprawdzono tylko nazwy. Poprawka: dodać raport Evaluatora (po jego zakończeniu) do tego katalogu, bez zmian kodu; orkiestrator potwierdza, czy Evaluator wystawił raport.

2. ZARZUT (nit): stare nazwy jobów i kroku w fixturach i dokumentach.
   WERDYKT: NAPRAW (nie blokuje integracji).
   Potwierdzone: tools/ci-raport.test.mjs:166 (oczekiwana nazwa starego joba); tools/ci-raport.test.mjs:148 (nazwa kroku "Bridge contract (node tests/bridge_contract.cjs)"); tools/ci-raport-fixtures/jobs.json:139, 960 (nazwa joba) i :197, 1018 (nazwa kroku). Testy zielone, bo fixtury są zamrożone i nie czytają workflow. Dokumenty: dyspozycje/autobot/workflow/STAN-CI.md:33 i :92 to bieżąca tabela stanu ze starymi nazwami. Wiersze :135-142 to historia przebiegów i zostają. Poprawka opcjonalna: zaktualizować fixtury i STAN-CI.md:33,92 albo odnotować w raporcie, że raport zbiorczy zobaczy job bridge-probe i nowe nazwy kroków.

3. ZARZUT (ryzyko): stary check "bridge contract (handler list, engine test, Tauri shell probe)" może być wymagany w ustawieniach repo.
   WERDYKT: DO DECYZJI CZŁOWIEKA.
   Zweryfikowane: stary check zniknął z workflow (job bridge-contract ma nazwę "bridge contract (handler list, engine test, frontend contract)"; job bridge-probe ma "bridge contract (handler list, Tauri shell probe)"). W repo nie ma konfiguracji branch protection ani listy wymaganych checków (git grep bez trafień), więc nie da się tego rozstrzygnąć z repo. Jeśli stara nazwa jest wymagana, merge na wip zostanie zablokowany. Akcja: właściciel lub orkiestrator potwierdza listę wymaganych checków przed scaleniem na wip.

4. ZARZUT (niezweryfikowane K2): skuteczność cache actions/cache nie ma dowodu lokalnego.
   WERDYKT: ODDAL (w tej rundzie).
   Teza zgodna z dispatchem: pomiar PO dopiero po wejściu na wip (agenci nie uruchamiają CI). Ścieżka cache jest przekazana end-to-end (patrz K2). Brak dowodu hit/czasu nie jest wadą tej rundy. Zaplanować pomiar po wip: hit/miss, czas joba bridge-probe i kroku testu vs przebieg 53128574614 (job 993 s, krok 905 s).

=== UZASADNIENIE WERDYKTU ===
PASS-WITH-NOTES, nie PASS: K1-K3 spełnione statycznie i przez bramki lokalne, ale (a) brak raportu Evaluatora w katalogu runu (zarzut 1), (b) stan końcowy w zleceniu ma nieistniejący SHA, (c) skuteczność cache i czas joba wymagają CI na wip. Żadna z tych spraw nie jest defektem kodu. Nie ma FAIL: nie stwierdzono fałszywej tezy w kodzie ani czerwonej bramki.

=== NASTĘPNY KROK ===
1. Obrona r2 (tylko katalog runu, bez zmian kodu): dodać raport Evaluatora (zarzut 1) i, opcjonalnie, poprawić fixtury i STAN-CI.md:33,92 (zarzut 2).
2. Orkiestrator: poprawić stan końcowy w zleceniu na 309b45597b6a16631ad6675d4b86eb201d856400.
3. Właściciel: potwierdzić listę wymaganych checków przed scaleniem na wip (zarzut 3).
4. Po wejściu na wip: pomiar CI (hit/miss cache, czas joba bridge-probe i kroku testu vs 53128574614).

DEPLOY/PUSH: NIE WYKONANO
