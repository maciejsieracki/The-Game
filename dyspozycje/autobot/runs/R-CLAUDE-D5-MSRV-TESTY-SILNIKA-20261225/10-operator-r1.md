STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225
GOAL: Wszystkie testy silnika kompiluja sie na wspolnym MSRV 1.88 i pilnuje tego CI.
ZMIANY/COMMIT: a81639ea2eb8376b1cc9775c3450b4b8b8b53613 (gałąź claude-wip/d5-msrv-testy, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv-testy; baza 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe).
  Allowlista (3 pliki, 26+/18-):
  - rust-port/engine/tests/p6_forced_war_g2.rs: domkniecie is_player_pair_gate_open zwiazane w zmiennej pf_gate_open (zamiast tymczasowego `&|oid| ...`, E0716 na 1.88, l.151). Bez zmiany asercji i liczby testow.
  - .github/workflows/msrv.yml: job engine: `cargo check --locked --all-targets` (krok "Check bridge contract target" usuniety, nowy krok go obejmuje); job src-tauri: default `cargo check --locked --all-targets`, gpu3d `cargo check --locked --all-targets --features gpu3d`; matryca libs: `cargo check --locked --all-targets`. Komentarze zaktualizowane (D3 wyłączenie usunięte). Nazwa joba engine ZOSTAWIONA bez zmian (patrz BLOKADY/NOTY).
  - tools/bramki-przed-push.map.json: opis tylkoCI dla msrv.yml wskazuje --all-targets (wzorzec rozbieznosci "cargo check --locked" bez zmian, nadal dopasowany).
  Nie zmieniono: gra/, src/ zadnego crate'a, tests/suites/, Cargo.toml, WERSJE.md.
  Worktree: czysty (git status pusty poza zignorowanym .target, ktory usunieto). Nic nie wypchnieto.

TESTY:
M1 PRZED (baza 0af8922ab, rustc 1.88.0, `cargo +1.88.0 check --locked --all-targets`; engine z --keep-going, pełna lista). Wynik w tabeli (wymóg dispatchu):

| Crate / cel | Liczba błędów na 1.88 | Pierwszy błąd (plik:linia) | Kod wyjścia | real / user |
|---|---|---|---|---|
| civ-engine (rust-port/engine) | 1 | E0716 tests/p6_forced_war_g2.rs:151:40 (cel suite_g05) | nie zapisano (błąd kompilacji) | nie mierzono |
| civ-client (rust-port/client) | 0 | — | 0 | 41,6 s / 53,9 s |
| civ-view-model | 0 | — | 0 | 5,2 s / 7,3 s |
| civ-i18n | 0 | — | 0 | 2,4 s / 3,6 s |
| renderer/tools/web_compare/engine_inputs (macierz CI, poza listą dispatchu) | 0 | — | 0 | 24,3 s / 23,3 s |
| src-tauri, domyślne cechy (po `npm ci && npm run build` w src-tauri/frontend-v2) | 0 | — | 0 | 1 min 48 s / 2 min 57 s |
| src-tauri, `--features gpu3d` | 0 | — | 0 | 29 s / 43 s |

  Engine: jedyny błąd w całym crate'cie. Log: scratchpad/msrv-m1/engine-before-kg.log (w katalogu scratchpad operatora, poza repo).
  Pomiary PRZED w warunkach wspoldzielonych (4 rdzenie, inne tematy); cache zaleznosci czesciowo cieply.
M2 naprawa: `cargo +1.88.0 check --locked --all-targets --keep-going` w engine PO poprawce: EXIT 0, 0 errorow, 0 warningow.
  Zmieniony test na 1.100.1: `cargo +1.100.1 test --locked --test suite_g05 p6_forced_war_g2`: EXIT 0, test result: ok. 3 passed; 0 failed; 455 filtered out.
M3 PO (zmieniony msrv.yml, komendy z CI, bez --keep-going, rustc 1.88.0): wszystkie zielone (EXIT 0):
  - engine `cargo check --locked --all-targets`: EXIT 0 (po zmianie komentarza, przed amendem: 0 bledow)
  - client, view-model, i18n, engine_inputs, src-tauri default, src-tauri gpu3d: EXIT 0
  Pomiar kosztu kroku silnika (civ-engine czyszczony `cargo clean -p`, zaleznosci cieple, ta sama maszyna, ten sam moment):
  - stare kroki (lib + `--test bridge_contract`): real 26,7 s / user 25,5 s
  - nowe kroki (lib + `--all-targets`): real 81,2 s / user 109,4 s
  Limity CI bez zmian: engine 20 min, src-tauri 30 min, libs 20 min. Zapas duzy (dla zimnego cache: zaleznosci `check` na tej maszynie ok. 1 min).
M4 mapa i testy: `node --test tools/bramki-przed-push.test.mjs`: 58/58 pass. `node --test tools/msrv-spojnosc.test.mjs`: 24/24 pass. `node tools/msrv-spojnosc.mjs`: OK (8 crates, 12 workflow files, 20 pins: 4 MSRV 1.88, 16 CI 1.100.1). actionlint -no-color .github/workflows/*.yml: OK.
M5 mutacja (kopia pliku, nie git checkout): przywrocono oryginalny p6_forced_war_g2.rs z HEAD dispatchu:
  - 1.88 `cargo check --locked --all-targets`: EXIT 101, error[E0716] temporary value dropped while borrowed, --> tests/suites/../p6_forced_war_g2.rs:151:40. Czerwone.
  - 1.100.1 `cargo test --locked --test suite_g05 p6_forced_war_g2`: EXIT 0, 3 passed. Zielone.
  Po mutacji przywrocono wersje naprawiona z kopii (cmp: identyczne); git diff potwierdza stan commita.
M6 bramki:
  - actionlint: OK (wszystkie workflow)
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 294 pass, 0 fail
  - `node tools/rust-testy-po-lint.mjs`: OK, jobs=28, test-steps-after-lint=11, violations=0
  - `node tools/cargo-locked-check.mjs`: OK, workflow=12, komend-cargo=51, Cargo.lock=8, naruszen=0
  - `cargo +1.100.1 fmt --check` (engine): EXIT 0
  - `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine): EXIT 0, real 50,7 s
  - KOD-EN `node tools/i18n/check-new-code-en.mjs --mode error --base 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe --own-branch claude-wip/d5-msrv-testy`: 0 trafien, EXIT 0. Pierwsze uruchomienie: 1 trafienie (polski komentarz w p6_forced_war_g2.rs:150), poprawione na angielski i commit poprawiony (amend).
  - `git diff --check 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe HEAD`: w R1 zapisano błędnie „OK”; rzeczywisty wynik dla HEAD R1 to EXIT 2 (spacja na końcu 10-operator-r1.md:6). Po poprawce R2 (usunięta spacja) wynik zweryfikowany w 14-operator-r2.md.
  Nie uruchamiano clippy na client/view-model/i18n/src-tauri na 1.100.1: ich kod zrodlowy nie zmienil sie (zmiana dotyczy tylko testow engine i workflow).
  Natywna aplikacja Tauri nie byla uruchamiana. Web (gra/) nie byl budowany ani modyfikowany.

BLOKADY: brak blokad technicznych.
NOTY dla Evaluatora / Final Control:
  1. Nazwa joba engine "civ-engine on MSRV 1.88 (library and bridge contract target)" zostala bez zmian (mogla byc wymagana jako status check w ochronie gałęzi). Teraz nazwa jest niedokladna (job uruchamia wszystkie cele). Zmiana nazwy to decyzja wlasciciela/Final Control, nie zrobiono.
  2. (Korekta w Obronie R1, zarzut 3 Evaluatora.) Poprzednia wersja tej noty twierdziła, że dispatch ma literówkę w ID bazy. BŁĄD: dispatch (00-dispatch.md, linia 9) podaje `0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe`, co jest zgodne z `git rev-parse 0af8922ab` (`0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe`). Pełne ID bazy użyte w raporcie jest poprawne; literówki w dispatchu nie ma.
  3. Stopka Co-Authored-By (korekta w Obronie R2, zarzut 3 Evaluatora: `00-dispatch.md` nie zawiera tej stopki, więc zdanie „dispatch wskazuje” było błędne; literalna linia `Claude <noreply@anthropic.com>` pochodzi z treści zlecenia rundy): aktywna dyrektywa atrybucji w sesji wskazuje `Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano dyrektywe sesji (Haiku 5.5); linia Claude-Session identyczna.
  4. Koszt czasu kroku silnika w CI wzrosl z ok. 27 s do ok. 81 s (lokalnie, cieple zaleznosci, obciazony host). Ponowny pomiar w Obronie R1 (ten sam procedura, `cargo clean -p civ-engine` przed kazdym krokiem): stary krok 27,2 s i 24,8 s real; nowy krok `--all-targets` 56,6 s i 54,0 s real (user ok. 111 s). Miesci sie w limicie 20 min. Komentarz w msrv.yml zaktualizowany do tych wartosci.
  5. Komentarz w msrv.yml mowi o "measured green on 1.88.0" dla src-tauri; pomiar powtorzony tutaj, nie w CI.
  6. Raport 10 był nieśledzony w worktree operatora. W Obronie R1 został dodany do katalogu runu i scommitowany razem z raportem 12 (commit obronny, patrz 12-obrona-r1.md). Raport 11 (Evaluator) nie istnieje w worktree ani w żadnej gałęzi tego tematu; orkiestrator musi go dostarczyć z wyjścia Evaluatora przy integracji.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator R1 (ta sama gałąź i commit a81639ea2eb8376b1cc9775c3450b4b8b8b53613, ten sam ID tematu), potem Final Control, potem integracja orkiestratora. Brak integracji, push, PR i deployu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
